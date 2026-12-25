/**
 * GET /api/health — sağlık kontrolü (modules/build-api.ts derlemeden önce API'nin açık olduğunu bununla anlar).
 */
import express from 'express'
import type { Router } from 'express'
import type { HealthStatus } from '../../types'
import { getDataCounts } from '../lib/data'
import { methodNotAllowed, noStore, sendData } from '../lib/http'

export function healthRouter(): Router {
  const router = express.Router()

  router
    .route('/health')
    .get(noStore, (_req, res) => {
      const body: HealthStatus = { status: 'ok', uptime: Math.round(process.uptime()), counts: getDataCounts() }
      sendData(res, body)
    })
    .all(methodNotAllowed('GET'))

  return router
}
