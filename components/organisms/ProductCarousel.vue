<script setup lang="ts">
/**
 * ProductCarousel — yatay ürün kartı slider'ı ("Sizin için seçtiklerimiz", ürün detayında "Benzer ürünler" ve
 * "Temizlik ve Bakım Ürünleri", sepette öneriler, satın alma rehberleri).
 *
 * - Başlık satırı: `SectionHeader` (başlık + isteğe bağlı "Tümünü gör ›" bağlantısı) + `CarouselControls` okları
 *   (saydam Profilo eylem düğmesi; boyutu `controlsSize`: vars. `sm-md` 32px → ≥1200 48px, ürün detayı / sepet
 *   `sm-md-wide` 32px → ≥1600 48px).
 * - `SliderTrack` (vars. mobil ~1.25, tablet ~2.5, masaüstü 4 kart — `perView` ile değişir; `sizing` slayt genişliği
 *   formülünü SliderTrack'e geçirir: 'swiper' Profilo değerleri, 'legacy' vars.) içinde `ProductCard`'lar;
 *   kartlar arası 16px. Kart çerçevesi (1px %70 açık mavi kenarlık, 8px köşe, 16px / ≥1200 24px iç boşluk, beyaz zemin)
 *   ProductCard'ın kendisindedir (Profilo ürün kartı); slayt sarmalayıcısı ayrıca çerçeve çizmez (çift çerçeve olmasın).
 *   Altta Profilo kaydırma çubuğu: kartların 24px altında 4px beyaz iz, #95b0d3 tutamaç.
 * - Swiper `watchOverflow` (Profilo ürün detayı): kırılımdaki görünür kart sayısı kadar ya da daha az ürün varsa
 *   (hepsi sığar) başlıktaki oklar çizilmez (2560'ta başlık satırı 48 değil 40px) ve SliderTrack kaydırma çubuğunu da
 *   yer ayırmadan kaldırır. Karar ürün sayısı ile `perView`'den kırılım başına CSS değişkeniyle verilir (SSR ile aynı;
 *   bağlanınca düzen kayması yok, pencere boyutu değişince medya sorgusu uygular). İskelet kartlar çizilirken oklar
 *   yer tutar ama görünmez.
 * - Kart olayları ProductGrid ile aynı mantıktadır:
 *     add-to-cart     → useCart().add(product) (toast + mini sepet); düğme ürün bazında kısa süre "yükleniyor" görünür
 *     toggle-favorite → useFavorites().toggle(product)
 *     toggle-compare  → useCompare().toggle(product) (liste doluysa uyarı; kart onay kutusunu geri alır)
 *     open-award      → ödül kutusu: CE işaretinin büyük görseli (AwardLightbox)
 *     quick-view      → "Hızlı Bak": ürün önizleme penceresi (ui store `quickView` modalı, QuickViewModal)
 *   `isFavorite` / `isCompared` store'dan okunur; `compareDisabled = compare.isFull && !isCompared`.
 *   `comparable` false → kartlarda "Karşılaştırın" kutusu yok (Profilo "Temizlik ve Bakım Ürünleri" slider'ı).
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
import type { ProductSummary, SliderPerView } from '~/types'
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
    /** Kırılım başına görünür kart sayısı (vars. 1.25 / 2.5 / 4; ürün detayı kendi değerlerini verir) */
    perView?: SliderPerView
    /**
     * Kesirli `perView`'de slayt genişliği formülü (SliderTrack `sizing`): 'swiper' Profilo'nun Swiper değerleri doğrudan
     * verilir (2.15 → 768'de 318.9px, 1024'te 437.95px) ve Profilo ürün detayı Swiper'ındaki gibi kartlar arası ≥1600'de
     * 24px olur (2560'ta 3 kart 418.67px); 'legacy' (vars.) eski ⌈perView⌉ − 1 boşluklu düzen, her genişlikte 16px.
     */
    sizing?: 'swiper' | 'legacy'
    /** false → kartlarda "Karşılaştırın" kutusu çizilmez (Profilo bakım ürünleri slider'ı) */
    comparable?: boolean
    /** Başlıktaki okların boyutu (CarouselControls `size`): 32px → 48px adımı ≥1200 (vars.) ya da ≥1600 */
    controlsSize?: 'sm' | 'sm-md' | 'sm-md-wide'
    /** Başlık programla odaklanabilir (SectionHeader `focusable`): ürün detayı sekmesi bölüme geçince odak başlığa gelir */
    focusableTitle?: boolean
  }>(),
  {
    loading: false,
    linkTo: undefined,
    linkLabel: 'Tümünü gör',
    skeletonCount: 4,
    perView: () => ({ mobile: 1.25, tablet: 2.5, desktop: 4 }),
    sizing: 'legacy',
    comparable: true,
    controlsSize: 'sm-md',
    focusableTitle: false,
  },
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

/**
 * Başlık oklarının kırılım başına görünürlüğü (Swiper `watchOverflow`; SliderTrack alt satırıyla aynı kural):
 * kart sayısı ≤ perView → bütün kartlar sığar → `none` (oklar çizilmez, satır başlık yüksekliğine iner).
 */
const controlsStyle = computed<Record<string, string>>(() => {
  const count = showSkeleton.value ? skeletonKeys.value.length : props.products.length
  const display = (perView: number): string => (count <= perView + 0.001 ? 'none' : 'inline-flex')
  return {
    '--product-carousel-controls-mobile': display(props.perView.mobile),
    '--product-carousel-controls-tablet': display(props.perView.tablet),
    '--product-carousel-controls-desktop': display(props.perView.desktop),
  }
})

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

// Yerel depoya bağlı durumlar yalnız hidrasyondan sonra (SSR çıktısıyla aynı ilk çizim)
function isFavorite(id: string): boolean {
  return hydrated.value && favorites.isFavorite(id)
}

function isCompared(id: string): boolean {
  return hydrated.value && compare.isCompared(id)
}

const compareFull = computed(() => hydrated.value && compare.isFull.value)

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
  <section
    v-if="visible"
    class="product-carousel"
    :class="{ 'product-carousel--swiper': sizing === 'swiper' }"
    :aria-label="title"
    :aria-busy="showSkeleton ? 'true' : undefined"
    :style="controlsStyle"
  >
    <SectionHeader
      :title="title"
      :link-label="linkTo ? linkLabel : undefined"
      :link-to="linkTo"
      :focusable="focusableTitle"
    >
      <template #actions>
        <CarouselControls
          class="product-carousel__controls"
          :class="{ 'product-carousel__controls--idle': controlsIdle || showSkeleton }"
          :size="controlsSize"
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
      :per-view="perView"
      :sizing="sizing"
      gap="var(--product-carousel-gap)"
      :show-controls="false"
      progress-variant="thumb"
    >
      <template v-if="showSkeleton">
        <ProductCardSkeleton
          v-for="key in skeletonKeys"
          :key="key"
          class="product-carousel__card"
          :comparable="comparable"
        />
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
          :comparable="comparable"
          @add-to-cart="onAddToCart"
          @toggle-favorite="onToggleFavorite"
          @toggle-compare="onToggleCompare"
          @open-award="onOpenAward"
          @quick-view="onQuickView"
        />
      </template>
    </SliderTrack>

    <p v-if="showSkeleton" class="visually-hidden" role="status">{{ title }}: ürünler yükleniyor</p>

    <AwardLightbox :product="awardProduct" @close="onCloseAward" />
  </section>
</template>

<style scoped>
.product-carousel {
  /* Profilo: kartlar arası her genişlikte 16px; kaydırma çubuğu beyaz iz üzerinde açık vurgu mavisi tutamaç */
  --product-carousel-gap: var(--space-4);
  --slider-scrollbar-track: var(--color-surface);
  --slider-scrollbar-thumb: var(--color-accent-light);

  min-width: 0;
}

/* Kırılımda bütün kartlar sığıyorsa oklar yok (controlsStyle); CarouselControls'un kendi inline-flex'inden özgül */
.product-carousel .product-carousel__controls {
  display: var(--product-carousel-controls-mobile, inline-flex);
}

.product-carousel__controls--idle {
  visibility: hidden;
}

/* Kaydırma çubuğu kartların 24px altında (SliderTrack mobilde 20px verir) */
.product-carousel__track :deep(.slider-track__footer) {
  margin-top: var(--space-6);
}

@media (min-width: 720px) {
  .product-carousel .product-carousel__controls {
    display: var(--product-carousel-controls-tablet, inline-flex);
  }
}

@media (min-width: 1200px) {
  .product-carousel .product-carousel__controls {
    display: var(--product-carousel-controls-desktop, inline-flex);
  }
}

/* Profilo ürün detayı Swiper'ı (`sizing="swiper"`): ≥1600'de `spaceBetween` 24px */
@media (min-width: 1600px) {
  .product-carousel--swiper {
    --product-carousel-gap: var(--space-6);
  }
}
</style>
