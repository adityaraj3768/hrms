import { zoho } from '../zoho/client.js'
import { MODULES } from '../zoho/modules.js'
import { config } from '../config/index.js'
import { TtlCache } from '../lib/cache.js'
import { STAGES, toStage, toJobStatus } from '../domain/stages.js'
import { JOB_STATUSES } from './jobs.js'
import { normalizeSource, PLATFORMS } from '../domain/sources.js'

/**
 * Module and field metadata.
 * https://www.zoho.com/recruit/developer-guide/apiv2/modules-api.html
 * https://www.zoho.com/recruit/developer-guide/apiv2/field-meta.html
 *
 * Metadata changes when an admin edits a layout — rarely — so it is cached for
 * fifteen minutes by default. The filter dropdowns in the UI are built from
 * this, which is what makes them reflect the org's actual picklists instead of
 * a hardcoded list.
 */

const cache = new TtlCache(config.metadata.cacheTtlMs)

export async function getModules() {
  return cache.wrap('modules', async () => {
    const result = await zoho.get('/settings/modules')
    return (result?.modules ?? []).map((module) => ({
      id: module.id,
      apiName: module.api_name,
      label: module.plural_label ?? module.module_name,
      singular: module.singular_label,
      creatable: module.creatable,
      editable: module.editable,
      deletable: module.deletable,
      viewable: module.viewable,
      generatedType: module.generated_type,
    }))
  })
}

export async function getFields(module) {
  return cache.wrap(`fields:${module}`, async () => {
    const result = await zoho.get('/settings/fields', { module })
    return (result?.fields ?? []).map((field) => ({
      id: field.id,
      apiName: field.api_name,
      label: field.field_label,
      dataType: field.data_type,
      length: field.length,
      required: Boolean(field.system_mandatory),
      readOnly: Boolean(field.read_only),
      custom: Boolean(field.custom_field),
      picklist: (field.pick_list_values ?? []).map((option) => ({
        value: option.actual_value ?? option.display_value,
        label: option.display_value ?? option.actual_value,
      })),
    }))
  })
}

export async function getCustomViews(module) {
  return cache.wrap(`views:${module}`, async () => {
    const result = await zoho.get('/settings/custom_views', { module })
    return (result?.custom_views ?? []).map((view) => ({
      id: String(view.id),
      name: view.name,
      displayValue: view.display_value,
      systemName: view.system_name,
      default: Boolean(view.default),
    }))
  })
}

async function picklistFor(module, apiName) {
  const fields = await getFields(module)
  return fields.find((field) => field.apiName === apiName)?.picklist ?? []
}

/**
 * Everything the filter bars need, in the vocabulary the UI speaks.
 *
 * Each canonical stage is returned with the Zoho picklist values that fold into
 * it, so a UI selection can be translated back without the browser knowing
 * anything about Zoho's naming.
 */
export async function getFilterOptions() {
  return cache.wrap('filters', async () => {
    const [candidateStatuses, jobStatuses, sources] = await Promise.all([
      picklistFor(MODULES.CANDIDATES, 'Candidate_Status').catch(() => []),
      picklistFor(MODULES.JOB_OPENINGS, 'Job_Opening_Status').catch(() => []),
      picklistFor(MODULES.CANDIDATES, 'Source').catch(() => []),
    ])

    const stageGroups = STAGES.map((stage) => ({
      stage,
      zohoValues: candidateStatuses
        .filter((option) => toStage(option.value) === stage)
        .map((option) => option.value),
    }))

    const jobStatusGroups = JOB_STATUSES.map((status) => ({
      status,
      zohoValues: jobStatuses
        .filter((option) => toJobStatus(option.value) === status)
        .map((option) => option.value),
    }))

    const platforms = [
      ...new Set([...PLATFORMS, ...sources.map((option) => normalizeSource(option.value))]),
    ]

    return {
      stages: STAGES,
      stageGroups,
      jobStatuses: JOB_STATUSES,
      jobStatusGroups,
      platforms,
      /** Raw picklists, for anyone who needs the untranslated values. */
      raw: { candidateStatuses, jobStatuses, sources },
    }
  })
}

export function invalidateMetadata() {
  cache.invalidate()
}
