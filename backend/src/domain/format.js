/**
 * Presentation-shaped formatting, applied server-side.
 *
 * The Stitch screens render dates as "14 May 2025" and times as "10:30 AM".
 * Doing that here rather than in the browser keeps every surface (table, header,
 * export) consistent and keeps `Intl` locale drift out of the UI.
 */

const DATE_FORMAT = new Intl.DateTimeFormat('en-GB', {
  day: '2-digit',
  month: 'short',
  year: 'numeric',
  timeZone: 'UTC',
})

const TIME_FORMAT = new Intl.DateTimeFormat('en-US', {
  hour: '2-digit',
  minute: '2-digit',
  hour12: true,
  timeZone: 'UTC',
})

export function toDate(value) {
  if (!value) return null
  const date = value instanceof Date ? value : new Date(value)
  return Number.isNaN(date.getTime()) ? null : date
}

/** "14 May 2025" */
export function formatDate(value) {
  const date = toDate(value)
  return date ? DATE_FORMAT.format(date) : null
}

/** "10:30 AM" */
export function formatTime(value) {
  const date = toDate(value)
  if (!date) return null
  // Zoho date-only fields (Date_Opened, Target_Date) have no meaningful time.
  if (typeof value === 'string' && !value.includes('T')) return null
  return TIME_FORMAT.format(date)
}

/** ISO-8601, or null — the machine-readable twin of every formatted date. */
export function toIso(value) {
  return toDate(value)?.toISOString() ?? null
}

/** "2025-05-14" — the bucket key used by the applications-trend series. */
export function toDayKey(value) {
  return toIso(value)?.slice(0, 10) ?? null
}

export function formatNumber(value) {
  const number = Number(value)
  return Number.isFinite(number) ? number.toLocaleString('en-US') : '0'
}

/** One decimal place, matching the Job Detail conversion tiles. */
export function percent(part, total, precision = 1) {
  if (!total) return '0%'
  return `${((part / total) * 100).toFixed(precision)}%`
}

/**
 * "Noida, India" from whichever of the address parts Zoho actually filled in.
 * Empty segments are dropped so a city-only record never renders "Noida, ".
 */
export function joinLocation(...parts) {
  const cleaned = parts
    .map((part) => (typeof part === 'string' ? part.trim() : ''))
    .filter(Boolean)
  return cleaned.length ? [...new Set(cleaned)].join(', ') : null
}

/** "3.4 Years Exp." — the Candidate Profile meta line. */
export function formatExperience(years) {
  const number = Number(years)
  if (!Number.isFinite(number) || number <= 0) return null
  const rounded = Number.isInteger(number) ? number : Number(number.toFixed(1))
  return `${rounded} ${rounded === 1 ? 'Year' : 'Years'} Exp.`
}

/** Zoho stores multi-selects as arrays, comma strings or semicolon strings. */
export function toList(value) {
  if (Array.isArray(value)) {
    return value.map((entry) => String(entry?.name ?? entry ?? '').trim()).filter(Boolean)
  }
  if (typeof value === 'string') {
    return value
      .split(/[;,]/)
      .map((entry) => entry.trim())
      .filter(Boolean)
  }
  return []
}
