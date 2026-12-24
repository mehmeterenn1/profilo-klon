<script setup lang="ts">
/**
 * /checkout/shipping — 2. adım: teslimat yöntemi seçimi (GET /api/shipping-methods).
 * Kartlar ara toplama göre ücretsiz/ücretli gösterilir; seçim checkout.setShippingMethod ile özetteki kargo ücretini günceller
 * (seçim yoksa ilk yöntem önceden seçilir). Devam → checkout.markCompleted('shipping') → /checkout/payment.
 * Üstte seçili teslimat (ve fatura) adresinin özeti + "Değiştir".
 */
import type { Address, AddressSnapshot, ApiResponse, ShippingMethod } from '~/types'
import { getApiErrorMessage } from '~/utils/errors'

definePageMeta({
  middleware: ['checkout-step'],
})

// Her adımın kendi sekme başlığı (üst sayfanın 'Güvenli Ödeme' başlığını ezer): ekran okuyucu ve geçmiş listesi adımı ayırt eder.
useSeo({
  title: 'Teslimat seçenekleri (2/3) – Güvenli Ödeme',
  description: 'Siparişiniz için size uygun teslimat seçeneğini belirleyin.',
  path: '/checkout/shipping',
  noindex: true,
})

const api = useApi()
const cart = useCartStore()
const checkout = useCheckoutStore()

const stepError = ref<string | null>(null)

const { data, status, error, refresh } = useAsyncData(
  'checkout-shipping-methods',
  () => api<ApiResponse<ShippingMethod[]>>('/shipping-methods'),
  { server: false },
)

const methods = computed(() => data.value?.data ?? [])
const loadingMethods = computed(() => methods.value.length === 0 && (status.value === 'pending' || status.value === 'idle'))
const loadErrorMessage = computed(() =>
  error.value ? getApiErrorMessage(error.value, 'Teslimat seçenekleri yüklenemedi.') : null,
)
const subtotal = computed(() => cart.totals.subtotal)
const selectedId = computed(() => checkout.shippingMethod?.id ?? null)

// Seçili yöntem güncel listeyle eşitlenir (ücret değişmiş olabilir); seçim yoksa ilk yöntem seçilir
watch(
  methods,
  (list) => {
    const [first] = list
    if (!first) return
    const current = checkout.shippingMethod
    const match = current ? list.find((method) => method.id === current.id) : undefined
    checkout.setShippingMethod(match ?? first)
  },
  { immediate: true },
)

function selectMethod(method: ShippingMethod): void {
  checkout.setShippingMethod(method)
  stepError.value = null
}

function toCardAddress(snapshot: AddressSnapshot): Address {
  return { ...snapshot, userId: '', isDefault: false, createdAt: '' }
}

const shippingAddress = computed(() => (checkout.shippingAddress ? toCardAddress(checkout.shippingAddress) : null))
const billingAddress = computed(() =>
  !checkout.billingSameAsShipping && checkout.billingAddress ? toCardAddress(checkout.billingAddress) : null,
)

async function continueToPayment(): Promise<void> {
  if (!checkout.shippingMethod) {
    stepError.value = 'Lütfen bir teslimat seçeneği seçin.'
    return
  }
  checkout.markCompleted('shipping')
  await navigateTo('/checkout/payment')
}
</script>

<template>
  <section class="checkout-step" aria-labelledby="checkout-shipping-title">
    <div v-if="shippingAddress" class="checkout-step__card checkout-step__summary">
      <div class="checkout-step__header">
        <h2 class="checkout-step__subtitle">
          <BaseIcon name="map-pin" :size="22" class="checkout-step__title-icon" />
          Adres bilgileri
        </h2>
        <BaseButton to="/checkout/address" variant="link" size="sm" icon-left="edit" class="checkout-step__change">
          Değiştir<span class="visually-hidden">: adres bilgileri</span>
        </BaseButton>
      </div>
      <div class="checkout-step__addresses">
        <div class="checkout-step__address-block">
          <p class="checkout-step__label">Teslimat adresi</p>
          <AddressCard :address="shippingAddress" />
        </div>
        <div class="checkout-step__address-block">
          <p class="checkout-step__label">Fatura adresi</p>
          <AddressCard v-if="billingAddress" :address="billingAddress" />
          <p v-else class="checkout-step__same">
            <BaseIcon name="check" :size="16" />
            Teslimat adresiyle aynı
          </p>
        </div>
      </div>
    </div>

    <div class="checkout-step__card">
      <header class="checkout-step__header">
        <h2 id="checkout-shipping-title" class="checkout-step__title">
          <BaseIcon name="truck" :size="24" class="checkout-step__title-icon" />
          Teslimat seçenekleri
        </h2>
      </header>

      <div v-if="loadingMethods" class="checkout-step__methods" aria-busy="true">
        <BaseSkeleton v-for="row in 3" :key="row" variant="rect" height="6.5rem" />
        <span class="visually-hidden" role="status">Teslimat seçenekleri yükleniyor</span>
      </div>

      <ErrorState
        v-else-if="loadErrorMessage && methods.length === 0"
        title="Teslimat seçenekleri yüklenemedi"
        :message="loadErrorMessage"
        @retry="refresh()"
      />

      <EmptyState
        v-else-if="methods.length === 0"
        icon="truck"
        title="Şu anda teslimat seçeneği bulunmuyor"
        description="Lütfen biraz sonra tekrar deneyin."
      />

      <fieldset v-else class="checkout-step__fieldset">
        <legend class="visually-hidden">Teslimat yöntemi seçin</legend>
        <div class="checkout-step__methods">
          <ShippingOptionCard
            v-for="method in methods"
            :key="method.id"
            :method="method"
            :selected="method.id === selectedId"
            :subtotal="subtotal"
            @select="selectMethod"
          />
        </div>
      </fieldset>

      <p class="checkout-step__note">
        <BaseIcon name="info" :size="16" />
        Teslimat süreleri iş günü olarak hesaplanır; randevulu teslimatta kurulum yetkili servis tarafından yapılır.
      </p>
    </div>

    <AlertBox v-if="stepError" variant="error">{{ stepError }}</AlertBox>

    <div class="checkout-step__actions">
      <BaseButton to="/checkout/address" variant="ghost" icon-left="arrow-left" class="checkout-step__back">
        Adrese dön
      </BaseButton>
      <BaseButton
        size="lg"
        icon-right="arrow-right"
        class="checkout-step__next"
        :disabled="methods.length === 0"
        @click="continueToPayment"
      >
        Ödemeye devam et
      </BaseButton>
    </div>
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

.checkout-step__addresses {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: var(--space-3);
}

.checkout-step__address-block {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
  min-width: 0;
}

.checkout-step__same {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  padding: var(--space-4);
  border: 1px dashed var(--color-border-strong);
  border-radius: var(--radius-sm);
  color: var(--color-text-secondary);
  font-size: var(--fs-sm);
}

.checkout-step__label {
  color: var(--color-text-secondary);
  font-size: var(--fs-sm);
  font-weight: var(--fw-semibold);
}

.checkout-step__note {
  display: flex;
  align-items: flex-start;
  gap: var(--space-2);
  color: var(--color-text-secondary);
  font-size: var(--fs-sm);
  line-height: var(--lh-normal);
}

.checkout-step__note :deep(svg) {
  flex-shrink: 0;
  margin-top: 0.1875rem;
  color: var(--color-accent);
}

.checkout-step__fieldset {
  min-width: 0;
}

.checkout-step__methods {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
}

.checkout-step__actions {
  display: flex;
  flex-direction: column-reverse;
  gap: var(--space-3);
}

.checkout-step .checkout-step__next {
  width: 100%;
}

@media (min-width: 720px) {
  .checkout-step__card {
    padding: var(--space-6);
  }

  .checkout-step__title {
    font-size: var(--fs-xl);
  }

  .checkout-step__addresses {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    align-items: start;
  }

  .checkout-step__actions {
    flex-direction: row;
    align-items: center;
    justify-content: space-between;
  }

  .checkout-step .checkout-step__next {
    width: auto;
    min-width: 16rem;
  }
}
</style>
