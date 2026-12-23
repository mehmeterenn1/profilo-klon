/**
 * Arama uçları:
 *  GET /api/search?q=&page=&limit=&sort= (+ facet/fiyat/stok filtreleri)
 *      → PaginatedResponse<ProductSummary, ProductListMeta & SearchMeta>; q zorunlu (≥ 2 karakter, aksi 400)
 *  GET /api/search/suggestions?q= → ApiResponse<SearchSuggestions> (≤ 5 ürün, ≤ 4 kategori, ≤ 5 anahtar kelime);
 *      2 karakterden kısa sorguda boş listeler
 */
import express from 'express'
import type { Router } from 'express'
import type { Category, Product, ProductListMeta, ProductSummary, SearchMeta, SearchSuggestions } from '../../types'
import { catalog } from '../lib/data'
import { badRequest, cacheCatalog, methodNotAllowed, parseString, readQuery, sendData, sendPaginated } from '../lib/http'
import { buildListing, parseListingParams, resolveFacetContext } from '../lib/listing'
import { matchCategories, searchProducts, suggestKeywords } from '../lib/query'

const MIN_QUERY_LENGTH = 2
const MAX_QUERY_LENGTH = 100

/**
 * Adı sorguyla eşleşen kategoriler; hiçbiri yoksa sonuçların en çok bulunduğu kategoriler (en fazla `limit`).
 */
export function findMatchedCategories(query: string, results: readonly Product[], limit: number): Pick<Category, 'slug' | 'name'>[] {
  const byName = matchCategories(catalog.categories, query)
  let picked: Category[] = byName
  if (picked.length === 0) {
    const counts = new Map<string, number>()
    for (const product of results) counts.set(product.categorySlug, (counts.get(product.categorySlug) ?? 0) + 1)
    picked = [...counts.entries()]
      .map(([slug, count]) => ({ category: catalog.categoryBySlug.get(slug), count }))
      .filter((entry): entry is { category: Category; count: number } => entry.category !== undefined)
      .sort((a, b) => b.count - a.count || a.category.order - b.category.order)
      .map((entry) => entry.category)
  }
  return picked.slice(0, limit).map((category) => ({ slug: category.slug, name: category.name }))
}

function readSearchQuery(value: unknown): string {
  const q = parseString(value, 'q') ?? ''
  if (q.length > MAX_QUERY_LENGTH) throw badRequest(`Arama terimi en fazla ${MAX_QUERY_LENGTH} karakter olabilir.`)
  return q
}

export function searchRouter(): Router {
  const router = express.Router()

  router
    .route('/search')
    .get(cacheCatalog, (req, res) => {
      const query = readQuery(req)
      const q = readSearchQuery(query.q)
      if (q.length < MIN_QUERY_LENGTH) throw badRequest(`Arama terimi en az ${MIN_QUERY_LENGTH} karakter olmalıdır.`)
      const params = parseListingParams(query)
      const base = searchProducts(catalog.products, q).map((hit) => hit.item)
      const { data, meta } = buildListing({ base, naturalOrder: 'relevance', ...resolveFacetContext(base, undefined) }, params)
      sendPaginated<ProductSummary, ProductListMeta & SearchMeta>(res, data, {
        ...meta,
        query: q,
        matchedCategories: findMatchedCategories(q, base, 6),
      })
    })
    .all(methodNotAllowed('GET'))

  router
    .route('/search/suggestions')
    .get(cacheCatalog, (req, res) => {
      const q = readSearchQuery(readQuery(req).q)
      if (q.length < MIN_QUERY_LENGTH) {
        const empty: SearchSuggestions = { query: q, products: [], categories: [], keywords: [] }
        sendData(res, empty)
        return
      }
      const results = searchProducts(catalog.products, q).map((hit) => hit.item)
      const suggestions: SearchSuggestions = {
        query: q,
        products: results.slice(0, 5).map((product) => ({
          id: product.id,
          name: product.name,
          image: product.image,
          price: product.price,
          categorySlug: product.categorySlug,
        })),
        categories: findMatchedCategories(q, results, 4),
        keywords: suggestKeywords(catalog.products, catalog.categories, q, 5),
      }
      sendData(res, suggestions)
    })
    .all(methodNotAllowed('GET'))

  return router
}
