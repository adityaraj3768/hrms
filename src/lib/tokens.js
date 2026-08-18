/**
 * Semantic mappings that sit on top of the CSS design tokens in index.css.
 *
 * These live outside the components that consume them so a status colour or a
 * chart series colour has exactly one definition in the codebase.
 */

/**
 * Candidate stage / job state → Badge tone.
 * Adding a status anywhere in the app means adding it here.
 */
export const STATUS_TONES = {
  // Candidate pipeline stages
  Applied: 'primary',
  Shortlisted: 'success',
  Interview: 'accent',
  Offered: 'success',
  Hired: 'success',
  Rejected: 'danger',
  // Job states
  Active: 'success',
  Draft: 'warning',
  Closed: 'danger',
  'On Hold': 'warning',
}

/**
 * Sourcing platform → chart series colour, matching the legend swatches drawn
 * on the Dashboard, Job Detail and Candidate Profile screens.
 */
export const SERIES_COLORS = {
  LinkedIn: 'var(--color-primary-container)',
  Naukri: 'var(--color-secondary-fixed-dim)',
  Indeed: 'var(--color-tertiary-fixed-dim)',
  'Company Website': 'var(--color-primary-fixed-dim)',
  Website: 'var(--color-primary-fixed-dim)',
}

/** Fallback for an unmapped series. */
export const SERIES_FALLBACK = 'var(--color-outline-variant)'
