import type { Ref } from 'vue'
import type { ApiResponse, SearchSuggestions } from '~/types'
import { getApiErrorMessage } from '~/utils/errors'

const MIN_QUERY_LENGTH = 2
const DEBOUNCE_MS = 250

function normalize(value: string | null | undefined): string {
  return (value ?? '').trim().replace(/\s+/g, ' ')
}

/**
 * Arama önerileri (GET /api/search/suggestions?q=) — SearchOverlay kullanır.
 * En az 2 karakter, 250 ms debounce (useDebouncedRef), yalnızca istemcide çalışır. Yarış durumlarına karşı yalnızca
 * en son isteğin yanıtı yazılır; eski istekler iptal edilir (AbortController).
 * `pending`, yazma sırasında (debounce süresince) da true olur; kısa sorguda öneriler hemen temizlenir.
 */
export function useSearchSuggestions(query: Ref<string>) {
  const suggestions = ref<SearchSuggestions | null>(null)
  const pending = ref(false)
  const error = ref<string | null>(null)

  if (import.meta.server) return { suggestions, pending, error }

  const api = useApi()
  const debouncedQuery = useDebouncedRef(query, DEBOUNCE_MS)
  let sequence = 0
  let controller: AbortController | null = null
  /** Son istenen (veya yanıtı gösterilen) sorgu — aynı sorgu için tekrar istek atılmaz */
  let lastQuery = ''

  /** Uçuştaki isteği geçersiz kılar */
  function invalidate(): void {
    sequence++
    controller?.abort()
    controller = null
  }

  async function fetchSuggestions(q: string): Promise<void> {
    const id = ++sequence
    controller?.abort()
    const current = new AbortController()
    controller = current
    lastQuery = q
    pending.value = true
    error.value = null
    try {
      const response = await api<ApiResponse<SearchSuggestions>>('/search/suggestions', {
        query: { q },
        signal: current.signal,
      })
      if (id !== sequence) return
      suggestions.value = response.data
    } catch (cause) {
      if (id !== sequence) return
      suggestions.value = null
      lastQuery = ''
      error.value = getApiErrorMessage(cause, 'Arama önerileri yüklenemedi.')
    } finally {
      if (id === sequence) {
        pending.value = false
        controller = null
      }
    }
  }

  // Anında geri bildirim: kısa sorguda temizle; yeni sorguda debounce süresince "yükleniyor" göster.
  watch(query, (value) => {
    const q = normalize(value)
    if (q.length < MIN_QUERY_LENGTH) {
      invalidate()
      lastQuery = ''
      suggestions.value = null
      pending.value = false
      error.value = null
      return
    }
    pending.value = q !== lastQuery || controller !== null
  })

  // İstek: kullanıcı 250 ms yazmayı bırakınca.
  watch(
    debouncedQuery,
    (value) => {
      const q = normalize(value)
      if (q.length < MIN_QUERY_LENGTH || normalize(query.value) !== q) return
      if (q === lastQuery && (controller !== null || suggestions.value !== null)) {
        pending.value = controller !== null
        return
      }
      void fetchSuggestions(q)
    },
    { immediate: true },
  )

  if (getCurrentScope()) {
    onScopeDispose(invalidate)
  }

  return { suggestions, pending, error }
}
