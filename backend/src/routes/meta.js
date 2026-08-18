import { Router } from 'express'
import { asyncHandler } from '../middleware/async.js'
import { getCustomViews, getFields, getFilterOptions, getModules } from '../services/metadata.js'

/**
 * Metadata the frontend uses to build filter controls from the org's real
 * picklists instead of a hardcoded list.
 */
const router = Router()

router.get(
  '/modules',
  asyncHandler(async (req, res) => {
    res.json({ data: await getModules() })
  }),
)

router.get(
  '/filters',
  asyncHandler(async (req, res) => {
    res.json({ data: await getFilterOptions() })
  }),
)

router.get(
  '/fields/:module',
  asyncHandler(async (req, res) => {
    res.json({ data: await getFields(req.params.module) })
  }),
)

router.get(
  '/views/:module',
  asyncHandler(async (req, res) => {
    res.json({ data: await getCustomViews(req.params.module) })
  }),
)

export default router
