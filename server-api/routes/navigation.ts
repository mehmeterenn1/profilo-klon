/**
 * GET /api/navigation → ApiResponse<NavItem[]> (header çekmece menüsü, 3 seviye)
 */
import express from 'express'
import type { Router } from 'express'
import { catalog } from '../lib/data'
import { cacheCatalog, methodNotAllowed, sendData } from '../lib/http'

export function navigationRouter(): Router {
  const router = express.Router()

  router
    .route('/navigation')
    .get(cacheCatalog, (_req, res) => {
      sendData(res, catalog.navigation)
    })
    .all(methodNotAllowed('GET'))

  return router
}
