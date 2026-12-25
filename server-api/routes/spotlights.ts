/**
 * Profilo'nun içerik ("spotlight") sayfaları (kaynak: data/spotlights.json, yükleme + doğrulama: lib/spotlights.ts)
 *
 * GET /api/spotlights?area=   → ApiResponse<SpotlightSummary[]> (`order` sırası; bloklar listede yer almaz)
 *   - `area`: highlights | support | world; başka değer ya da birden çok kez gönderilen parametre → 400 BAD_REQUEST
 *   - /sitemap.xml parametresiz yanıttaki `data[].slug` alanlarını kullanır.
 * GET /api/spotlights/:slug   → ApiResponse<SpotlightPage> | 404 NOT_FOUND "Sayfa bulunamadı"
 * Diğer yöntemler → 405 METHOD_NOT_ALLOWED (Allow: GET)
 */
import express from 'express'
import type { Router } from 'express'
import { cacheCatalog, methodNotAllowed, notFound, parseEnum, readQuery, sendData } from '../lib/http'
import { SPOTLIGHT_AREAS, spotlightCatalog, toSpotlightSummary } from '../lib/spotlights'

export function spotlightsRouter(): Router {
  const router = express.Router()

  router
    .route('/spotlights')
    .get(cacheCatalog, (req, res) => {
      const area = parseEnum(readQuery(req).area, 'area', SPOTLIGHT_AREAS)
      const pages = area === undefined ? spotlightCatalog.pages : spotlightCatalog.pages.filter((page) => page.area === area)
      sendData(res, pages.map(toSpotlightSummary))
    })
    .all(methodNotAllowed('GET'))

  router
    .route('/spotlights/:slug')
    .get(cacheCatalog, (req, res) => {
      const page = spotlightCatalog.pageBySlug.get(req.params.slug)
      if (!page) throw notFound('Sayfa bulunamadı')
      sendData(res, page)
    })
    .all(methodNotAllowed('GET'))

  return router
}
