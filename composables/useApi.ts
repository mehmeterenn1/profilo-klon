import type { $Fetch } from 'nitropack/types'

/** Bağlantıyı açık tutup yanıt vermeyen API sayfayı sonsuza dek bekletmesin: süre dolunca hata durumu gösterilir */
const REQUEST_TIMEOUT_MS = 10_000

/**
 * Express katalog API'si (server-api/) için yapılandırılmış $fetch örneği.
 * baseURL = runtimeConfig.public.apiBase (NUXT_PUBLIC_API_BASE, vars. http://localhost:3001/api)
 *
 * Kullanım (sayfada): useAsyncData('product-' + id, () => useApi()<ApiResponse<Product>>(`/products/${id}`))
 * Hatalar utils/errors.ts → getApiErrorMessage(error) ile Türkçe mesaja çevrilir.
 */
export function useApi(): $Fetch {
  const config = useRuntimeConfig()
  return $fetch.create({
    baseURL: config.public.apiBase,
    onRequest({ options }) {
      // Derlemede (prerender) sınır yok: yavaş bilgisayarda sayfa hata durumuyla kaydedilmesin
      if (import.meta.prerender) return
      const timeout = AbortSignal.timeout(REQUEST_TIMEOUT_MS)
      options.signal = options.signal ? AbortSignal.any([options.signal, timeout]) : timeout
    },
  })
}
