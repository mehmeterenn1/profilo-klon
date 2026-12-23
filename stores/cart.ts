/**
 * Sepet durumu. Kalıcılık (localStorage) ve oturum açan kullanıcı için Firestore senkronu
 * plugins/persistence.client.ts tarafından yapılır; bu store yalnızca durumu ve kuralları yönetir.
 * Hesaplamalar utils/cart.ts saf fonksiyonlarındadır (test edilir).
 */
import type { ApiResponse, CartItem, Coupon, ProductSummary } from '~/types'
import {
  calculateCartTotals,
  calculateSubtotal,
  getFreeShippingRemaining,
  getMaxCartQuantity,
  getStandardShippingFee,
  parseCartItems,
} from '~/utils/cart'
import { MAX_QUANTITY_PER_ITEM } from '~/utils/constants'
import { getApiErrorMessage } from '~/utils/errors'
import { formatPrice } from '~/utils/format'

export const useCartStore = defineStore('cart', () => {
  // Runtime config store kurulurken (Nuxt bağlamı varken) alınır; eylemler bağlam dışında da çalışabilir.
  const config = useRuntimeConfig()

  // ── state ────────────────────────────────────────────────────────────────
  const items = ref<CartItem[]>([])
  const coupon = ref<Coupon | null>(null)
  /** localStorage'dan yükleme tamamlandı mı (persistence eklentisi işaretler) */
  const hydrated = ref(false)

  // ── getters ──────────────────────────────────────────────────────────────
  const itemCount = computed(() => items.value.reduce((sum, item) => sum + item.quantity, 0))
  const isEmpty = computed(() => items.value.length === 0)
  const subtotal = computed(() => calculateSubtotal(items.value))
  /** Sepet toplamları — standart kargo ücretiyle (ödeme adımında seçili kargo: checkout.totals) */
  const totals = computed(() => calculateCartTotals(items.value, coupon.value, getStandardShippingFee(subtotal.value)))
  /** Ücretsiz kargoya kalan tutar (0 = ücretsiz kargo) */
  const freeShippingRemaining = computed(() => getFreeShippingRemaining(subtotal.value))

  // ── hidrasyon ────────────────────────────────────────────────────────────
  let resolveHydrated: () => void = () => {}
  const hydratedPromise = new Promise<void>((resolve) => {
    resolveHydrated = resolve
  })
  watch(hydrated, (value) => {
    if (value) resolveHydrated()
  }, { flush: 'sync' })

  /** Persistence eklentisi localStorage verisini yükleyince çağırır */
  function markHydrated(): void {
    hydrated.value = true
    resolveHydrated()
  }

  /** Sepet localStorage'dan yüklenene kadar bekler (cart-not-empty middleware'i kullanır) */
  function whenHydrated(): Promise<void> {
    return hydrated.value ? Promise.resolve() : hydratedPromise
  }

  // ── actions ──────────────────────────────────────────────────────────────
  function findItem(id: string): CartItem | undefined {
    return items.value.find((item) => item.productId === id)
  }

  function getQuantity(id: string): number {
    return findItem(id)?.quantity ?? 0
  }

  function hasItem(id: string): boolean {
    return findItem(id) !== undefined
  }

  /**
   * Ürünü sepete ekler. Adet; stok ve ürün başına MAX_QUANTITY_PER_ITEM (5) ile sınırlanır,
   * stokta olmayan ürün eklenmez. `limited` true ise istenen adetin tamamı eklenemedi.
   */
  function addItem(product: ProductSummary, quantity = 1): { added: number; limited: boolean } {
    const requested = Math.max(1, Math.floor(Number.isFinite(quantity) ? quantity : 1))
    const maxQuantity = getMaxCartQuantity(product)
    if (maxQuantity === 0) return { added: 0, limited: true }

    const existing = findItem(product.id)
    const current = existing?.quantity ?? 0
    const added = Math.max(0, Math.min(requested, maxQuantity - current))

    if (existing) {
      existing.quantity = Math.min(current + added, maxQuantity)
      existing.maxQuantity = maxQuantity
      existing.price = product.price
      existing.oldPrice = product.oldPrice
      existing.name = product.name
      existing.image = product.image
    } else if (added > 0) {
      items.value.push({
        productId: product.id,
        name: product.name,
        image: product.image,
        categorySlug: product.categorySlug,
        price: product.price,
        oldPrice: product.oldPrice,
        quantity: added,
        maxQuantity,
        addedAt: new Date().toISOString(),
      })
    }
    return { added, limited: added < requested }
  }

  /** Adeti günceller (1 … satırın üst sınırı); 1'den küçük değer ürünü sepetten çıkarır */
  function updateQuantity(id: string, quantity: number): void {
    const item = findItem(id)
    if (!item) return
    const next = Math.floor(quantity)
    if (!Number.isFinite(next) || next < 1) {
      removeItem(id)
      return
    }
    item.quantity = Math.min(next, item.maxQuantity, MAX_QUANTITY_PER_ITEM)
  }

  function removeItem(id: string): void {
    items.value = items.value.filter((item) => item.productId !== id)
  }

  function clear(): void {
    items.value = []
    coupon.value = null
  }

  /**
   * Kupon kodunu API'de doğrular (GET /api/coupons/:code) ve alt limiti kontrol eder.
   * Hata durumunda Türkçe mesajlı Error fırlatır.
   */
  async function applyCoupon(code: string): Promise<Coupon> {
    const normalized = code.trim().toUpperCase()
    if (!normalized) throw new Error('Lütfen bir kupon kodu girin.')
    if (isEmpty.value) throw new Error('Kupon kullanmak için sepetinizde ürün bulunmalıdır.')

    let result: Coupon
    try {
      const response = await $fetch<ApiResponse<Coupon>>(`/coupons/${encodeURIComponent(normalized)}`, {
        baseURL: config.public.apiBase,
      })
      result = response.data
    } catch (cause) {
      throw new Error(getApiErrorMessage(cause, 'Kupon kodu doğrulanamadı. Lütfen tekrar deneyin.'))
    }

    if (subtotal.value < result.minAmount) {
      throw new Error(`Bu kupon en az ${formatPrice(result.minAmount)} tutarındaki siparişlerde geçerlidir.`)
    }
    coupon.value = result
    return result
  }

  function removeCoupon(): void {
    coupon.value = null
  }

  /** Sepeti toptan değiştirir (hidrasyon, Firestore senkronu); satırlar doğrulanır ve sınırlanır */
  function replaceAll(nextItems: CartItem[], nextCoupon?: Coupon | null): void {
    items.value = parseCartItems(nextItems)
    if (nextCoupon !== undefined) coupon.value = nextCoupon
  }

  return {
    items,
    coupon,
    hydrated,
    itemCount,
    isEmpty,
    subtotal,
    totals,
    freeShippingRemaining,
    getQuantity,
    hasItem,
    addItem,
    updateQuantity,
    removeItem,
    clear,
    applyCoupon,
    removeCoupon,
    replaceAll,
    markHydrated,
    whenHydrated,
  }
})
