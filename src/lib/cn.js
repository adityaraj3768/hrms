/**
 * Minimal class-name joiner. Accepts strings, arrays, and condition maps.
 *
 *   cn('a', cond && 'b', { c: isC }, ['d', 'e'])
 */
export function cn(...parts) {
  const out = []

  for (const part of parts) {
    if (!part) continue

    if (typeof part === 'string') {
      out.push(part)
    } else if (Array.isArray(part)) {
      const nested = cn(...part)
      if (nested) out.push(nested)
    } else if (typeof part === 'object') {
      for (const [key, value] of Object.entries(part)) {
        if (value) out.push(key)
      }
    }
  }

  return out.join(' ')
}
