import { config } from '../config/index.js'

const LEVELS = { error: 0, warn: 1, info: 2, debug: 3 }

const threshold = LEVELS[config.logLevel] ?? LEVELS.info

/** Secrets must never reach stdout, however convenient that would be to debug. */
const REDACTED = /^(authorization|cookie|client_secret|code|access_token|refresh_token|token)$/i

function scrub(value) {
  if (!value || typeof value !== 'object') return value
  if (Array.isArray(value)) return value.map(scrub)

  return Object.fromEntries(
    Object.entries(value).map(([key, entry]) => [
      key,
      REDACTED.test(key) ? '[redacted]' : scrub(entry),
    ]),
  )
}

function emit(level, message, meta) {
  if (LEVELS[level] > threshold) return

  const line = `${new Date().toISOString()} ${level.toUpperCase().padEnd(5)} ${message}`
  const payload = meta === undefined ? '' : ` ${JSON.stringify(scrub(meta))}`

  // eslint-disable-next-line no-console
  console[level === 'debug' ? 'log' : level](line + payload)
}

export const logger = {
  error: (message, meta) => emit('error', message, meta),
  warn: (message, meta) => emit('warn', message, meta),
  info: (message, meta) => emit('info', message, meta),
  debug: (message, meta) => emit('debug', message, meta),
}

export default logger
