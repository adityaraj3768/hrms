import { createApp } from './app.js'
import { config } from './config/index.js'
import { logger } from './lib/logger.js'
import { tokenStore } from './zoho/token-store.js'
import { normalizeDc } from './zoho/dc.js'

const app = createApp()

const server = app.listen(config.port, () => {
  logger.info(`HRMS backend listening on http://localhost:${config.port}`)

  if (config.demoMode) {
    const reason =
      config.demoSetting === 'on'
        ? 'DEMO_MODE=on'
        : 'no Zoho client credentials and/or refresh token found'

    logger.warn(`Running in DEMO mode (${reason}) — serving in-memory fixtures, not Zoho data.`)
    logger.warn('Fill in backend/.env and restart to talk to a real Zoho Recruit org.')
    return
  }

  const { refreshToken, dc } = tokenStore.get()
  logger.info(`Zoho Recruit: data centre ${normalizeDc(dc ?? config.zoho.dc)}`)

  if (!refreshToken) {
    logger.warn(
      `No refresh token stored. Grant access at http://localhost:${config.port}/api/auth/authorize`,
    )
  }
})

/** Finish in-flight requests before exiting so a deploy never drops a response. */
function shutdown(signal) {
  logger.info(`${signal} received; shutting down`)

  server.close(() => process.exit(0))
  setTimeout(() => process.exit(1), 10_000).unref()
}

process.on('SIGTERM', () => shutdown('SIGTERM'))
process.on('SIGINT', () => shutdown('SIGINT'))

process.on('unhandledRejection', (reason) => {
  logger.error('Unhandled promise rejection', { reason: String(reason) })
})
