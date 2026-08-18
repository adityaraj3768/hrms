import { config } from '../config/index.js'
import { logger } from '../lib/logger.js'
import { AppError, NotFoundError } from '../lib/errors.js'

export function notFoundHandler(req, res, next) {
  next(new NotFoundError(`No route for ${req.method} ${req.originalUrl}`))
}

/**
 * The one place an internal failure becomes an HTTP response.
 *
 * Expected failures (4xx) keep their message because it is actionable — a
 * missing mandatory field, an unknown stage. Unexpected ones are logged in full
 * and answered with a generic message, since a Zoho payload can carry field
 * names and record ids that have no business reaching a browser.
 */
// eslint-disable-next-line no-unused-vars -- Express identifies error middleware by arity
export function errorHandler(error, req, res, next) {
  const status = error instanceof AppError ? error.status : (error.status ?? 500)
  const code = error.code ?? 'INTERNAL_ERROR'
  const expected = status < 500

  const context = {
    method: req.method,
    path: req.originalUrl,
    status,
    code,
  }

  if (expected) logger.warn(error.message, context)
  else logger.error(error.message, { ...context, stack: error.stack })

  if (res.headersSent) return

  res.status(status).json({
    error: {
      code,
      message: expected ? error.message : 'Something went wrong handling this request.',
      ...(error.details ? { details: error.details } : {}),
      ...(config.env === 'development' && !expected ? { debug: error.message } : {}),
    },
  })
}
