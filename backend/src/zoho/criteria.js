/**
 * Search criteria builder.
 * https://www.zoho.com/recruit/developer-guide/apiv2/search-records.html
 *
 * Format: `((api_name:operator:value)and/or(api_name:operator:value))`
 *
 * Two rules from the docs are easy to violate by hand and are enforced here:
 * parentheses and commas *inside a value* must be backslash-escaped before URL
 * encoding, and a request may carry at most ten criteria.
 */

export const MAX_CRITERIA = 10

const OPERATORS = new Set([
  'equals',
  'not_equal',
  'starts_with',
  'ends_with',
  'contains',
  'not_contains',
  'in',
  'between',
  'greater_than',
  'greater_equal',
  'less_than',
  'less_equal',
])

/**
 * A literal `(`, `)` or `,` in a value would otherwise terminate the expression
 * early — "Engineer (Backend)" is a perfectly ordinary job title.
 */
function escapeValue(value) {
  return String(value ?? '').replace(/([(),\\])/g, '\\$1')
}

export function condition(field, operator, value) {
  if (!OPERATORS.has(operator)) {
    throw new Error(`Unsupported Zoho search operator: ${operator}`)
  }
  return `(${field}:${operator}:${escapeValue(value)})`
}

export const equals = (field, value) => condition(field, 'equals', value)
export const contains = (field, value) => condition(field, 'contains', value)
export const startsWith = (field, value) => condition(field, 'starts_with', value)

function combine(joiner, parts) {
  const clauses = parts.filter(Boolean)
  if (clauses.length === 0) return null
  if (clauses.length === 1) return clauses[0]
  return `(${clauses.join(joiner)})`
}

export const and = (...parts) => combine('and', parts.flat())
export const or = (...parts) => combine('or', parts.flat())

/** `field in (a, b, c)` expressed as an or-chain, which every field type supports. */
export function anyOf(field, values) {
  const unique = [...new Set(values.filter((value) => value !== null && value !== undefined && value !== ''))]
  if (unique.length === 0) return null
  return or(unique.slice(0, MAX_CRITERIA).map((value) => equals(field, value)))
}

/** Counts leaf conditions so a caller can refuse to build an over-long query. */
export function countConditions(criteria) {
  if (!criteria) return 0
  return (criteria.match(/\([^()]*:[^()]*:[^()]*\)/g) ?? []).length
}
