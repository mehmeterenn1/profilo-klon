import type { CheckoutStep } from '~/types'

/**
 * Ödeme adımlarının sırası: address → shipping → payment (checkout.canAccess).
 * Önceki adım tamamlanmadan sonraki adım açılırsa erişilebilen en ileri adıma yönlendirilir.
 */
const STEPS: readonly CheckoutStep[] = ['address', 'shipping', 'payment']

function stepFromPath(path: string): CheckoutStep | null {
  const segment = path.replace(/\/+$/, '').split('/').pop() ?? ''
  return STEPS.find((step) => step === segment) ?? null
}

export default defineNuxtRouteMiddleware(async (to) => {
  if (import.meta.server) return
  const step = stepFromPath(to.path)
  if (!step) return

  const nuxtApp = useNuxtApp()
  const cart = useCartStore()
  const checkout = useCheckoutStore()

  function fallbackPath(): string {
    const reachable = [...STEPS].reverse().find((candidate) => checkout.canAccess(candidate)) ?? 'address'
    return `/checkout/${reachable}`
  }

  // Ödeme durumu (sessionStorage) persistence eklentisiyle yüklenir; SSR hidrasyonunda kontrol ertelenir.
  if (!cart.hydrated && nuxtApp.isHydrating && nuxtApp.payload.serverRendered) {
    const router = useRouter()
    void cart.whenHydrated().then(() => {
      if (!checkout.canAccess(step)) return router.replace(fallbackPath())
    })
    return
  }

  await cart.whenHydrated()
  if (!checkout.canAccess(step)) {
    return navigateTo(fallbackPath(), { replace: true })
  }
})
