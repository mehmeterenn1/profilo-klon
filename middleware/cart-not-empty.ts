/**
 * Ödeme adımları sepet boşken açılmaz: bilgi bildirimi gösterilir ve /cart'a yönlendirilir.
 * Sepet localStorage'dan yüklenene kadar beklenir (plugins/persistence.client.ts → cart.whenHydrated()).
 */
const EMPTY_CART_MESSAGE = 'Sepetinizde ürün bulunmuyor. Ödeme adımına geçmek için sepetinize ürün ekleyin.'

export default defineNuxtRouteMiddleware(async () => {
  if (import.meta.server) return
  const nuxtApp = useNuxtApp()
  const cart = useCartStore()
  const toast = useToast()

  // SSR ile gelen sayfanın hidrasyonunda sepet hidrasyon bitince (`app:suspense:resolve`) yüklenir; ilk gezinme ondan önce
  // tamamlandığı için burada beklenmez (kilitlenir) — kontrol yükleme sonrasına ertelenir.
  if (!cart.hydrated && nuxtApp.isHydrating && nuxtApp.payload.serverRendered) {
    const router = useRouter()
    void cart.whenHydrated().then(() => {
      if (!cart.isEmpty) return
      toast.info(EMPTY_CART_MESSAGE)
      return router.replace('/cart')
    })
    return
  }

  await cart.whenHydrated()
  if (cart.isEmpty) {
    toast.info(EMPTY_CART_MESSAGE)
    return navigateTo('/cart', { replace: true })
  }
})
