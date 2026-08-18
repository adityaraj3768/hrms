import fs from 'node:fs'
import path from 'node:path'
import { config } from '../config/index.js'
import { logger } from '../lib/logger.js'
import { normalizeDc } from './dc.js'

/**
 * Persisted OAuth state.
 *
 * The refresh token never expires but can only be minted five times a minute,
 * so losing it on restart is expensive. It is written to disk (0600) rather
 * than held in memory. The access token is cached alongside it purely to avoid
 * a refresh round-trip on every cold start.
 *
 * A single-process file store is deliberate: this is one backend for one Zoho
 * org. Running multiple instances means moving this module to a shared store
 * (Redis, Postgres) — nothing else has to change.
 */

const EMPTY = {
  refreshToken: null,
  accessToken: null,
  /** Epoch ms. */
  expiresAt: 0,
  apiDomain: null,
  dc: null,
  scope: null,
  updatedAt: null,
}

let state = { ...EMPTY }
let loaded = false

function read() {
  try {
    const raw = fs.readFileSync(config.zoho.tokenStore, 'utf8')
    return { ...EMPTY, ...JSON.parse(raw) }
  } catch (error) {
    if (error.code !== 'ENOENT') {
      logger.warn('Token store unreadable; starting empty', { error: error.message })
    }
    return { ...EMPTY }
  }
}

function write(next) {
  const file = config.zoho.tokenStore
  const tmp = `${file}.${process.pid}.tmp`

  try {
    fs.mkdirSync(path.dirname(file), { recursive: true })
    // Write-then-rename so a crash mid-write cannot truncate a valid token file.
    fs.writeFileSync(tmp, JSON.stringify(next, null, 2), { mode: 0o600 })
    fs.renameSync(tmp, file)
  } catch (error) {
    logger.error('Failed to persist Zoho tokens', { error: error.message, file })
    try {
      fs.rmSync(tmp, { force: true })
    } catch {
      /* best effort */
    }
  }
}

function load() {
  if (loaded) return state

  state = read()

  // A refresh token in the environment is the operator's explicit intent, so it
  // seeds an empty store and overrides a stale one.
  const fromEnv = config.zoho.refreshToken
  if (fromEnv && fromEnv !== state.refreshToken) {
    state = {
      ...state,
      refreshToken: fromEnv,
      accessToken: null,
      expiresAt: 0,
      dc: state.dc ?? normalizeDc(config.zoho.dc),
    }
    write(state)
  }

  loaded = true
  return state
}

export const tokenStore = {
  get() {
    return { ...load() }
  },

  hasRefreshToken() {
    return Boolean(load().refreshToken)
  },

  /** Persists the payload returned by an authorization-code exchange. */
  saveGrant({ refresh_token, access_token, expires_in, api_domain, scope }, { dc } = {}) {
    load()
    state = {
      ...state,
      // A refresh token is only returned with access_type=offline + prompt=consent;
      // an online re-auth must not wipe the one already stored.
      refreshToken: refresh_token || state.refreshToken,
      accessToken: access_token ?? null,
      expiresAt: access_token ? Date.now() + (Number(expires_in) || 3600) * 1000 : 0,
      apiDomain: api_domain ?? state.apiDomain,
      dc: dc ?? state.dc ?? normalizeDc(config.zoho.dc),
      scope: scope ?? state.scope,
      updatedAt: new Date().toISOString(),
    }
    write(state)
    return { ...state }
  },

  saveAccessToken({ access_token, expires_in, api_domain }) {
    load()
    state = {
      ...state,
      accessToken: access_token,
      expiresAt: Date.now() + (Number(expires_in) || 3600) * 1000,
      apiDomain: api_domain ?? state.apiDomain,
      updatedAt: new Date().toISOString(),
    }
    write(state)
    return { ...state }
  },

  /** Forces the next call to refresh — used when Zoho reports INVALID_TOKEN. */
  invalidateAccessToken() {
    load()
    state = { ...state, accessToken: null, expiresAt: 0 }
    write(state)
  },

  clear() {
    state = { ...EMPTY }
    loaded = true
    try {
      fs.rmSync(config.zoho.tokenStore, { force: true })
    } catch (error) {
      logger.warn('Could not remove token store', { error: error.message })
    }
  },
}

export default tokenStore
