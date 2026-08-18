/**
 * One error type per failure class, each carrying the HTTP status it should
 * surface as. The error middleware is then a pure translation layer with no
 * knowledge of where a failure came from.
 */

export class AppError extends Error {
  constructor(message, { status = 500, code = 'INTERNAL_ERROR', details, cause } = {}) {
    super(message, { cause })
    this.name = this.constructor.name
    this.status = status
    this.code = code
    this.details = details
    this.expected = status < 500
  }
}

export class BadRequestError extends AppError {
  constructor(message, details) {
    super(message, { status: 400, code: 'BAD_REQUEST', details })
  }
}

export class NotFoundError extends AppError {
  constructor(message = 'Resource not found', details) {
    super(message, { status: 404, code: 'NOT_FOUND', details })
  }
}

export class ConfigError extends AppError {
  constructor(message, details) {
    super(message, { status: 503, code: 'NOT_CONFIGURED', details })
  }
}

/** A non-2xx (or error-shaped 2xx) response from Zoho, kept with its payload. */
export class ZohoApiError extends AppError {
  constructor(message, { status, code, details, httpStatus, path, cause } = {}) {
    super(message, { status: httpStatus ?? status ?? 502, code: code ?? 'ZOHO_ERROR', details, cause })
    this.zohoCode = code
    this.path = path
  }
}

/**
 * Zoho answers with `{code, message, details, status}` and its own HTTP status.
 * Some of those statuses are meaningless to a browser client (a 401 from Zoho
 * means *our* token is stale, not that the caller is unauthenticated), so they
 * are re-mapped here rather than proxied through.
 */
const ZOHO_STATUS_MAP = {
  INVALID_TOKEN: 502,
  AUTHENTICATION_FAILURE: 502,
  OAUTH_SCOPE_MISMATCH: 502,
  NO_PERMISSION: 502,
  INVALID_MODULE: 500,
  INVALID_URL_PATTERN: 500,
  RESOURCE_NOT_FOUND: 404,
  INVALID_DATA: 400,
  MANDATORY_NOT_FOUND: 400,
  DUPLICATE_DATA: 409,
  ALREADY_ASSOCIATED: 409,
  RECORD_LOCKED: 409,
  LIMIT_EXCEEDED: 429,
  TOO_MANY_REQUESTS: 429,
  CONCURRENCY_LIMIT_EXCEEDED: 429,
  INTERNAL_ERROR: 502,
}

export function zohoErrorFrom(payload, { httpStatus, path } = {}) {
  const code = payload?.code ?? 'ZOHO_ERROR'
  const message = payload?.message ?? 'Zoho Recruit request failed'

  return new ZohoApiError(message, {
    code,
    details: payload?.details,
    httpStatus: ZOHO_STATUS_MAP[code] ?? (httpStatus >= 500 ? 502 : httpStatus) ?? 502,
    path,
  })
}

export default AppError
