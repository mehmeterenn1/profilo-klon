import type { $Fetch } from 'nitropack/types'

/**
 * Express katalog API'si (server-api/) için yapılandırılmış $fetch örneği.
 * baseURL = runtimeConfig.public.apiBase (NUXT_PUBLIC_API_BASE, vars. http://localhost:3001/api)
 *
 * Kullanım (sayfada): useAsyncData('product-' + id, () => useApi()<ApiResponse<Product>>(`/products/${id}`))
 * Hatalar utils/errors.ts → getApiErrorMessage(error) ile Türkçe mesaja çevrilir.
 */
export function useApi(): $Fetch {
  const config = useRuntimeConfig()
  return $fetch.create({ baseURL: config.public.apiBase })
}
