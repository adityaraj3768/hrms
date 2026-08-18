/**
 * Module API names.
 * https://www.zoho.com/recruit/developer-guide/apiv2/modules-api.html
 *
 * These are the `api_name` values Zoho returns from /settings/modules — not the
 * display labels. `Job_Openings` in particular is easy to get wrong: the module
 * is labelled "Job Openings" in the UI and appears as `jobopening` in a couple
 * of legacy parameters, but every APIv2 path uses `Job_Openings`.
 */
export const MODULES = {
  CANDIDATES: 'Candidates',
  JOB_OPENINGS: 'Job_Openings',
  APPLICATIONS: 'Applications',
  INTERVIEWS: 'Interviews',
  CLIENTS: 'Clients',
  CONTACTS: 'Contacts',
  DEPARTMENTS: 'Departments',
  NOTES: 'Notes',
  ATTACHMENTS: 'Attachments',
}

/**
 * `se_module` on a Note uses the singular, lower-cased form rather than the
 * module api_name.
 * https://www.zoho.com/recruit/developer-guide/apiv2/create-notes.html
 */
export const NOTE_PARENT_MODULE = {
  [MODULES.CANDIDATES]: 'Candidates',
  [MODULES.JOB_OPENINGS]: 'Job_Openings',
}

/** Zoho caps insert / update / delete at 100 records per call. */
export const MAX_RECORDS_PER_WRITE = 100

/** Get Records and Search both cap `per_page` at 200. */
export const MAX_PER_PAGE = 200

export default MODULES
