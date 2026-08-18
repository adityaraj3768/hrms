import { JOB_FIELDS, pick, pickNumber, pickLookupId } from '../domain/fields.js'
import { toJobStatus } from '../domain/stages.js'
import { formatDate, joinLocation, toIso } from '../domain/format.js'

/**
 * Zoho job opening → the shape the Jobs table and Job Detail header render.
 *
 * `applications` prefers Zoho's own `No_of_Candidates_Associated` because it is
 * maintained by Recruit and costs nothing; callers that need an exact figure
 * (Job Detail) recount from the association list and overwrite it.
 */
export function mapJob(record) {
  if (!record) return null

  const zohoStatus = pick(record, JOB_FIELDS.status)
  const dateOpened = pick(record, JOB_FIELDS.dateOpened)
  const createdTime = pick(record, JOB_FIELDS.createdTime)

  return {
    id: String(record.id),
    reference: pick(record, JOB_FIELDS.reqId) ?? String(record.id),

    title: pick(record, JOB_FIELDS.title) ?? 'Untitled job',
    department: pick(record, JOB_FIELDS.department),
    client: pick(record, JOB_FIELDS.client),

    location: joinLocation(pick(record, JOB_FIELDS.city), pick(record, JOB_FIELDS.country)),
    city: pick(record, JOB_FIELDS.city),
    state: pick(record, JOB_FIELDS.state),
    country: pick(record, JOB_FIELDS.country),
    remote: Boolean(record[JOB_FIELDS.remote[0]] ?? record.Remote_Job),

    type: pick(record, JOB_FIELDS.type) ?? 'Full Time',
    status: toJobStatus(zohoStatus),
    zohoStatus: zohoStatus ?? null,

    experience: pick(record, JOB_FIELDS.experience),
    salary: pick(record, JOB_FIELDS.salary),
    positions: pickNumber(record, JOB_FIELDS.positions, 1),

    applications: pickNumber(record, JOB_FIELDS.associated, 0),
    hired: pickNumber(record, JOB_FIELDS.hired, 0),

    description: pick(record, JOB_FIELDS.description),
    requirements: pick(record, JOB_FIELDS.requirements),

    recruiter: pick(record, JOB_FIELDS.recruiter),
    recruiterId: pickLookupId(record, JOB_FIELDS.recruiter),

    createdOn: formatDate(createdTime),
    postedOn: formatDate(dateOpened ?? createdTime),
    targetDate: formatDate(pick(record, JOB_FIELDS.targetDate)),
    createdAt: toIso(createdTime),
    updatedAt: toIso(pick(record, JOB_FIELDS.modifiedTime)),
  }
}

/**
 * A job as it appears inside a candidate's Applications tab.
 * The association response carries the candidate's status *for that job*, which
 * is not the same as the candidate's overall status once they are in several
 * pipelines.
 */
export function mapAssociatedJob(record) {
  const job = mapJob(record)
  if (!job) return null

  return {
    ...job,
    candidateStatus: pick(record, ['Candidate_Status', 'Status']),
  }
}
