import { config } from '../config/index.js'
import { logger } from '../lib/logger.js'
import { Semaphore, sleep } from '../lib/semaphore.js'
import { AppError, ZohoApiError, zohoErrorFrom } from '../lib/errors.js'
import { apiBase } from './dc.js'
import { tokenStore } from './token-store.js'
import { refreshAccessToken } from './oauth.js'
import { demoRequest } from '../demo/transport.js'

/**
 * The single door to Zoho Recruit APIv2.
 *
 * Every service goes through `zohoRequest`, which owns the four cross-cutting
 * concerns the docs impose:
 *
 *   auth        Authorization: Zoho-oauthtoken {token}, refreshed on expiry
 *   concurrency a local semaphore under the org's simultaneous-call ceiling
 *   retries     backoff on 429 / 5xx / transport errors
 *   errors      Zoho's `{code, message, details}` → typed ZohoApiError
 *
 * https://www.zoho.com/recruit/developer-guide/apiv2/
 */

const gate = new Semaphore(config.zoho.maxConcurrency)

/** Refresh a minute early — a token that expires mid-flight reads as INVALID_TOKEN. */
const EXPIRY_SKEW_MS = 60_000

const RETRYABLE_HTTP = new Set([429, 500, 502, 503, 504])
const RETRYABLE_ZOHO_CODES = new Set([
  'TOO_MANY_REQUESTS',
  'CONCURRENCY_LIMIT_EXCEEDED',
  'INTERNAL_ERROR',
])

export function isDemo() {
  return config.demoMode
}

export function isReady() {
  return config.demoMode || (config.zoho.hasOAuthApp && tokenStore.hasRefreshToken())
}

async function getAccessToken({ force = false } = {}) {
  const { accessToken, expiresAt } = tokenStore.get()

  if (!force && accessToken && expiresAt - EXPIRY_SKEW_MS > Date.now()) {
    return accessToken
  }

  return refreshAccessToken()
}

function buildUrl(path, query) {
  const { dc, apiDomain } = tokenStore.get()
  const base = config.zoho.apiBase || apiBase(dc ?? config.zoho.dc, apiDomain)
  const url = new URL(base + (path.startsWith('/') ? path : `/${path}`))

  for (const [key, value] of Object.entries(query ?? {})) {
    if (value === undefined || value === null || value === '') continue
    url.searchParams.set(key, Array.isArray(value) ? value.join(',') : String(value))
  }

  return url
}

function retryDelay(attempt, response) {
  const header = Number(response?.headers?.get('retry-after'))
  if (Number.isFinite(header) && header > 0) return Math.min(header * 1000, 15_000)

  // 400ms, 800ms, 1600ms … plus jitter so parallel callers do not resynchronise.
  return Math.min(400 * 2 ** attempt, 8_000) + Math.random() * 250
}

/**
 * @param {'GET'|'POST'|'PUT'|'PATCH'|'DELETE'} method
 * @param {string} path            path under /recruit/v2, e.g. `/Candidates`
 * @param {object} [options]
 * @param {object} [options.query] query string params (empty values dropped)
 * @param {object} [options.body]  JSON request body
 * @param {boolean} [options.raw]  resolve with the Response (for binary downloads)
 * @returns {Promise<any>} parsed JSON, or null for 204/304
 */
export async function zohoRequest(method, path, options = {}) {
  if (config.demoMode) return demoRequest(method, path, options)

  const { query, body, raw = false, headers = {} } = options
  let refreshed = false

  return gate.run(async () => {
    for (let attempt = 0; ; attempt += 1) {
      const token = await getAccessToken()
      const url = buildUrl(path, query)

      let response
      try {
        response = await fetch(url, {
          method,
          headers: {
            Authorization: `Zoho-oauthtoken ${token}`,
            ...(body === undefined ? {} : { 'content-type': 'application/json' }),
            ...headers,
          },
          body: body === undefined ? undefined : JSON.stringify(body),
          signal: AbortSignal.timeout(config.zoho.timeoutMs),
        })
      } catch (error) {
        if (attempt < config.zoho.maxRetries) {
          logger.warn('Zoho request failed at the transport layer; retrying', {
            path,
            attempt,
            error: error.message,
          })
          await sleep(retryDelay(attempt))
          continue
        }

        throw new AppError(`Could not reach Zoho Recruit: ${error.message}`, {
          status: 504,
          code: 'ZOHO_UNREACHABLE',
          cause: error,
        })
      }

      if (raw && response.ok) return response

      // 204 (no content) and 304 (not modified) are ordinary "nothing matched"
      // answers from Get Records / Search, not failures.
      if (response.status === 204 || response.status === 304) return null

      const text = await response.text()
      let payload = null

      if (text) {
        try {
          payload = JSON.parse(text)
        } catch {
          if (response.ok) {
            throw new AppError('Zoho returned a non-JSON success response', {
              status: 502,
              code: 'ZOHO_BAD_RESPONSE',
              details: text.slice(0, 500),
            })
          }
        }
      }

      if (response.ok) return payload

      const code = payload?.code

      // A stale access token is our problem, not the caller's: renew once, retry once.
      if ((response.status === 401 || code === 'INVALID_TOKEN') && !refreshed) {
        refreshed = true
        logger.debug('Zoho rejected the access token; refreshing', { path })
        tokenStore.invalidateAccessToken()
        await getAccessToken({ force: true })
        continue
      }

      const shouldRetry =
        (RETRYABLE_HTTP.has(response.status) || RETRYABLE_ZOHO_CODES.has(code)) &&
        attempt < config.zoho.maxRetries

      if (shouldRetry) {
        const delay = retryDelay(attempt, response)
        logger.warn('Zoho request failed; retrying', {
          path,
          status: response.status,
          code,
          attempt,
          delay,
        })
        await sleep(delay)
        continue
      }

      throw zohoErrorFrom(payload ?? { message: text?.slice(0, 500) }, {
        httpStatus: response.status,
        path,
      })
    }
  })
}

export const zoho = {
  get: (path, query, options) => zohoRequest('GET', path, { ...options, query }),
  post: (path, body, options) => zohoRequest('POST', path, { ...options, body }),
  put: (path, body, options) => zohoRequest('PUT', path, { ...options, body }),
  delete: (path, query, options) => zohoRequest('DELETE', path, { ...options, query }),
}

/**
 * Walks a paginated collection endpoint.
 *
 * Recruit caps `per_page` at 200 and reports `info.more_records`; `maxRecords`
 * keeps an unbounded module from turning one dashboard load into hundreds of
 * calls (and hundreds of API credits).
 */
export async function fetchAllPages(path, { query = {}, maxRecords = 1000, perPage = 200 } = {}) {
  const records = []
  let page = 1
  let more = true

  while (more && records.length < maxRecords) {
    const result = await zoho.get(path, { ...query, page, per_page: perPage })
    const batch = result?.data ?? []

    records.push(...batch)
    more = Boolean(result?.info?.more_records) && batch.length > 0
    page += 1

    // Guard against a module that reports more_records forever.
    if (page > Math.ceil(maxRecords / perPage)) break
  }

  return {
    records: records.slice(0, maxRecords),
    truncated: more,
  }
}

/** Throws the first non-SUCCESS entry of a write response, else returns details. */
export function unwrapWriteResult(response, { action = 'write' } = {}) {
  const entries = (response?.data ?? []).flat()

  if (entries.length === 0) {
    throw new ZohoApiError(`Zoho returned no result for the ${action}`, {
      httpStatus: 502,
      code: 'EMPTY_RESPONSE',
    })
  }

  const failure = entries.find((entry) => entry?.status && entry.status !== 'success')
  if (failure) {
    throw zohoErrorFrom(failure, { httpStatus: 400 })
  }

  return entries.map((entry) => entry.details ?? entry)
}
