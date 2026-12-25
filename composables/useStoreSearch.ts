import type { DealerStore, PaginatedResponse, StoreFilters } from '~/types'
import { getApiErrorMessage } from '~/utils/errors'

type StoreListResponse = PaginatedResponse<DealerStore, { cities: string[] }>

/** 12 kurgusal satıcı → sayfa başına 6 (sayfalama gerçekten kullanılır; liste panelinde 6 satır) */
const PAGE_SIZE = 6

function readParam(value: unknown): string {
  const raw: unknown = Array.isArray(value) ? value[0] : value
  return typeof raw === 'string' ? raw.trim().slice(0, 100) : ''
}

/** URL sorgusu: boş süzgeç ve ilk sayfa yazılmaz */
function toQuery(filters: StoreFilters, page: number): Record<string, string> {
  const query: Record<string, string> = {}
  if (filters.city) query.city = filters.city
  if (filters.q) query.q = filters.q
  if (page > 1) query.page = String(page)
  return query
}

/**
 * Satıcı ve servis bulucunun verisi (/stores, /service-centers): GET /api/stores?service=&city=&q=&page=&limit=
 *
 * - Süzgeçler URL'dedir: `setFilters` replace ile yazar ve 1. sayfaya döner; `goToPage` push ile gezinir (tarayıcı geri
 *   tuşu önceki sayfaya döner).
 * - useAsyncData anahtarı sorguyu içerir → sorgu değişince yeniden çekilir, yeni veri gelene kadar önceki liste görünür kalır.
 * - `service`: yalnız o hizmeti veren noktalar (`cities` de buna göre süzülür). `errorText`: yükleme hatasının yedek metni.
 *
 *   const { stores, filters, setFilters, … } = await useStoreSearch({ errorText: 'Liste yüklenemedi.' })
 */
export async function useStoreSearch(options: { service?: string; errorText: string }) {
  const route = useRoute()
  const api = useApi()

  const filters = computed<StoreFilters>(() => ({ city: readParam(route.query.city), q: readParam(route.query.q) }))
  const page = computed(() => {
    const parsed = Number.parseInt(readParam(route.query.page), 10)
    return Number.isFinite(parsed) && parsed > 0 ? parsed : 1
  })
  const params = computed<Record<string, string>>(() => ({
    ...(options.service ? { service: options.service } : {}),
    limit: String(PAGE_SIZE),
    ...toQuery(filters.value, page.value),
  }))

  const { data, status, error, refresh } = await useAsyncData(
    () => `stores-${JSON.stringify(params.value)}`,
    (_nuxtApp, { signal }) => api<StoreListResponse>('/stores', { query: params.value, signal }),
  )

  const stores = computed(() => data.value?.data ?? [])
  const cities = computed(() => data.value?.meta.cities ?? [])
  const total = computed(() => data.value?.meta.total)
  const totalPages = computed(() => data.value?.meta.totalPages ?? 0)
  const loading = computed(() => status.value === 'pending')
  const errorMessage = computed(() => (error.value ? getApiErrorMessage(error.value, options.errorText) : ''))
  /** ?page= son sayfadan büyük (eski bağlantı) */
  const pageOutOfRange = computed(
    () => !loading.value && stores.value.length === 0 && page.value > 1 && totalPages.value > 0,
  )

  async function setFilters(next: StoreFilters): Promise<void> {
    if (next.city === filters.value.city && next.q === filters.value.q) return
    await navigateTo({ query: toQuery(next, 1) }, { replace: true })
  }

  /** Yeni sayfa çizildikten sonra çözülür */
  async function goToPage(next: number): Promise<void> {
    await navigateTo({ query: toQuery(filters.value, next) })
    await nextTick()
  }

  return {
    stores,
    cities,
    total,
    page,
    totalPages,
    filters,
    loading,
    errorMessage,
    pageOutOfRange,
    refresh,
    setFilters,
    goToPage,
  }
}
