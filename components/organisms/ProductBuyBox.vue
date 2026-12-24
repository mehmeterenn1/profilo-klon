<script setup lang="ts">
/**
 * ProductBuyBox — ürün detayının satın alma kutusu (Profilo §6.1). Başlık bloğu (breadcrumb, puan, H1, kod) ayrı
 * organizmadır: `ProductHeading`; sayfa ikisini galeriyle birlikte yerleştirir (DOM sırası = görsel sıra).
 *
 * Sıra ve ölçüler Profilo'daki gibidir (bloklar arası 24px; 1440 / 1024 / 768 / 375 ölçüleri):
 *   fiyat (20px / 28px, "KDV dahil" alt satırda) + stok → enerji etiketi + "AB Ürün Bilgi Formu" →
 *   `#product-buy-box-cta`: tam genişlik 48px turuncu "Sepete Ekle" → "Karşılaştırın" (24px turuncu kutu) satırı →
 *   bilgi satırları (Teslimat Süresi · Bakım Fırsatları · Ek Garanti Fırsatları; 20px ikon + 12px yarı kalın metin, sonunda
 *   ⓘ düğmesi kısa bilgiyi açar/kapatır — aria-expanded, Esc kapatır) → "Taksit Seçenekleri" kartı (→ taksit modalı).
 *   Garanti süresi (`product.warranty`) "Ek Garanti Fırsatları" bilgisindedir (ayrı garanti kartı yok).
 * Ders gereği klonda kalan, Profilo'da olmayan denetimler gerçek düzeni bozmayacak yerdedir: adet seçici (sm) ve favori
 *   kalbi "Karşılaştırın" satırının sağında (satır 24px yer kaplar); varyantlar (renk / kapasite) kutunun en altında.
 * "Sepete Ekle" alanının id'si `product-buy-box-cta` (StickyProductBar bu alan görünümden çıkınca belirir).
 *
 * Favori / karşılaştırma durumu yerel depolamadan gelir: SSR'da ve hidrasyonda boştur, hidrasyon bitince (`app:suspense:resolve`) dolar
 * (persistence eklentisi) → hidrasyon uyuşmazlığı oluşmaz.
 */
import type { Product } from '~/types'
import type { IconName } from '~/utils/icons'
import { getMaxCartQuantity } from '~/utils/cart'
import { FREE_SHIPPING_THRESHOLD } from '~/utils/constants'
import { formatPrice } from '~/utils/format'
import { toProductSummary } from '~/utils/product-detail'

type InfoId = 'delivery' | 'care' | 'warranty'

interface InfoItem {
  id: InfoId
  icon: IconName
  label: string
  detail: string
  link?: { to: string; label: string }
}

const props = defineProps<{
  product: Product
}>()

const { add } = useCart()
const favorites = useFavorites()
const compare = useCompare()
const toast = useToast()
const ui = useUiStore()
const uid = useId()

const quantity = ref(1)
const compareBox = ref<HTMLElement | null>(null)
const openInfo = ref<InfoId | null>(null)

// Ürün değişince (varyant geçişi) adet ve açık bilgi sıfırlanır
watch(
  () => props.product.id,
  () => {
    quantity.value = 1
    openInfo.value = null
  },
)

const maxQuantity = computed(() => getMaxCartQuantity(props.product))
const canBuy = computed(() => maxQuantity.value > 0)
const stockQuantity = computed(() => (props.product.stockStatus === 'low_stock' ? props.product.stock : undefined))

const isFavorite = computed(() => favorites.isFavorite(props.product.id))
const isCompared = computed(() => compare.isCompared(props.product.id))

const freeShipping = computed(() => props.product.price >= FREE_SHIPPING_THRESHOLD)

/** Profilo bilgi satırları (metinler özgün; klon bilgilendirmesi) */
const infoItems = computed<InfoItem[]>(() => {
  const days = props.product.deliveryDays
  const shipping = freeShipping.value
    ? 'Bu ürün için kargo ücretsizdir.'
    : `${formatPrice(FREE_SHIPPING_THRESHOLD)} ve üzeri alışverişlerde kargo ücretsizdir.`
  return [
    {
      id: 'delivery',
      icon: 'truck',
      label: `Teslimat Süresi: ${days}`,
      detail: `Siparişiniz stok durumuna ve teslimat adresinize göre ${days} içinde ulaştırılır. ${shipping}`,
    },
    {
      id: 'care',
      icon: 'award',
      label: 'Bakım Fırsatları',
      detail: 'Yetkili servisin periyodik bakım ve temizlik paketleriyle cihazınızın verimini uzun süre koruyabilirsiniz.',
      link: { to: '/customer-service', label: 'Müşteri hizmetleri' },
    },
    {
      id: 'warranty',
      icon: 'bell',
      label: 'Ek Garanti Fırsatları',
      detail: `Bu ürün ${props.product.warranty} kapsamındadır; kurulum ve bakım yetkili servis güvencesiyle yapılır. Ek garanti paketleriyle koruma süresini uzatabilirsiniz.`,
      link: { to: '/warranty', label: 'Garanti koşulları' },
    },
  ]
})

watch(maxQuantity, (max) => {
  if (max > 0 && quantity.value > max) quantity.value = max
})

function addToCart(): void {
  if (!canBuy.value) return
  add(toProductSummary(props.product), Math.min(Math.max(1, quantity.value), maxQuantity.value))
}

function toggleFavorite(): void {
  favorites.toggle(props.product)
}

function onCompareChange(): void {
  compare.toggle(props.product)
  // Liste doluysa store eklemez: yerel onay kutusunu gerçek durumla yeniden eşitle
  void nextTick(() => {
    const input = compareBox.value?.querySelector<HTMLInputElement>('input[type="checkbox"]')
    if (input && input.checked !== isCompared.value) input.checked = isCompared.value
  })
}

function toggleInfo(id: InfoId): void {
  openInfo.value = openInfo.value === id ? null : id
}

function closeInfo(event: KeyboardEvent): void {
  if (openInfo.value === null) return
  event.preventDefault()
  openInfo.value = null
}

function onEnergyInfo(): void {
  toast.info('Demo: AB Ürün Bilgi Formu bu eğitim amaçlı klonda indirilemez.')
}

function openInstallments(): void {
  ui.openModal('installments', { amount: props.product.price })
}
</script>

<template>
  <div class="product-buy-box">
    <div class="product-buy-box__price-block">
      <ProductPrice
        :price="product.price"
        :old-price="product.oldPrice"
        :discount-rate="product.discountRate"
        size="lg"
        show-vat-note
      />
      <BaseStockStatus :status="product.stockStatus" :quantity="stockQuantity" />
    </div>

    <div v-if="product.energyClass" class="product-buy-box__energy">
      <BaseEnergyLabel :energy-class="product.energyClass" size="lg" show-info-link @info-click="onEnergyInfo" />
    </div>

    <div id="product-buy-box-cta" class="product-buy-box__purchase">
      <BaseButton class="product-buy-box__add" size="md" icon-left="cart" :disabled="!canBuy" @click="addToCart">
        {{ canBuy ? 'Sepete Ekle' : 'Stokta yok' }}
      </BaseButton>
    </div>

    <div class="product-buy-box__actions">
      <div ref="compareBox" class="product-buy-box__compare">
        <BaseCheckbox
          :model-value="isCompared"
          label="Karşılaştırın"
          tone="primary"
          @update:model-value="onCompareChange"
        />
      </div>
      <div class="product-buy-box__extras">
        <QuantitySelector
          v-model="quantity"
          class="product-buy-box__quantity"
          size="sm"
          :min="1"
          :max="Math.max(1, maxQuantity)"
          :disabled="!canBuy"
          :item-label="product.name"
        />
        <BaseIconButton
          class="product-buy-box__favorite"
          :class="{ 'product-buy-box__favorite--active': isFavorite }"
          :icon="isFavorite ? 'heart-filled' : 'heart'"
          label="Favorilere ekle"
          :pressed="isFavorite"
          @click="toggleFavorite"
        />
      </div>
    </div>

    <ul class="product-buy-box__info">
      <li v-for="item in infoItems" :key="item.id" class="product-buy-box__info-item">
        <div class="product-buy-box__info-row">
          <BaseIcon :name="item.icon" size="var(--product-buy-box-info-icon)" class="product-buy-box__info-icon" />
          <span class="product-buy-box__info-label">{{ item.label }}</span>
          <button
            type="button"
            class="product-buy-box__info-toggle"
            :aria-expanded="openInfo === item.id ? 'true' : 'false'"
            :aria-controls="`${uid}-info-${item.id}`"
            :aria-label="`${item.label} hakkında bilgi`"
            @click="toggleInfo(item.id)"
            @keydown.esc="closeInfo"
          >
            <BaseIcon name="info" :size="16" />
          </button>
        </div>
        <p v-show="openInfo === item.id" :id="`${uid}-info-${item.id}`" class="product-buy-box__info-detail">
          {{ item.detail }}
          <NuxtLink v-if="item.link" :to="item.link.to" class="product-buy-box__info-link">{{ item.link.label }}</NuxtLink>
        </p>
      </li>
    </ul>

    <button type="button" class="product-buy-box__card" @click="openInstallments">
      <span class="product-buy-box__card-text">
        <span class="product-buy-box__card-title">Taksit Seçenekleri</span>
        <span class="product-buy-box__card-desc">Taksit seçeneklerini görüntüleyin.</span>
      </span>
      <span class="product-buy-box__card-chevron" aria-hidden="true">
        <BaseIcon name="chevron-right" size="var(--product-buy-box-chevron)" :stroke-width="2" />
      </span>
    </button>

    <div v-if="product.variants.length" class="product-buy-box__variants">
      <VariantSelector
        v-for="group in product.variants"
        :key="group.name"
        :group="group"
        :current-id="product.id"
      />
    </div>
  </div>
</template>

<style scoped>
/*
 * Profilo ölçüleri (1440 / 1024 / 768 / 375 aynı): bloklar arası 24px; fiyat bloğu 80px, enerji satırı 32px, düğme 48px,
 * "Karşılaştırın" satırı 24px, bilgi listesi 108px (20px satır, 24px aralık), taksit kartı 70px.
 */
.product-buy-box {
  /* BaseIcon boyutları (≥1600'de büyür) */
  --product-buy-box-info-icon: 1.25rem;
  --product-buy-box-chevron: 1rem;

  display: flex;
  flex-direction: column;
  gap: var(--space-6);
  min-width: 0;
}

/*
 * ---- Fiyat + stok (Profilo: 20px / 28px fiyat, 4px altında 12px / 16px "KDV dahil"; 16px sonra 16px stok satırı,
 * metni %80 opak koyu) → blok 80px ----
 */
.product-buy-box__price-block {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: var(--space-4);
}

.product-buy-box__price-block :deep(.product-price__amount) {
  line-height: 1.75rem;
}

.product-buy-box__price-block :deep(.product-price__vat) {
  color: var(--color-text);
  line-height: 1rem;
}

.product-buy-box__price-block :deep(.base-stock-status) {
  font-size: var(--fs-xs);
  font-weight: var(--fw-regular);
  line-height: 1rem;
}

.product-buy-box__price-block :deep(.base-stock-status--in_stock) {
  color: color-mix(in srgb, var(--color-text) 80%, transparent);
}

.product-buy-box__energy {
  display: flex;
  min-height: 2rem;
  align-items: center;
}

/*
 * ---- "Sepete Ekle": tam genişlik, kart turuncusu (#de6805); boyut BaseButton md (M: 48px, 14px / 20px yarı kalın, 20px
 * ikon, 6px aralık). Profilo ≥1600'de L'ye (64px, 16px / 24px, 24px ikon, 8px aralık, 2px çerçeve) geçer — BaseButton'da
 * M → L (≥1600) boyutu yok (`responsive` L'ye 1200'de, `sm-md-wide` S → M geçer), bu yüzden L değerleri aşağıda yereldir ----
 */
.product-buy-box__purchase {
  display: flex;
  flex-direction: column;
  scroll-margin-top: var(--space-20);
}

.product-buy-box .product-buy-box__add {
  --btn-bg: var(--color-cta-card);
  --btn-border: var(--color-cta-card);
  --btn-fg: var(--color-text-inverse);
  --btn-bg-hover: var(--color-cta-card-hover);
  --btn-border-hover: var(--color-cta-card-hover);
  --btn-bg-active: var(--color-cta-card-pressed);
  --btn-border-active: var(--color-cta-card-pressed);

  width: 100%;
}

/* ---- Karşılaştır + (klon) adet ve favori: 44px dokunma satırı negatif boşlukla 24px yer kaplar ---- */
.product-buy-box__actions {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-2) var(--space-4);
  min-height: 2.75rem;
  margin-block: -0.625rem;
}

/* "Karşılaştırın": BaseCheckbox tone="primary" (24px turuncu kutu, 14px / 20px yarı kalın etiket, 12px aralık) */
.product-buy-box__compare :deep(.base-checkbox) {
  min-height: 2.75rem;
  align-items: center;
  padding-block: 0;
}

.product-buy-box__extras {
  display: flex;
  flex-shrink: 0;
  align-items: center;
  gap: var(--space-2);
}

.product-buy-box .product-buy-box__favorite {
  color: var(--color-text);
}

.product-buy-box .product-buy-box__favorite--active {
  color: var(--color-primary-strong);
}

.product-buy-box__variants {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
}

/* ---- Bilgi satırları: 20px ikon + 12px / 16px yarı kalın metin + ⓘ; 44px dokunma satırı, görünen adım 44px ---- */
.product-buy-box__info {
  display: flex;
  flex-direction: column;
  margin-block: -0.75rem;
}

.product-buy-box__info-row {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  min-height: 2.75rem;
}

.product-buy-box__info-icon {
  flex-shrink: 0;
  color: var(--color-text);
}

.product-buy-box__info-label {
  min-width: 0;
  color: var(--color-text);
  font-size: var(--fs-xs);
  font-weight: var(--fw-semibold);
  line-height: 1rem;
}

/* Görünen ikon 16px, metnin hemen ardında (Profilo 30px kutu); dokunma alanı 44px */
.product-buy-box__info-toggle {
  display: inline-flex;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
  width: 2.75rem;
  height: 2.75rem;
  margin-inline: -0.875rem -0.875rem;
  border-radius: var(--radius-sm);
  color: var(--color-text);
}

.product-buy-box__info-toggle[aria-expanded='true'] {
  color: var(--color-brand);
}

@media (hover: hover) {
  .product-buy-box__info-toggle:hover {
    color: var(--color-brand);
  }
}

.product-buy-box__info-detail {
  margin-bottom: var(--space-2);
  padding-inline-start: 1.75rem;
  color: var(--color-text-secondary);
  font-size: var(--fs-xs);
  line-height: var(--lh-normal);
}

.product-buy-box__info-link {
  color: var(--color-brand);
  font-weight: var(--fw-semibold);
  text-decoration: underline;
  text-underline-offset: 0.2em;
  white-space: nowrap;
}

/* ---- Taksit kartı (Profilo: 70px, 16px 12px 16px 16px iç boşluk; 12px / 16px başlık + açıklama; 32px şevron kutusu) ---- */
.product-buy-box__card {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  width: 100%;
  min-height: 4.375rem;
  padding: var(--space-4) var(--space-3) var(--space-4) var(--space-4);
  border: 1px solid var(--color-border-soft);
  border-radius: var(--radius-sm);
  background: var(--color-surface);
  color: var(--color-text);
  text-align: left;
  transition:
    border-color var(--transition-fast),
    box-shadow var(--transition-fast);
}

@media (hover: hover) {
  .product-buy-box__card:hover {
    border-color: var(--color-accent-light);
  }
}

.product-buy-box__card-text {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: var(--space-1);
  min-width: 0;
}

.product-buy-box__card-title {
  font-size: var(--fs-xs);
  font-weight: var(--fw-semibold);
  line-height: 1rem;
}

.product-buy-box__card-desc {
  color: var(--color-text);
  font-size: var(--fs-xs);
  line-height: 1rem;
}

.product-buy-box__card-chevron {
  display: inline-flex;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
  width: 2rem;
  height: 2rem;
  color: var(--color-primary-strong);
}

/*
 * ≥1600px (Profilo 2560 ölçüleri): bloklar arası 2rem; fiyat 24px / 32px; enerji etiketi ile bağlantı arası 0.75rem;
 * "Sepete Ekle" 4rem yüksek, 16px / 24px etiket ve 24px ikon; bilgi satırları 24px ikon + 14px / 20px metin, 56px adım
 * (44px dokunma satırı + 0.75rem aralık; liste negatif boşlukla 24px satır gibi hizalanır); taksit kartı 14px metin,
 * 24px şevron 4rem'lik kutuda (kart 98px).
 */
@media (min-width: 1600px) {
  .product-buy-box {
    --product-buy-box-info-icon: 1.5rem;
    --product-buy-box-chevron: 1.5rem;

    gap: var(--space-8);
  }

  .product-buy-box__price-block :deep(.product-price--lg .product-price__amount) {
    font-size: var(--fs-xl);
    line-height: 2rem;
  }

  /* Profilo'da 32px etiket görseli satır içi durur → satır 36px, görsel üstte */
  .product-buy-box__energy {
    min-height: 2.25rem;
    align-items: flex-start;
  }

  .product-buy-box__energy :deep(.base-energy-label) {
    column-gap: var(--space-3);
  }

  .product-buy-box__energy :deep(.base-energy-label--lg .base-energy-label__info) {
    font-size: var(--fs-xs);
  }

  /* BaseButton lg (L) değerlerinin tamamı — yalnız ≥1600'de (bkz. yukarıdaki not) */
  .product-buy-box .product-buy-box__add {
    --btn-height: 4rem;
    --btn-padding-x: var(--space-8);
    --btn-gap: var(--space-2);
    --btn-icon: 1.5rem;
    --btn-border-width: 0.125rem;

    font-size: var(--fs-md);
    line-height: 1.5rem;
  }

  .product-buy-box__info {
    gap: var(--space-3);
    margin-block: -0.625rem;
  }

  .product-buy-box__info-row {
    gap: var(--space-3);
  }

  .product-buy-box__info-label {
    font-size: var(--fs-sm);
    line-height: 1.25rem;
  }

  .product-buy-box__info-detail {
    padding-inline-start: 2.25rem;
  }

  .product-buy-box__card {
    gap: var(--space-4);
    min-height: calc(4rem + 2 * var(--space-4) + 2px);
    padding: var(--space-4) var(--space-5) var(--space-4) var(--space-6);
  }

  .product-buy-box__card-text {
    gap: 0.125rem;
  }

  .product-buy-box__card-title,
  .product-buy-box__card-desc {
    font-size: var(--fs-sm);
    line-height: 1.25rem;
  }

  .product-buy-box__card-chevron {
    width: 4rem;
    height: 4rem;
  }
}
</style>
