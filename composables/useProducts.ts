import type { MaybeRefOrGetter } from 'vue'
import type { PaginatedResponse, PaginationMeta, ProductListMeta, ProductQuery, ProductSummary } from '~/types'

type ProductListResponse = PaginatedResponse<ProductSummary, ProductListMeta>

function isFiniteNumber(value: number | undefined): value is number {
  return typeof value === 'number' && Number.isFinite(value)
}

/**
 * ProductQuery → GET /api/products sorgu parametreleri.
 * Anahtarlar ve facet değerleri sıralanır: aynı sorgu her zaman aynı önbellek anahtarını üretir.
 */
function toApiParams(query: ProductQuery): Record<string, string> {
  const params: Record<string, string> = {}
  if (query.category) params.category = query.category
  if (query.brand) params.brand = query.brand
  if (query.campaign) params.campaign = query.campaign
  const q = query.q?.trim()
  if (q) params.q = q
  if (query.ids && query.ids.length > 0) params.ids = query.ids.join(',')
  if (query.sort) params.sort = query.sort
  if (isFiniteNumber(query.page) && query.page > 1) params.page = String(Math.floor(query.page))
  if (isFiniteNumber(query.limit) && query.limit > 0) params.limit = String(Math.floor(query.limit))
  if (isFiniteNumber(query.minPrice)) params.minPrice = String(query.minPrice)
  if (isFiniteNumber(query.maxPrice)) params.maxPrice = String(query.maxPrice)
  if (query.inStock) params.inStock = 'true'
  if (query.onSale) params.onSale = 'true'
  for (const [key, values] of Object.entries(query.filters ?? {})) {
    const clean = [...new Set((values ?? []).filter((value) => value.trim() !== ''))].sort()
    if (clean.length > 0) params[key] = clean.join(',')
  }
  return Object.fromEntries(Object.entries(params).sort(([a], [b]) => a.localeCompare(b)))
}

/**
 * Ürün listesi (GET /api/products) — useAsyncData + useApi.
 * Önbellek anahtarı sorguya göre benzersizdir (`products-{"category":"buzdolabi",...}`); sorgu değişince
 * anahtar da değişir ve liste yeniden çekilir (yeni veri gelene kadar önceki liste görünür kalır).
 *
 * Dönüş değeri hem doğrudan kullanılabilir hem de `await` edilebilir:
 *   const { products, meta, pending, error } = await useProducts(() => ({ category: slug.value, ...filters.query.value }))
 *
 * @param options.key   önbellek anahtarı öneki (vars. 'products'); sorgu imzası sona eklenir
 * @param options.lazy  true ise istemci gezinmesinde veri beklenmeden sayfa açılır
 */
export function useProducts(query: MaybeRefOrGetter<ProductQuery>, options: { key?: string; lazy?: boolean } = {}) {
  const api = useApi()
  const params = computed(() => toApiParams(toValue(query)))
  const key = computed(() => `${options.key ?? 'products'}-${JSON.stringify(params.value)}`)

  const asyncData = useAsyncData(
    key,
    (_nuxtApp, { signal }) => api<ProductListResponse>('/products', { query: params.value, signal }),
    { lazy: options.lazy ?? false },
  )

  const products = computed<ProductSummary[]>(() => asyncData.data.value?.data ?? [])
  const meta = computed<(PaginationMeta & ProductListMeta) | null>(() => asyncData.data.value?.meta ?? null)

  const result = {
    products,
    meta,
    pending: asyncData.pending,
    error: asyncData.error,
    status: asyncData.status,
    refresh: asyncData.refresh,
  }
  return Object.assign(
    asyncData.then(() => result),
    result,
  )
}
