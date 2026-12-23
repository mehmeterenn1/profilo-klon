/**
 * Ödeme akışı durumu (adres → kargo → ödeme). sessionStorage'da saklanır (plugins/persistence.client.ts).
 * Ödeme bir simülasyondur: kart numarası hiçbir yerde saklanmaz, siparişe yalnızca marka + son 4 hane yazılır.
 */
import type { AddressSnapshot, CardFormInput, CheckoutStep, Order, OrderInput, ShippingMethod } from '~/types'
import { loadOrderService, mapFirestoreError } from '~/services/firebase-shared'
import { calculateCartTotals, calculateSubtotal, getShippingFee, roundMoney } from '~/utils/cart'
import { DEMO_DECLINED_CARD_NUMBER } from '~/utils/constants'
import { getCardBrand } from '~/utils/format'

/** Ödeme onayı simülasyonu süresi (ms) */
const PAYMENT_SIMULATION_MS = 1500
const DECLINED_MESSAGE = 'Kartınız bankanız tarafından reddedildi. Lütfen başka bir kart deneyin.'

function digitsOf(value: string): string {
  return value.replace(/\D/g, '')
}

function wait(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

export const useCheckoutStore = defineStore('checkout', () => {
  const cart = useCartStore()
  const auth = useAuthStore()

  // ── state ────────────────────────────────────────────────────────────────
  const shippingAddress = ref<AddressSnapshot | null>(null)
  const billingAddress = ref<AddressSnapshot | null>(null)
  const billingSameAsShipping = ref(true)
  const shippingMethod = ref<ShippingMethod | null>(null)
  const installments = ref(1)
  const completed = ref<CheckoutStep[]>([])
  const placing = ref(false)
  const lastOrderId = ref<string | null>(null)
  /**
   * Bu oturumda az önce oluşturulan sipariş (yalnız bellekte; sessionStorage'a yazılmaz). Sipariş onay sayfası onu
   * Firestore'dan yeniden okumadan gösterir (Faz 3 UYUM-03); sayfa yenilenirse veya kullanıcı değişirse null olur.
   */
  const lastOrder = shallowRef<Order | null>(null)

  watch(
    () => auth.user?.uid ?? null,
    (uid) => {
      if (lastOrder.value && lastOrder.value.userId !== uid) lastOrder.value = null
    },
  )

  // ── getters ──────────────────────────────────────────────────────────────
  /** Sepet toplamları — seçili kargo yönteminin ücretiyle (seçilmemişse standart kargo) */
  const totals = computed(() => {
    const subtotal = calculateSubtotal(cart.items)
    return calculateCartTotals(cart.items, cart.coupon, getShippingFee(shippingMethod.value, subtotal))
  })

  /** Fatura adresi: "teslimat adresiyle aynı" seçiliyse teslimat adresi */
  const effectiveBillingAddress = computed(() =>
    billingSameAsShipping.value || !billingAddress.value ? shippingAddress.value : billingAddress.value,
  )

  /** Adım sırası: address → shipping → payment; önceki adım tamamlanmadan sonraki açılmaz */
  function canAccess(step: CheckoutStep): boolean {
    if (step === 'address') return true
    const addressDone = shippingAddress.value !== null && completed.value.includes('address')
    if (step === 'shipping') return addressDone
    return addressDone && shippingMethod.value !== null && completed.value.includes('shipping')
  }

  // ── actions ──────────────────────────────────────────────────────────────
  function markCompleted(step: CheckoutStep): void {
    if (!completed.value.includes(step)) completed.value = [...completed.value, step]
  }

  /** Teslimat (+ ayrı fatura) adresini seçer ve adres adımını tamamlar; billing null → teslimat adresiyle aynı */
  function setAddresses(shipping: AddressSnapshot, billing: AddressSnapshot | null): void {
    shippingAddress.value = { ...shipping }
    billingAddress.value = billing ? { ...billing } : null
    billingSameAsShipping.value = billing === null
    markCompleted('address')
  }

  function setShippingMethod(method: ShippingMethod): void {
    shippingMethod.value = { ...method }
  }

  /** Akışı sıfırlar; son sipariş kimliği (sipariş onay sayfası için) korunur */
  function reset(): void {
    shippingAddress.value = null
    billingAddress.value = null
    billingSameAsShipping.value = true
    shippingMethod.value = null
    installments.value = 1
    completed.value = []
    placing.value = false
  }

  /**
   * Siparişi oluşturur (~1,5 sn ödeme simülasyonu). DEMO_DECLINED_CARD_NUMBER ile ödeme reddedilir.
   * Başarıda: createOrder → sepet temizlenir → akış sıfırlanır → lastOrder + lastOrderId; sipariş kimliğini döndürür.
   * Hata durumunda Türkçe mesajlı Error fırlatır.
   */
  async function placeOrder(card: CardFormInput, installmentCount: number): Promise<string> {
    if (placing.value) throw new Error('Siparişiniz işleniyor, lütfen bekleyin.')
    const uid = auth.user?.uid
    if (!uid) throw new Error('Sipariş vermek için giriş yapmalısınız.')
    if (cart.isEmpty) throw new Error('Sepetinizde ürün bulunmuyor.')
    const shipping = shippingAddress.value
    if (!shipping) throw new Error('Lütfen bir teslimat adresi seçin.')
    const method = shippingMethod.value
    if (!method) throw new Error('Lütfen bir teslimat seçeneği seçin.')
    const cardDigits = digitsOf(card.number)
    if (cardDigits.length < 12) throw new Error('Geçerli bir kart numarası girin.')

    const months = Math.max(1, Math.floor(installmentCount) || 1)
    installments.value = months
    placing.value = true
    try {
      await wait(PAYMENT_SIMULATION_MS)
      if (cardDigits === digitsOf(DEMO_DECLINED_CARD_NUMBER)) throw new Error(DECLINED_MESSAGE)

      const input: OrderInput = {
        userId: uid,
        items: cart.items.map((item) => ({
          productId: item.productId,
          name: item.name,
          image: item.image,
          price: item.price,
          quantity: item.quantity,
          lineTotal: roundMoney(item.price * item.quantity),
        })),
        shippingAddress: { ...shipping },
        billingAddress: { ...(effectiveBillingAddress.value ?? shipping) },
        shippingMethod: { id: method.id, label: method.label, price: method.price, estimatedDays: method.estimatedDays },
        payment: {
          method: 'credit-card',
          cardBrand: getCardBrand(cardDigits),
          cardLast4: cardDigits.slice(-4),
          installments: months,
        },
        totals: { ...totals.value },
        couponCode: cart.coupon?.code ?? null,
      }

      let order: Order
      try {
        const { createOrder } = await loadOrderService()
        order = await createOrder(input)
      } catch (cause) {
        throw new Error(mapFirestoreError(cause, 'Siparişiniz oluşturulamadı. Lütfen tekrar deneyin.'))
      }

      cart.clear()
      reset()
      lastOrder.value = order
      lastOrderId.value = order.id
      return order.id
    } finally {
      placing.value = false
    }
  }

  return {
    shippingAddress,
    billingAddress,
    billingSameAsShipping,
    shippingMethod,
    installments,
    completed,
    placing,
    lastOrderId,
    lastOrder,
    totals,
    effectiveBillingAddress,
    canAccess,
    markCompleted,
    setAddresses,
    setShippingMethod,
    reset,
    placeOrder,
  }
})
