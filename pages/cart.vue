<script setup lang="ts">
/**
 * /cart — Sepetim (CSR, default layout; routeRules '/cart': ssr false).
 *
 * Dolu sepet: solda ücretsiz kargo ilerlemesi + CartItemList, sağda CheckoutSummary (indirim kodu) + "Alışverişi Tamamla"
 * (→ /checkout; giriş yoksa auth middleware /login?redirect=… adresine gönderir) + güven rozetleri.
 * Boş sepet (Profilo): bilgi kutusu + tek satırlık "Alışveriş sepetinizde ürün bulunmamaktadır." metni (düğme yok) +
 * beyaz zeminde bilgi kartları. "Size önerilenler" ürün slider'ı yalnız dolu sepette gösterilir (öneriler de ancak o
 * zaman çekilir). Sepet localStorage'dan yüklenene (cart.hydrated) kadar iskelet.
 * Başlık Profilo'daki gibi ürün sayısıdır ("0 ürün alışveriş sepetinizde"); ekmek kırıntısı yoktur, uyarı kutusu beyaz
 * zeminli, turuncu şeritli, "!" ikonlu ("Önemli Uyarı:").
 * Ölçüler (Profilo; ≥1600'de ayrı kural yok): üst alan 48 / 64 / 80px dikey iç boşluk, öğeler arası 16 / 20 / 24px,
 * başlık 24/32 → 28/36 (≥720) → 32/40 (≥1200); kap 87.5rem, yan boşluk 16 / 32 / 48px; ≥1200 iki sütun (1fr | 28rem).
 */
import type { PaginatedResponse, ProductListMeta, ProductSummary } from '~/types'
import { FREE_SHIPPING_THRESHOLD, MAX_QUANTITY_PER_ITEM } from '~/utils/constants'
import { formatPrice } from '~/utils/format'
import type { IconName } from '~/utils/icons'

definePageMeta({ layout: 'default', fluidRoot: true })

useSeo({
  title: 'Sepetim',
  description: 'Alışveriş sepetinizdeki ürünleri inceleyin, adetleri güncelleyin ve siparişinizi güvenle tamamlayın.',
  path: '/cart',
  noindex: true,
})

const cart = useCartStore()
const api = useApi()

const TRUST_BADGES: { icon: IconName; title: string; text: string }[] = [
  { icon: 'lock', title: 'Güvenli ödeme', text: 'Ödeme adımı şifreli bağlantı üzerinden ilerler.' },
  { icon: 'refresh', title: 'Kolay iade', text: 'Teslimattan sonraki 14 gün içinde ücretsiz iade.' },
  { icon: 'truck', title: 'Hızlı teslimat', text: 'Stoktaki ürünler 1-3 iş gününde kargoda.' },
]

const hydrated = computed(() => cart.hydrated)
const isEmpty = computed(() => cart.isEmpty)
const itemCount = computed(() => (cart.hydrated ? cart.itemCount : 0))
const remaining = computed(() => cart.freeShippingRemaining)
const freeShipping = computed(() => remaining.value <= 0)

const {
  data: recommendedData,
  status: recommendedStatus,
  error: recommendedError,
  execute: refreshRecommended,
} = useAsyncData(
  'cart-recommended',
  () =>
    api<PaginatedResponse<ProductSummary, ProductListMeta>>('/products', {
      query: { sort: 'recommended', limit: 10 },
    }),
  { lazy: true, server: false, immediate: false },
)

/** Öneriler yalnız dolu sepette gösterilir: istek de sepet dolu olarak yüklendiğinde (bir kez) atılır */
watch(
  () => hydrated.value && !isEmpty.value,
  (needed) => {
    if (needed && recommendedStatus.value === 'idle') void refreshRecommended()
  },
  { immediate: true },
)

/** Sepette zaten olan ürünler önerilmez */
const recommended = computed(() => (recommendedData.value?.data ?? []).filter((product) => !cart.hasItem(product.id)))
const recommendedLoading = computed(() => recommendedStatus.value === 'pending' || recommendedStatus.value === 'idle')
const showRecommended = computed(() => !recommendedError.value && (recommendedLoading.value || recommended.value.length > 0))
</script>

<template>
  <div class="cart-page">
    <section class="cart-page__top">
      <div class="cart-page__container cart-page__inner">
        <header class="cart-page__header">
          <h1 class="cart-page__title">
            <template v-if="hydrated"><b>{{ itemCount }} ürün</b> alışveriş sepetinizde</template>
            <template v-else>Sepetim</template>
          </h1>
        </header>

        <AlertBox :live="false" variant="warning" icon="alert-circle" title="Önemli Uyarı:" class="cart-page__notice">
          Aynı üründen bir siparişte en fazla {{ MAX_QUANTITY_PER_ITEM }} adet alınabilir; stoğu sınırlı ürünlerde bu sayı
          daha düşük olabilir ve sepetinizdeki adetler buna göre düzenlenir.
        </AlertBox>

        <!-- Sepet yüklenirken -->
        <div v-if="!hydrated" class="cart-page__layout" aria-busy="true">
          <div class="cart-page__main">
            <div class="cart-page__card cart-page__skeleton">
              <BaseSkeleton width="40%" height="1.5rem" />
              <div v-for="row in 2" :key="row" class="cart-page__skeleton-row">
                <BaseSkeleton variant="rect" width="6rem" height="6rem" />
                <BaseSkeleton :lines="3" />
              </div>
            </div>
          </div>
          <div class="cart-page__card cart-page__skeleton">
            <BaseSkeleton width="50%" height="1.5rem" />
            <BaseSkeleton :lines="4" />
            <BaseSkeleton variant="rect" height="3.5rem" />
          </div>
          <span class="visually-hidden" role="status">Sepetiniz yükleniyor</span>
        </div>

        <!-- Boş sepet (Profilo: yalnız tek satır metin) -->
        <div v-else-if="isEmpty" class="cart-page__empty">
          <p class="cart-page__empty-text">Alışveriş sepetinizde ürün bulunmamaktadır.</p>
        </div>

        <!-- Dolu sepet -->
        <div v-else class="cart-page__layout">
          <div class="cart-page__main">
            <div class="cart-page__shipping" :class="{ 'cart-page__shipping--done': freeShipping }" role="status">
              <span class="cart-page__shipping-icon" aria-hidden="true">
                <BaseIcon :name="freeShipping ? 'check-circle' : 'truck'" :size="24" />
              </span>
              <div class="cart-page__shipping-body">
                <p v-if="freeShipping" class="cart-page__shipping-text">
                  <strong>Tebrikler!</strong> Siparişiniz ücretsiz standart teslimat kapsamında.
                </p>
                <p v-else class="cart-page__shipping-text">
                  Ücretsiz kargo için <strong>{{ formatPrice(remaining) }}</strong> tutarında daha ürün ekleyin.
                </p>
                <BaseProgressBar
                  :value="cart.subtotal"
                  :max="FREE_SHIPPING_THRESHOLD"
                  :variant="freeShipping ? 'green' : 'orange'"
                  size="sm"
                  label="Ücretsiz kargo eşiğine ilerleme"
                />
              </div>
            </div>

            <CartItemList />

            <NuxtLink to="/products" class="cart-page__continue">
              <BaseIcon name="arrow-left" :size="18" />
              Alışverişe devam et
            </NuxtLink>
          </div>

          <CheckoutSummary :totals="cart.totals" show-coupon class="cart-page__summary">
            <template #cta>
              <BaseButton to="/checkout" size="lg" block icon-right="arrow-right">Alışverişi Tamamla</BaseButton>
              <ul class="cart-page__trust" aria-label="Alışveriş güvenceleri">
                <li v-for="badge in TRUST_BADGES" :key="badge.title" class="cart-page__trust-item">
                  <BaseIcon :name="badge.icon" :size="22" class="cart-page__trust-icon" />
                  <span>
                    <strong class="cart-page__trust-title">{{ badge.title }}</strong>
                    <span class="cart-page__trust-text">{{ badge.text }}</span>
                  </span>
                </li>
              </ul>
            </template>
          </CheckoutSummary>
        </div>
      </div>
    </section>

    <!-- Bilgi kartları (boş sepet; Profilo: beyaz zemin, ayrı şerit 48 / 64 / 80px) -->
    <InfoCardsSection v-if="hydrated && isEmpty" class="cart-page__container" padded />

    <section v-if="hydrated && !isEmpty && showRecommended" class="cart-page__recommended">
      <div class="cart-page__container">
        <!-- Profilo ürün detayı kaydırıcı ayarı ("Benzer ürünler" gibi 1.1 / 2 / 3 kart, oklar ≥1600 48px) -->
        <ProductCarousel
          title="Size önerilenler"
          :products="recommended"
          :loading="recommendedLoading"
          link-to="/products"
          link-label="Tüm ürünler"
          :per-view="{ mobile: 1.1, tablet: 2, desktop: 3 }"
          sizing="swiper"
          controls-size="sm-md-wide"
        />
      </div>
    </section>
  </div>
</template>

<style scoped>
/* Profilo içerik kapsayıcısı: en fazla 87.5rem (iç boşluk dahil), yan boşluk 1 / 2 / 3rem */
.cart-page__container {
  width: 100%;
  max-width: var(--container-max);
  margin-inline: auto;
  padding-inline: var(--space-4);
}

.cart-page__top {
  padding-block: var(--space-12);
  background: var(--color-surface-alt);
}

.cart-page__inner {
  --cart-gap: var(--space-4);

  display: flex;
  flex-direction: column;
  gap: var(--cart-gap);
}

.cart-page__header {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: var(--space-1) var(--space-4);
}

.cart-page__title {
  font-size: var(--fs-xl);
  font-weight: var(--fw-semibold);
  line-height: 2rem;
}

/*
 * Profilo uyarı kutusu: beyaz zemin, 4px açık turuncu şerit (şeritten 16px içeride metin), mobilde ikon yok;
 * ≥720 24px koyu "!" ikonu dikeyde ortalı. "Önemli Uyarı:" ve mesaj iki ayrı satır, normal kalınlıkta, metin
 * renginin %80'i; 12/16 (≥1200 14/20). Şerit Profilo'da markanın açık turuncusudur: turuncunun %72'si beyazla karışır.
 */
.cart-page .cart-page__notice {
  --alert-bg: var(--color-surface);
  --alert-accent: var(--color-notice-stripe);
  --alert-icon-color: var(--color-text);
  --alert-title-color: inherit;
  --alert-title-weight: var(--fw-regular);

  align-items: center;
  gap: var(--space-4);
  padding: var(--space-4);
  font-size: var(--fs-xs);
  line-height: 1rem;
}

.cart-page .cart-page__notice :deep(.alert-box__icon) {
  display: none;
}

.cart-page .cart-page__notice :deep(.alert-box__body) {
  gap: 0;
  opacity: 0.8;
}

.cart-page__card {
  border: 1px solid var(--color-border);
  border-radius: var(--radius-sm);
  background: var(--color-surface);
}

.cart-page__layout {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  align-items: start;
  gap: var(--space-5);
}

.cart-page__main {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
  min-width: 0;
}

/* ---- Ücretsiz kargo kutusu ---- */
.cart-page__shipping {
  display: flex;
  align-items: flex-start;
  gap: var(--space-3);
  padding: var(--space-4);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-sm);
  background: var(--color-surface);
}

.cart-page__shipping-icon {
  display: inline-flex;
  flex-shrink: 0;
  color: var(--color-primary-strong);
}

.cart-page__shipping--done .cart-page__shipping-icon {
  color: var(--color-success-text);
}

.cart-page__shipping-body {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: var(--space-2);
  min-width: 0;
}

.cart-page__shipping-text {
  font-size: var(--fs-sm);
  line-height: var(--lh-normal);
}

.cart-page__continue {
  display: inline-flex;
  align-items: center;
  align-self: flex-start;
  gap: var(--space-2);
  min-height: 2.75rem;
  color: var(--color-brand);
  font-weight: var(--fw-semibold);
}

@media (hover: hover) {
  .cart-page__continue:hover {
    text-decoration: underline;
    text-underline-offset: 0.15em;
  }
}

/* ---- Güven rozetleri ---- */
.cart-page__trust {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
  padding-top: var(--space-2);
}

.cart-page__trust-item {
  display: flex;
  align-items: flex-start;
  gap: var(--space-3);
  font-size: var(--fs-xs);
  line-height: var(--lh-normal);
}

.cart-page__trust-icon {
  flex-shrink: 0;
  color: var(--color-brand);
}

.cart-page__trust-title {
  display: block;
  color: var(--color-text);
  font-size: var(--fs-sm);
  font-weight: var(--fw-semibold);
}

.cart-page__trust-text {
  color: var(--color-text-secondary);
}

/*
 * ---- Boş sepet (Profilo) ----
 * Uyarı kutusu ile metin arasında iki öğe aralığı + 16px, metinden sonra 16 + 24px kalır (Profilo'da boş ızgara satırı).
 * Metin Profilo'da olduğu gibi sayfanın varsayılan siyah rengi (`initial`) ve 16px / 1.15 satır yüksekliğindedir;
 * mobilde 16px içeride.
 */
.cart-page__empty {
  padding: calc(var(--cart-gap) + var(--space-4)) var(--space-4) calc(var(--space-4) + var(--space-6));
}

.cart-page__empty-text {
  color: initial;
  font-size: var(--fs-md);
  font-weight: var(--fw-regular);
  line-height: 1.15;
}

/* ---- İskelet ---- */
.cart-page__skeleton {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
  padding: var(--space-5);
}

.cart-page__skeleton-row {
  display: grid;
  grid-template-columns: 6rem minmax(0, 1fr);
  align-items: center;
  gap: var(--space-4);
}

/* ---- Öneriler (dolu sepet) ---- */
.cart-page__recommended {
  padding-block: var(--space-10);
}

@media (min-width: 720px) {
  .cart-page__container {
    padding-inline: var(--space-8);
  }

  .cart-page__top {
    padding-block: var(--space-16);
  }

  .cart-page__inner {
    --cart-gap: var(--space-5);
  }

  .cart-page__title {
    font-size: var(--fs-2xl);
    line-height: 2.25rem;
  }

  .cart-page .cart-page__notice {
    --alert-icon-size: 1.5rem;
  }

  .cart-page .cart-page__notice :deep(.alert-box__icon) {
    display: inline-block;
    margin-top: 0;
  }

  .cart-page__empty {
    padding-inline: 0;
  }

  .cart-page__shipping {
    padding: var(--space-4) var(--space-6);
  }

  .cart-page__trust {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }

  .cart-page__trust-item {
    flex-direction: column;
    align-items: center;
    gap: var(--space-2);
    text-align: center;
  }
}

@media (min-width: 1200px) {
  .cart-page__container {
    padding-inline: var(--space-12);
  }

  .cart-page__top {
    padding-block: var(--space-20);
  }

  .cart-page__inner {
    --cart-gap: var(--space-6);
  }

  .cart-page__title {
    font-size: var(--fs-3xl);
    line-height: 2.5rem;
  }

  .cart-page .cart-page__notice {
    font-size: var(--fs-sm);
    line-height: 1.25rem;
  }

  /* Profilo sepet ızgarası: 1304px içerikte 832 | 448px, 24px aralık */
  .cart-page__layout {
    grid-template-columns: minmax(0, 1fr) 28rem;
    gap: var(--space-6);
  }

  .cart-page__trust {
    display: flex;
  }

  .cart-page__trust-item {
    flex-direction: row;
    align-items: flex-start;
    gap: var(--space-3);
    text-align: left;
  }

  .cart-page__recommended {
    padding-block: var(--space-12);
  }
}
</style>
