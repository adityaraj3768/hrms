/**
 * Static UI configuration.
 *
 * This file used to hold the records extracted from the Stitch screens, with a
 * note that swapping in a real API would mean replacing this file only. That
 * has now happened: candidates, jobs, metrics and charts all come from the
 * backend (`src/lib/api.js`), which serves Zoho Recruit data.
 *
 * What remains is the part of the screens that is design, not data — period
 * selectors, tab definitions, action lists and the labels the design specifies.
 */

/* --------------------------------------------------------------------------
   Shared controls
   ----------------------------------------------------------------------- */

/** Period selector on the Dashboard and Job Detail panels → API `days`. */
export const PERIODS = [
  { label: 'Last 30 days', days: 30 },
  { label: 'Last 7 days', days: 7 },
  { label: 'Last 90 days', days: 90 },
]

export const PERIOD_LABELS = PERIODS.map((period) => period.label)

export const daysForPeriod = (label) =>
  PERIODS.find((period) => period.label === label)?.days ?? 30

/* --------------------------------------------------------------------------
   Candidates
   ----------------------------------------------------------------------- */

/** First entry means "no filter"; the rest are the canonical pipeline stages. */
export const ALL_STAGES = 'All Stages'
export const STAGE_FILTER_OPTIONS = [
  ALL_STAGES,
  'Applied',
  'Shortlisted',
  'Interview',
  'Offered',
  'Hired',
  'Rejected',
]

export const ALL_JOBS = 'All Jobs'

/* --------------------------------------------------------------------------
   Jobs
   ----------------------------------------------------------------------- */

/** Tab id → the status the API filters on. `all` deliberately has none. */
export const JOB_TAB_STATUS = {
  all: undefined,
  active: 'Active',
  draft: 'Draft',
  closed: 'Closed',
  hold: 'On Hold',
}

/** Shape used until the live counts arrive, so the tab row does not jump. */
export const JOB_TABS_FALLBACK = [
  { id: 'all', label: 'All Jobs' },
  { id: 'active', label: 'Active' },
  { id: 'draft', label: 'Draft' },
  { id: 'closed', label: 'Closed' },
  { id: 'hold', label: 'On Hold' },
]

/* --------------------------------------------------------------------------
   Candidate Profile
   ----------------------------------------------------------------------- */

/** Quick actions in the left rail. `stage` is the move each one performs. */
export const CANDIDATE_QUICK_ACTIONS = [
  { id: 'interview', label: 'Move to Interview', icon: 'event', stage: 'Interview' },
  { id: 'offered', label: 'Move to Offered', icon: 'description', stage: 'Offered' },
  { id: 'rejected', label: 'Move to Rejected', icon: 'cancel', stage: 'Rejected' },
]

export const CANDIDATE_PROFILE_TABS = [
  { id: 'applications', label: 'Applications' },
  { id: 'profile', label: 'Profile' },
  { id: 'notes', label: 'Notes' },
  { id: 'messages', label: 'Messages' },
  { id: 'activity', label: 'Activity Log' },
]

/* --------------------------------------------------------------------------
   Job Detail
   ----------------------------------------------------------------------- */

export const JOB_DETAIL_TABS = [
  { id: 'overview', label: 'Overview' },
  { id: 'candidates', label: 'Candidates' },
  { id: 'statistics', label: 'Statistics' },
  { id: 'details', label: 'Job Details' },
  { id: 'activity', label: 'Activity' },
  { id: 'settings', label: 'Settings' },
]

/* --------------------------------------------------------------------------
   Chrome
   ----------------------------------------------------------------------- */

/**
 * The signed-in user shown in the header and the Dashboard greeting.
 *
 * Zoho Recruit's users API describes the *org's* users, not whoever is looking
 * at this browser — the backend authenticates as a single service account, so
 * there is no per-viewer identity to read. This stays a constant until the app
 * grows real sign-in.
 */
export const CURRENT_USER = {
  name: 'Admin HR',
  email: 'admin@company.com',
  role: 'Super Admin',
  avatar: null,
}
