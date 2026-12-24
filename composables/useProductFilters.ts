import type { MaybeRefOrGetter } from 'vue'
import type { LocationQuery, LocationQueryRaw, LocationQueryValue } from 'vue-router'
import type { ActiveFilterChip, FacetKey, ProductFacet, ProductQuery, ProductSort } from '~/types'
import { formatPrice } from '~/utils/format'

const FACET_KEYS: readonly FacetKey[] = ['energyClass', 'capacity', 'spinSpeed', 'color', 'size', 'type', 'feature']
const SORT_VALUES: readonly ProductSort[] = [
  'recommended',
  'price-asc',
  'price-desc',
  'best-selling',
  'most-reviewed',
  'rating',
  'newest',
  'discount',
  'name-asc',
]
const DEFAULT_SORT: ProductSort = 'recommended'
/** Tek istekte istenebilecek en fazla ürün (API `MAX_LIMIT` ile aynı): "Daha fazla görüntüle" en çok bu kadar yükler */
const MAX_LOADED_ITEMS = 240
/** Bu composable'ın yönettiği URL sorgu anahtarları (diğerleri — ör. arama `q` — korunur) */
const MANAGED_KEYS: ReadonlySet<string> = new Set(['sort', 'page', 'minPrice', 'maxPrice', 'inStock', 'onSale', ...FACET_KEYS])

type QueryValue = LocationQueryValue | LocationQueryValue[] | undefined

function firstValue(value: QueryValue): string | undefined {
  const raw = Array.isArray(value) ? value[0] : value
  return typeof raw === 'string' && raw.trim() !== '' ? raw.trim() : undefined
}

/** "a,b" veya tekrarlanan anahtar (?color=a&color=b) → ['a', 'b'] */
function listValues(value: QueryValue): string[] {
  const raw = Array.isArray(value) ? value : [value]
  const values = raw
    .flatMap((entry) => (typeof entry === 'string' ? entry.split(',') : []))
    .map((entry) => entry.trim())
    .filter((entry) => entry !== '')
  return [...new Set(values)]
}

function toSort(value: string | undefined): ProductSort | undefined {
  return SORT_VALUES.find((sort) => sort === value)
}

function toPositiveInt(value: string | undefined): number | undefined {
  const parsed = Number(value)
  return Number.isInteger(parsed) && parsed > 0 ? parsed : undefined
}

function toPrice(value: string | number | undefined): number | undefined {
  if (value === undefined || value === '') return undefined
  const parsed = Number(value)
  return Number.isFinite(parsed) && parsed >= 0 ? Math.round(parsed) : undefined
}

/** route.query → ProductQuery (yalnız filtre/sıralama/sayfa alanları) */
function parseRouteQuery(query: LocationQuery): ProductQuery {
  const result: ProductQuery = {}
  const sort = toSort(firstValue(query.sort))
  if (sort) result.sort = sort
  const page = toPositiveInt(firstValue(query.page))
  if (page && page > 1) result.page = page

  let minPrice = toPrice(firstValue(query.minPrice))
  let maxPrice = toPrice(firstValue(query.maxPrice))
  if (minPrice !== undefined && maxPrice !== undefined && minPrice > maxPrice) [minPrice, maxPrice] = [maxPrice, minPrice]
  if (minPrice !== undefined) result.minPrice = minPrice
  if (maxPrice !== undefined) result.maxPrice = maxPrice

  if (firstValue(query.inStock) === 'true') result.inStock = true
  if (firstValue(query.onSale) === 'true') result.onSale = true

  const filters: Partial<Record<FacetKey, string[]>> = {}
  for (const key of FACET_KEYS) {
    const values = listValues(query[key])
    if (values.length > 0) filters[key] = values
  }
  if (Object.keys(filters).length > 0) result.filters = filters
  return result
}

/** Mevcut sorgudaki yönetilmeyen anahtarlar korunur, filtre durumu `next`'ten yazılır */
function buildRouteQuery(current: LocationQuery, next: ProductQuery): LocationQueryRaw {
  const query: LocationQueryRaw = {}
  for (const [key, value] of Object.entries(current)) {
    if (!MANAGED_KEYS.has(key)) query[key] = value
  }
  if (next.sort && next.sort !== DEFAULT_SORT) query.sort = next.sort
  if (next.page && next.page > 1) query.page = String(next.page)
  if (next.minPrice !== undefined) query.minPrice = String(next.minPrice)
  if (next.maxPrice !== undefined) query.maxPrice = String(next.maxPrice)
  if (next.inStock) query.inStock = 'true'
  if (next.onSale) query.onSale = 'true'
  for (const key of FACET_KEYS) {
    const values = next.filters?.[key]
    if (values && values.length > 0) query[key] = values.join(',')
  }
  return query
}

/** Çip etiketi Profilo gibi "Başlık: Değer" (ör. "Renk: Siyah"); başlık bilinmiyorsa yalnız değer */
function chipLabel(title: string | undefined, value: string): string {
  return title ? `${title}: ${value}` : value
}

function priceLabel(min: number | undefined, max: number | undefined): string {
  if (min !== undefined && max !== undefined) return `${formatPrice(min)} - ${formatPrice(max)}`
  if (min !== undefined) return `${formatPrice(min)} ve üzeri`
  return `${formatPrice(max ?? 0)} ve altı`
}

/**
 * Kategori/arama/seri sayfalarında filtre, sıralama ve sayfa durumunu URL sorgusuyla senkron tutar.
 *
 * URL anahtarları: sort, page, minPrice, maxPrice, inStock, onSale ve facet anahtarları
 * (energyClass, capacity, spinSpeed, color, size, type, feature — virgülle ayrılmış değerler).
 * Filtre veya sıralama değişince sayfa 1'e döner. Filtre/sıralama `navigateTo({ query }, { replace: true })` ile geçerli
 * geçmiş kaydını günceller.
 *
 * Sayfalama Profilo gibi "Daha fazla görüntüle" ile yapılır: `page` YÜKLENEN sayfa sayısıdır (page=3 → ilk 36 ürün).
 * `listingQuery(pageSize)` API'ye ilk `page × pageSize` ürünü tek istekte (sayfa 1) isteyen sorguyu verir → derin
 * bağlantı, yenileme ve SSR aynı listeyi çizer. `loadMore()` bir sayfa daha yükler (replace: geçmiş şişmez; Profilo'da
 * adres hiç değişmez). `setPage` geriye dönük uyum için durur (push).
 *
 * @param facets API'nin döndürdüğü facet listesi (meta.facets) — aktif filtre çiplerinin etiketleri buradan
 *               okunur (ör. '11-kg' → '11 kg'); verilmezse değerin kendisi gösterilir.
 */
export function useProductFilters(facets?: MaybeRefOrGetter<ProductFacet[] | null | undefined>) {
  const route = useRoute()

  const query = computed<ProductQuery>(() => parseRouteQuery(route.query))

  function facetOptionLabel(key: FacetKey, value: string): string {
    const facet = (toValue(facets) ?? []).find((entry) => entry.key === key)
    return chipLabel(facet?.label, facet?.options.find((option) => option.value === value)?.label ?? value)
  }

  const activeFilters = computed<ActiveFilterChip[]>(() => {
    const current = query.value
    const chips: ActiveFilterChip[] = []
    for (const key of FACET_KEYS) {
      for (const value of current.filters?.[key] ?? []) {
        chips.push({ key, value, label: facetOptionLabel(key, value) })
      }
    }
    if (current.minPrice !== undefined || current.maxPrice !== undefined) {
      chips.push({
        key: 'price',
        value: `${current.minPrice ?? ''}-${current.maxPrice ?? ''}`,
        label: chipLabel('Fiyat', priceLabel(current.minPrice, current.maxPrice)),
      })
    }
    if (current.inStock) chips.push({ key: 'inStock', value: 'true', label: 'Stokta olanlar' })
    if (current.onSale) chips.push({ key: 'onSale', value: 'true', label: 'İndirimli ürünler' })
    return chips
  })

  const hasActiveFilters = computed(() => activeFilters.value.length > 0)

  /**
   * Filtre/sıralama değişiklikleri geçmişi şişirmesin diye geçerli kaydın yerine yazılır (replace); sayfa geçişleri
   * ise yeni kayıt ekler (`push`) → tarayıcının geri tuşu önceki sayfaya döner.
   */
  async function apply(next: ProductQuery, options: { push?: boolean } = {}): Promise<void> {
    await navigateTo({ query: buildRouteQuery(route.query, next) }, { replace: options.push !== true })
  }

  /** Filtre değişiklikleri sayfayı sıfırlar */
  function withoutPage(next: ProductQuery): ProductQuery {
    const { page: _page, ...rest } = next
    return rest
  }

  function setFilter(key: FacetKey, values: string[]): Promise<void> {
    const filters: Partial<Record<FacetKey, string[]>> = { ...query.value.filters }
    const clean = [...new Set(values.map((value) => value.trim()).filter((value) => value !== ''))]
    if (clean.length > 0) filters[key] = clean
    else delete filters[key]
    return apply(withoutPage({ ...query.value, filters }))
  }

  function toggleFilterValue(key: FacetKey, value: string): Promise<void> {
    const current = query.value.filters?.[key] ?? []
    return setFilter(key, current.includes(value) ? current.filter((entry) => entry !== value) : [...current, value])
  }

  function setSort(sort: ProductSort): Promise<void> {
    return apply(withoutPage({ ...query.value, sort }))
  }

  function setPage(page: number): Promise<void> {
    const next = Math.max(1, Math.floor(page) || 1)
    return apply({ ...query.value, page: next }, { push: true })
  }

  /** Yüklenen sayfa sayısı (URL `page`, en az 1) */
  const pagesLoaded = computed(() => query.value.page ?? 1)

  /**
   * "Daha fazla görüntüle" için API sorgusu: filtre + sıralama, `page` yerine ilk `page × pageSize` ürün
   * (en fazla MAX_LOADED_ITEMS). Sayfa kendi bağlamını (category, brand, campaign, q) ekler.
   */
  function listingQuery(pageSize: number): ProductQuery {
    const size = Math.max(1, Math.floor(pageSize) || 1)
    const next: ProductQuery = { ...query.value, limit: Math.min(pagesLoaded.value * size, Math.max(size, MAX_LOADED_ITEMS)) }
    delete next.page
    return next
  }

  /** Bir sayfa daha yükler (`page` + 1); geçerli geçmiş kaydının yerine yazılır */
  function loadMore(): Promise<void> {
    return apply({ ...query.value, page: pagesLoaded.value + 1 })
  }

  function setPriceRange(min?: number, max?: number): Promise<void> {
    let nextMin = toPrice(min)
    let nextMax = toPrice(max)
    if (nextMin !== undefined && nextMax !== undefined && nextMin > nextMax) [nextMin, nextMax] = [nextMax, nextMin]
    const { minPrice: _min, maxPrice: _max, ...rest } = query.value
    const next: ProductQuery = { ...rest }
    if (nextMin !== undefined) next.minPrice = nextMin
    if (nextMax !== undefined) next.maxPrice = nextMax
    return apply(withoutPage(next))
  }

  function setInStock(value: boolean): Promise<void> {
    const { inStock: _inStock, ...rest } = query.value
    return apply(withoutPage(value ? { ...rest, inStock: true } : rest))
  }

  function setOnSale(value: boolean): Promise<void> {
    const { onSale: _onSale, ...rest } = query.value
    return apply(withoutPage(value ? { ...rest, onSale: true } : rest))
  }

  /** FilterChips `remove(chip)` olayı için: çipe karşılık gelen filtreyi kaldırır */
  function removeFilter(chip: ActiveFilterChip): Promise<void> {
    switch (chip.key) {
      case 'price':
        return setPriceRange(undefined, undefined)
      case 'inStock':
        return setInStock(false)
      case 'onSale':
        return setOnSale(false)
      default: {
        const current = query.value.filters?.[chip.key] ?? []
        return setFilter(chip.key, current.filter((entry) => entry !== chip.value))
      }
    }
  }

  /** Tüm filtreleri temizler; sıralama ve yönetilmeyen anahtarlar (ör. `q`) korunur */
  function clearAll(): Promise<void> {
    const next: ProductQuery = {}
    if (query.value.sort) next.sort = query.value.sort
    return apply(next)
  }

  return {
    query,
    activeFilters,
    hasActiveFilters,
    setFilter,
    toggleFilterValue,
    setSort,
    setPage,
    pagesLoaded,
    listingQuery,
    loadMore,
    setPriceRange,
    setInStock,
    setOnSale,
    removeFilter,
    clearAll,
  }
}
