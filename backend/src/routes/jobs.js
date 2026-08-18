import { Router } from 'express'
import { z } from 'zod'
import { asyncHandler } from '../middleware/async.js'
import { validateBody, validateQuery, paginationSchema } from '../middleware/validate.js'
import { STAGES, zohoStatusesForStage } from '../domain/stages.js'
import { invalidateAnalytics } from '../services/analytics.js'
import {
  JOB_STATUSES,
  createJob,
  deleteJob,
  getJobCandidates,
  getJobNotes,
  getJobOverview,
  listJobs,
  updateJob,
} from '../services/jobs.js'

const router = Router()

const listQuery = paginationSchema.extend({
  search: z.string().trim().min(1).max(120).optional(),
  status: z.enum(JOB_STATUSES).optional(),
})

const candidatesQuery = paginationSchema.extend({
  stage: z.enum(STAGES).optional(),
})

const jobBody = z.object({
  title: z.string().trim().min(1).max(160).optional(),
  department: z.string().trim().max(120).optional(),
  client: z.string().trim().max(120).optional(),
  city: z.string().trim().max(80).optional(),
  state: z.string().trim().max(80).optional(),
  country: z.string().trim().max(80).optional(),
  type: z.string().trim().max(60).optional(),
  status: z.enum(JOB_STATUSES).optional(),
  experience: z.string().trim().max(60).optional(),
  salary: z.string().trim().max(80).optional(),
  positions: z.coerce.number().int().min(1).max(999).optional(),
  description: z.string().trim().max(32_000).optional(),
  requirements: z.string().trim().max(32_000).optional(),
  targetDate: z.iso.date().optional(),
  remote: z.boolean().optional(),
})

router.get(
  '/',
  validateQuery(listQuery),
  asyncHandler(async (req, res) => {
    res.json(await listJobs(req.validatedQuery))
  }),
)

router.post(
  '/',
  validateBody(jobBody),
  asyncHandler(async (req, res) => {
    const job = await createJob(req.body)
    invalidateAnalytics()
    res.status(201).json({ data: job })
  }),
)

/** The Job Detail screen: record plus the funnel, donut and source table. */
router.get(
  '/:id',
  asyncHandler(async (req, res) => {
    res.json({ data: await getJobOverview(req.params.id) })
  }),
)

router.patch(
  '/:id',
  validateBody(jobBody),
  asyncHandler(async (req, res) => {
    const job = await updateJob(req.params.id, req.body)
    invalidateAnalytics()
    res.json({ data: job })
  }),
)

router.delete(
  '/:id',
  asyncHandler(async (req, res) => {
    const result = await deleteJob(req.params.id)
    invalidateAnalytics()
    res.json({ data: result })
  }),
)

router.get(
  '/:id/candidates',
  validateQuery(candidatesQuery),
  asyncHandler(async (req, res) => {
    const { page, perPage, stage } = req.validatedQuery
    res.json(
      await getJobCandidates(req.params.id, {
        page,
        perPage,
        // Zoho filters on its own status values, not the UI's stage names.
        stageStatuses: stage ? zohoStatusesForStage(stage) : undefined,
      }),
    )
  }),
)

router.get(
  '/:id/notes',
  asyncHandler(async (req, res) => {
    res.json({ data: await getJobNotes(req.params.id) })
  }),
)

export default router
