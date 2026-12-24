/**
 * Global katalog verisi: navigasyon menüsü, kategoriler, seriler (markalar) ve son bakılan ürünler.
 * app.vue → callOnce('catalog-bootstrap', () => useCatalogStore().bootstrap()) ile SSR'da bir kez yüklenir;
 * header/footer/çekmece organizmaları bu store'dan okur.
 */
import type { ApiResponse, Brand, Category, NavItem } from '~/types'
import { getApiErrorMessage } from '~/utils/errors'

/** Son bakılan ürünler (localStorage; arama katmanındaki "En son görüntülenen ürünler", Profilo gibi en çok 12) */
const RECENT_PRODUCTS_KEY = 'profilo:recent-products'
const MAX_RECENT_PRODUCTS = 12

function byOrder(a: Category, b: Category): number {
  return a.order - b.order
}

function readRecentIds(): string[] {
  try {
    const raw = window.localStorage.getItem(RECENT_PRODUCTS_KEY)
    const parsed: unknown = raw ? JSON.parse(raw) : []
    if (!Array.isArray(parsed)) return []
    const entries: unknown[] = parsed
    return entries.filter((entry): entry is string => typeof entry === 'string' && entry !== '').slice(0, MAX_RECENT_PRODUCTS)
  } catch {
    return []
  }
}

function writeRecentIds(ids: string[]): void {
  try {
    window.localStorage.setItem(RECENT_PRODUCTS_KEY, JSON.stringify(ids))
  } catch {
    // Depolama kapalı/dolu olabilir (gizli mod) — son bakılanlar yalnızca bellekte tutulur.
  }
}

export const useCatalogStore = defineStore('catalog', () => {
  const config = useRuntimeConfig()

  // ── state ────────────────────────────────────────────────────────────────
  const navigation = ref<NavItem[]>([])
  const categories = ref<Category[]>([])
  const brands = ref<Brand[]>([])
  const recentlyViewed = ref<string[]>([])
  const loaded = ref(false)
  const error = ref<string | null>(null)

  // ── getters ──────────────────────────────────────────────────────────────
  /** Ana kategoriler (parentSlug = null), sıralı */
  const rootCategories = computed(() => categories.value.filter((category) => category.parentSlug === null).sort(byOrder))
  /** Ana sayfa vitrinindeki kategoriler (API sırası korunur) */
  const homeCategories = computed(() => categories.value.filter((category) => category.showOnHome))
  /** Alt kategorisi olmayan (ürün listelenen) kategoriler */
  const leafCategories = computed(() => {
    const parents = new Set(categories.value.map((category) => category.parentSlug).filter((slug) => slug !== null))
    return categories.value.filter((category) => !parents.has(category.slug))
  })

  function categoryBySlug(slug: string): Category | null {
    return categories.value.find((category) => category.slug === slug) ?? null
  }

  function childrenOf(slug: string): Category[] {
    return categories.value.filter((category) => category.parentSlug === slug).sort(byOrder)
  }

  function brandBySlug(slug: string): Brand | null {
    return brands.value.find((brand) => brand.slug === slug) ?? null
  }

  // ── actions ──────────────────────────────────────────────────────────────
  let pending: Promise<void> | null = null

  async function load(): Promise<void> {
    const api = $fetch.create({ baseURL: config.public.apiBase })
    const [navResult, categoryResult, brandResult] = await Promise.allSettled([
      api<ApiResponse<NavItem[]>>('/navigation'),
      api<ApiResponse<Category[]>>('/categories'),
      api<ApiResponse<Brand[]>>('/brands'),
    ])
    if (navResult.status === 'fulfilled') navigation.value = navResult.value.data
    if (categoryResult.status === 'fulfilled') categories.value = categoryResult.value.data
    if (brandResult.status === 'fulfilled') brands.value = brandResult.value.data

    const failure = [navResult, categoryResult, brandResult].find((result) => result.status === 'rejected')
    if (failure && failure.status === 'rejected') {
      error.value = getApiErrorMessage(failure.reason, 'Menü ve kategori bilgileri yüklenemedi.')
      console.warn('[catalog] Katalog verisi yüklenemedi:', failure.reason)
      return
    }
    error.value = null
    loaded.value = true
  }

  /**
   * Navigasyon + kategoriler + seriler (paralel). Hata fırlatmaz: `error` doldurulur ve site çalışmaya devam eder;
   * başarılı yüklemeden sonra tekrar çağrılırsa istek atmaz.
   */
  function bootstrap(): Promise<void> {
    if (loaded.value) return Promise.resolve()
    if (!pending) {
      pending = load()
        .catch((cause: unknown) => {
          error.value = getApiErrorMessage(cause, 'Menü ve kategori bilgileri yüklenemedi.')
        })
        .finally(() => {
          pending = null
        })
    }
    return pending
  }

  let recentLoaded = false

  /** Son bakılan ürünleri localStorage'dan yükler (yalnızca istemci; persistence eklentisi çağırır) */
  function loadRecentlyViewed(): void {
    if (import.meta.server || recentLoaded) return
    recentLoaded = true
    recentlyViewed.value = readRecentIds()
  }

  /** Ürünü son bakılanların başına ekler (en fazla 12; yalnızca istemci — persistence eklentisi ürün detayında çağırır) */
  function addRecentlyViewed(id: string): void {
    if (import.meta.server || !id) return
    loadRecentlyViewed()
    recentlyViewed.value = [id, ...recentlyViewed.value.filter((entry) => entry !== id)].slice(0, MAX_RECENT_PRODUCTS)
    writeRecentIds(recentlyViewed.value)
  }

  function clearRecentlyViewed(): void {
    if (import.meta.server) return
    recentlyViewed.value = []
    writeRecentIds([])
  }

  return {
    navigation,
    categories,
    brands,
    recentlyViewed,
    loaded,
    error,
    rootCategories,
    homeCategories,
    leafCategories,
    categoryBySlug,
    childrenOf,
    brandBySlug,
    bootstrap,
    loadRecentlyViewed,
    addRecentlyViewed,
    clearRecentlyViewed,
  }
})
