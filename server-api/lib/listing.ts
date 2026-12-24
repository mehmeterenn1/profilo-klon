/**
 * Ürün listeleme ortak katmanı — GET /api/products ve GET /api/search aynı sorgu parametrelerini
 * (sort, page, limit, minPrice, maxPrice, inStock, onSale + facet filtreleri) ve aynı yanıt meta'sını kullanır.
 */
import type { Category, FacetKey, PaginationMeta, Product, ProductListMeta, ProductSort, ProductSummary } from '../../types'
import { catalog } from './data'
import { DEFAULT_FACET_KEYS } from './facets'
import { badRequest, parseBoolean, parseEnum, parseList, parseNumber, parsePositiveInt } from './http'
import type { ProductFilters } from './query'
import { ALL_FACET_KEYS, PRODUCT_SORTS, computeFacets, computePriceRange, filterProducts, paginate, sortProducts, toSummary } from './query'

export const DEFAULT_LIMIT = 12
/**
 * Tek istekte en fazla ürün. Listeleme sayfalarındaki "Daha fazla görüntüle" yüklenen sayfa sayısını URL'de tutar
 * (`page=N`) ve ilk N × 12 ürünü tek istekte ister (derin bağlantı / SSR) → 20 sayfa = 240 ürün (katalogdan fazla).
 */
export const MAX_LIMIT = 240
/** Tek facet için kabul edilen en fazla değer sayısı */
const MAX_FACET_VALUES = 30
const MAX_PRICE = 100_000_000

export interface ListingParams {
  /** Açıkça istenen sıralama; verilmediyse bağlamın doğal sırası kullanılır */
  sort: ProductSort | undefined
  page: number
  limit: number
  filters: ProductFilters
}

/**
 * Bağlamın doğal sırası (sort verilmediğinde):
 *  - 'popularity' → recommended (popülerlik azalan)
 *  - 'given'      → `ids` parametresindeki sıra (sort verilirse o uygulanır)
 *  - 'relevance'  → arama puanı; `sort=recommended` da alaka sırasını korur
 *  - 'curated'    → kampanyanın kendi ürün sırası (productIds); `sort=recommended` da bu sırayı korur
 */
export type NaturalOrder = 'popularity' | 'given' | 'relevance' | 'curated'

export interface ListingContext {
  /** Kategori/seri/kampanya/arama/ids uygulanmış bağlam kümesi (facet seçenekleri ve fiyat aralığı buradan) */
  base: readonly Product[]
  naturalOrder: NaturalOrder
  facetKeys: readonly FacetKey[]
  /** Facet başlıkları için kategori (ör. capacity → "Maksimum kapasite (kg)") */
  categorySlug: string | null
}

export function parseListingParams(query: Record<string, unknown>): ListingParams {
  const sort = parseEnum(query.sort, 'sort', PRODUCT_SORTS)
  const page = parsePositiveInt(query.page, 'page', { fallback: 1 })
  const limit = parsePositiveInt(query.limit, 'limit', { fallback: DEFAULT_LIMIT, max: MAX_LIMIT })
  const minPrice = parseNumber(query.minPrice, 'minPrice', { min: 0, max: MAX_PRICE })
  const maxPrice = parseNumber(query.maxPrice, 'maxPrice', { min: 0, max: MAX_PRICE })
  if (minPrice !== undefined && maxPrice !== undefined && minPrice > maxPrice) {
    throw badRequest('"minPrice" değeri "maxPrice" değerinden büyük olamaz.')
  }
  const inStock = parseBoolean(query.inStock, 'inStock')
  const onSale = parseBoolean(query.onSale, 'onSale')

  const facets: Partial<Record<FacetKey, string[]>> = {}
  for (const key of ALL_FACET_KEYS) {
    const values = parseList(query[key], key)
    if (values.length > MAX_FACET_VALUES) throw badRequest(`"${key}" filtresi en fazla ${MAX_FACET_VALUES} değer içerebilir.`)
    if (values.length > 0) facets[key] = values
  }

  const filters: ProductFilters = {}
  if (minPrice !== undefined) filters.minPrice = minPrice
  if (maxPrice !== undefined) filters.maxPrice = maxPrice
  if (inStock) filters.inStock = true
  if (onSale) filters.onSale = true
  if (Object.keys(facets).length > 0) filters.facets = facets
  return { sort, page, limit, filters }
}

/**
 * Facet anahtarları ve başlık kategorisi:
 * kategori verilmişse onun `facetKeys`'i; bağlamdaki tüm ürünler tek kategorideyse o kategorininki; aksi halde varsayılan.
 */
export function resolveFacetContext(
  base: readonly Product[],
  category: Category | undefined,
): Pick<ListingContext, 'facetKeys' | 'categorySlug'> {
  if (category) return { facetKeys: category.facetKeys, categorySlug: category.slug }
  const slugs = new Set(base.map((product) => product.categorySlug))
  if (slugs.size === 1) {
    const [only] = [...slugs]
    const single = only === undefined ? undefined : catalog.categoryBySlug.get(only)
    if (single) return { facetKeys: single.facetKeys, categorySlug: single.slug }
  }
  return { facetKeys: DEFAULT_FACET_KEYS, categorySlug: null }
}

function orderProducts(context: ListingContext, products: readonly Product[], sort: ProductSort | undefined): Product[] {
  const keepsOwnOrder = context.naturalOrder === 'relevance' || context.naturalOrder === 'curated'
  if (keepsOwnOrder && (sort === undefined || sort === 'recommended')) return [...products]
  if (context.naturalOrder === 'given' && sort === undefined) return [...products]
  return sortProducts(products, sort ?? 'recommended')
}

export function buildListing(
  context: ListingContext,
  params: ListingParams,
): { data: ProductSummary[]; meta: PaginationMeta & ProductListMeta } {
  const filtered = filterProducts(context.base, params.filters)
  const ordered = orderProducts(context, filtered, params.sort)
  const { items, meta } = paginate(ordered, params.page, params.limit)

  // Seçimi olan facet'ler bağlamın varsayılan listesinde olmasa da döndürülür (çip etiketleri için)
  const keys = [...context.facetKeys]
  for (const key of ALL_FACET_KEYS) {
    const selected = params.filters.facets?.[key]
    if (selected && selected.length > 0 && !keys.includes(key)) keys.push(key)
  }

  return {
    data: items.map(toSummary),
    meta: {
      ...meta,
      sort: params.sort ?? 'recommended',
      facets: computeFacets(context.base, params.filters, keys, context.categorySlug),
      priceRange: computePriceRange(context.base),
    },
  }
}
