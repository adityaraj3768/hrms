import { zoho, unwrapWriteResult } from '../zoho/client.js'
import { MODULES, MAX_PER_PAGE } from '../zoho/modules.js'
import { and, anyOf, contains, equals, MAX_CRITERIA, or } from '../zoho/criteria.js'
import { CANDIDATE_FIELDS } from '../domain/fields.js'
import { STAGES, toCandidateStatus, toStage, zohoStatusesForStage, isStage } from '../domain/stages.js'
import { platformBreakdown } from '../domain/sources.js'
import { BadRequestError, NotFoundError } from '../lib/errors.js'
import { mapCandidate, buildPipeline, mapApplication } from '../mappers/candidate.js'
import { mapAssociatedJob } from '../mappers/job.js'
import { mapNote, mapAttachment, pickResume } from '../mappers/note.js'

const CANDIDATES = MODULES.CANDIDATES
const STATUS_FIELD = CANDIDATE_FIELDS.status[0]

/**
 * Builds a search expression within Zoho's ten-condition ceiling.
 *
 * The free-text term is worth three conditions (name + email), which leaves
 * seven for the stage. A stage like "Applied" maps to more Zoho statuses than
 * that, so the list is trimmed — the canonical write value is always first, so
 * the trim drops the least likely aliases rather than the one that matters.
 */
function buildCriteria({ search, stage, source }) {
  const clauses = []
  let budget = MAX_CRITERIA

  if (search) {
    const term = search.trim()
    const textClauses = [
      contains(CANDIDATE_FIELDS.lastName[0], term),
      contains(CANDIDATE_FIELDS.firstName[0], term),
      contains(CANDIDATE_FIELDS.email[0], term),
    ]
    clauses.push(or(textClauses))
    budget -= textClauses.length
  }

  if (source) {
    clauses.push(equals(CANDIDATE_FIELDS.source[0], source))
    budget -= 1
  }

  if (stage) {
    const canonical = toCandidateStatus(stage)
    const statuses = [canonical, ...zohoStatusesForStage(stage).filter((value) => value !== canonical)]
    const clause = anyOf(STATUS_FIELD, statuses.slice(0, Math.max(1, budget)))
    if (clause) clauses.push(clause)
  }

  return and(clauses)
}

function paginate(result, { page, perPage }) {
  const records = result?.data ?? []
  const info = result?.info ?? {}

  return {
    records,
    meta: {
      page,
      perPage,
      count: records.length,
      /**
       * Recruit never reports a grand total, only whether another page exists.
       * Inventing one would make the "Showing 1 to 10 of N" line a lie.
       */
      total: null,
      hasMore: Boolean(info.more_records),
    },
  }
}

/**
 * @param {object} params
 * @param {number} [params.page]
 * @param {number} [params.perPage]
 * @param {string} [params.search]   free text over name and email
 * @param {string} [params.stage]    UI stage, not a Zoho status
 * @param {string} [params.jobId]    restricts to candidates associated with a job
 */
export async function listCandidates({
  page = 1,
  perPage = 20,
  search,
  stage,
  source,
  jobId,
  sortBy = 'Created_Time',
  sortOrder = 'desc',
} = {}) {
  const per_page = Math.min(perPage, MAX_PER_PAGE)

  if (stage && !isStage(stage)) {
    throw new BadRequestError(`Unknown stage "${stage}"`, { allowed: STAGES })
  }

  // A job filter is an association lookup, not a field filter — Candidates hold
  // no job reference, the link lives on the association.
  if (jobId) {
    const result = await zoho.get(`/${MODULES.JOB_OPENINGS}/${jobId}/associate`, {
      page,
      per_page,
      candidate_statuses: stage ? zohoStatusesForStage(stage).join(',') : undefined,
    })

    const { records, meta } = paginate(result, { page, perPage: per_page })
    let candidates = records.map(mapCandidate)

    // `candidate_statuses` filters on Zoho values; re-check against the mapped
    // stage so a custom status that we fold into this stage is not dropped.
    if (stage) candidates = candidates.filter((candidate) => candidate.stage === stage)
    if (search) {
      const needle = search.toLowerCase()
      candidates = candidates.filter((candidate) =>
        [candidate.name, candidate.email, candidate.title]
          .filter(Boolean)
          .some((field) => field.toLowerCase().includes(needle)),
      )
    }

    return { data: candidates, meta: { ...meta, count: candidates.length } }
  }

  const criteria = buildCriteria({ search, stage, source })

  const result = criteria
    ? await zoho.get(`/${CANDIDATES}/search`, { criteria, page, per_page })
    : await zoho.get(`/${CANDIDATES}`, { page, per_page, sort_by: sortBy, sort_order: sortOrder })

  const { records, meta } = paginate(result, { page, perPage: per_page })
  return { data: records.map(mapCandidate), meta }
}

export async function getCandidateRecord(id) {
  const result = await zoho.get(`/${CANDIDATES}/${id}`)
  const record = result?.data?.[0]

  if (!record) throw new NotFoundError(`Candidate ${id} was not found in Zoho Recruit`)
  return record
}

export async function getCandidate(id) {
  return mapCandidate(await getCandidateRecord(id))
}

/** Job openings this candidate is associated with. */
export async function getCandidateJobs(id, { page = 1, perPage = MAX_PER_PAGE } = {}) {
  const result = await zoho.get(`/${CANDIDATES}/${id}/associate`, { page, per_page: perPage })
  const records = result?.data ?? []

  return {
    data: records.map(mapAssociatedJob).filter(Boolean),
    meta: { page, perPage, count: records.length, hasMore: Boolean(result?.info?.more_records) },
  }
}

export async function getCandidateNotes(id, { page = 1, perPage = 50 } = {}) {
  const result = await zoho.get(`/${CANDIDATES}/${id}/${MODULES.NOTES}`, {
    page,
    per_page: perPage,
  })
  return (result?.data ?? []).map(mapNote).filter(Boolean)
}

export async function getCandidateAttachments(id) {
  const result = await zoho.get(`/${CANDIDATES}/${id}/${MODULES.ATTACHMENTS}`)
  return (result?.data ?? [])
    .map((record) => mapAttachment(record, { module: 'candidates', parentId: id }))
    .filter(Boolean)
}

/**
 * Everything the Candidate Profile screen needs, in one round trip from the
 * browser's point of view.
 *
 * The four Zoho calls run in parallel and the three secondary ones are allowed
 * to fail: a candidate with no notes, no attachments or no job association is
 * ordinary, and an org that withheld the Attachments scope should still get a
 * profile rather than a 502.
 */
export async function getCandidateProfile(id) {
  const [record, jobs, notes, attachments] = await Promise.all([
    getCandidateRecord(id),
    getCandidateJobs(id).catch(() => ({ data: [] })),
    getCandidateNotes(id).catch(() => []),
    getCandidateAttachments(id).catch(() => []),
  ])

  const candidate = mapCandidate(record)

  // The association carries the candidate's status *for that job*; fall back to
  // the record-level status only when the association did not report one.
  const applications = jobs.data.map((job) =>
    mapApplication(
      {
        ...job,
        candidateStage: job.candidateStatus ? toStage(job.candidateStatus) : candidate.stage,
      },
      candidate,
    ),
  )

  const resume = pickResume(attachments)

  return {
    ...candidate,
    status: candidate.stage,
    totalApplications: applications.length,
    applications,
    notes,
    attachments,
    resume: resume ? { name: resume.name, updatedOn: resume.updatedOn, url: resume.downloadUrl } : null,
    pipeline: buildPipeline(candidate.stage, {
      appliedOn: candidate.appliedOn,
      updatedAt: candidate.updatedAt,
    }),
    /**
     * Zoho records one Source per candidate, not one per application, so every
     * application a candidate has shares their source. The donut therefore
     * reports where this person came from, weighted by how many jobs they are in.
     */
    platforms: platformBreakdown(applications, () => candidate.source),
  }
}

export async function createCandidate(payload) {
  const record = toZohoCandidate(payload)

  if (!record.Last_Name) {
    throw new BadRequestError('Last_Name is mandatory on a Zoho Recruit candidate')
  }

  const response = await zoho.post(`/${CANDIDATES}`, {
    data: [record],
    trigger: ['workflow'],
  })

  const [details] = unwrapWriteResult(response, { action: 'candidate create' })
  return getCandidate(details.id)
}

export async function updateCandidate(id, payload) {
  const record = toZohoCandidate(payload)
  const response = await zoho.put(`/${CANDIDATES}/${id}`, {
    data: [record],
    trigger: ['workflow'],
  })

  unwrapWriteResult(response, { action: 'candidate update' })
  return getCandidate(id)
}

export async function deleteCandidate(id) {
  const response = await zoho.delete(`/${CANDIDATES}/${id}`)
  unwrapWriteResult(response, { action: 'candidate delete' })
  return { id, deleted: true }
}

/**
 * Change Status.
 * https://www.zoho.com/recruit/developer-guide/apiv2/change-status.html
 *
 * `jobIds` matters: with it the status moves for that specific application,
 * without it the candidate's overall status moves.
 */
export async function changeCandidateStage({ candidateIds, stage, jobIds, comments }) {
  if (!isStage(stage)) throw new BadRequestError(`Unknown stage "${stage}"`)

  const response = await zoho.put(`/${CANDIDATES}/status`, {
    data: [
      {
        ids: candidateIds.map(String),
        ...(jobIds?.length ? { jobids: jobIds.map(String) } : {}),
        [STATUS_FIELD]: toCandidateStatus(stage),
        comments: comments ?? `Moved to ${stage}`,
      },
    ],
  })

  unwrapWriteResult(response, { action: 'status change' })
  return { candidateIds, stage, zohoStatus: toCandidateStatus(stage) }
}

/**
 * Associate Candidate.
 * https://www.zoho.com/recruit/developer-guide/apiv2/associate-candidate.html
 */
export async function associateCandidates({ candidateIds, jobIds, comments }) {
  const response = await zoho.put(`/${CANDIDATES}/actions/associate`, {
    data: [
      {
        jobids: jobIds.map(String),
        ids: candidateIds.map(String),
        ...(comments ? { comments } : {}),
      },
    ],
  })

  unwrapWriteResult(response, { action: 'association' })
  return { candidateIds, jobIds }
}

export async function addCandidateNote(id, { title, content }) {
  const response = await zoho.post(`/${MODULES.NOTES}`, {
    data: [
      {
        Note_Title: title,
        Note_Content: content,
        Parent_Id: String(id),
        se_module: CANDIDATES,
      },
    ],
  })

  unwrapWriteResult(response, { action: 'note create' })
  return getCandidateNotes(id)
}

/** UI payload → Zoho field API names. Unknown keys are dropped, not forwarded. */
function toZohoCandidate(payload = {}) {
  const record = {}
  const set = (field, value) => {
    if (value !== undefined && value !== null && value !== '') record[field] = value
  }

  // Zoho splits names into two mandatory-ish halves; the UI collects one string.
  // A single-word name lands entirely in Last_Name, which is the mandatory one.
  const parts = String(payload.name ?? '')
    .trim()
    .split(/\s+/)
    .filter(Boolean)

  set('First_Name', payload.firstName ?? (parts.length > 1 ? parts[0] : undefined))
  set(
    'Last_Name',
    payload.lastName ?? (parts.length > 1 ? parts.slice(1).join(' ') : parts[0]),
  )
  set('Email', payload.email)
  set('Phone', payload.phone)
  set('Current_Job_Title', payload.title)
  set('Current_Employer', payload.employer)
  set('City', payload.city)
  set('State', payload.state)
  set('Country', payload.country)
  set('Source', payload.source)
  set('Experience_in_Years', payload.experienceYears)
  set('Highest_Qualification_Held', payload.qualification)
  set('Expected_Salary', payload.expectedSalary)

  if (Array.isArray(payload.skills) && payload.skills.length) {
    record.Skill_Set = payload.skills.join(', ')
  }

  if (payload.stage) record[STATUS_FIELD] = toCandidateStatus(payload.stage)
  else if (payload.zohoStatus) record[STATUS_FIELD] = payload.zohoStatus

  return record
}
