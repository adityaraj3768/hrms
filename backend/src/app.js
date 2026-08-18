import express from 'express'
import cors from 'cors'
import { config } from './config/index.js'
import { logger } from './lib/logger.js'
import routes from './routes/index.js'
import { errorHandler, notFoundHandler } from './middleware/error.js'

export function createApp() {
  const app = express()

  // Behind a proxy (or `vite` dev proxy) so req.ip and redirects stay correct.
  app.set('trust proxy', true)
  app.disable('x-powered-by')

  app.use(
    cors({
      origin(origin, callback) {
        // Same-origin and non-browser callers (curl, health checks) send no Origin.
        if (!origin || config.corsOrigins.includes(origin)) return callback(null, true)
        return callback(new Error(`Origin ${origin} is not allowed by CORS_ORIGIN`))
      },
      credentials: true,
    }),
  )

  app.use(express.json({ limit: '1mb' }))

  app.use((req, res, next) => {
    const startedAt = process.hrtime.bigint()

    res.on('finish', () => {
      const ms = Number(process.hrtime.bigint() - startedAt) / 1e6
      const line = `${req.method} ${req.originalUrl} ${res.statusCode} ${ms.toFixed(0)}ms`
      if (res.statusCode >= 500) logger.error(line)
      else if (res.statusCode >= 400) logger.warn(line)
      else logger.debug(line)
    })

    next()
  })

  app.use('/api', routes)

  app.use(notFoundHandler)
  app.use(errorHandler)

  return app
}

export default createApp
