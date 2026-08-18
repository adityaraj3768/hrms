import { Router } from 'express'
import { z } from 'zod'
import { asyncHandler } from '../middleware/async.js'
import { validateBody, validateQuery, paginationSchema } from '../middleware/validate.js'
import { STAGES } from '../domain/stages.js'
import { MODULES } from '../zoho/modules.js'
import { streamAttachment } from '../services/attachments.js'
import { invalidateAnalytics } from '../services/analytics.js'
import {
  addCandidateNote,
  associateCandidates,
  changeCandidateStage,
  createCandidate,
  deleteCandidate,
  getCandidateAttachments,
  getCandidateJobs,
  getCandidateNotes,
  getCandidateProfile,
  listCandidates,
  updateCandidate,
} from '../services/candidates.js'

const router = Router()

const listQuery = paginationSchema.extend({
  search: z.string().trim().min(1).max(120).optional(),
  stage: z.enum(STAGES).optional(),
  source: z.string().trim().min(1).max(60).optional(),
  jobId: z.string().trim().min(1).optional(),
  sortBy: z.string().trim().default('Created_Time'),
  sortOrder: z.enum(['asc', 'desc']).default('desc'),
})

const candidateBody = z.object({
  name: z.string().trim().min(1).max(160).optional(),
  firstName: z.string().trim().max(80).optional(),
  lastName: z.string().trim().max(80).optional(),
  email: z.email().optional(),
  phone: z.string().trim().max(40).optional(),
  title: z.string().trim().max(120).optional(),
  employer: z.string().trim().max(120).optional(),
  city: z.string().trim().max(80).optional(),
  state: z.string().trim().max(80).optional(),
  country: z.string().trim().max(80).optional(),
  source: z.string().trim().max(60).optional(),
  stage: z.enum(STAGES).optional(),
  experienceYears: z.coerce.number().min(0).max(60).optional(),
  qualification: z.string().trim().max(120).optional(),
  expectedSalary: z.string().trim().max(60).optional(),
  skills: z.array(z.string().trim().min(1)).max(40).optional(),
})

const stageBody = z.object({
  candidateIds: z.array(z.string().trim().min(1)).min(1).max(100),
  stage: z.enum(STAGES),
  jobIds: z.array(z.string().trim().min(1)).max(100).optional(),
  comments: z.string().trim().max(500).optional(),
})

const associateBody = z.object({
  candidateIds: z.array(z.string().trim().min(1)).min(1).max(100),
  jobIds: z.array(z.string().trim().min(1)).min(1).max(20),
  comments: z.string().trim().max(500).optional(),
})

const noteBody = z.object({
  title: z.string().trim().min(1).max(120).default('Note'),
  content: z.string().trim().min(1).max(4000),
})

/* Literal paths are declared before `/:id` so "stage" is never read as an id. */

router.post(
  '/stage',
  validateBody(stageBody),
  asyncHandler(async (req, res) => {
    const result = await changeCandidateStage(req.body)
    invalidateAnalytics()
    res.json({ data: result })
  }),
)

router.post(
  '/associate',
  validateBody(associateBody),
  asyncHandler(async (req, res) => {
    const result = await associateCandidates(req.body)
    invalidateAnalytics()
    res.status(201).json({ data: result })
  }),
)

router.get(
  '/',
  validateQuery(listQuery),
  asyncHandler(async (req, res) => {
    res.json(await listCandidates(req.validatedQuery))
  }),
)

router.post(
  '/',
  validateBody(candidateBody),
  asyncHandler(async (req, res) => {
    const candidate = await createCandidate(req.body)
    invalidateAnalytics()
    res.status(201).json({ data: candidate })
  }),
)

/** The full Candidate Profile screen: record, applications, notes, resume, rail. */
router.get(
  '/:id',
  asyncHandler(async (req, res) => {
    res.json({ data: await getCandidateProfile(req.params.id) })
  }),
)

router.patch(
  '/:id',
  validateBody(candidateBody),
  asyncHandler(async (req, res) => {
    const candidate = await updateCandidate(req.params.id, req.body)
    invalidateAnalytics()
    res.json({ data: candidate })
  }),
)

router.delete(
  '/:id',
  asyncHandler(async (req, res) => {
    const result = await deleteCandidate(req.params.id)
    invalidateAnalytics()
    res.json({ data: result })
  }),
)

router.get(
  '/:id/jobs',
  asyncHandler(async (req, res) => {
    res.json(await getCandidateJobs(req.params.id))
  }),
)

router.get(
  '/:id/notes',
  asyncHandler(async (req, res) => {
    res.json({ data: await getCandidateNotes(req.params.id) })
  }),
)

router.post(
  '/:id/notes',
  validateBody(noteBody),
  asyncHandler(async (req, res) => {
    res.status(201).json({ data: await addCandidateNote(req.params.id, req.body) })
  }),
)

router.get(
  '/:id/attachments',
  asyncHandler(async (req, res) => {
    res.json({ data: await getCandidateAttachments(req.params.id) })
  }),
)

/** Streams the file with the OAuth header attached server-side. */
router.get(
  '/:id/attachments/:attachmentId',
  asyncHandler(async (req, res) => {
    await streamAttachment({
      module: MODULES.CANDIDATES,
      recordId: req.params.id,
      attachmentId: req.params.attachmentId,
      res,
    })
  }),
)

export default router
