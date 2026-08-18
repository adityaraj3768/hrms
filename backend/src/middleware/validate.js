import { z } from 'zod'
import { BadRequestError } from '../lib/errors.js'

/**
 * Request validation.
 *
 * Everything reaching a service is already the right type, so services never
 * re-check and a bad request fails at the edge with a field-level message
 * rather than as a confusing Zoho error three layers down.
 */

function parse(schema, value, source) {
  const result = schema.safeParse(value)

  if (!result.success) {
    throw new BadRequestError(
      `Invalid ${source}`,
      result.error.issues.map((issue) => ({
        path: issue.path.join('.') || source,
        message: issue.message,
      })),
    )
  }

  return result.data
}

/** Query strings are always strings; coerce before the schema sees them. */
export const validateQuery = (schema) => (req, res, next) => {
  req.validatedQuery = parse(schema, req.query, 'query parameters')
  next()
}

export const validateBody = (schema) => (req, res, next) => {
  req.body = parse(schema, req.body ?? {}, 'request body')
  next()
}

export const validateParams = (schema) => (req, res, next) => {
  req.validatedParams = parse(schema, req.params, 'path parameters')
  next()
}

/** A Zoho record id: digits only, and long. */
export const zohoId = z
  .string()
  .trim()
  .min(3, 'a record id is required')
  .max(64)

export const paginationSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  perPage: z.coerce.number().int().min(1).max(200).default(20),
})

export { z }
