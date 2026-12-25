/**
 * Kategori uçları:
 *  GET /api/categories            → ApiResponse<Category[]> (düz, order sıralı)
 *  GET /api/categories?tree=true  → ApiResponse<CategoryNode[]> (iç içe)
 *  GET /api/categories?home=true  → ApiResponse<Category[]> (ana sayfa vitrini, sırayla)
 *  GET /api/categories/:slug      → ApiResponse<CategoryDetail> (children + breadcrumb + links + features + promo?) / 404
 */
import express from 'express'
import type { Router } from 'express'
import type { BreadcrumbItem, Category, CategoryDetail } from '../../types'
import { catalog, getCategoryAncestry } from '../lib/data'
import { badRequest, cacheCatalog, methodNotAllowed, notFound, parseBoolean, readQuery, sendData } from '../lib/http'
import { buildCategoryTree } from '../lib/query'

export function buildBreadcrumb(category: Category): BreadcrumbItem[] {
  const ancestors = getCategoryAncestry(category.slug).filter((item) => item.slug !== category.slug)
  return [
    { label: 'Ana Sayfa', to: '/' },
    ...ancestors.map((item) => ({ label: item.name, to: `/category/${item.slug}` })),
    { label: category.name },
  ]
}

export function categoriesRouter(): Router {
  const router = express.Router()

  router
    .route('/categories')
    .get(cacheCatalog, (req, res) => {
      const query = readQuery(req)
      const tree = parseBoolean(query.tree, 'tree') ?? false
      const home = parseBoolean(query.home, 'home') ?? false
      if (tree && home) throw badRequest('"tree" ve "home" parametreleri birlikte kullanılamaz.')
      if (home) {
        sendData(res, catalog.categories.filter((category) => category.showOnHome))
        return
      }
      sendData(res, tree ? buildCategoryTree(catalog.categories) : catalog.categories)
    })
    .all(methodNotAllowed('GET'))

  router
    .route('/categories/:slug')
    .get(cacheCatalog, (req, res) => {
      const category = catalog.categoryBySlug.get(req.params.slug)
      if (!category) throw notFound(`"${req.params.slug}" kategorisi bulunamadı.`)
      const content = catalog.categoryContentBySlug.get(category.slug)
      const detail: CategoryDetail = {
        ...category,
        children: catalog.categories.filter((item) => item.parentSlug === category.slug),
        breadcrumb: buildBreadcrumb(category),
        links: content?.links ?? [],
        features: content?.features ?? [],
        promo: content?.promo,
      }
      sendData(res, detail)
    })
    .all(methodNotAllowed('GET'))

  return router
}
