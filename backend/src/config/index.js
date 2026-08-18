import path from 'node:path'
import { fileURLToPath } from 'node:url'
import dotenv from 'dotenv'

const here = path.dirname(fileURLToPath(import.meta.url))

/** backend/ — resolved from this file so `npm start` works from any cwd. */
export const ROOT = path.resolve(here, '..', '..')

dotenv.config({ path: path.join(ROOT, '.env'), quiet: true })

function str(name, fallback = '') {
  const value = process.env[name]
  return value === undefined || value === '' ? fallback : value.trim()
}

function int(name, fallback) {
  const parsed = Number.parseInt(process.env[name] ?? '', 10)
  return Number.isFinite(parsed) ? parsed : fallback
}

function list(name, fallback = []) {
  const value = str(name)
  if (!value) return fallback
  return value
    .split(',')
    .map((entry) => entry.trim())
    .filter(Boolean)
}

/**
 * Parses an optional JSON object from the environment.
 * A malformed value is a configuration bug, so it throws rather than silently
 * falling back — a half-applied status map is worse than a loud failure.
 */
function json(name, fallback = {}) {
  const value = str(name)
  if (!value) return fallback

  try {
    const parsed = JSON.parse(value)
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      throw new Error('expected a JSON object')
    }
    return parsed
  } catch (error) {
    throw new Error(`${name} is not a valid JSON object: ${error.message}`)
  }
}

const clientId = str('ZOHO_CLIENT_ID')
const clientSecret = str('ZOHO_CLIENT_SECRET')
const refreshToken = str('ZOHO_REFRESH_TOKEN')

/** OAuth is only usable when the app is registered; tokens can arrive later. */
const hasOAuthApp = Boolean(clientId && clientSecret)

const demoSetting = str('DEMO_MODE', 'auto').toLowerCase()

/**
 * `auto` keeps the app usable before anyone has run the consent flow: without a
 * registered client *and* a refresh token there is nothing to call Zoho with, so
 * fixtures are served through the same mappers instead of erroring on every
 * request.
 */
const demoMode =
  demoSetting === 'on' ? true : demoSetting === 'off' ? false : !(hasOAuthApp && refreshToken)

export const config = {
  env: str('NODE_ENV', 'development'),
  port: int('PORT', 4000),
  logLevel: str('LOG_LEVEL', 'info'),
  corsOrigins: list('CORS_ORIGIN', ['http://localhost:5173', 'http://localhost:4173']),
  appUrl: str('APP_URL', 'http://localhost:5173'),

  demoMode,
  demoSetting,

  zoho: {
    clientId,
    clientSecret,
    redirectUri: str('ZOHO_REDIRECT_URI', 'http://localhost:4000/api/auth/callback'),
    dc: str('ZOHO_DC', 'us').toLowerCase(),
    scopes: list('ZOHO_SCOPES', [
      'ZohoRecruit.modules.ALL',
      'ZohoRecruit.settings.ALL',
      'ZohoRecruit.search.READ',
      'ZohoRecruit.org.READ',
    ]),
    refreshToken,
    tokenStore: path.resolve(ROOT, str('ZOHO_TOKEN_STORE', './.zoho-tokens.json')),
    /** Explicit override; normally derived from the DC or the token response. */
    apiBase: str('ZOHO_API_BASE'),
    maxConcurrency: int('ZOHO_MAX_CONCURRENCY', 8),
    timeoutMs: int('ZOHO_TIMEOUT_MS', 20_000),
    maxRetries: int('ZOHO_MAX_RETRIES', 3),
    hasOAuthApp,
  },

  analytics: {
    maxRecords: int('ANALYTICS_MAX_RECORDS', 1000),
    cacheTtlMs: int('ANALYTICS_CACHE_TTL_MS', 60_000),
  },

  metadata: {
    cacheTtlMs: int('METADATA_CACHE_TTL_MS', 900_000),
  },

  overrides: {
    stageMap: json('ZOHO_STAGE_MAP'),
    jobStatusMap: json('ZOHO_JOB_STATUS_MAP'),
    stageWriteMap: json('ZOHO_STAGE_WRITE_MAP'),
  },
}

export default config
