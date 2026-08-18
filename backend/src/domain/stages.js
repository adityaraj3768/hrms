import { config } from '../config/index.js'

/**
 * Vocabulary translation between Zoho picklists and the UI.
 *
 * `Candidate_Status` is an editable picklist: every Zoho org customises it, and
 * the Kinetic Talent screens only know six stages. Mapping in one place means a
 * renamed picklist value is a one-line .env change (ZOHO_STAGE_MAP) rather than
 * a hunt through components.
 *
 * Matching is case- and punctuation-insensitive, because "In-Process",
 * "In Process" and "in process" are the same stage to a recruiter.
 */

export const STAGES = ['Applied', 'Shortlisted', 'Interview', 'Offered', 'Hired', 'Rejected']

/** The six-step rail on the Candidate Profile, in order. */
export const PIPELINE_STAGES = [
  { stage: 'Applied', icon: 'check' },
  { stage: 'Shortlisted', icon: 'star' },
  { stage: 'Interview', icon: 'calendar_month' },
  { stage: 'Offered', icon: 'description' },
  { stage: 'Hired', icon: 'person_check' },
  { stage: 'Rejected', icon: 'cancel' },
]

const DEFAULT_STAGE_MAP = {
  // Applied — everything that means "in the pile, untouched"
  new: 'Applied',
  applied: 'Applied',
  associated: 'Applied',
  contacted: 'Applied',
  'waiting for evaluation': 'Applied',
  'to be reviewed': 'Applied',
  'submitted to employer': 'Applied',
  inreview: 'Applied',

  // Shortlisted
  qualified: 'Shortlisted',
  shortlisted: 'Shortlisted',
  screening: 'Shortlisted',
  screened: 'Shortlisted',
  'phone screen': 'Shortlisted',

  // Interview
  interview: 'Interview',
  interviewed: 'Interview',
  'interview scheduled': 'Interview',
  'interview to be scheduled': 'Interview',
  'in process': 'Interview',
  'in progress': 'Interview',
  assessment: 'Interview',

  // Offered
  offered: 'Offered',
  'offer made': 'Offered',
  'offer extended': 'Offered',
  'offer accepted': 'Offered',
  negotiation: 'Offered',

  // Hired
  hired: 'Hired',
  joined: 'Hired',
  placed: 'Hired',
  onboarded: 'Hired',

  // Rejected — including the ways a candidate exits by their own choice
  rejected: 'Rejected',
  unqualified: 'Rejected',
  'junk candidate': 'Rejected',
  'not interested': 'Rejected',
  'no show': 'Rejected',
  'offer declined': 'Rejected',
  'candidate withdrawn': 'Rejected',
  withdrawn: 'Rejected',
  'rejected internal': 'Rejected',
  'rejected external': 'Rejected',
  'on hold': 'Rejected',
}

/**
 * Stage → the Zoho picklist value written back on a stage change.
 * These are Zoho's out-of-the-box `Candidate_Status` options; override with
 * ZOHO_STAGE_WRITE_MAP when the org renamed them.
 */
const DEFAULT_STAGE_WRITE_MAP = {
  Applied: 'New',
  Shortlisted: 'Qualified',
  Interview: 'Interview Scheduled',
  Offered: 'Offer Made',
  Hired: 'Hired',
  Rejected: 'Rejected',
}

/**
 * Stage → every Zoho picklist value that belongs to it, **in Zoho's own
 * casing**.
 *
 * This exists separately from DEFAULT_STAGE_MAP because that map's keys are
 * normalised for lookup (lower-cased, punctuation flattened). Those normalised
 * keys are fine for reading a status, but sending `interview scheduled` back to
 * Zoho in a search criteria or a `candidate_statuses` filter is asking it to
 * match a picklist value that does not exist.
 */
const STAGE_ZOHO_VALUES = {
  Applied: ['New', 'Applied', 'Associated', 'Contacted', 'Waiting for Evaluation', 'Submitted-to-Employer'],
  Shortlisted: ['Qualified', 'Shortlisted', 'Screening', 'Screened'],
  Interview: ['Interview Scheduled', 'Interviewed', 'Interview', 'In-Process', 'Assessment'],
  Offered: ['Offer Made', 'Offered', 'Offer Accepted', 'Negotiation'],
  Hired: ['Hired', 'Joined', 'Placed'],
  Rejected: [
    'Rejected',
    'Junk Candidate',
    'Unqualified',
    'Not Interested',
    'Offer Declined',
    'Candidate Withdrawn',
    'No Show',
  ],
}

const DEFAULT_JOB_STATUS_MAP = {
  'in-progress': 'Active',
  'in progress': 'Active',
  active: 'Active',
  open: 'Active',
  sourcing: 'Active',
  submitted: 'Active',

  draft: 'Draft',
  new: 'Draft',
  'waiting for approval': 'Draft',
  'pending approval': 'Draft',

  'on-hold': 'On Hold',
  'on hold': 'On Hold',
  hold: 'On Hold',
  paused: 'On Hold',

  closed: 'Closed',
  filled: 'Closed',
  cancelled: 'Closed',
  canceled: 'Closed',
  inactive: 'Closed',
}

const DEFAULT_JOB_STATUS_WRITE_MAP = {
  Active: 'In-progress',
  Draft: 'Waiting for approval',
  'On Hold': 'On-Hold',
  Closed: 'Closed',
}

/** "Interview to be Scheduled" and "interview_to_be_scheduled" collapse to one key. */
function key(value) {
  return String(value ?? '')
    .toLowerCase()
    .replace(/[_\-/]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

function buildMap(defaults, overrides) {
  const map = { ...defaults }
  for (const [from, to] of Object.entries(overrides ?? {})) map[key(from)] = to
  return map
}

const stageMap = buildMap(DEFAULT_STAGE_MAP, config.overrides.stageMap)
const jobStatusMap = buildMap(DEFAULT_JOB_STATUS_MAP, config.overrides.jobStatusMap)
const stageWriteMap = { ...DEFAULT_STAGE_WRITE_MAP, ...config.overrides.stageWriteMap }

/**
 * Zoho `Candidate_Status` → UI stage.
 * Unknown values fall back to Applied rather than being dropped: a candidate in
 * a custom status must still appear in the pipeline, just at its entry point.
 */
export function toStage(candidateStatus) {
  return stageMap[key(candidateStatus)] ?? 'Applied'
}

/** UI stage → Zoho `Candidate_Status` for writes. */
export function toCandidateStatus(stage) {
  return stageWriteMap[stage] ?? stage
}

/**
 * Every Zoho status belonging to a stage, for building a search criteria like
 * `((Candidate_Status:equals:Qualified)or(Candidate_Status:equals:Screening))`
 * or a `candidate_statuses` filter.
 *
 * The canonical write value comes first, because callers trim this list to fit
 * Zoho's ten-condition ceiling and the value the app itself writes must survive
 * that trim. Values configured through ZOHO_STAGE_MAP are appended with the
 * casing the operator wrote them in.
 */
export function zohoStatusesForStage(stage) {
  const canonical = toCandidateStatus(stage)

  const configured = Object.entries(config.overrides.stageMap ?? {})
    .filter(([, mapped]) => mapped === stage)
    .map(([source]) => source)

  const seen = new Set()

  return [canonical, ...(STAGE_ZOHO_VALUES[stage] ?? []), ...configured].filter((value) => {
    const normalized = key(value)
    if (seen.has(normalized)) return false
    seen.add(normalized)
    return true
  })
}

export function toJobStatus(zohoStatus) {
  return jobStatusMap[key(zohoStatus)] ?? 'Draft'
}

export function toZohoJobStatus(status) {
  return DEFAULT_JOB_STATUS_WRITE_MAP[status] ?? status
}

export function isStage(value) {
  return STAGES.includes(value)
}
