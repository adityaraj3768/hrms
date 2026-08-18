/**
 * Evaluates a Zoho search `criteria` string against a plain record.
 *
 * Demo mode is only useful if it fails the same way Zoho does, so the criteria
 * the services build are really parsed here rather than ignored. A malformed
 * expression throws, which is exactly what a mistake in the builder deserves.
 *
 * Grammar (from the Search Records docs):
 *   expr  := '(' expr (('and'|'or') expr)+ ')' | cond
 *   cond  := '(' field ':' operator ':' value ')'
 */

export function parseCriteria(input) {
  const source = String(input ?? '').trim()
  if (!source) return null

  let index = 0

  function fail(message) {
    throw new Error(`Invalid criteria at ${index}: ${message} — ${source}`)
  }

  function expect(char) {
    if (source[index] !== char) fail(`expected "${char}"`)
    index += 1
  }

  function readUntil(stop) {
    const start = index
    while (index < source.length && source[index] !== stop) index += 1
    if (index >= source.length) fail(`expected "${stop}"`)
    return source.slice(start, index)
  }

  /** Values may contain `\(`, `\)`, `\,` and `\\`. */
  function readValue() {
    let value = ''
    while (index < source.length) {
      const char = source[index]
      if (char === '\\') {
        value += source[index + 1] ?? ''
        index += 2
        continue
      }
      if (char === ')') break
      value += char
      index += 1
    }
    return value
  }

  function parseExpr() {
    expect('(')

    if (source[index] === '(') {
      const parts = [parseExpr()]
      let joiner = 'and'

      while (source.startsWith('and', index) || source.startsWith('or', index)) {
        joiner = source.startsWith('and', index) ? 'and' : 'or'
        index += joiner.length
        parts.push(parseExpr())
      }

      expect(')')
      return { type: joiner, parts }
    }

    const field = readUntil(':')
    expect(':')
    const operator = readUntil(':')
    expect(':')
    const value = readValue()
    expect(')')

    return { type: 'cond', field, operator, value }
  }

  const ast = parseExpr()
  if (index !== source.length) fail('unexpected trailing input')
  return ast
}

function textOf(value) {
  if (value === null || value === undefined) return ''
  if (typeof value === 'object') return String(value.name ?? value.value ?? value.id ?? '')
  return String(value)
}

function compare(actual, operator, expected) {
  const left = textOf(actual)
  const right = String(expected ?? '')
  const lower = left.toLowerCase()
  const target = right.toLowerCase()

  const leftNumber = Number(left)
  const rightNumber = Number(right)
  const numeric = Number.isFinite(leftNumber) && Number.isFinite(rightNumber)

  switch (operator) {
    case 'equals':
      return numeric ? leftNumber === rightNumber : lower === target
    case 'not_equal':
      return numeric ? leftNumber !== rightNumber : lower !== target
    case 'contains':
      return lower.includes(target)
    case 'not_contains':
      return !lower.includes(target)
    case 'starts_with':
      return lower.startsWith(target)
    case 'ends_with':
      return lower.endsWith(target)
    case 'in':
      return right
        .split(',')
        .map((entry) => entry.trim().toLowerCase())
        .includes(lower)
    case 'greater_than':
      return numeric ? leftNumber > rightNumber : left > right
    case 'greater_equal':
      return numeric ? leftNumber >= rightNumber : left >= right
    case 'less_than':
      return numeric ? leftNumber < rightNumber : left < right
    case 'less_equal':
      return numeric ? leftNumber <= rightNumber : left <= right
    default:
      throw new Error(`Unsupported operator in criteria: ${operator}`)
  }
}

export function evaluate(ast, record) {
  if (!ast) return true

  if (ast.type === 'cond') {
    return compare(record?.[ast.field], ast.operator, ast.value)
  }

  return ast.type === 'or'
    ? ast.parts.some((part) => evaluate(part, record))
    : ast.parts.every((part) => evaluate(part, record))
}

export function matchesCriteria(criteria, record) {
  return evaluate(parseCriteria(criteria), record)
}
