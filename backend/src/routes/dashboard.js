import { Router } from 'express'
import { z } from 'zod'
import { asyncHandler } from '../middleware/async.js'
import { validateQuery } from '../middleware/validate.js'
import { getDashboard } from '../services/analytics.js'

const router = Router()

const query = z.object({
  // The Dashboard period selector offers 7 / 30 / 90 days.
  days: z.coerce.number().int().min(1).max(365).default(30),
})

router.get(
  '/',
  validateQuery(query),
  asyncHandler(async (req, res) => {
    res.json({ data: await getDashboard(req.validatedQuery) })
  }),
)

export default router
