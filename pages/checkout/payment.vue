<script setup lang="ts">
/**
 * /checkout/payment — 3. adım: kart bilgileri + taksit + sözleşme onayları (PaymentForm) ve sipariş oluşturma.
 * submit → checkout.placeOrder(card, installments) (~1,5 sn simülasyon; reddedilen demo kartta Türkçe hata) →
 * /order-confirmation/<id>. Hata formun üstünde AlertBox + toast ile gösterilir. Altta teslimat adresi ve kargo özeti.
 */
import type { Address, AddressSnapshot, CardFormInput } from '~/types'
import { getShippingFee } from '~/utils/cart'
import { formatPrice } from '~/utils/format'

definePageMeta({
  middleware: ['checkout-step'],
})

// Her adımın kendi sekme başlığı (üst sayfanın 'Güvenli Ödeme' başlığını ezer): ekran okuyucu ve geçmiş listesi adımı ayırt eder.
useSeo({
  title: 'Ödeme bilgileri (3/3) – Güvenli Ödeme',
  description: 'Kart bilgilerinizi girip siparişinizi güvenle tamamlayın.',
  path: '/checkout/payment',
  noindex: true,
})

const cart = useCartStore()
const checkout = useCheckoutStore()
const toast = useToast()

const errorMessage = ref<string | null>(null)
const errorEl = ref<HTMLElement | null>(null)
/** Sipariş oluşturuldu, onay sayfasına geçiliyor (sepet ve akış sıfırlandığı için içerik gizlenir) */
const redirecting = ref(false)

function toCardAddress(snapshot: AddressSnapshot): Address {
  return { ...snapshot, userId: '', isDefault: false, createdAt: '' }
}

const shippingAddress = computed(() => (checkout.shippingAddress ? toCardAddress(checkout.shippingAddress) : null))
const billingAddress = computed(() =>
  !checkout.billingSameAsShipping && checkout.billingAddress ? toCardAddress(checkout.billingAddress) : null,
)
const method = computed(() => checkout.shippingMethod)
const shippingFee = computed(() => (method.value ? getShippingFee(method.value, cart.subtotal) : 0))
const amount = computed(() => checkout.totals.total)

async function onSubmit(payload: { card: CardFormInput; installments: number }): Promise<void> {
  if (checkout.placing || redirecting.value) return
  errorMessage.value = null
  try {
    const orderId = await checkout.placeOrder(payload.card, payload.installments)
    redirecting.value = true
    await navigateTo(`/order-confirmation/${encodeURIComponent(orderId)}`)
  } catch (cause) {
    redirecting.value = false
    const message = cause instanceof Error ? cause.message : 'Ödeme alınamadı. Lütfen tekrar deneyin.'
    errorMessage.value = message
    toast.error(message, 'Ödeme tamamlanamadı')
    await nextTick()
    errorEl.value?.scrollIntoView({ behavior: 'smooth', block: 'center' })
  }
}
</script>

<template>
  <section class="checkout-step" aria-labelledby="checkout-payment-title">
    <div v-if="redirecting" class="checkout-step__card checkout-step__redirect" role="status">
      <BaseSpinner size="lg" label="Sipariş onay sayfasına yönlendiriliyorsunuz" />
      <p class="checkout-step__redirect-text">Siparişiniz oluşturuldu, sipariş özetine yönlendiriliyorsunuz…</p>
    </div>

    <template v-else>
      <div class="checkout-step__card">
        <header class="checkout-step__header">
          <h2 id="checkout-payment-title" class="checkout-step__title">
            <BaseIcon name="shield" :size="24" class="checkout-step__title-icon" />
            Ödeme bilgileri
          </h2>
        </header>

        <div v-if="errorMessage" ref="errorEl">
          <AlertBox variant="error" title="Ödeme tamamlanamadı">{{ errorMessage }}</AlertBox>
        </div>

        <PaymentForm :amount="amount" :submitting="checkout.placing" @submit="onSubmit" />
      </div>

      <div class="checkout-step__card checkout-step__overview">
        <div v-if="shippingAddress" class="checkout-step__overview-block">
          <div class="checkout-step__header">
            <h2 class="checkout-step__subtitle">
              <BaseIcon name="map-pin" :size="22" class="checkout-step__title-icon" />
              Teslimat adresi
            </h2>
            <BaseButton to="/checkout/address" variant="link" size="sm" icon-left="edit" class="checkout-step__change">
              Değiştir<span class="visually-hidden">: teslimat adresi</span>
            </BaseButton>
          </div>
          <AddressCard :address="shippingAddress" />
          <div v-if="billingAddress" class="checkout-step__billing-summary">
            <p class="checkout-step__label">Fatura adresi</p>
            <AddressCard :address="billingAddress" />
          </div>
          <p v-else class="checkout-step__note">
            <BaseIcon name="file-text" :size="16" />
            Fatura adresi: teslimat adresiyle aynı
          </p>
        </div>

        <div v-if="method" class="checkout-step__overview-block">
          <div class="checkout-step__header">
            <h2 class="checkout-step__subtitle">
              <BaseIcon name="truck" :size="22" class="checkout-step__title-icon" />
              Teslimat yöntemi
            </h2>
            <BaseButton to="/checkout/shipping" variant="link" size="sm" icon-left="edit" class="checkout-step__change">
              Değiştir<span class="visually-hidden">: teslimat yöntemi</span>
            </BaseButton>
          </div>
          <dl class="checkout-step__facts">
            <div class="checkout-step__fact">
              <dt>Yöntem</dt>
              <dd>{{ method.label }}</dd>
            </div>
            <div class="checkout-step__fact">
              <dt>Tahmini teslimat</dt>
              <dd>{{ method.estimatedDays }}</dd>
            </div>
            <div class="checkout-step__fact">
              <dt>Ücret</dt>
              <dd :class="{ 'checkout-step__free': shippingFee <= 0 }">
                {{ shippingFee > 0 ? formatPrice(shippingFee) : 'Ücretsiz' }}
              </dd>
            </div>
          </dl>
        </div>
      </div>

      <div class="checkout-step__actions">
        <BaseButton to="/checkout/shipping" variant="ghost" icon-left="arrow-left" class="checkout-step__back">
          Teslimat seçeneklerine dön
        </BaseButton>
      </div>
    </template>
  </section>
</template>

<style scoped>
.checkout-step {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
  min-width: 0;
}

.checkout-step__card {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
  padding: var(--space-4);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-sm);
  background: var(--color-surface);
}

.checkout-step__header {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-3);
}

/* Kart başlığı (h2) sayfa başlığının (h1: 24 → 28 → 32px) bir kademe altında: mobil 20px, ≥720 24px */
.checkout-step__title {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  font-size: var(--fs-lg);
  font-weight: var(--fw-semibold);
}

.checkout-step__subtitle {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  font-size: var(--fs-md);
  font-weight: var(--fw-semibold);
}

.checkout-step__title-icon {
  color: var(--color-brand);
}

.checkout-step .checkout-step__change {
  min-height: 2.75rem;
}

.checkout-step__overview {
  gap: var(--space-6);
}

.checkout-step__overview-block {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
  min-width: 0;
}

.checkout-step__billing-summary {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
}

.checkout-step__label {
  color: var(--color-text-secondary);
  font-size: var(--fs-sm);
  font-weight: var(--fw-semibold);
}

.checkout-step__note {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  color: var(--color-text-secondary);
  font-size: var(--fs-sm);
}

.checkout-step__facts {
  display: flex;
  flex-direction: column;
  margin: 0;
  padding: var(--space-2) var(--space-4);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-sm);
}

.checkout-step__fact {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-4);
  min-height: 2.5rem;
  font-size: var(--fs-sm);
}

.checkout-step__fact + .checkout-step__fact {
  border-top: 1px solid var(--color-border);
}

.checkout-step__fact dt {
  color: var(--color-text-secondary);
}

.checkout-step__fact dd {
  margin: 0;
  font-weight: var(--fw-semibold);
  text-align: right;
}

.checkout-step__free {
  color: var(--color-success-text);
}

.checkout-step__redirect {
  align-items: center;
  justify-content: center;
  min-height: 16rem;
  text-align: center;
}

.checkout-step__redirect-text {
  color: var(--color-text-secondary);
}

.checkout-step__actions {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
}

@media (min-width: 720px) {
  .checkout-step__card {
    padding: var(--space-6);
  }

  .checkout-step__title {
    font-size: var(--fs-xl);
  }

  .checkout-step__overview {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    align-items: start;
  }

  .checkout-step__actions {
    flex-direction: row;
  }
}
</style>
