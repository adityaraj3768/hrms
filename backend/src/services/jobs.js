import { zoho, unwrapWriteResult, fetchAllPages } from '../zoho/client.js'
import { MODULES, MAX_PER_PAGE } from '../zoho/modules.js'
import { and, anyOf, contains, or } from '../zoho/criteria.js'
import { JOB_FIELDS } from '../domain/fields.js'
import { toZohoJobStatus } from '../domain/stages.js'
import { platformBreakdown } from '../domain/sources.js'
import { percent } from '../domain/format.js'
import { config } from '../config/index.js'
import { BadRequestError, NotFoundError } from '../lib/errors.js'
import { mapJob } from '../mappers/job.js'
import { mapCandidate } from '../mappers/candidate.js'
import { mapNote } from '../mappers/note.js'

const JOBS = MODULES.JOB_OPENINGS
const STATUS_FIELD = JOB_FIELDS.status[0]

export const JOB_STATUSES = ['Active', 'Draft', 'Closed', 'On Hold']

function buildCriteria({ search, status }) {
  const clauses = []

  if (search) {
    clauses.push(
      or([
        contains(JOB_FIELDS.title[0], search),
        contains(JOB_FIELDS.department[0], search),
        contains(JOB_FIELDS.city[0], search),
      ]),
    )
  }

  if (status) {
    // One UI status can cover several Zoho values ("Filled" and "Cancelled" are
    // both Closed), so match on every value that folds into it.
    const zohoValues = [toZohoJobStatus(status), ...ZOHO_ALIASES[status]]
    clauses.push(anyOf(STATUS_FIELD, zohoValues))
  }

  return and(clauses)
}

/** Extra Zoho picklist values that fold into each UI status. */
const ZOHO_ALIASES = {
  Active: ['In-progress', 'Active', 'Open', 'Submitted'],
  Draft: ['Waiting for approval', 'Draft', 'New'],
  Closed: ['Closed', 'Filled', 'Cancelled', 'Inactive'],
  'On Hold': ['On-Hold', 'On Hold', 'Hold', 'Paused'],
}

export async function listJobs({ page = 1, perPage = 20, search, status } = {}) {
  if (status && !JOB_STATUSES.includes(status)) {
    throw new BadRequestError(`Unknown job status "${status}"`, { allowed: JOB_STATUSES })
  }

  const per_page = Math.min(perPage, MAX_PER_PAGE)
  const criteria = buildCriteria({ search, status })

  const result = criteria
    ? await zoho.get(`/${JOBS}/search`, { criteria, page, per_page })
    : await zoho.get(`/${JOBS}`, {
        page,
        per_page,
        sort_by: 'Created_Time',
        sort_order: 'desc',
      })

  const records = result?.data ?? []

  return {
    data: records.map(mapJob),
    meta: {
      page,
      perPage: per_page,
      count: records.length,
      total: null,
      hasMore: Boolean(result?.info?.more_records),
    },
  }
}

export async function getJobRecord(id) {
  const result = await zoho.get(`/${JOBS}/${id}`)
  const record = result?.data?.[0]

  if (!record) throw new NotFoundError(`Job opening ${id} was not found in Zoho Recruit`)
  return record
}

export async function getJob(id) {
  return mapJob(await getJobRecord(id))
}

/**
 * Candidates associated with a job.
 * https://www.zoho.com/recruit/developer-guide/apiv2/get-associated-records.html
 */
export async function getJobCandidates(id, { page = 1, perPage = 20, stageStatuses } = {}) {
  const result = await zoho.get(`/${JOBS}/${id}/associate`, {
    page,
    per_page: Math.min(perPage, MAX_PER_PAGE),
    candidate_statuses: stageStatuses?.length ? stageStatuses.join(',') : undefined,
  })

  const records = result?.data ?? []

  return {
    data: records.map(mapCandidate),
    meta: {
      page,
      perPage,
      count: records.length,
      hasMore: Boolean(result?.info?.more_records),
    },
  }
}

export async function getJobNotes(id, { perPage = 50 } = {}) {
  const result = await zoho.get(`/${JOBS}/${id}/${MODULES.NOTES}`, { per_page: perPage })
  return (result?.data ?? []).map(mapNote).filter(Boolean)
}

/**
 * The Job Detail screen in one payload.
 *
 * Recruit APIv2 has no aggregation endpoint, so the funnel, the platform donut
 * and the source table are all counted from the association list. That list is
 * paged (200 at a time) and bounded by ANALYTICS_MAX_RECORDS, so a job with
 * thousands of applicants reports on a capped sample rather than issuing an
 * unbounded number of calls — `truncated` says so explicitly.
 */
export async function getJobOverview(id) {
  const [record, associated] = await Promise.all([
    getJobRecord(id),
    fetchAllPages(`/${JOBS}/${id}/associate`, {
      maxRecords: config.analytics.maxRecords,
      perPage: MAX_PER_PAGE,
    }).catch(() => ({ records: [], truncated: false })),
  ])

  const job = mapJob(record)
  const candidates = associated.records.map(mapCandidate)
  const total = candidates.length

  const counts = countByStage(candidates)
  // Everyone in the pipeline applied at some point, whatever stage they reached.
  const applied = total
  const shortlisted = counts.Shortlisted + counts.Interview + counts.Offered + counts.Hired
  const interview = counts.Interview + counts.Offered + counts.Hired
  const rejected = counts.Rejected

  const platforms = platformBreakdown(candidates)

  return {
    ...job,
    // Zoho's own counter can lag the association list; the counted value wins.
    applications: total || job.applications,
    truncated: associated.truncated,

    stats: [
      {
        id: 'applications',
        label: 'Total Applications',
        value: String(applied),
        icon: 'group',
        tone: 'accent',
      },
      {
        id: 'shortlisted',
        label: 'Shortlisted',
        value: String(shortlisted),
        icon: 'person_check',
        tone: 'success',
      },
      {
        id: 'interview',
        label: 'Interview',
        value: String(interview),
        icon: 'calendar_month',
        tone: 'warning',
      },
      {
        id: 'rejected',
        label: 'Rejected',
        value: String(rejected),
        icon: 'block',
        tone: 'danger',
      },
      {
        id: 'conversion',
        label: 'Conversion Rate',
        value: percent(shortlisted, applied),
        icon: 'trending_up',
        tone: 'accent',
        caption: 'of total applications',
      },
    ],

    platforms,

    pipeline: [
      { stage: 'Applied', count: applied, share: applied ? '100%' : '0%', tone: 'primary' },
      {
        stage: 'Shortlisted',
        count: shortlisted,
        share: percent(shortlisted, applied),
        tone: 'success',
      },
      { stage: 'Interview', count: interview, share: percent(interview, applied), tone: 'warning' },
      { stage: 'Rejected', count: rejected, share: percent(rejected, applied), tone: 'danger' },
    ],

    pipelineNote: `${percent(shortlisted, applied)} of candidates moved to the next stage from Applied.`,

    recentApplications: [...candidates]
      .sort((a, b) => (b.appliedOn ?? '').localeCompare(a.appliedOn ?? ''))
      .slice(0, 5)
      .map((candidate) => ({
        id: candidate.id,
        name: candidate.name,
        email: candidate.email,
        platform: candidate.source,
        appliedOn: candidate.appliedDate,
        stage: candidate.stage,
      })),

    topSources: platforms
      .filter((platform) => platform.value > 0 || platform.label !== 'Other')
      .map((platform) => {
        const inPlatform = candidates.filter((candidate) => candidate.source === platform.label)
        const short = inPlatform.filter((candidate) =>
          ['Shortlisted', 'Interview', 'Offered', 'Hired'].includes(candidate.stage),
        ).length

        return {
          platform: platform.label,
          applications: platform.value,
          shortlisted: short,
          conversion: percent(short, applied),
        }
      }),
  }
}

function countByStage(candidates) {
  const counts = { Applied: 0, Shortlisted: 0, Interview: 0, Offered: 0, Hired: 0, Rejected: 0 }
  for (const candidate of candidates) {
    counts[candidate.stage] = (counts[candidate.stage] ?? 0) + 1
  }
  return counts
}

export async function createJob(payload) {
  const record = toZohoJob(payload)

  if (!record.Posting_Title) {
    throw new BadRequestError('A job opening needs a Posting_Title')
  }

  const response = await zoho.post(`/${JOBS}`, { data: [record], trigger: ['workflow'] })
  const [details] = unwrapWriteResult(response, { action: 'job create' })
  return getJob(details.id)
}

export async function updateJob(id, payload) {
  const response = await zoho.put(`/${JOBS}/${id}`, {
    data: [toZohoJob(payload)],
    trigger: ['workflow'],
  })

  unwrapWriteResult(response, { action: 'job update' })
  return getJob(id)
}

export async function deleteJob(id) {
  const response = await zoho.delete(`/${JOBS}/${id}`)
  unwrapWriteResult(response, { action: 'job delete' })
  return { id, deleted: true }
}

function toZohoJob(payload = {}) {
  const record = {}
  const set = (field, value) => {
    if (value !== undefined && value !== null && value !== '') record[field] = value
  }

  set('Posting_Title', payload.title)
  set('Department_Name', payload.department)
  set('Client_Name', payload.client)
  set('City', payload.city)
  set('State', payload.state)
  set('Country', payload.country)
  set('Job_Type', payload.type)
  set('Work_Experience', payload.experience)
  set('Salary', payload.salary)
  set('Number_of_Positions', payload.positions)
  set('Job_Description', payload.description)
  set('Required_Skills', payload.requirements)
  set('Target_Date', payload.targetDate)
  set('Remote_Job', payload.remote)

  if (payload.status) record[STATUS_FIELD] = toZohoJobStatus(payload.status)
  else if (payload.zohoStatus) record[STATUS_FIELD] = payload.zohoStatus

  return record
}
