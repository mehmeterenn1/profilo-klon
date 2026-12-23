/**
 * Seri ("marka") uçları — Profilo tek markalı olduğundan öne çıkan seriler:
 *  GET /api/brands        → ApiResponse<Brand[]>
 *  GET /api/brands/:slug  → ApiResponse<Brand> / 404
 */
import express from 'express'
import type { Router } from 'express'
import { catalog } from '../lib/data'
import { cacheCatalog, methodNotAllowed, notFound, sendData } from '../lib/http'

export function brandsRouter(): Router {
  const router = express.Router()

  router
    .route('/brands')
    .get(cacheCatalog, (_req, res) => {
      sendData(res, catalog.brands)
    })
    .all(methodNotAllowed('GET'))

  router
    .route('/brands/:slug')
    .get(cacheCatalog, (req, res) => {
      const brand = catalog.brandBySlug.get(req.params.slug)
      if (!brand) throw notFound(`"${req.params.slug}" serisi bulunamadı.`)
      sendData(res, brand)
    })
    .all(methodNotAllowed('GET'))

  return router
}
