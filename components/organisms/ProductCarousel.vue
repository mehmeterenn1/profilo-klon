<script setup lang="ts">
/**
 * ProductCarousel — yatay ürün kartı slider'ı ("Sizin için seçtiklerimiz", ürün detayında "Benzer Ürünler",
 * sepette öneriler, RecentlyViewed).
 *
 * - Başlık satırı: `SectionHeader` (başlık + isteğe bağlı "Tümünü gör ›" bağlantısı) + `CarouselControls` okları.
 * - `SliderTrack` (mobil ~1.25, tablet ~2.5, masaüstü 4 kart; altta ilerleme çubuğu) içinde `ProductCard`'lar.
 * - Kart olayları ProductGrid ile aynı mantıktadır:
 *     add-to-cart     → useCart().add(product) (toast + mini sepet); düğme ürün bazında kısa süre "yükleniyor" görünür
 *     toggle-favorite → useFavorites().toggle(product)
 *     toggle-compare  → useCompare().toggle(product) (liste doluysa uyarı; kart onay kutusunu geri alır)
 *     quick-view      → ui.openModal('quickView', { productId })
 *   `isFavorite` / `isCompared` store'dan okunur; `compareDisabled = compare.isFull && !isCompared`.
 * - Hidrasyon güvenliği: favori/karşılaştırma listeleri yerel depodan (localStorage) gelir ve sunucuda boştur. Kalıcılık
 *   eklentisi store'ları hidrasyon tamamen bittikten sonra (`app:suspense:resolve`) doldurur; ek bir güvence olarak kart
 *   durumları `useHydrated()` ile de korunur: sunucu ve hidrasyon çizimi "favori değil / karşılaştırmada değil" olur
 *   (SSR HTML'i ile birebir), bileşen bağlanınca gerçek durum çizilir.
 * - `loading` iken (henüz ürün yoksa) `ProductCardSkeleton`'lar çizilir (`aria-busy`); `products` boşsa ve yüklenmiyorsa
 *   bölüm hiç çizilmez.
 * - Yer işaretleri: dış `<section>` adı `title`, içteki SliderTrack kaydırıcı bölgesinin adı "`title` kaydırıcısı"
 *   (iç içe aynı adlı iki bölge oluşmaz). Kullanan sayfa sarmalayıcısına ayrıca aynı adı vermemelidir.
 */
import { computed, onBeforeUnmount, ref, useTemplateRef } from 'vue'
import type { ProductSummary } from '~/types'
import type SliderTrack from '~/components/molecules/SliderTrack.vue'

const props = withDefaults(
  defineProps<{
    products: ProductSummary[]
    title: string
    loading?: boolean
    linkTo?: string
    linkLabel?: string
    /** Yüklenirken gösterilecek iskelet kart sayısı */
    skeletonCount?: number
  }>(),
  { loading: false, linkTo: undefined, linkLabel: 'Tümünü gör', skeletonCount: 4 },
)

/** "Sepete Ekle" düğmesinin yükleniyor görünümünde kalacağı süre (ms) */
const ADDING_FEEDBACK_MS = 600

const cart = useCart()
const favorites = useFavorites()
const compare = useCompare()
const ui = useUiStore()
const hydrated = useHydrated()

const slider = useTemplateRef<InstanceType<typeof SliderTrack>>('slider')

const showSkeleton = computed(() => props.loading && props.products.length === 0)
const visible = computed(() => showSkeleton.value || props.products.length > 0)
const skeletonKeys = computed(() => {
  const count = Number.isFinite(props.skeletonCount) ? Math.min(Math.max(Math.round(props.skeletonCount), 1), 8) : 4
  return Array.from({ length: count }, (_, index) => `skeleton-${index}`)
})

const canPrev = computed(() => slider.value?.canPrev ?? false)
const canNext = computed(() => slider.value?.canNext ?? true)
const controlsIdle = computed(() => (slider.value ? !slider.value.scrollable : false))

// ---- Kart olayları ----
const addingIds = ref<string[]>([])
const addingTimers = new Map<string, ReturnType<typeof setTimeout>>()

function isAdding(id: string): boolean {
  return addingIds.value.includes(id)
}

function onAddToCart(product: ProductSummary): void {
  if (isAdding(product.id)) return
  addingIds.value = [...addingIds.value, product.id]
  cart.add(product)
  addingTimers.set(
    product.id,
    setTimeout(() => {
      addingIds.value = addingIds.value.filter((id) => id !== product.id)
      addingTimers.delete(product.id)
    }, ADDING_FEEDBACK_MS),
  )
}

function onToggleFavorite(product: ProductSummary): void {
  favorites.toggle(product)
}

function onToggleCompare(product: ProductSummary): void {
  compare.toggle(product)
}

function onQuickView(product: ProductSummary): void {
  ui.openModal('quickView', { productId: product.id })
}

// Yerel depoya bağlı durumlar yalnız hidrasyondan sonra (SSR çıktısıyla aynı ilk çizim)
function isFavorite(id: string): boolean {
  return hydrated.value && favorites.isFavorite(id)
}

function isCompared(id: string): boolean {
  return hydrated.value && compare.isCompared(id)
}

const compareFull = computed(() => hydrated.value && compare.isFull.value)

onBeforeUnmount(() => {
  addingTimers.forEach((timer) => clearTimeout(timer))
  addingTimers.clear()
})
</script>

<template>
  <section v-if="visible" class="product-carousel" :aria-label="title" :aria-busy="showSkeleton ? 'true' : undefined">
    <SectionHeader :title="title" :link-label="linkTo ? linkLabel : undefined" :link-to="linkTo">
      <template #actions>
        <CarouselControls
          :class="{ 'product-carousel__controls--idle': controlsIdle || showSkeleton }"
          :can-prev="canPrev"
          :can-next="canNext"
          :label="`${title} kaydırma kontrolleri`"
          @prev="slider?.prev()"
          @next="slider?.next()"
        />
      </template>
    </SectionHeader>

    <SliderTrack
      ref="slider"
      class="product-carousel__track"
      :ariaLabel="`${title} kaydırıcısı`"
      :per-view="{ mobile: 1.25, tablet: 2.5, desktop: 4 }"
      gap="var(--product-carousel-gap)"
      :show-controls="false"
    >
      <template v-if="showSkeleton">
        <ProductCardSkeleton v-for="key in skeletonKeys" :key="key" class="product-carousel__card" />
      </template>
      <template v-else>
        <ProductCard
          v-for="product in products"
          :key="product.id"
          class="product-carousel__card"
          :product="product"
          :is-favorite="isFavorite(product.id)"
          :is-compared="isCompared(product.id)"
          :compare-disabled="compareFull && !isCompared(product.id)"
          :adding="isAdding(product.id)"
          @add-to-cart="onAddToCart"
          @toggle-favorite="onToggleFavorite"
          @toggle-compare="onToggleCompare"
          @quick-view="onQuickView"
        />
      </template>
    </SliderTrack>

    <p v-if="showSkeleton" class="visually-hidden" role="status">{{ title }}: ürünler yükleniyor</p>
  </section>
</template>

<style scoped>
.product-carousel {
  --product-carousel-gap: var(--space-4);

  min-width: 0;
}

.product-carousel__controls--idle {
  visibility: hidden;
}

/* Kartlar beyaz zemin üzerinde de seçilsin diye ince kenarlık (Profilo kart görünümü) */
.product-carousel .product-carousel__card {
  border: 1px solid var(--color-border);
}

@media (min-width: 720px) {
  .product-carousel {
    --product-carousel-gap: var(--space-5);
  }
}

@media (min-width: 1200px) {
  .product-carousel {
    --product-carousel-gap: var(--space-6);
  }
}
</style>
