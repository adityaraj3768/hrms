/**
 * Sourcing platform normalisation.
 *
 * The "Applications by Platform" donut appears on three screens and its legend
 * swatches are keyed by label (LinkedIn indigo, Naukri green, Indeed amber,
 * Company Website lavender). Zoho's `Source` picklist is free-form, so
 * "Linkedin", "LINKEDIN" and "LinkedIn Recruiter" must all land on one slice —
 * otherwise the donut grows a new grey wedge per spelling.
 */

/** The four series the design defines, in the order the legend lists them. */
export const PLATFORMS = ['LinkedIn', 'Naukri', 'Indeed', 'Company Website']

const PATTERNS = [
  [/linked\s*-?in/i, 'LinkedIn'],
  [/naukri/i, 'Naukri'],
  [/indeed/i, 'Indeed'],
  [/(company\s*(web)?site|career\s*(site|page|website)|careers?\b|direct\s*appl|own\s*website)/i, 'Company Website'],
]

export function normalizeSource(value) {
  const source = String(value ?? '').trim()
  if (!source) return 'Other'

  for (const [pattern, label] of PATTERNS) {
    if (pattern.test(source)) return label
  }

  return source
}

/**
 * Counts records per platform, always emitting the four designed series (at 0
 * when unused) so the donut and legend keep a stable shape, then appending any
 * additional sources the org actually uses, largest first.
 */
export function platformBreakdown(records, getSource = (record) => record.source) {
  const counts = new Map(PLATFORMS.map((label) => [label, 0]))

  for (const record of records) {
    const label = normalizeSource(getSource(record))
    counts.set(label, (counts.get(label) ?? 0) + 1)
  }

  const designed = PLATFORMS.map((label) => ({ label, value: counts.get(label) ?? 0 }))
  const extra = [...counts.entries()]
    .filter(([label]) => !PLATFORMS.includes(label))
    .map(([label, value]) => ({ label, value }))
    .filter((entry) => entry.value > 0)
    .sort((a, b) => b.value - a.value)

  return [...designed, ...extra]
}
