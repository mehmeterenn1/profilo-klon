<script setup lang="ts">
/**
 * ProductBuyBox — ürün detayının satın alma kutusu (Profilo §6.1). Başlık bloğu (breadcrumb, puan, H1, kod) ayrı
 * organizmadır: `ProductHeading`; sayfa ikisini galeriyle birlikte yerleştirir (DOM sırası = görsel sıra).
 *
 * Sıra (Profilo referansı: fiyat → enerji etiketi → özellik satırı → hemen "Sepete Ekle"):
 *   fiyat (20px, "KDV dahil" alt satırda) + stok → enerji etiketi + "AB Ürün Bilgi Formu" → ana özellik (düz 12px satır) →
 *   `#product-buy-box-cta`: adet seçici + turuncu "Sepete Ekle" aynı satırda (altında "En fazla N adet") →
 *   varyantlar (kapasite / renk) → "Karşılaştırın" (24px turuncu kutu) + favori →
 *   bilgi satırları (Teslimat Süresi · Bakım Fırsatları · Ek Garanti Fırsatları; her birinin sonunda ⓘ düğmesi kısa bilgiyi
 *   açar/kapatır — aria-expanded, Esc kapatır) → "Taksit Seçenekleri" kartı (→ taksit modalı). Garanti süresi
 *   (`product.warranty`) "Ek Garanti Fırsatları" bilgisindedir (ayrı garanti kartı yok).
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

    <p v-if="product.keySpec" class="product-buy-box__key-spec">{{ product.keySpec.label }}: {{ product.keySpec.value }}</p>

    <div id="product-buy-box-cta" class="product-buy-box__purchase">
      <div class="product-buy-box__purchase-row">
        <QuantitySelector
          v-model="quantity"
          class="product-buy-box__quantity"
          :min="1"
          :max="Math.max(1, maxQuantity)"
          :disabled="!canBuy"
          :item-label="product.name"
        />
        <BaseButton class="product-buy-box__add" icon-left="cart" :disabled="!canBuy" @click="addToCart">
          {{ canBuy ? 'Sepete Ekle' : 'Stokta yok' }}
        </BaseButton>
      </div>
      <p v-if="canBuy" class="product-buy-box__quantity-hint">En fazla {{ maxQuantity }} adet</p>
    </div>

    <div v-if="product.variants.length" class="product-buy-box__variants">
      <VariantSelector
        v-for="group in product.variants"
        :key="group.name"
        :group="group"
        :current-id="product.id"
      />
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
      <BaseButton
        class="product-buy-box__favorite"
        :class="{ 'product-buy-box__favorite--active': isFavorite }"
        variant="ghost"
        size="sm"
        :icon-left="isFavorite ? 'heart-filled' : 'heart'"
        :aria-pressed="isFavorite ? 'true' : 'false'"
        @click="toggleFavorite"
      >
        {{ isFavorite ? 'Favorilerimde' : 'Favorilere ekle' }}
      </BaseButton>
    </div>

    <ul class="product-buy-box__info">
      <li v-for="item in infoItems" :key="item.id" class="product-buy-box__info-item">
        <div class="product-buy-box__info-row">
          <BaseIcon :name="item.icon" :size="20" class="product-buy-box__info-icon" />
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
        <span class="product-buy-box__card-desc">Peşin fiyatına 3 taksit; 12 aya varan seçenekleri görüntüleyin.</span>
      </span>
      <BaseIcon name="chevron-right" :size="22" :stroke-width="2" class="product-buy-box__card-chevron" />
    </button>
  </div>
</template>

<style scoped>
.product-buy-box {
  display: flex;
  flex-direction: column;
  gap: var(--space-5);
  min-width: 0;
}

/* ---- Fiyat + stok (Profilo: sakin 20px fiyat, altında KDV; stok 12px gri + yeşil nokta) ---- */
.product-buy-box__price-block {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: var(--space-4);
}

.product-buy-box__price-block :deep(.base-stock-status) {
  font-size: var(--fs-xs);
  font-weight: var(--fw-regular);
}

.product-buy-box__price-block :deep(.base-stock-status--in_stock) {
  color: var(--color-text-secondary);
}

.product-buy-box__energy {
  display: flex;
}

/* Ana özellik: çip değil, düz küçük satır (Profilo) */
.product-buy-box__key-spec {
  color: var(--color-text);
  font-size: var(--fs-xs);
  line-height: var(--lh-normal);
}

/* ---- Adet + Sepete Ekle (aynı satır) ---- */
.product-buy-box__purchase {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
  scroll-margin-top: var(--space-20);
}

.product-buy-box__purchase-row {
  display: flex;
  align-items: stretch;
  gap: var(--space-3);
}

.product-buy-box .product-buy-box__quantity {
  flex-shrink: 0;
}

.product-buy-box .product-buy-box__add {
  flex: 1 1 auto;
  min-width: 0;
  min-height: 3rem;
}

.product-buy-box__quantity-hint {
  color: var(--color-text-secondary);
  font-size: var(--fs-xs);
  line-height: var(--lh-tight);
}

.product-buy-box__variants {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
}

/* ---- Karşılaştır + favori ---- */
.product-buy-box__actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-2) var(--space-4);
}

/* "Karşılaştırın": BaseCheckbox tone="primary" (24px turuncu kutu, yarı kalın etiket); yalnız 44px dokunma yüksekliği */
.product-buy-box__compare :deep(.base-checkbox) {
  min-height: 2.75rem;
}

.product-buy-box .product-buy-box__favorite {
  --btn-height: 2.75rem;
  --btn-padding-x: var(--space-3);
}

.product-buy-box .product-buy-box__favorite--active {
  --btn-fg: var(--color-primary-strong);
}

/* ---- Bilgi satırları (ikon + 13px yarı kalın metin + ⓘ) ---- */
.product-buy-box__info {
  display: flex;
  flex-direction: column;
}

.product-buy-box__info-row {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  min-height: 2.75rem;
}

.product-buy-box__info-icon {
  flex-shrink: 0;
  color: var(--color-text);
}

.product-buy-box__info-label {
  min-width: 0;
  color: var(--color-text);
  font-size: 0.8125rem;
  font-weight: var(--fw-semibold);
  line-height: var(--lh-tight);
}

/* Görünen ikon 16px, metnin hemen ardında; dokunma alanı 44px */
.product-buy-box__info-toggle {
  display: inline-flex;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
  width: 2.75rem;
  height: 2.75rem;
  margin-inline-start: -1.125rem;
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
  padding-inline-start: 2rem;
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

/* ---- Taksit kartı (ikonsuz: başlık + açıklama + turuncu şevron) ---- */
.product-buy-box__card {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  width: 100%;
  min-height: 4.5rem;
  padding: var(--space-4);
  border: 1px solid var(--color-border);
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
  gap: 0.125rem;
  min-width: 0;
}

.product-buy-box__card-title {
  font-size: 0.8125rem;
  font-weight: var(--fw-semibold);
  line-height: var(--lh-tight);
}

.product-buy-box__card-desc {
  color: var(--color-text-secondary);
  font-size: var(--fs-xs);
  line-height: var(--lh-normal);
}

.product-buy-box__card-chevron {
  flex-shrink: 0;
  color: var(--color-primary-strong);
}
</style>
