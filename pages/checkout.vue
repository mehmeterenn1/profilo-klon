<script setup lang="ts">
/**
 * /checkout — ödeme akışının kabuğu (CSR, layout 'checkout'; middleware: auth + cart-not-empty, alt rotalara da uygulanır).
 * Adım göstergesi (Adres → Kargo → Ödeme; geçerli adım rotadan, tamamlananlar checkout.completed), solda adım sayfası
 * (<NuxtPage />: checkout/address | shipping | payment), sağda sipariş özeti (seçili kargo ücretiyle checkout.totals + ürünler).
 */
import type { CheckoutStep } from '~/types'

definePageMeta({
  layout: 'checkout',
  middleware: ['auth', 'cart-not-empty'],
  fluidRoot: true,
})

useSeo({
  title: 'Güvenli Ödeme',
  description: 'Teslimat adresinizi ve teslimat yöntemini seçip siparişinizi güvenle tamamlayın.',
  path: '/checkout',
  noindex: true,
})

const STEPS: { key: CheckoutStep; label: string }[] = [
  { key: 'address', label: 'Adres' },
  { key: 'shipping', label: 'Kargo' },
  { key: 'payment', label: 'Ödeme' },
]

const route = useRoute()
const cart = useCartStore()
const checkout = useCheckoutStore()

const currentStep = computed<CheckoutStep>(() => {
  const segment = route.path.replace(/\/+$/, '').split('/').pop() ?? ''
  return STEPS.find((step) => step.key === segment)?.key ?? 'address'
})
</script>

<template>
  <div class="checkout-page">
    <div class="container-wide checkout-page__inner">
      <div class="checkout-page__top">
        <h1 class="checkout-page__title">Siparişinizi tamamlayın</h1>
        <NuxtLink to="/cart" class="checkout-page__back">
          <BaseIcon name="arrow-left" :size="18" />
          Sepete dön
        </NuxtLink>
      </div>

      <StepIndicator :steps="STEPS" :current="currentStep" :completed="checkout.completed" class="checkout-page__steps" />

      <div class="checkout-page__layout">
        <div class="checkout-page__main">
          <NuxtPage />
        </div>

        <CheckoutSummary v-if="!cart.isEmpty" :totals="checkout.totals" show-items class="checkout-page__summary" />
      </div>
    </div>
  </div>
</template>

<style scoped>
/*
 * Profilo sepet sayfasıyla aynı dikey ritim (aynı uygulama, akışkan kök): üst/alt iç boşluk 3 / 4 / 5rem, bölümler arası
 * 1 / 1.25 / 1.5rem, başlık 24/32 → 28/36 → 32/40; ≥1200 iki sütun 1fr + 28rem (1440'ta 832 + 24 + 448px).
 */
.checkout-page {
  padding-block: var(--space-12);
  background: var(--color-surface-alt);
}

.checkout-page__inner {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
}

/* Başlık solda, "Sepete dön" sağda; sığmayan dar ekranda bağlantı başlığın altına iner */
.checkout-page__top {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0 var(--space-4);
}

.checkout-page__back {
  display: inline-flex;
  align-items: center;
  gap: var(--space-2);
  min-height: 2.75rem;
  color: var(--color-brand);
  font-size: var(--fs-sm);
  font-weight: var(--fw-semibold);
}

@media (hover: hover) {
  .checkout-page__back:hover {
    text-decoration: underline;
    text-underline-offset: 0.15em;
  }
}

.checkout-page__title {
  font-size: var(--fs-xl);
  font-weight: var(--fw-semibold);
  line-height: 2rem;
}

.checkout-page__steps {
  padding: var(--space-4) var(--space-3);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-sm);
  background: var(--color-surface);
}

.checkout-page__layout {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  align-items: start;
  gap: var(--space-5);
}

.checkout-page__main {
  min-width: 0;
}

@media (min-width: 720px) {
  .checkout-page {
    padding-block: var(--space-16);
  }

  .checkout-page__inner {
    gap: var(--space-5);
  }

  .checkout-page__title {
    font-size: var(--fs-2xl);
    line-height: 2.25rem;
  }

  /* 44px dokunma alanı korunur ama satırı başlığın 36px satır yüksekliğinden uzatmaz (başlık iç boşluğun hemen altında) */
  .checkout-page__back {
    margin-block: -0.25rem;
  }

  .checkout-page__steps {
    padding: var(--space-5) var(--space-6);
  }
}

@media (min-width: 1200px) {
  .checkout-page {
    padding-block: var(--space-20);
  }

  .checkout-page__inner {
    gap: var(--space-6);
  }

  .checkout-page__title {
    font-size: var(--fs-3xl);
    line-height: 2.5rem;
  }

  .checkout-page__layout {
    grid-template-columns: minmax(0, 1fr) 28rem;
    gap: var(--space-6);
  }
}
</style>
