<script setup lang="ts">
/**
 * ProductGrid — ürün kartı ızgarası (kategori, tüm ürünler, arama, seri, kampanya detayı, favorilerim).
 *
 * - Sütunlar (mobile-first): mobil 1 · tablet 2 (columns=4 → 3) · masaüstü `columns` (3 veya 4); aralık 16px,
 *   ≥1200 24px (Profilo). Kartlar listeleme çeşidindedir (`layout="grid"`); kenarlık, köşe ve hover kartın kendisindedir.
 * - Üç durum: `loading` iken (henüz ürün yoksa) `skeletonCount` kadar ProductCardSkeleton; ürün yoksa EmptyState
 *   (ya da `#empty` slotu); aksi halde ProductCard listesi. Önceki liste varken yeniden yükleniyorsa (filtre, sayfa
 *   değişimi) kartlar soluklaşır ve `aria-busy` verilir — iskelet titremesi yaşanmaz.
 * - Kart olayları store'lara bağlanır: sepete ekle → useCart().add (ürün bazında kısa "ekleniyor" durumu),
 *   favori → useFavorites().toggle, karşılaştır → useCompare().toggle (liste doluyken uyarı; dolu listede
 *   işaretsiz kartların kutusu devre dışı). Ödül kutusu (`open-award`) → CE işaretinin büyük görseli (AwardLightbox).
 *   "Hızlı Bak" (`quick-view`) → ürün önizleme penceresi (ui store `quickView` modalı, QuickViewModal).
 * - Listede sıkma devri etiketli (çamaşır makinesi) kart varsa tüm kartlara `spec-row` verilir: etiketsiz kartlar da
 *   20px etiket satırını boş ayırır (Profilo karışık listeleri).
 * - `promo` verilirse dördüncü hücreye tanıtım kartı (FeatureCard) girer (Profilo klima listesi: BTU kartı); dörtten az
 *   ürün varken çizilmez, ürün sayısına katılmaz.
 * - Kart görselleri varsayılan `lazy`; `eagerCount` ile ilk N kart (en fazla 4) `eager` + `fetchpriority="high"` (LCP).
 * - Favori/karşılaştırma durumu yalnız istemcide bilinir; kalıcılık eklentisi store'ları hidrasyon tamamen bittikten
 *   sonra (`app:suspense:resolve`) doldurduğu için SSR ile hidrasyon çıktısı aynıdır (yükleme sonrası kartlar güncellenir).
 */
import { computed, onBeforeUnmount, ref } from 'vue'
import type { FeatureRow, ProductSummary } from '~/types'
import type { IconName } from '~/utils/icons'

/** "Ekleniyor" göstergesinin süresi (ms) — art arda tıklamada çift eklemeyi de önler */
const ADDING_FEEDBACK_MS = 600
/** Tanıtım kartından önceki ürün sayısı (kart dördüncü hücrededir) */
const PROMO_AFTER = 3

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
    /** Ürünlerin arasındaki tanıtım kartı */
    promo?: FeatureRow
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
    promo: undefined,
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
/**
 * Listede sıkma devri etiketli (çamaşır makinesi) bir kart varsa tüm kartlar 20px etiket satırını ayırır — Profilo
 * karışık listelerde (kampanya) satırları böyle hizalar; buzdolabı gibi etiketsiz listelerde satır hiç yoktur.
 * Koşul ProductCard'daki etiket koşuluyla aynıdır (spinSpeed facet'i + keySpec).
 */
const specRow = computed(() =>
  props.products.some((product) => product.facets.spinSpeed !== undefined && product.keySpec !== null),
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

function isCompareDisabled(product: ProductSummary): boolean {
  return compareIsFull.value && !isCompared(product.id)
}

/** Ödül görseli açık olan ürün (null → pencere kapalı) */
const awardProduct = ref<ProductSummary | null>(null)

function onOpenAward(product: ProductSummary): void {
  awardProduct.value = product
}

function onCloseAward(): void {
  awardProduct.value = null
}

function onQuickView(product: ProductSummary): void {
  ui.openModal('quickView', { productId: product.id })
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
        <ProductCardSkeleton layout="grid" />
      </li>
    </ul>

    <ul v-else-if="hasProducts" class="product-grid__list" :aria-label="ariaLabel">
      <template v-for="(product, index) in products" :key="product.id">
        <li v-if="promo && index === PROMO_AFTER" class="product-grid__item">
          <FeatureCard
            :title="promo.title"
            :text="promo.text"
            :image="promo.image"
            :to="promo.link"
            :cta-label="promo.linkLabel"
            size="lg"
          />
        </li>
        <li class="product-grid__item">
          <ProductCard
            :product="product"
            :is-favorite="isFavorite(product.id)"
            :is-compared="isCompared(product.id)"
            :compare-disabled="isCompareDisabled(product)"
            :adding="isAdding(product.id)"
            :heading-level="headingLevel"
            :priority="index < safeEagerCount"
            :spec-row="specRow"
            layout="grid"
            @add-to-cart="onAddToCart"
            @toggle-favorite="onToggleFavorite"
            @toggle-compare="onToggleCompare"
            @open-award="onOpenAward"
            @quick-view="onQuickView"
          />
        </li>
      </template>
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

    <AwardLightbox :product="awardProduct" @close="onCloseAward" />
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
