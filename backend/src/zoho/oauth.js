import crypto from 'node:crypto'
import { config } from '../config/index.js'
import { logger } from '../lib/logger.js'
import { AppError, ConfigError } from '../lib/errors.js'
import { accountsUrl, dcFromAccountsServer, normalizeDc } from './dc.js'
import { tokenStore } from './token-store.js'

/**
 * OAuth 2.0 authorization-code flow for Zoho Recruit.
 *
 * https://www.zoho.com/recruit/developer-guide/apiv2/auth-request.html
 * https://www.zoho.com/recruit/developer-guide/apiv2/access-refresh.html
 * https://www.zoho.com/recruit/developer-guide/apiv2/revoke-tokens.html
 *
 * Two behaviours of the Zoho token endpoint drive the shape of this module:
 *
 *   1. Failures come back as HTTP 200 with `{"error": "invalid_code"}`, so the
 *      status code alone can never be trusted.
 *   2. Refresh tokens are capped at five per minute, so refreshes are
 *      single-flighted (see `refreshAccessToken`).
 */

/** Grant tokens are valid for one minute; states outlive that by a small margin. */
const STATE_TTL_MS = 5 * 60_000
const pendingStates = new Map()

function requireOAuthApp() {
  if (!config.zoho.hasOAuthApp) {
    throw new ConfigError(
      'Zoho is not configured. Set ZOHO_CLIENT_ID and ZOHO_CLIENT_SECRET in backend/.env.',
    )
  }
}

function pruneStates() {
  const now = Date.now()
  for (const [key, entry] of pendingStates) {
    if (entry.expiresAt <= now) pendingStates.delete(key)
  }
}

/** Single-use CSRF state; consuming it is what makes replay impossible. */
export function issueState(meta = {}) {
  pruneStates()
  const state = crypto.randomBytes(24).toString('base64url')
  pendingStates.set(state, { ...meta, expiresAt: Date.now() + STATE_TTL_MS })
  return state
}

export function consumeState(state) {
  pruneStates()
  if (!state || !pendingStates.has(state)) return null
  const entry = pendingStates.get(state)
  pendingStates.delete(state)
  return entry
}

/**
 * `access_type=offline` + `prompt=consent` is what makes Zoho return a refresh
 * token. Without both, re-authorizing an already-consented app returns an
 * access token only and the backend can never renew it.
 */
export function buildAuthorizeUrl({ state, scopes = config.zoho.scopes } = {}) {
  requireOAuthApp()

  const url = new URL('/oauth/v2/auth', accountsUrl(config.zoho.dc))
  url.search = new URLSearchParams({
    scope: scopes.join(','),
    client_id: config.zoho.clientId,
    response_type: 'code',
    access_type: 'offline',
    prompt: 'consent',
    redirect_uri: config.zoho.redirectUri,
    ...(state ? { state } : {}),
  }).toString()

  return url.toString()
}

async function postToken(accountsServer, params) {
  const url = new URL('/oauth/v2/token', accountsServer)
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams(params).toString(),
    signal: AbortSignal.timeout(config.zoho.timeoutMs),
  })

  const text = await response.text()
  let payload

  try {
    payload = text ? JSON.parse(text) : {}
  } catch {
    throw new AppError('Zoho returned a non-JSON token response', {
      status: 502,
      code: 'ZOHO_BAD_RESPONSE',
      details: text.slice(0, 500),
    })
  }

  // Zoho signals token failures inside a 200 body.
  if (payload.error) {
    throw new AppError(describeTokenError(payload.error), {
      status: payload.error === 'invalid_client' ? 500 : 400,
      code: String(payload.error).toUpperCase(),
      details: payload,
    })
  }

  if (!response.ok) {
    throw new AppError('Zoho token request failed', {
      status: 502,
      code: 'ZOHO_TOKEN_ERROR',
      details: payload,
    })
  }

  return payload
}

function describeTokenError(error) {
  switch (error) {
    case 'invalid_code':
      return 'The authorization code was already used or expired (grant tokens last one minute). Restart the consent flow.'
    case 'invalid_client':
      return 'ZOHO_CLIENT_ID / ZOHO_CLIENT_SECRET are wrong, or the client belongs to a different data centre.'
    case 'invalid_client_secret':
      return 'ZOHO_CLIENT_SECRET is wrong.'
    case 'redirect_uri_mismatch':
      return 'ZOHO_REDIRECT_URI does not exactly match the redirect URI registered in the Zoho API console.'
    case 'invalid_grant':
      return 'The refresh token is no longer valid. Re-run the consent flow at /api/auth/authorize.'
    default:
      return `Zoho OAuth error: ${error}`
  }
}

/**
 * Exchanges a grant token for tokens.
 * `accountsServer` comes from the callback's `accounts-server` param — the code
 * is only redeemable at the DC that issued it.
 */
export async function exchangeCode(code, { accountsServer, location } = {}) {
  requireOAuthApp()

  const server = accountsServer || accountsUrl(config.zoho.dc)
  const payload = await postToken(server, {
    grant_type: 'authorization_code',
    client_id: config.zoho.clientId,
    client_secret: config.zoho.clientSecret,
    redirect_uri: config.zoho.redirectUri,
    code,
  })

  const dc = normalizeDc(location ?? dcFromAccountsServer(server) ?? config.zoho.dc)
  const saved = tokenStore.saveGrant(payload, { dc })

  logger.info('Zoho authorization complete', {
    dc,
    apiDomain: saved.apiDomain,
    hasRefreshToken: Boolean(saved.refreshToken),
  })

  return saved
}

let refreshInFlight = null

/**
 * Renews the access token, coalescing concurrent callers.
 *
 * Without the shared promise a burst of parallel requests after expiry would
 * each mint a token and trip the five-per-minute ceiling, after which *every*
 * request fails for the rest of the minute.
 */
export function refreshAccessToken() {
  if (refreshInFlight) return refreshInFlight

  refreshInFlight = (async () => {
    requireOAuthApp()

    const { refreshToken, dc } = tokenStore.get()
    if (!refreshToken) {
      throw new ConfigError(
        'No Zoho refresh token. Visit /api/auth/authorize to grant access, or set ZOHO_REFRESH_TOKEN.',
      )
    }

    const payload = await postToken(accountsUrl(dc ?? config.zoho.dc), {
      grant_type: 'refresh_token',
      client_id: config.zoho.clientId,
      client_secret: config.zoho.clientSecret,
      refresh_token: refreshToken,
    })

    const saved = tokenStore.saveAccessToken(payload)
    logger.debug('Zoho access token refreshed', { expiresAt: saved.expiresAt })
    return saved.accessToken
  })().finally(() => {
    refreshInFlight = null
  })

  return refreshInFlight
}

export async function revokeRefreshToken() {
  requireOAuthApp()

  const { refreshToken, dc } = tokenStore.get()
  if (!refreshToken) return { revoked: false, reason: 'no refresh token stored' }

  const url = new URL('/oauth/v2/token/revoke', accountsUrl(dc ?? config.zoho.dc))
  url.searchParams.set('token', refreshToken)

  const response = await fetch(url, {
    method: 'POST',
    signal: AbortSignal.timeout(config.zoho.timeoutMs),
  })

  // Clear locally regardless: a token Zoho refuses to revoke is not one worth keeping.
  tokenStore.clear()

  if (!response.ok) {
    logger.warn('Zoho revoke returned a non-OK status', { status: response.status })
  }

  return { revoked: true }
}
