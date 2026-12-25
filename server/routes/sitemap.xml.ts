/**
 * GET /sitemap.xml — arama motorları için site haritası.
 *
 * - Statik kısım: nuxt.config.ts routeRules'taki sabit SSR/SSG yolları (CSR ve /search hariç; utils/site-map.ts).
 * - Dinamik kısım: Express katalog API'sinden kategoriler, seriler, kampanyalar, satın alma rehberleri, içerik sayfaları ve ürünler
 *   (ürünler sayfa sayfa okunur; API en fazla 48 kayıt döndürür).
 * - Bir API çağrısı başarısız olursa o grup atlanır; harita 500 yerine kısmi döner (statik sayfalar her zaman vardır).
 * `nuxt build`/`generate` sırasında prerender edilir (nuxt.config → nitro.prerender.routes).
 */
import { defineEventHandler, setResponseHeader } from 'h3'
import { $fetch } from 'ofetch'
import type { ApiResponse, PaginatedResponse, ProductSummary } from '../../types'
import { renderSitemap, staticPathsFromRules } from '../../utils/site-map'
import { readSiteConfig } from '../utils/site-config'

/** API'nin sayfa başına izin verdiği en büyük kayıt sayısı (server-api/lib/listing.ts → MAX_LIMIT) */
const PAGE_LIMIT = 48
/** Sonsuz döngüye karşı üst sınır (48 × 20 = 960 ürün) */
const MAX_PAGES = 20

/** Kategori, seri, kampanya ve rehber kayıtlarının harita için gereken alanı */
interface SlugItem {
  slug: string
}

async function listSlugs(apiBase: string, resource: string, prefix: string): Promise<string[]> {
  try {
    const response = await $fetch<ApiResponse<SlugItem[]>>(`${apiBase}/${resource}`, { query: { limit: PAGE_LIMIT } })
    return response.data.map((item) => `${prefix}/${item.slug}`)
  } catch {
    return []
  }
}

async function listProductPaths(apiBase: string): Promise<string[]> {
  const paths: string[] = []
  try {
    for (let page = 1; page <= MAX_PAGES; page++) {
      const response = await $fetch<PaginatedResponse<ProductSummary>>(`${apiBase}/products`, {
        query: { page, limit: PAGE_LIMIT },
      })
      paths.push(...response.data.map((product) => `/product/${product.id}`))
      if (!response.meta.hasNext) break
    }
  } catch {
    // Kısmi liste korunur.
  }
  return paths
}

export default defineEventHandler(async (event) => {
  const { siteUrl, apiBase, rules } = readSiteConfig(event)

  const [categories, brands, campaigns, guides, spotlights, products] = await Promise.all([
    listSlugs(apiBase, 'categories', '/category'),
    listSlugs(apiBase, 'brands', '/brand'),
    listSlugs(apiBase, 'campaigns', '/campaigns'),
    listSlugs(apiBase, 'guides', '/buying-guides'),
    listSlugs(apiBase, 'spotlights', '/spotlight'),
    listProductPaths(apiBase),
  ])

  setResponseHeader(event, 'content-type', 'application/xml; charset=utf-8')
  return renderSitemap(siteUrl, [
    ...staticPathsFromRules(rules),
    ...categories,
    ...brands,
    ...campaigns,
    ...guides,
    ...spotlights,
    ...products,
  ])
})

