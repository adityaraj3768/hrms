import { Router } from 'express'
import { config } from '../config/index.js'
import { isReady } from '../zoho/client.js'
import { tokenStore } from '../zoho/token-store.js'
import authRoutes from './auth.js'
import candidateRoutes from './candidates.js'
import jobRoutes from './jobs.js'
import dashboardRoutes from './dashboard.js'
import metaRoutes from './meta.js'

const router = Router()

router.get('/health', (req, res) => {
  const { expiresAt, dc } = tokenStore.get()

  res.json({
    status: 'ok',
    uptime: Math.round(process.uptime()),
    env: config.env,
    mode: config.demoMode ? 'demo' : 'zoho',
    zoho: {
      ready: isReady(),
      configured: config.zoho.hasOAuthApp,
      dc: dc ?? config.zoho.dc,
      accessTokenValid: expiresAt > Date.now(),
    },
  })
})

router.use('/auth', authRoutes)
router.use('/dashboard', dashboardRoutes)
router.use('/candidates', candidateRoutes)
router.use('/jobs', jobRoutes)
router.use('/meta', metaRoutes)

export default router
