<script setup lang="ts">
/**
 * ProductGrid — ürün kartı ızgarası (kategori, tüm ürünler, arama, seri, kampanya detayı, favorilerim).
 *
 * - Sütunlar (mobile-first): mobil 1 · tablet 2 (columns=4 → 3) · masaüstü `columns` (3 veya 4).
 * - Üç durum: `loading` iken (henüz ürün yoksa) `skeletonCount` kadar ProductCardSkeleton; ürün yoksa EmptyState
 *   (ya da `#empty` slotu); aksi halde ProductCard listesi. Önceki liste varken yeniden yükleniyorsa (filtre, sayfa
 *   değişimi) kartlar soluklaşır ve `aria-busy` verilir — iskelet titremesi yaşanmaz.
 * - Kart olayları store'lara bağlanır: sepete ekle → useCart().add (ürün bazında kısa "ekleniyor" durumu),
 *   favori → useFavorites().toggle, karşılaştır → useCompare().toggle (liste doluyken uyarı; dolu listede
 *   işaretsiz kartların kutusu devre dışı), hızlı bakış → ui.openModal('quickView', { productId }).
 * - Kart görselleri varsayılan `lazy`; `eagerCount` ile ilk N kart (en fazla 4) `eager` + `fetchpriority="high"` (LCP).
 * - Favori/karşılaştırma durumu yalnız istemcide bilinir; kalıcılık eklentisi store'ları hidrasyon tamamen bittikten
 *   sonra (`app:suspense:resolve`) doldurduğu için SSR ile hidrasyon çıktısı aynıdır (yükleme sonrası kartlar güncellenir).
 */
import { computed, onBeforeUnmount, ref } from 'vue'
import type { ProductSummary } from '~/types'
import type { IconName } from '~/utils/icons'

/** "Ekleniyor" göstergesinin süresi (ms) — art arda tıklamada çift eklemeyi de önler */
const ADDING_FEEDBACK_MS = 600

const props = withDefaults(
  defineProps<{
    products: ProductSummary[]
    loading?: boolean
    skeletonCount?: number
    columns?: 3 | 4
    emptyTitle?: string
    emptyDescription?: string
    /** Boş durum ikonu (vars. package) */
    emptyIcon?: IconName
    /** Boş durum düğmesi (ikisi birlikte verilirse çizilir) */
    emptyActionLabel?: string
    emptyActionTo?: string
    /** Kart başlıklarının düzeyi: sayfada ara başlık (h2) yoksa 2 verin */
    headingLevel?: 2 | 3
    /** Listenin erişilebilir adı */
    ariaLabel?: string
    /**
     * İlk N kartın görseli `eager` + `fetchpriority="high"` yüklenir (ızgara ilk ekranda ve sayfanın LCP öğesiyse,
     * ör. arama sonuçları). Varsayılan 0: tüm kart görselleri `lazy`.
     */
    eagerCount?: number
  }>(),
  {
    loading: false,
    skeletonCount: 6,
    columns: 3,
    emptyTitle: 'Ürün bulunamadı',
    emptyDescription: 'Bu listede gösterilecek ürün bulunmuyor.',
    emptyIcon: 'package',
    emptyActionLabel: undefined,
    emptyActionTo: undefined,
    headingLevel: 3,
    ariaLabel: 'Ürün listesi',
    eagerCount: 0,
  },
)

defineSlots<{
  /** Boş durumun yerine geçer (ör. arama önerileri) */
  empty?: () => unknown
}>()

const { add: addToCart } = useCart()
const { isFavorite, toggle: toggleFavorite } = useFavorites()
const { isCompared, toggle: toggleCompare, isFull: compareIsFull } = useCompare()
const ui = useUiStore()

const hasProducts = computed(() => props.products.length > 0)
const showSkeletons = computed(() => props.loading && !hasProducts.value)
const refreshing = computed(() => props.loading && hasProducts.value)
const safeSkeletonCount = computed(() =>
  Number.isFinite(props.skeletonCount) ? Math.min(Math.max(Math.floor(props.skeletonCount), 1), 48) : 6,
)
/** Öncelikli (eager) yüklenecek kart sayısı: 0–4 arası (fazlası ilk ekranın dışında kalır, bant genişliğini böler) */
const safeEagerCount = computed(() =>
  Number.isFinite(props.eagerCount) ? Math.min(Math.max(Math.floor(props.eagerCount), 0), 4) : 0,
)

const statusText = computed(() => {
  if (props.loading) return 'Ürünler yükleniyor…'
  return hasProducts.value ? `${props.products.length} ürün listeleniyor.` : props.emptyTitle
})

// ---- Kart olayları (ProductCarousel ile aynı mantık) ----
const addingIds = ref<string[]>([])
const addingTimers = new Map<string, ReturnType<typeof setTimeout>>()

function isAdding(id: string): boolean {
  return addingIds.value.includes(id)
}

function onAddToCart(product: ProductSummary): void {
  if (isAdding(product.id)) return
  addingIds.value = [...addingIds.value, product.id]
  addToCart(product)
  addingTimers.set(
    product.id,
    setTimeout(() => {
      addingIds.value = addingIds.value.filter((id) => id !== product.id)
      addingTimers.delete(product.id)
    }, ADDING_FEEDBACK_MS),
  )
}

function onToggleFavorite(product: ProductSummary): void {
  toggleFavorite(product)
}

function onToggleCompare(product: ProductSummary): void {
  toggleCompare(product)
}

function onQuickView(product: ProductSummary): void {
  ui.openModal('quickView', { productId: product.id })
}

function isCompareDisabled(product: ProductSummary): boolean {
  return compareIsFull.value && !isCompared(product.id)
}

onBeforeUnmount(() => {
  addingTimers.forEach((timer) => clearTimeout(timer))
  addingTimers.clear()
})
</script>

<template>
  <div
    class="product-grid"
    :class="[`product-grid--cols-${columns}`, { 'product-grid--refreshing': refreshing }]"
    :aria-busy="loading ? 'true' : undefined"
  >
    <ul v-if="showSkeletons" class="product-grid__list" aria-hidden="true">
      <li v-for="index in safeSkeletonCount" :key="`skeleton-${index}`" class="product-grid__item">
        <ProductCardSkeleton />
      </li>
    </ul>

    <ul v-else-if="hasProducts" class="product-grid__list" :aria-label="ariaLabel">
      <li v-for="(product, index) in products" :key="product.id" class="product-grid__item">
        <ProductCard
          :product="product"
          :is-favorite="isFavorite(product.id)"
          :is-compared="isCompared(product.id)"
          :compare-disabled="isCompareDisabled(product)"
          :adding="isAdding(product.id)"
          :heading-level="headingLevel"
          :priority="index < safeEagerCount"
          @add-to-cart="onAddToCart"
          @toggle-favorite="onToggleFavorite"
          @toggle-compare="onToggleCompare"
          @quick-view="onQuickView"
        />
      </li>
    </ul>

    <div v-else class="product-grid__empty">
      <slot name="empty">
        <EmptyState
          :icon="emptyIcon"
          :title="emptyTitle"
          :description="emptyDescription"
          :action-label="emptyActionLabel"
          :action-to="emptyActionTo"
        />
      </slot>
    </div>

    <p class="visually-hidden" role="status" aria-live="polite">{{ statusText }}</p>
  </div>
</template>

<style scoped>
.product-grid {
  position: relative;
  min-width: 0;
}

.product-grid__list {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: var(--space-4);
}

.product-grid__item {
  display: flex;
  min-width: 0;
}

.product-grid__item > * {
  flex: 1 1 auto;
  min-width: 0;
}

/* Profilo kartları açık mavi-gri zemin üzerinde ince kenarlıklı beyaz kutulardır */
.product-grid__item :deep(.product-card),
.product-grid__item :deep(.product-card-skeleton) {
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
}

/*
 * Izgarada ürün görseli kart genişliğini doldurmaz: Profilo kategori sayfasındaki gibi ortalı, sınırlı bir kare
 * (tek sütunlu mobilde kartlar çok uzamaz). Kart ve iskelet aynı ölçüyü kullanır.
 */
.product-grid__item :deep(.product-card__image-link),
.product-grid__item :deep(.product-card-skeleton__media) {
  width: min(100%, 13.5rem);
  margin-inline: auto;
}

/* Yeniden yükleme: önceki liste görünür kalır, soluklaşır */
.product-grid__list {
  transition: opacity var(--transition);
}

.product-grid--refreshing .product-grid__list {
  opacity: 0.55;
}

.product-grid__empty {
  border-radius: var(--radius-md);
  background: var(--color-surface);
}

@media (min-width: 720px) {
  .product-grid__list {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: var(--space-5);
  }

  .product-grid--cols-4 .product-grid__list {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
}

@media (min-width: 1200px) {
  .product-grid__list {
    gap: var(--space-6);
  }

  .product-grid--cols-3 .product-grid__list {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }

  .product-grid--cols-4 .product-grid__list {
    grid-template-columns: repeat(4, minmax(0, 1fr));
  }
}
</style>
