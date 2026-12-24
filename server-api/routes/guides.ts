/**
 * Satın alma rehberleri (kaynak: data/guides.json, yükleme + doğrulama: lib/guides.ts)
 *
 * GET /api/guides?category=  → ApiResponse<BuyingGuideSummary[]>
 *   - Özetler `order`'a göre sıralıdır; bölümler ve kontrol listesi liste yanıtında yer almaz.
 *   - `category`: kategori slug'ı. Üst kategori verilirse alt kategorilerin rehberleri de döner
 *     (ör. beyaz-esya → buzdolabı, derin dondurucu, çamaşır, kurutma ve bulaşık makinesi rehberleri; ankastre → fırın,
 *     ocak ve ankastre-solo rehberleri). Kategorisi `null` olan rehberler (davlumbaz, su sebili, televizyon, SSS) yalnız
 *     filtresiz listede yer alır. Katalogda olmayan ya da birden çok kez gönderilen değer → 400 BAD_REQUEST.
 *     Rehberi olmayan kategori → 200 + [].
 *   - /sitemap.xml ve nuxt.config prerender listesi parametresiz yanıttaki `data[].slug` alanlarını kullanır.
 * GET /api/guides/:slug → ApiResponse<BuyingGuide> | 404 NOT_FOUND "Rehber bulunamadı"
 * Diğer yöntemler → 405 METHOD_NOT_ALLOWED (Allow: GET)
 */
import express from 'express'
import type { Router } from 'express'
import { catalog, getCategoryScope } from '../lib/data'
import { guideCatalog, toGuideSummary } from '../lib/guides'
import { cacheCatalog, methodNotAllowed, notFound, parseEnum, readQuery, sendData } from '../lib/http'

export function guidesRouter(): Router {
  const router = express.Router()
  // Kategoriler katalog sırasıyla (400 mesajındaki geçerli değerler listesi okunaklı olsun)
  const categorySlugs = catalog.categories.map((category) => category.slug)

  router
    .route('/guides')
    .get(cacheCatalog, (req, res) => {
      const category = parseEnum(readQuery(req).category, 'category', categorySlugs)
      const scope = category === undefined ? undefined : getCategoryScope(category)
      const guides =
        scope === undefined
          ? guideCatalog.guides
          : guideCatalog.guides.filter((guide) => guide.categorySlug !== null && scope.has(guide.categorySlug))
      sendData(res, guides.map(toGuideSummary))
    })
    .all(methodNotAllowed('GET'))

  router
    .route('/guides/:slug')
    .get(cacheCatalog, (req, res) => {
      const guide = guideCatalog.guideBySlug.get(req.params.slug)
      if (!guide) throw notFound('Rehber bulunamadı')
      sendData(res, guide)
    })
    .all(methodNotAllowed('GET'))

  return router
}
