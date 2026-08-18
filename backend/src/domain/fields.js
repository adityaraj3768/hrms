/**
 * Field access for records whose exact schema we do not control.
 *
 * Two Zoho orgs rarely agree on field API names: `Experience_in_Years` may be
 * `Work_Experience`, LinkedIn may live in `LinkedIn__s`, `Website` or a custom
 * `LinkedIn_URL`. Reading through alias lists means an org with a slightly
 * different schema degrades to a missing value instead of a broken screen.
 *
 * Use /api/meta/fields/:module to discover what a given org actually exposes.
 */

/** Lookups and owners arrive as `{id, name}`; picklists occasionally as `{value}`. */
export function scalar(value) {
  if (value === null || value === undefined) return null
  if (typeof value === 'object') {
    if (Array.isArray(value)) return value.length ? scalar(value[0]) : null
    return value.name ?? value.value ?? value.display_value ?? value.id ?? null
  }
  if (typeof value === 'string') {
    const trimmed = value.trim()
    return trimmed === '' ? null : trimmed
  }
  return value
}

/** First alias that carries a value. */
export function pick(record, aliases, fallback = null) {
  if (!record) return fallback

  for (const alias of aliases) {
    const value = scalar(record[alias])
    if (value !== null && value !== undefined && value !== '') return value
  }

  return fallback
}

export function pickNumber(record, aliases, fallback = null) {
  const value = pick(record, aliases)
  if (value === null) return fallback
  const number = Number(String(value).replace(/[^0-9.-]/g, ''))
  return Number.isFinite(number) ? number : fallback
}

export function pickRaw(record, aliases, fallback = null) {
  if (!record) return fallback
  for (const alias of aliases) {
    const value = record[alias]
    if (value !== null && value !== undefined && value !== '') return value
  }
  return fallback
}

/** The lookup id, kept so the UI can link a job title straight to its record. */
export function pickLookupId(record, aliases) {
  if (!record) return null
  for (const alias of aliases) {
    const value = record[alias]
    if (value && typeof value === 'object' && !Array.isArray(value) && value.id) return String(value.id)
  }
  return null
}

export const CANDIDATE_FIELDS = {
  firstName: ['First_Name'],
  lastName: ['Last_Name'],
  fullName: ['Full_Name', 'Candidate_Name', 'Name'],
  email: ['Email', 'Secondary_Email', 'Email_1'],
  phone: ['Phone', 'Mobile', 'Home_Phone', 'Other_Phone'],
  status: ['Candidate_Status', 'Status'],
  source: ['Source', 'Candidate_Source', 'Origin'],
  title: ['Current_Job_Title', 'Job_Title', 'Title', 'Designation'],
  employer: ['Current_Employer', 'Employer'],
  city: ['City', 'Current_City'],
  state: ['State', 'Province'],
  country: ['Country'],
  experience: ['Experience_in_Years', 'Work_Experience', 'Total_Experience', 'Experience'],
  skills: ['Skill_Set', 'Skills', 'Key_Skills'],
  linkedin: ['LinkedIn__s', 'LinkedIn', 'LinkedIn_URL', 'Website', 'Social_Profile'],
  qualification: ['Highest_Qualification_Held', 'Qualification', 'Education'],
  expectedSalary: ['Expected_Salary'],
  currentSalary: ['Current_Salary'],
  candidateId: ['Candidate_ID'],
  owner: ['Candidate_Owner', 'Owner'],
  createdTime: ['Created_Time'],
  modifiedTime: ['Modified_Time', 'Updated_On', 'Last_Activity_Time'],
  resumeName: ['Resume', 'Resume_Name'],
}

export const JOB_FIELDS = {
  title: ['Posting_Title', 'Job_Title', 'Name'],
  reqId: ['Job_Opening_ID', 'Job_ID', 'Requisition_ID'],
  status: ['Job_Opening_Status', 'Status'],
  department: ['Department_Name', 'Department', 'Industry'],
  type: ['Job_Type', 'Employment_Type'],
  city: ['City'],
  state: ['State', 'Province'],
  country: ['Country'],
  remote: ['Remote_Job', 'Is_Remote'],
  experience: ['Work_Experience', 'Experience', 'Required_Experience'],
  salary: ['Salary', 'Salary_Range', 'Expected_Revenue'],
  positions: ['Number_of_Positions', 'No_of_Positions', 'Openings'],
  associated: ['No_of_Candidates_Associated', 'Number_of_Candidates_Associated'],
  hired: ['No_of_Candidates_Hired', 'Number_of_Candidates_Hired'],
  description: ['Job_Description', 'Description'],
  requirements: ['Required_Skills', 'Requirements', 'Skill_Set'],
  client: ['Client_Name', 'Account_Name', 'Client'],
  recruiter: ['Assigned_Recruiter', 'Assigned_Recruiters', 'Recruiter', 'Job_Opening_Owner', 'Owner'],
  dateOpened: ['Date_Opened', 'Posted_Date'],
  targetDate: ['Target_Date', 'Closing_Date'],
  createdTime: ['Created_Time'],
  modifiedTime: ['Modified_Time', 'Last_Activity_Time'],
}
