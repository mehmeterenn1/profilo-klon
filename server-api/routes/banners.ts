/**
 * GET /api/banners?placement=home-hero|home-feature|home-promo|campaigns-hero → ApiResponse<Banner[]> (order'a göre)
 * placement verilmezse tümü (yerleşim sırası, sonra order). Geçersiz placement → 400.
 */
import express from 'express'
import type { Router } from 'express'
import { BANNER_PLACEMENTS, catalog } from '../lib/data'
import { cacheCatalog, methodNotAllowed, parseEnum, readQuery, sendData } from '../lib/http'

export function bannersRouter(): Router {
  const router = express.Router()

  router
    .route('/banners')
    .get(cacheCatalog, (req, res) => {
      const placement = parseEnum(readQuery(req).placement, 'placement', BANNER_PLACEMENTS)
      const banners = catalog.banners
        .filter((banner) => placement === undefined || banner.placement === placement)
        .sort(
          (a, b) =>
            BANNER_PLACEMENTS.indexOf(a.placement) - BANNER_PLACEMENTS.indexOf(b.placement) || a.order - b.order,
        )
      sendData(res, banners)
    })
    .all(methodNotAllowed('GET'))

  return router
}
