import type { MaybeRefOrGetter } from 'vue'
import type { ApiResponse, Product } from '~/types'

/**
 * Tek ürün (GET /api/products/:id) — useAsyncData anahtarı `product-<id>`; id değişince yeniden çekilir.
 * Ürün bulunamazsa (404) `error` dolar, `product` null kalır — sayfa 404 hatasını kendisi fırlatır:
 *
 *   const { product, error } = await useProduct(() => route.params.id as string)
 *   if (getApiErrorStatus(error.value) === 404) throw createError({ statusCode: 404, statusMessage: 'Not Found', message: 'Ürün bulunamadı', fatal: true })
 */
export function useProduct(id: MaybeRefOrGetter<string>) {
  const api = useApi()
  const productId = computed(() => toValue(id).trim())

  const asyncData = useAsyncData(
    computed(() => `product-${productId.value}`),
    async (_nuxtApp, { signal }) => {
      if (!productId.value) return null
      return api<ApiResponse<Product>>(`/products/${encodeURIComponent(productId.value)}`, { signal })
    },
  )

  const product = computed<Product | null>(() => asyncData.data.value?.data ?? null)

  const result = {
    product,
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
