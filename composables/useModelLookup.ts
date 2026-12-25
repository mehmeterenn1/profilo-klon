import type { ApiResponse, PaginatedResponse, Product, ProductSummary } from '~/types'
import { withTimeout } from '~/utils/abort'
import { getApiErrorMessage, getApiErrorStatus } from '~/utils/errors'
import { MODEL_CODE_MIN_LENGTH, modelFamily, normalizeModelCode, rankSimilarModels } from '~/utils/model-code'

type ModelLookupStatus = 'idle' | 'loading' | 'success' | 'not-found' | 'error'
type SimilarModel = Pick<ProductSummary, 'id' | 'name'>

/** Benzer modeller için okunan aday sayısı (katalogdaki en kalabalık aile 10 üründür) */
const SIMILAR_POOL_SIZE = 24
/** Öneri gecikirse "bulunamadı" yanıtı bekletilmez */
const SIMILAR_TIMEOUT_MS = 3000

/**
 * Model numarasıyla ürün sorgusu (GET /api/products/:id) — ModelLookup kullanır (/manuals, /product-label).
 *
 * - `lookup(giriş)`: numarayı normalleştirir (normalizeModelCode) ve ürünü ister. Yarış durumlarına karşı yalnızca en son
 *   sorgunun yanıtı yazılır; önceki istek iptal edilir. Sonuç yazıldıysa `true`, yerini yeni bir sorguya / sıfırlamaya
 *   bıraktıysa `false` döner (bileşen odağı yalnız `true`da taşır).
 * - 404 → `not-found` + aynı aileden en yakın modeller (`similar`, GET /api/search); öneriler alınamazsa liste boş kalır.
 *   Diğer hatalar → `error` + `errorMessage`.
 * - `code`: son sorgulanan (normalleştirilmiş) numara; başlangıçta ve `reset()` sonrasında boştur.
 * İstek yalnız çağrılınca atılır → sayfa SSG'de veri çekmeden çizilir. Bileşen ayrılınca uçuştaki istek iptal edilir.
 */
export function useModelLookup() {
  const api = useApi()
  const status = ref<ModelLookupStatus>('idle')
  const code = ref('')
  const product = shallowRef<Product | null>(null)
  const similar = shallowRef<SimilarModel[]>([])
  const errorMessage = ref('')
  let sequence = 0
  let controller: AbortController | null = null

  function reset(): void {
    sequence++
    controller?.abort()
    controller = null
    status.value = 'idle'
    code.value = ''
    product.value = null
    similar.value = []
    errorMessage.value = ''
  }

  async function findSimilar(missing: string, signal: AbortSignal): Promise<SimilarModel[]> {
    try {
      const response = await api<PaginatedResponse<ProductSummary>>('/search', {
        query: { q: modelFamily(missing), limit: SIMILAR_POOL_SIZE },
        // ofetch'in `timeout` seçeneği burada işlemez: useApi her isteğe sinyal ekler, sinyalli istekte seçenek yok sayılır
        signal: withTimeout(signal, SIMILAR_TIMEOUT_MS),
        retry: 0,
      })
      return rankSimilarModels(missing, response.data)
    } catch {
      return []
    }
  }

  async function lookup(input: string): Promise<boolean> {
    reset()
    const model = normalizeModelCode(input)
    // Boş kod /products/ liste ucuna düşerdi
    if (model.length < MODEL_CODE_MIN_LENGTH) return false

    const id = sequence
    const current = new AbortController()
    controller = current
    code.value = model
    status.value = 'loading'
    try {
      const response = await api<ApiResponse<Product>>(`/products/${encodeURIComponent(model)}`, {
        signal: current.signal,
      })
      if (id !== sequence) return false
      product.value = response.data
      status.value = 'success'
    } catch (cause: unknown) {
      if (id !== sequence) return false
      if (getApiErrorStatus(cause) === 404) {
        const models = await findSimilar(model, current.signal)
        if (id !== sequence) return false
        similar.value = models
        status.value = 'not-found'
      } else {
        errorMessage.value = getApiErrorMessage(cause, 'Sorgu şu anda yapılamıyor. Lütfen biraz sonra tekrar deneyin.')
        status.value = 'error'
      }
    }
    return true
  }

  if (getCurrentScope()) onScopeDispose(reset)

  return { status, code, product, similar, errorMessage, lookup, reset }
}
