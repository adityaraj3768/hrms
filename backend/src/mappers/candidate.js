import { CANDIDATE_FIELDS, pick, pickNumber, pickLookupId } from '../domain/fields.js'
import { normalizeSource } from '../domain/sources.js'
import { PIPELINE_STAGES, toStage } from '../domain/stages.js'
import {
  formatDate,
  formatExperience,
  formatTime,
  joinLocation,
  toIso,
  toList,
} from '../domain/format.js'

/**
 * Zoho candidate record → the shape the Candidates table and Candidate Profile
 * screen render.
 *
 * Both the formatted string and the raw ISO value are emitted for dates. The
 * table shows "14 May 2025 / 10:30 AM" while sorting and filtering need
 * something ordered, and deriving one from the other in the browser would put
 * two date formatters in the codebase.
 */
export function mapCandidate(record) {
  if (!record) return null

  const first = pick(record, CANDIDATE_FIELDS.firstName)
  const last = pick(record, CANDIDATE_FIELDS.lastName)
  const name = pick(record, CANDIDATE_FIELDS.fullName) ?? [first, last].filter(Boolean).join(' ')

  const zohoStatus = pick(record, CANDIDATE_FIELDS.status)
  const createdTime = pick(record, CANDIDATE_FIELDS.createdTime)
  const experienceYears = pickNumber(record, CANDIDATE_FIELDS.experience)

  return {
    id: String(record.id),
    /** The human-facing "CAND-1001" style id, when the org uses one. */
    reference: pick(record, CANDIDATE_FIELDS.candidateId) ?? String(record.id),

    name: name || 'Unnamed candidate',
    firstName: first,
    lastName: last,
    email: pick(record, CANDIDATE_FIELDS.email),
    phone: pick(record, CANDIDATE_FIELDS.phone),
    title: pick(record, CANDIDATE_FIELDS.title),
    employer: pick(record, CANDIDATE_FIELDS.employer),

    location: joinLocation(
      pick(record, CANDIDATE_FIELDS.city),
      pick(record, CANDIDATE_FIELDS.country),
    ),
    city: pick(record, CANDIDATE_FIELDS.city),
    state: pick(record, CANDIDATE_FIELDS.state),
    country: pick(record, CANDIDATE_FIELDS.country),

    stage: toStage(zohoStatus),
    /** Preserved so a stage change can be diffed against what Zoho holds. */
    zohoStatus: zohoStatus ?? null,

    source: normalizeSource(pick(record, CANDIDATE_FIELDS.source)),
    rawSource: pick(record, CANDIDATE_FIELDS.source),

    appliedDate: formatDate(createdTime),
    appliedTime: formatTime(createdTime),
    appliedOn: toIso(createdTime),
    updatedAt: toIso(pick(record, CANDIDATE_FIELDS.modifiedTime)),

    experienceYears,
    experience: formatExperience(experienceYears),
    skills: toList(record[CANDIDATE_FIELDS.skills[0]] ?? record.Skills ?? record.Key_Skills),
    qualification: pick(record, CANDIDATE_FIELDS.qualification),
    linkedin: pick(record, CANDIDATE_FIELDS.linkedin),

    expectedSalary: pick(record, CANDIDATE_FIELDS.expectedSalary),
    currentSalary: pick(record, CANDIDATE_FIELDS.currentSalary),

    owner: pick(record, CANDIDATE_FIELDS.owner),
    ownerId: pickLookupId(record, CANDIDATE_FIELDS.owner),

    /**
     * Left null deliberately: Zoho stores candidate photos behind an
     * authenticated URL, so the Avatar falls back to initials rather than
     * rendering a broken image.
     */
    photo: null,
  }
}

/**
 * Builds the six-node rail on the Candidate Profile.
 *
 * Zoho keeps only the *current* status, not a dated history, so stage dates
 * come from the timeline the caller assembled (association records, notes or
 * status-change activity). Anything unknown renders as the muted "–" the design
 * already specifies.
 */
export function buildPipeline(stage, { appliedOn, updatedAt, dates = {} } = {}) {
  const currentIndex = PIPELINE_STAGES.findIndex((step) => step.stage === stage)
  const rejected = stage === 'Rejected'

  return PIPELINE_STAGES.map((step, index) => {
    let state
    if (rejected) {
      // A rejection ends the run: only Applied and Rejected are meaningful.
      state = step.stage === 'Rejected' ? 'current' : index === 0 ? 'done' : 'upcoming'
    } else if (index < currentIndex) {
      state = 'done'
    } else if (index === currentIndex) {
      state = 'current'
    } else {
      state = 'upcoming'
    }

    /**
     * Only two dates are knowable: when the record was created (Applied) and
     * when it last changed (which is what moved it to its current stage).
     * Stages passed through in between have no recorded date, and the design
     * already specifies a muted "–" for that.
     */
    const known = dates[step.stage] ?? (index === 0 ? appliedOn : null) ?? (state === 'current' ? updatedAt : null)

    return {
      stage: step.stage,
      icon: step.icon,
      state,
      date: state === 'upcoming' ? null : formatDate(known),
    }
  })
}

/** One row of the "Applications" tab: a candidate's link to a single job. */
export function mapApplication(job, candidate) {
  return {
    id: job.id,
    jobTitle: job.title,
    reference: job.reference,
    source: candidate?.source ?? 'Other',
    appliedDate: candidate?.appliedDate ?? null,
    appliedTime: candidate?.appliedTime ?? null,
    stage: job.candidateStage ?? candidate?.stage ?? 'Applied',
    status: job.status ?? 'Active',
  }
}
