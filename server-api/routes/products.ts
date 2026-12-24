/**
 * Ürün uçları:
 *  GET /api/products              → PaginatedResponse<ProductSummary, ProductListMeta>
 *  GET /api/products/:id          → ApiResponse<Product> / 404
 *  GET /api/products/:id/similar  → ApiResponse<ProductSummary[]>
 */
import express from 'express'
import type { Router } from 'express'
import type { Product, ProductListMeta, ProductSummary } from '../../types'
import { catalog, getCategoryAncestry, getCategoryScope, productInBrand } from '../lib/data'
import {
  badRequest,
  cacheCatalog,
  methodNotAllowed,
  notFound,
  parseList,
  parsePositiveInt,
  parseString,
  readQuery,
  sendData,
  sendPaginated,
} from '../lib/http'
import type { NaturalOrder } from '../lib/listing'
import { buildListing, parseListingParams, resolveFacetContext } from '../lib/listing'
import { searchProducts, toSummary } from '../lib/query'

const MAX_IDS = 100
const MAX_QUERY_LENGTH = 100

/** Ürün kodu ile arama (büyük/küçük harf duyarsız) */
export function findProduct(id: string): Product | undefined {
  return catalog.productById.get(id) ?? catalog.productById.get(id.trim().toUpperCase())
}

/** Aynı kategoride fiyatça en yakın ürünler; yetmezse aynı ana kategoriden tamamlanır */
export function findSimilarProducts(product: Product, limit: number): Product[] {
  const distance = (candidate: Product): number => Math.abs(candidate.price - product.price)
  const byCloseness = (a: Product, b: Product): number =>
    distance(a) - distance(b) || b.popularity - a.popularity || a.id.localeCompare(b.id)

  const result = catalog.products
    .filter((candidate) => candidate.id !== product.id && candidate.categorySlug === product.categorySlug)
    .sort(byCloseness)
  if (result.length < limit) {
    const [root] = getCategoryAncestry(product.categorySlug)
    if (root && root.slug !== product.categorySlug) {
      const scope = getCategoryScope(root.slug)
      const extra = catalog.products
        .filter((candidate) => candidate.categorySlug !== product.categorySlug && scope.has(candidate.categorySlug))
        .sort(byCloseness)
      result.push(...extra)
    }
  }
  return result.slice(0, limit)
}

export function productsRouter(): Router {
  const router = express.Router()

  router
    .route('/products')
    .get(cacheCatalog, (req, res) => {
      const query = readQuery(req)
      const categorySlug = parseString(query.category, 'category')
      const brandSlug = parseString(query.brand, 'brand')
      const campaignSlug = parseString(query.campaign, 'campaign')
      const q = parseString(query.q, 'q')
      if (q !== undefined && q.length > MAX_QUERY_LENGTH) throw badRequest(`"q" en fazla ${MAX_QUERY_LENGTH} karakter olabilir.`)
      const ids = parseList(query.ids, 'ids')
      if (ids.length > MAX_IDS) throw badRequest(`"ids" en fazla ${MAX_IDS} ürün kodu içerebilir.`)
      const params = parseListingParams(query)

      // Bağlam kümesi: bilinmeyen kategori/seri/kampanya boş liste üretir (404 değil — filtre sonucu)
      let base: Product[] = catalog.products
      let naturalOrder: NaturalOrder = 'popularity'
      const category = categorySlug === undefined ? undefined : catalog.categoryBySlug.get(categorySlug)
      if (categorySlug !== undefined) {
        const scope = category ? getCategoryScope(category.slug) : new Set<string>()
        base = base.filter((product) => scope.has(product.categorySlug))
      }
      if (brandSlug !== undefined) {
        base = base.filter((product) => productInBrand(product, brandSlug))
      }
      if (campaignSlug !== undefined) {
        // Kampanyanın kendi sırası (Profilo kampanya listesinin varsayılan sırası): productIds sırası korunur
        const byId = new Map(base.map((product) => [product.id, product]))
        const members = catalog.campaignBySlug.get(campaignSlug)?.productIds ?? []
        base = members.flatMap((id) => {
          const product = byId.get(id)
          return product ? [product] : []
        })
        naturalOrder = 'curated'
      }
      if (ids.length > 0) {
        const byId = new Map(base.map((product) => [product.id.toUpperCase(), product]))
        const ordered: Product[] = []
        for (const id of ids) {
          const product = byId.get(id.toUpperCase())
          if (product && !ordered.includes(product)) ordered.push(product)
        }
        base = ordered
        naturalOrder = 'given'
      }
      if (q !== undefined) {
        base = searchProducts(base, q).map((hit) => hit.item)
        naturalOrder = 'relevance'
      }

      const { data, meta } = buildListing({ base, naturalOrder, ...resolveFacetContext(base, category) }, params)
      sendPaginated<ProductSummary, ProductListMeta>(res, data, meta)
    })
    .all(methodNotAllowed('GET'))

  router
    .route('/products/:id')
    .get(cacheCatalog, (req, res) => {
      const product = findProduct(req.params.id)
      if (!product) throw notFound(`"${req.params.id}" kodlu ürün bulunamadı.`)
      sendData(res, product)
    })
    .all(methodNotAllowed('GET'))

  router
    .route('/products/:id/similar')
    .get(cacheCatalog, (req, res) => {
      const limit = parsePositiveInt(readQuery(req).limit, 'limit', { fallback: 8, max: 24 })
      const product = findProduct(req.params.id)
      if (!product) throw notFound(`"${req.params.id}" kodlu ürün bulunamadı.`)
      sendData(res, findSimilarProducts(product, limit).map(toSummary))
    })
    .all(methodNotAllowed('GET'))

  return router
}
