import { Router } from 'express'
import { config } from '../config/index.js'
import { asyncHandler } from '../middleware/async.js'
import { BadRequestError } from '../lib/errors.js'
import { tokenStore } from '../zoho/token-store.js'
import {
  buildAuthorizeUrl,
  consumeState,
  exchangeCode,
  issueState,
  refreshAccessToken,
  revokeRefreshToken,
} from '../zoho/oauth.js'

/**
 * The OAuth flow, driven from the browser:
 *
 *   GET /api/auth/authorize  → 302 to Zoho's consent screen
 *   GET /api/auth/callback   → Zoho redirects here with ?code&location&accounts-server
 *                              the code is exchanged and the tokens persisted
 *
 * The refresh token stays server-side for good: it never expires, so a leak is
 * permanent org-wide access.
 */
const router = Router()

router.get('/status', (req, res) => {
  const { refreshToken, expiresAt, dc, apiDomain, scope, updatedAt } = tokenStore.get()

  res.json({
    data: {
      mode: config.demoMode ? 'demo' : 'zoho',
      configured: config.zoho.hasOAuthApp,
      connected: config.demoMode || Boolean(refreshToken),
      dc: dc ?? config.zoho.dc,
      apiDomain,
      scope,
      accessTokenExpiresAt: expiresAt ? new Date(expiresAt).toISOString() : null,
      connectedAt: updatedAt,
      authorizeUrl: config.zoho.hasOAuthApp ? '/api/auth/authorize' : null,
    },
  })
})

router.get('/authorize', (req, res) => {
  const state = issueState({ returnTo: req.query.returnTo })
  res.redirect(buildAuthorizeUrl({ state }))
})

router.get(
  '/callback',
  asyncHandler(async (req, res) => {
    const { code, state, location, error } = req.query
    const accountsServer = req.query['accounts-server']

    if (error) throw new BadRequestError(`Zoho denied the authorization request: ${error}`)
    if (!code) throw new BadRequestError('Zoho did not return an authorization code')

    // Single-use state; a replayed callback has nothing to consume.
    const pending = consumeState(state)
    if (!pending) {
      throw new BadRequestError(
        'The OAuth state is missing or expired. Start again at /api/auth/authorize.',
      )
    }

    await exchangeCode(code, { accountsServer, location })

    const target = new URL(pending.returnTo ?? config.appUrl)
    target.searchParams.set('zoho', 'connected')
    res.redirect(target.toString())
  }),
)

router.post(
  '/refresh',
  asyncHandler(async (req, res) => {
    await refreshAccessToken()
    const { expiresAt } = tokenStore.get()
    res.json({ data: { refreshed: true, expiresAt: new Date(expiresAt).toISOString() } })
  }),
)

router.post(
  '/revoke',
  asyncHandler(async (req, res) => {
    res.json({ data: await revokeRefreshToken() })
  }),
)

export default router
