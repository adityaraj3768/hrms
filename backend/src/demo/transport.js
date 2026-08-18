import { buildDataset } from './dataset.js'
import { matchesCriteria } from './criteria-eval.js'
import { ZohoApiError } from '../lib/errors.js'
import { MODULES } from '../zoho/modules.js'

/**
 * An in-memory stand-in for Zoho Recruit APIv2.
 *
 * It is deliberately a *transport*, swapped in below `zohoRequest`, not a
 * parallel set of services: request shapes, response envelopes, pagination
 * `info`, write-result arrays and error codes all match the documented API, so
 * every line of mapping, criteria-building and aggregation code above it is the
 * same code that runs against a live org.
 *
 * Writes mutate the dataset, so moving a candidate through the pipeline in the
 * UI behaves like the real thing for the lifetime of the process.
 */

const data = buildDataset()

const MODULE_RECORDS = {
  [MODULES.CANDIDATES]: () => data.candidates,
  [MODULES.JOB_OPENINGS]: () => data.jobs,
  [MODULES.NOTES]: () => data.notes,
}

function fail(code, message, httpStatus = 400) {
  throw new ZohoApiError(message, { code, httpStatus })
}

function recordsFor(module) {
  const getter = MODULE_RECORDS[module]
  if (!getter) fail('INVALID_MODULE', `the module name given seems to be invalid: ${module}`, 400)
  return getter()
}

function paginated(records, query) {
  const page = Math.max(1, Number(query.page) || 1)
  const perPage = Math.min(200, Math.max(1, Number(query.per_page) || 200))
  const start = (page - 1) * perPage
  const slice = records.slice(start, start + perPage)

  // Zoho answers 204 No Content when nothing matches — services rely on that.
  if (slice.length === 0) return null

  return {
    data: slice,
    info: {
      per_page: perPage,
      count: slice.length,
      page,
      more_records: start + perPage < records.length,
    },
  }
}

function sorted(records, query) {
  const field = query.sort_by
  if (!field) return records

  const direction = String(query.sort_order ?? 'asc').toLowerCase() === 'desc' ? -1 : 1

  return [...records].sort((a, b) => {
    const left = a?.[field] ?? ''
    const right = b?.[field] ?? ''
    if (left === right) return 0
    return left > right ? direction : -direction
  })
}

function writeResult(details, message) {
  return {
    data: details.map((detail) => ({
      code: 'SUCCESS',
      status: 'success',
      message,
      details: detail,
    })),
  }
}

function nowIso() {
  return new Date().toISOString().replace(/\.\d{3}Z$/, '+00:00')
}

function nextId(prefix) {
  return `${prefix}${Date.now()}${Math.floor(Math.random() * 1000)}`
}

/* -------------------------------------------------------------------------
   Associations
   ---------------------------------------------------------------------- */

function candidatesForJob(jobId, query) {
  const statusFilter = query.candidate_statuses
    ? String(query.candidate_statuses)
        .split(',')
        .map((value) => value.trim().toLowerCase())
        .filter(Boolean)
    : null

  return data.associations
    .filter((link) => link.jobId === jobId)
    .filter((link) => !statusFilter || statusFilter.includes(String(link.status).toLowerCase()))
    .map((link) => {
      const candidate = data.candidates.find((record) => record.id === link.candidateId)
      // The association's status is the candidate's status *for this job*.
      return candidate ? { ...candidate, Candidate_Status: link.status } : null
    })
    .filter(Boolean)
}

function jobsForCandidate(candidateId, query) {
  const titleFilter = query.posting_title ? String(query.posting_title).toLowerCase() : null

  return data.associations
    .filter((link) => link.candidateId === candidateId)
    .map((link) => {
      const job = data.jobs.find((record) => record.id === link.jobId)
      return job ? { ...job, Candidate_Status: link.status } : null
    })
    .filter(Boolean)
    .filter((job) => !titleFilter || job.Posting_Title.toLowerCase().includes(titleFilter))
}

function refreshJobCounters(jobId) {
  const job = data.jobs.find((record) => record.id === jobId)
  if (!job) return
  const links = data.associations.filter((link) => link.jobId === jobId)
  job.No_of_Candidates_Associated = links.length
  job.No_of_Candidates_Hired = links.filter((link) => link.status === 'Hired').length
}

/* -------------------------------------------------------------------------
   Settings
   ---------------------------------------------------------------------- */

function picklist(values) {
  return values.map((value, index) => ({
    display_value: value,
    actual_value: value,
    sequence_number: index + 1,
  }))
}

const FIELD_META = {
  [MODULES.CANDIDATES]: [
    { api_name: 'First_Name', field_label: 'First Name', data_type: 'text', length: 40 },
    { api_name: 'Last_Name', field_label: 'Last Name', data_type: 'text', length: 80, system_mandatory: true },
    { api_name: 'Email', field_label: 'Email', data_type: 'email', length: 100 },
    { api_name: 'Phone', field_label: 'Phone', data_type: 'phone', length: 30 },
    {
      api_name: 'Candidate_Status',
      field_label: 'Candidate Status',
      data_type: 'picklist',
      pick_list_values: picklist([
        'New', 'Waiting for Evaluation', 'Contacted', 'Qualified', 'Screening',
        'Interview Scheduled', 'Interviewed', 'Offer Made', 'Hired', 'Rejected', 'Junk Candidate',
      ]),
    },
    {
      api_name: 'Source',
      field_label: 'Source',
      data_type: 'picklist',
      pick_list_values: picklist([
        'LinkedIn', 'Naukri', 'Indeed', 'Company Website', 'Employee Referral', 'Advertisement',
      ]),
    },
    { api_name: 'Current_Job_Title', field_label: 'Current Job Title', data_type: 'text', length: 100 },
    { api_name: 'Experience_in_Years', field_label: 'Experience in Years', data_type: 'double' },
    { api_name: 'Skill_Set', field_label: 'Skill Set', data_type: 'textarea' },
    { api_name: 'City', field_label: 'City', data_type: 'text', length: 100 },
    { api_name: 'Country', field_label: 'Country', data_type: 'text', length: 100 },
  ],
  [MODULES.JOB_OPENINGS]: [
    { api_name: 'Posting_Title', field_label: 'Posting Title', data_type: 'text', length: 120, system_mandatory: true },
    { api_name: 'Job_Opening_ID', field_label: 'Job Opening ID', data_type: 'text', read_only: true },
    {
      api_name: 'Job_Opening_Status',
      field_label: 'Job Opening Status',
      data_type: 'picklist',
      pick_list_values: picklist([
        'In-progress', 'Waiting for approval', 'On-Hold', 'Filled', 'Cancelled', 'Inactive',
      ]),
    },
    {
      api_name: 'Job_Type',
      field_label: 'Job Type',
      data_type: 'picklist',
      pick_list_values: picklist(['Full Time', 'Part Time', 'Contract', 'Internship']),
    },
    { api_name: 'Department_Name', field_label: 'Department', data_type: 'text', length: 100 },
    { api_name: 'City', field_label: 'City', data_type: 'text', length: 100 },
    { api_name: 'Work_Experience', field_label: 'Work Experience', data_type: 'text' },
    { api_name: 'Number_of_Positions', field_label: 'Number of Positions', data_type: 'integer' },
  ],
}

function settingsResponse(path, query) {
  if (path === '/settings/modules') {
    return {
      modules: [
        { id: '1', api_name: 'Home', module_name: 'Home', plural_label: 'Home', singular_label: 'Home', viewable: true },
        {
          id: '2',
          api_name: MODULES.JOB_OPENINGS,
          module_name: 'Job Openings',
          plural_label: 'Job Openings',
          singular_label: 'Job Opening',
          creatable: true,
          editable: true,
          deletable: true,
          viewable: true,
          generated_type: 'default',
        },
        {
          id: '3',
          api_name: MODULES.CANDIDATES,
          module_name: 'Candidates',
          plural_label: 'Candidates',
          singular_label: 'Candidate',
          creatable: true,
          editable: true,
          deletable: true,
          viewable: true,
          generated_type: 'default',
        },
      ],
    }
  }

  if (path === '/settings/fields') {
    const fields = FIELD_META[query.module]
    if (!fields) fail('INVALID_MODULE', `no field metadata for module ${query.module}`)
    return {
      fields: fields.map((field, index) => ({
        id: `f${index}`,
        custom_field: false,
        read_only: false,
        system_mandatory: false,
        pick_list_values: [],
        ...field,
      })),
    }
  }

  if (path === '/settings/custom_views') {
    return {
      custom_views: [
        { id: '1', name: 'All', display_value: 'All Records', system_name: 'ALL', default: true },
      ],
    }
  }

  return undefined
}

/* -------------------------------------------------------------------------
   Router
   ---------------------------------------------------------------------- */

export function demoRequest(method, path, { query = {}, body } = {}) {
  const clean = path.split('?')[0].replace(/\/+$/, '')
  const segments = clean.split('/').filter(Boolean)

  const settings = settingsResponse(clean, query)
  if (settings) return Promise.resolve(settings)

  const [module, second, third, fourth] = segments

  if (module === MODULES.NOTES) {
    return Promise.resolve(handleNotes(method, body, query))
  }

  const records = recordsFor(module)

  /* /{module}/search */
  if (second === 'search' && method === 'GET') {
    let matched = records
    if (query.criteria) matched = records.filter((record) => matchesCriteria(query.criteria, record))
    else if (query.email) matched = records.filter((record) => record.Email === query.email)
    else if (query.phone) matched = records.filter((record) => record.Phone === query.phone)
    else if (query.word) {
      const needle = String(query.word).toLowerCase()
      matched = records.filter((record) => JSON.stringify(record).toLowerCase().includes(needle))
    }

    return Promise.resolve(paginated(sorted(matched, query), query))
  }

  /* /{module}/status — Change Status */
  if (second === 'status' && method === 'PUT') {
    return Promise.resolve(handleChangeStatus(module, body))
  }

  /* /{module}/actions/associate — Associate Candidate */
  if (second === 'actions' && third === 'associate' && method === 'PUT') {
    return Promise.resolve(handleAssociate(body))
  }

  /* /{module}/{id}/... */
  if (second && !third && method === 'GET') {
    const record = records.find((entry) => entry.id === second)
    if (!record) fail('INVALID_DATA', 'the record id given seems to be invalid', 404)
    return Promise.resolve({ data: [record] })
  }

  if (second && third === 'associate' && method === 'GET') {
    const related =
      module === MODULES.JOB_OPENINGS ? candidatesForJob(second, query) : jobsForCandidate(second, query)
    return Promise.resolve(paginated(related, query))
  }

  if (second && third === MODULES.NOTES && method === 'GET') {
    const notes = data.notes.filter((note) => note.Parent_Id?.id === second)
    return Promise.resolve(paginated(notes, query))
  }

  if (second && third === MODULES.ATTACHMENTS && method === 'GET' && !fourth) {
    const files = data.attachments.filter((file) => file.parentId === second)
    return Promise.resolve(paginated(files, query))
  }

  /* /{module} collection + /{module}/{id} writes */
  if (!second && method === 'GET') {
    return Promise.resolve(paginated(sorted(records, query), query))
  }

  if (!second && method === 'POST') {
    return Promise.resolve(handleCreate(module, records, body))
  }

  if (method === 'PUT') {
    return Promise.resolve(handleUpdate(records, body, second))
  }

  if (method === 'DELETE') {
    const ids = second ? [second] : String(query.ids ?? '').split(',').filter(Boolean)
    return Promise.resolve(handleDelete(module, records, ids))
  }

  return fail('INVALID_URL_PATTERN', `demo transport has no route for ${method} ${clean}`, 404)
}

function handleCreate(module, records, body) {
  const incoming = body?.data ?? []
  if (incoming.length === 0) fail('INVALID_DATA', 'the data given is expected to be a non-empty array')

  const details = incoming.map((input) => {
    if (module === MODULES.CANDIDATES && !input.Last_Name) {
      fail('MANDATORY_NOT_FOUND', 'required field not found: Last_Name')
    }
    if (module === MODULES.JOB_OPENINGS && !input.Posting_Title) {
      fail('MANDATORY_NOT_FOUND', 'required field not found: Posting_Title')
    }

    const created = nowIso()
    const record = {
      ...input,
      id: nextId(module === MODULES.CANDIDATES ? '56899800001' : '56899800002'),
      Created_Time: created,
      Modified_Time: created,
      Created_By: data.owner,
      Modified_By: data.owner,
    }

    if (module === MODULES.CANDIDATES) {
      record.Full_Name = [input.First_Name, input.Last_Name].filter(Boolean).join(' ')
      record.Candidate_Status ??= 'New'
      record.Candidate_ID = `CAND-${1001 + records.length}`
    }
    if (module === MODULES.JOB_OPENINGS) {
      record.Job_Opening_Status ??= 'Waiting for approval'
      record.Job_Opening_ID = `JOB-${1001 + records.length}`
      record.No_of_Candidates_Associated = 0
      record.No_of_Candidates_Hired = 0
    }

    records.unshift(record)

    return {
      id: record.id,
      Created_Time: created,
      Modified_Time: created,
      Created_By: data.owner,
      Modified_By: data.owner,
    }
  })

  return writeResult(details, 'record added')
}

function handleUpdate(records, body, idFromPath) {
  const incoming = body?.data ?? []
  if (incoming.length === 0) fail('INVALID_DATA', 'the data given is expected to be a non-empty array')

  const details = incoming.map((input) => {
    const targetId = idFromPath ?? input.id
    const record = records.find((entry) => entry.id === targetId)
    if (!record) fail('INVALID_DATA', 'the record id given seems to be invalid', 404)

    const modified = nowIso()
    Object.assign(record, input, { id: record.id, Modified_Time: modified })
    if (record.First_Name || record.Last_Name) {
      record.Full_Name = [record.First_Name, record.Last_Name].filter(Boolean).join(' ')
    }

    return {
      id: record.id,
      Modified_Time: modified,
      Modified_By: data.owner,
      Created_Time: record.Created_Time,
      Created_By: data.owner,
    }
  })

  return writeResult(details, 'record updated')
}

function handleDelete(module, records, ids) {
  if (ids.length === 0) fail('REQUIRED_PARAM_MISSING', 'required parameter is not provided: ids')

  const details = ids.map((entryId) => {
    const index = records.findIndex((entry) => entry.id === entryId)
    if (index === -1) fail('INVALID_DATA', 'the record id given seems to be invalid', 404)
    records.splice(index, 1)

    if (module === MODULES.CANDIDATES) {
      const removed = data.associations.filter((link) => link.candidateId === entryId)
      data.associations = data.associations.filter((link) => link.candidateId !== entryId)
      for (const link of removed) refreshJobCounters(link.jobId)
    }
    if (module === MODULES.JOB_OPENINGS) {
      data.associations = data.associations.filter((link) => link.jobId !== entryId)
    }

    return { id: entryId }
  })

  return writeResult(details, 'record deleted')
}

function handleChangeStatus(module, body) {
  const [input] = body?.data ?? []
  if (!input?.ids?.length) fail('MANDATORY_NOT_FOUND', 'required field not found: ids')

  const status = input.Candidate_Status ?? input.status
  if (!status) fail('MANDATORY_NOT_FOUND', 'required field not found: Candidate_Status')

  const details = input.ids.map((candidateId) => {
    const record = data.candidates.find((entry) => entry.id === candidateId)
    if (!record) fail('INVALID_DATA', 'the record id given seems to be invalid', 404)

    record.Candidate_Status = status
    record.Modified_Time = nowIso()

    // With jobids the move applies to those applications only; without it the
    // candidate's status changes everywhere they appear.
    const links = data.associations.filter(
      (link) =>
        link.candidateId === candidateId &&
        (!input.jobids?.length || input.jobids.includes(link.jobId)),
    )
    for (const link of links) {
      link.status = status
      refreshJobCounters(link.jobId)
    }

    return {
      id: candidateId,
      Modified_Time: record.Modified_Time,
      Modified_By: data.owner,
      Created_Time: record.Created_Time,
      Created_By: data.owner,
    }
  })

  // Change Status nests its results one level deeper than the other writes.
  return { data: [details.map((detail) => ({ code: 'SUCCESS', status: 'success', message: 'status changed', details: detail }))] }
}

function handleAssociate(body) {
  const [input] = body?.data ?? []
  if (!input?.ids?.length || !input?.jobids?.length) {
    fail('MANDATORY_NOT_FOUND', 'required fields not found: ids, jobids')
  }

  const details = []

  for (const jobId of input.jobids) {
    if (!data.jobs.some((job) => job.id === jobId)) {
      fail('INVALID_DATA', `the job id given seems to be invalid: ${jobId}`, 404)
    }

    for (const candidateId of input.ids) {
      const candidate = data.candidates.find((entry) => entry.id === candidateId)
      if (!candidate) fail('INVALID_DATA', 'the candidate id given seems to be invalid', 404)

      const exists = data.associations.some(
        (link) => link.jobId === jobId && link.candidateId === candidateId,
      )
      if (exists) {
        fail('ALREADY_ASSOCIATED', 'candidate is already associated with this job opening', 409)
      }

      data.associations.push({
        jobId,
        candidateId,
        status: 'Associated',
        createdTime: nowIso(),
      })
    }

    refreshJobCounters(jobId)
    details.push({ jobid: jobId, ids: input.ids })
  }

  return writeResult(details, 'associated successfully')
}

function handleNotes(method, body, query) {
  if (method === 'POST') {
    const incoming = body?.data ?? []
    const details = incoming.map((input) => {
      if (!input.Parent_Id || !input.se_module) {
        fail('MANDATORY_NOT_FOUND', 'required fields not found: Parent_Id, se_module')
      }

      const parent =
        data.candidates.find((entry) => entry.id === input.Parent_Id) ??
        data.jobs.find((entry) => entry.id === input.Parent_Id)

      if (!parent) fail('INVALID_DATA', 'the parent id given seems to be invalid', 404)

      const created = nowIso()
      const note = {
        id: nextId('56899800003'),
        Note_Title: input.Note_Title ?? 'Note',
        Note_Content: input.Note_Content ?? '',
        Parent_Id: { id: input.Parent_Id, name: parent.Full_Name ?? parent.Posting_Title },
        se_module: input.se_module,
        Created_By: data.owner,
        Created_Time: created,
      }

      data.notes.unshift(note)
      return { id: note.id, Created_Time: created, Created_By: data.owner }
    })

    return writeResult(details, 'record added')
  }

  return paginated(data.notes, query)
}

/** Streams a minimal, valid PDF so "View Resume" opens something real. */
export function demoAttachmentStream({ attachmentId, res }) {
  const file = data.attachments.find((entry) => entry.id === attachmentId)
  const name = file?.name ?? file?.File_Name ?? 'resume.pdf'

  const body = `BT /F1 16 Tf 72 720 Td (Demo resume - ${name}) Tj ET`
  const objects = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>',
    `<< /Length ${body.length} >>\nstream\n${body}\nendstream`,
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
  ]

  let pdf = '%PDF-1.4\n'
  const offsets = []

  objects.forEach((object, index) => {
    offsets.push(pdf.length)
    pdf += `${index + 1} 0 obj\n${object}\nendobj\n`
  })

  const xrefStart = pdf.length
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`
  for (const offset of offsets) pdf += `${String(offset).padStart(10, '0')} 00000 n \n`
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefStart}\n%%EOF`

  const buffer = Buffer.from(pdf, 'latin1')
  res.setHeader('content-type', 'application/pdf')
  res.setHeader('content-disposition', `inline; filename="${name}"`)
  res.setHeader('content-length', buffer.length)
  res.end(buffer)
}

export const demoDataset = data
