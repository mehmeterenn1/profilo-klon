<script setup lang="ts">
/**
 * ProductCard — Profilo ürün kartı (kategori/arama/seri listeleri, ürün slider'ları).
 *
 * Yukarıdan aşağı: rozet satırı (Home Connect yalnız wifi ikonu) + favori kalbi → ürün görseli (üzerine gelince /
 * klavye odağında "Hızlı Bak") → ince ayırıcı → ürün kodu | tek yıldız + "4.2 (9)" (değerlendirmelere bağlantı)
 * → mavi başlık (tam ad, tek blok) → gri özellik çipi → solda enerji etiketi, sağda fiyat sütunu (eski/yeni fiyat,
 * "KDV dahil", "Stokta mevcut ●") → sağa yaslı 32px "Sepete Ekle" (mobilde tam genişlik) + "Karşılaştırın".
 * Butonlar kartın dibine hizalanır: ızgarada yan yana kartların "Sepete Ekle" butonları aynı hizada durur.
 *
 * Yalnızca props/emits: favori, karşılaştırma ve sepete ekleme durumu üst bileşenden gelir; tüm olaylar ürünü taşır.
 * Fiyat bloğu atomlarla (BasePrice) çizilir — moleküller birbirini kullanmaz. İndirim kararı ProductPrice ile aynı
 * kaynaktan gelir (utils/price.ts → resolvePriceDisplay); kartta "%N" çipi yoktur (Profilo: üstte mor "İndirim" rozeti).
 *
 * Karşılaştırma listesi doluyken (`compareDisabled`) onay kutusu yerel olarak devre dışı bırakılmaz: aria-disabled +
 * soluk görünüm + "En fazla 3 ürün" ipucu; tıklanınca yine `toggle-compare` yayılır ve üst bileşen (useCompare) sınır
 * uyarısını gösterir. `priority`: ilk görünen kart(lar)ın görseli eager + fetchpriority="high" yüklenir (LCP).
 */
import { computed, nextTick, useId, useTemplateRef } from 'vue'
import type { BadgeVariant, ProductSummary } from '~/types'
import { MAX_COMPARE_ITEMS } from '~/utils/constants'
import { isIconName, type IconName } from '~/utils/icons'
import { resolvePriceDisplay } from '~/utils/price'

const props = withDefaults(
  defineProps<{
    product: ProductSummary
    isFavorite?: boolean
    isCompared?: boolean
    compareDisabled?: boolean
    adding?: boolean
    headingLevel?: 2 | 3
    priority?: boolean
  }>(),
  { isFavorite: false, isCompared: false, compareDisabled: false, adding: false, headingLevel: 3, priority: false },
)

const emit = defineEmits<{
  'add-to-cart': [product: ProductSummary]
  'toggle-favorite': [product: ProductSummary]
  'toggle-compare': [product: ProductSummary]
  'quick-view': [product: ProductSummary]
}>()

interface CardBadge {
  key: string
  label: string
  variant: BadgeVariant
  icon: IconName | undefined
  /** Profilo kartında Home Connect rozeti yalnız wifi ikonudur */
  iconOnly: boolean
}

const titleId = useId()
const compareHintId = useId()
const compareRoot = useTemplateRef<HTMLElement>('compareRoot')

const productUrl = computed(() => `/product/${encodeURIComponent(props.product.id)}`)
/**
 * Kart kontrollerinin erişilebilir adındaki ürün: aynı adı taşıyan farklı modeller (ör. birden çok
 * "Çamaşır Makinesi, 10 kg, maks. 1200 dev./dak.") ayırt edilebilsin diye model kodu eklenir.
 */
const accessibleName = computed(() => `${props.product.name} (${props.product.id})`)
const reviewsUrl = computed(() => `${productUrl.value}#yorumlar`)
const headingTag = computed(() => `h${props.headingLevel}`)

/** Profilo kart başlığı tam addır, tek blok: "Çamaşır Makinesi 11 kg maks. 1400 dev./dak." */
const displayName = computed(() => {
  const joined = props.product.nameParts
    .map((part) => part.trim())
    .filter(Boolean)
    .join(' ')
  return joined || props.product.name
})

const badges = computed<CardBadge[]>(() =>
  props.product.badges.map((badge, index) => {
    const icon = isIconName(badge.icon) ? badge.icon : undefined
    return {
      key: `${index}-${badge.label}`,
      label: badge.label,
      variant: badge.variant,
      icon,
      iconOnly: icon === 'wifi',
    }
  }),
)

const isOutOfStock = computed(() => props.product.stockStatus === 'out_of_stock')
const cartLabel = computed(() => (isOutOfStock.value ? 'Stokta yok' : 'Sepete Ekle'))

/** Güncel fiyat ve (varsa) üstü çizili eski fiyat */
const price = computed(() =>
  resolvePriceDisplay(props.product.price, props.product.oldPrice, props.product.discountRate),
)

const reviewCount = computed(() =>
  Number.isFinite(props.product.reviewCount) ? Math.max(0, Math.floor(props.product.reviewCount)) : 0,
)
/** Değerlendirme yoksa puan 0 gösterilir (Profilo: boş yıldız + "0.0 (0)") */
const ratingValue = computed(() => {
  if (reviewCount.value === 0 || !Number.isFinite(props.product.rating)) return 0
  return Math.min(Math.max(props.product.rating, 0), 5)
})
const ratingText = computed(() => `${ratingValue.value.toFixed(1)} (${reviewCount.value})`)
const ratingLabel = computed(
  () => `${ratingText.value}: 5 üzerinden ${ratingValue.value.toFixed(1)} puan, ${reviewCount.value} değerlendirme`,
)

/** Liste doluyken (bu ürün listede değilse) karşılaştırma eklenemez — kutu tıklanabilir kalır, uyarıyı üst bileşen verir */
const compareBlocked = computed(() => props.compareDisabled && !props.isCompared)
const compareHint = `En fazla ${MAX_COMPARE_ITEMS} ürün karşılaştırılabilir`

function onEnergyInfo(): void {
  // Ürün bilgi formu ürün detay sayfasının "Kılavuz ve Dokümanlar" bölümündedir
  void navigateTo(productUrl.value)
}

function onCompareChange(): void {
  emit('toggle-compare', props.product)
  // Üst bileşen değişikliği reddederse (ör. karşılaştırma listesi dolu) yerel onay kutusunu prop ile yeniden eşitle
  void nextTick(() => {
    const input = compareRoot.value?.querySelector<HTMLInputElement>('input[type="checkbox"]')
    if (input && input.checked !== props.isCompared) input.checked = props.isCompared
  })
}
</script>

<template>
  <article class="product-card" :class="{ 'product-card--out-of-stock': isOutOfStock }" :aria-labelledby="titleId">
    <div class="product-card__top">
      <ul v-if="badges.length" class="product-card__badges" aria-label="Ürün etiketleri">
        <li v-for="badge in badges" :key="badge.key" class="product-card__badge">
          <BaseBadge :variant="badge.variant" :icon="badge.icon" :icon-only="badge.iconOnly">{{ badge.label }}</BaseBadge>
        </li>
      </ul>
      <BaseIconButton
        class="product-card__favorite"
        :icon="isFavorite ? 'heart-filled' : 'heart'"
        :label="`Favorilere ekle: ${accessibleName}`"
        :pressed="isFavorite"
        size="sm"
        @click="emit('toggle-favorite', product)"
      />
    </div>

    <div class="product-card__media">
      <NuxtLink :to="productUrl" class="product-card__image-link" tabindex="-1" aria-hidden="true">
        <BaseImage
          :src="product.image"
          :alt="product.name"
          ratio="1/1"
          fit="contain"
          :loading="priority ? 'eager' : 'lazy'"
          :fetchpriority="priority ? 'high' : undefined"
        />
      </NuxtLink>
      <button
        type="button"
        class="product-card__quick-view"
        :aria-label="`Hızlı Bak: ${accessibleName}`"
        @click="emit('quick-view', product)"
      >
        <BaseIcon name="eye" :size="18" />
        <span>Hızlı Bak</span>
      </button>
    </div>

    <BaseDivider class="product-card__divider" spacing="none" />

    <div class="product-card__meta">
      <span class="product-card__code"><span class="visually-hidden">Ürün kodu: </span>{{ product.id }}</span>
      <span class="product-card__meta-sep" aria-hidden="true" />
      <NuxtLink :to="reviewsUrl" class="product-card__rating" :aria-label="ratingLabel">
        <BaseIcon
          class="product-card__rating-star"
          :name="ratingValue > 0 ? 'star-filled' : 'star'"
          :size="16"
          :stroke-width="1.5"
        />
        <span class="product-card__rating-text">{{ ratingText }}</span>
      </NuxtLink>
    </div>

    <component :is="headingTag" :id="titleId" class="product-card__title">
      <NuxtLink :to="productUrl" class="product-card__title-link">{{ displayName }}</NuxtLink>
    </component>

    <p v-if="product.keySpec" class="product-card__spec">{{ product.keySpec.label }}: {{ product.keySpec.value }}</p>

    <div class="product-card__info">
      <BaseEnergyLabel
        v-if="product.energyClass"
        class="product-card__energy"
        :energy-class="product.energyClass"
        show-info-link
        @info-click="onEnergyInfo"
      />
      <div class="product-card__price">
        <BasePrice v-if="price.previous !== null" class="product-card__price-old" :amount="price.previous" variant="old" />
        <BasePrice
          class="product-card__price-amount"
          :amount="price.current"
          :variant="price.previous !== null ? 'discount' : 'default'"
        />
        <span class="product-card__vat">KDV dahil</span>
        <BaseStockStatus
          class="product-card__stock"
          :status="product.stockStatus"
          :quantity="product.stock"
          tone="muted"
          dot="end"
        />
      </div>
    </div>

    <div class="product-card__actions">
      <BaseButton
        class="product-card__cart-button"
        variant="primary"
        size="sm"
        icon-left="cart"
        :aria-label="`${cartLabel}: ${accessibleName}`"
        :loading="adding && !isOutOfStock"
        :disabled="isOutOfStock"
        @click="emit('add-to-cart', product)"
      >
        {{ cartLabel }}
      </BaseButton>
      <div ref="compareRoot" class="product-card__compare" :title="compareBlocked ? compareHint : undefined">
        <BaseCheckbox
          class="product-card__compare-box"
          :class="{ 'product-card__compare-box--blocked': compareBlocked }"
          tone="primary"
          :model-value="isCompared"
          :aria-label="`Karşılaştırın: ${accessibleName}`"
          :aria-disabled="compareBlocked ? 'true' : undefined"
          :aria-describedby="compareBlocked ? compareHintId : undefined"
          @update:model-value="onCompareChange"
        >
          Karşılaştırın
        </BaseCheckbox>
        <span v-if="compareBlocked" :id="compareHintId" class="visually-hidden">{{ compareHint }}</span>
      </div>
    </div>
  </article>
</template>

<style scoped>
.product-card {
  position: relative;
  display: flex;
  flex-direction: column;
  height: 100%;
  min-width: 0;
  padding: var(--space-4) var(--space-4) var(--space-2);
  border-radius: var(--radius-sm);
  background: var(--color-surface);
  color: var(--color-text);
  transition: box-shadow var(--transition);
}

@media (hover: hover) {
  .product-card:hover {
    box-shadow: var(--shadow-md);
  }
}

/* ---- Rozetler + favori ---- */
.product-card__top {
  display: flex;
  align-items: flex-start;
  gap: var(--space-2);
  min-height: 2.25rem;
}

.product-card__badges {
  display: flex;
  flex: 1;
  flex-wrap: wrap;
  gap: var(--space-2) var(--space-3);
  min-width: 0;
  padding-top: var(--space-1);
}

.product-card__badge {
  display: flex;
  max-width: 100%;
}

.product-card__favorite {
  margin: calc(var(--space-1) * -1) calc(var(--space-2) * -1) 0 auto;
}

/* ---- Görsel + Hızlı Bak ---- */
.product-card__media {
  position: relative;
  margin-top: var(--space-2);
}

.product-card__image-link {
  display: block;
  border-radius: var(--radius-sm);
}

.product-card__quick-view {
  position: absolute;
  bottom: var(--space-3);
  left: 50%;
  display: inline-flex;
  align-items: center;
  gap: var(--space-2);
  min-height: 2.75rem;
  padding: 0 var(--space-5);
  border: 1px solid var(--color-border-blue);
  border-radius: var(--radius-sm);
  background: var(--color-surface);
  box-shadow: var(--shadow-sm);
  color: var(--color-brand);
  font-size: var(--fs-sm);
  font-weight: var(--fw-semibold);
  line-height: var(--lh-tight);
  white-space: nowrap;
  opacity: 0;
  pointer-events: none;
  transform: translate(-50%, var(--space-2));
  transition:
    opacity var(--transition-fast),
    transform var(--transition-fast),
    background-color var(--transition-fast);
}

.product-card:focus-within .product-card__quick-view {
  opacity: 1;
  pointer-events: auto;
  transform: translate(-50%, 0);
}

@media (hover: hover) {
  .product-card:hover .product-card__quick-view {
    opacity: 1;
    pointer-events: auto;
    transform: translate(-50%, 0);
  }

  .product-card__quick-view:hover {
    background: var(--color-surface-alt);
  }
}

.product-card__quick-view:focus-visible {
  box-shadow: var(--shadow-sm), var(--focus-ring);
}

/* ---- Ayırıcı, kod | puan ---- */
.product-card .product-card__divider {
  margin-top: var(--space-4);
}

.product-card__meta {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-1) var(--space-3);
  margin-top: var(--space-4);
  font-size: var(--fs-xs);
  line-height: var(--lh-tight);
}

.product-card__code {
  color: var(--color-text-secondary);
  letter-spacing: 0.02em;
  overflow-wrap: anywhere;
}

.product-card__meta-sep {
  width: 1px;
  height: 0.75rem;
  background: var(--color-border-strong);
}

.product-card__rating {
  position: relative;
  display: inline-flex;
  align-items: center;
  gap: var(--space-1);
  border-radius: calc(var(--radius-sm) / 2);
  color: var(--color-text);
  white-space: nowrap;
}

/* Satır içi bağlantı: dokunma alanı görünümü bozmadan ~36px'e genişler (başlık bağlantısıyla çakışmaz) */
.product-card__rating::after {
  position: absolute;
  inset: -0.625rem -0.25rem;
  content: '';
}

.product-card__rating-star {
  color: var(--color-star);
}

.product-card__rating-text {
  text-decoration: underline;
  text-decoration-color: var(--color-primary-underline);
  text-decoration-thickness: 1px;
  text-underline-offset: 0.35em;
}

@media (hover: hover) {
  .product-card__rating:hover .product-card__rating-text {
    text-decoration-color: currentColor;
  }
}

/* ---- Başlık (tam ad, tek blok) ---- */
.product-card__title {
  margin-top: var(--space-3);
  font-size: var(--fs-sm);
  font-weight: var(--fw-semibold);
  line-height: 1.4;
}

.product-card__title-link {
  display: -webkit-box;
  overflow: hidden;
  border-radius: calc(var(--radius-sm) / 2);
  color: var(--color-brand);
  overflow-wrap: break-word;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 3;
  line-clamp: 3;
}

@media (hover: hover) {
  .product-card__title-link:hover {
    color: var(--color-brand-dark);
    text-decoration: underline;
    text-underline-offset: 0.15em;
  }
}

/* ---- Özellik çipi ---- */
.product-card__spec {
  align-self: flex-start;
  max-width: 100%;
  margin-top: var(--space-4);
  padding: var(--space-1) var(--space-2);
  border-radius: var(--radius-sm);
  background: var(--color-surface-alt);
  color: var(--color-text-secondary);
  font-size: var(--fs-xs);
  line-height: var(--lh-tight);
  overflow-wrap: anywhere;
}

/* ---- Enerji etiketi (sol) + fiyat sütunu (sağ) ---- */
.product-card__info {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-start;
  justify-content: space-between;
  gap: var(--space-3);
  margin-top: var(--space-5);
}

.product-card__energy {
  flex-shrink: 0;
}

.product-card__price {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: var(--space-1);
  min-width: 0;
  margin-left: auto;
  text-align: right;
}

.product-card__price-amount,
.product-card .product-card__price-old {
  font-size: var(--fs-md);
}

/* Üstü çizili eski fiyat: daha okunur gri (kontrast ≥ 4.5:1) */
.product-card .product-card__price-old {
  color: var(--color-text-secondary);
}

.product-card__vat {
  color: var(--color-text-secondary);
  font-size: var(--fs-xs);
  line-height: var(--lh-tight);
  white-space: nowrap;
}

.product-card .product-card__stock {
  margin-top: var(--space-2);
}

/* ---- Sepete Ekle + Karşılaştırın (kartın dibine hizalı, sağa yaslı) ---- */
.product-card__actions {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: var(--space-2);
  margin-top: auto;
  padding-top: var(--space-6);
}

/* Zemin: sitenin beyaz metinli turuncu dolgusu (--color-primary-fill, AA kontrast) */
.product-card .product-card__cart-button {
  --btn-height: 2rem;
  --btn-padding-x: var(--space-4);
  --btn-icon: 1rem;

  width: 100%;
  padding-block: 0;
  font-size: var(--fs-xs);
  font-weight: var(--fw-bold);
}

/* 32px buton, 44px dokunma alanı */
.product-card .product-card__cart-button::after {
  position: absolute;
  inset: -0.375rem 0;
  content: '';
}

.product-card__compare {
  display: flex;
  justify-content: flex-end;
}

.product-card .product-card__compare-box {
  min-height: 2.75rem;
  padding-block: 0;
}

/* Liste dolu: kutu soluk ama tıklanabilir (sınır uyarısı gösterilir) */
.product-card .product-card__compare-box--blocked {
  cursor: not-allowed;
  opacity: 0.55;
}

.product-card--out-of-stock .product-card__image-link {
  opacity: 0.6;
}

@media (min-width: 720px) {
  .product-card {
    padding: var(--space-6) var(--space-6) var(--space-3);
  }

  .product-card__title {
    font-size: var(--fs-lg);
  }

  .product-card .product-card__cart-button {
    width: min(100%, 11.0625rem);
  }
}
</style>
