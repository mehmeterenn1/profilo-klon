<script setup lang="ts">
/**
 * ProductGallery — ürün detayı galerisi (Profilo: sol sütun).
 *
 * - Ana sahne: beyaz zeminde sabit en-boy oranlı kutu (mobil 1:1, 720–1199px 4:3); ≥1200px sabit 32rem yükseklik, görsel en çok
 *   30rem (Profilo: geniş sol sütunda ortalanmış ürün görseli). Görseller `contain` ile sığar.
 *   Sahne CSS scroll-snap ile yatay kaydırılır (mobilde parmakla kaydırma; masaüstünde oklar/küçük resimler/klavye).
 * - Sol üstte rozetler, sağ üstte "1 / 3" sayacı, sütun kenarlarında 32px önceki/sonraki okları (≥720px; dokunma alanı 44px).
 * - ≥720px: altta küçük resim şeridi (etkin olan turuncu kenarlıklı); mobilde nokta (çizgi) göstergesi.
 * - Görsele tıklamak büyütür: ModalShell (xl) içinde lightbox; ←/→/Home/End ile gezinme (sahneyle aynı klavye modeli),
 *   Esc kapatır (ModalShell).
 * - Sahne odaktayken ←/→/Home/End tuşları önceki/sonraki/ilk/son görsele geçer; değişiklik ekran okuyucuya duyurulur.
 */
import type { ProductBadge, ProductImage } from '~/types'
import { isIconName, type IconName } from '~/utils/icons'

const props = withDefaults(
  defineProps<{
    images: ProductImage[]
    badges?: ProductBadge[]
    productName: string
  }>(),
  { badges: () => [] },
)

const viewport = ref<HTMLElement | null>(null)
const thumbList = ref<HTMLElement | null>(null)
const activeIndex = ref(0)
const lightboxOpen = ref(false)
const lightboxIndex = ref(0)
const galleryId = useId()

const slides = computed<ProductImage[]>(() =>
  props.images.filter((image) => Boolean(image.src)).map((image, index) => ({
    src: image.src,
    alt: image.alt.trim() || `${props.productName} — görsel ${index + 1}`,
  })),
)
const count = computed(() => slides.value.length)
const hasMany = computed(() => count.value > 1)

const badgeList = computed<{ key: string; label: string; variant: ProductBadge['variant']; icon: IconName | undefined }[]>(
  () =>
    props.badges.map((badge, index) => ({
      key: `${index}-${badge.label}`,
      label: badge.label,
      variant: badge.variant,
      icon: isIconName(badge.icon) ? badge.icon : undefined,
    })),
)

const counterText = computed(() => `${Math.min(activeIndex.value + 1, Math.max(count.value, 1))} / ${count.value}`)
const liveText = ref('')

function prefersReducedMotion(): boolean {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

function clampIndex(index: number): number {
  if (count.value === 0) return 0
  return Math.min(Math.max(index, 0), count.value - 1)
}

/** Programla başlatılan kaydırmanın hedefi: kaydırma sürerken ara slaytlar etkin sayılmaz (küçük resim titremesi olmaz) */
let scrollTarget: number | null = null
let scrollTargetTimer: ReturnType<typeof setTimeout> | undefined

/** Sahneyi verilen görsele kaydırır (sahne genişliği = bir slayt) */
function goTo(index: number, smooth = true): void {
  const next = clampIndex(index)
  activeIndex.value = next
  liveText.value = `Görsel ${next + 1} / ${count.value}`
  const element = viewport.value
  if (element) {
    scrollTarget = next
    clearTimeout(scrollTargetTimer)
    // Güvenlik ağı: yumuşak kaydırma (ör. arka plandaki sekmede) tamamlanmadıysa hedefe anında hizala
    scrollTargetTimer = setTimeout(() => {
      const target = scrollTarget
      scrollTarget = null
      const current = viewport.value
      if (current && target !== null && Math.round(current.scrollLeft / Math.max(current.clientWidth, 1)) !== target) {
        current.scrollTo({ left: target * current.clientWidth, behavior: 'auto' })
      }
    }, 900)
    element.scrollTo({ left: next * element.clientWidth, behavior: smooth && !prefersReducedMotion() ? 'smooth' : 'auto' })
  }
  revealThumb(next)
}

/** Klavyeyle gezinmede odak yeni etkin görselin düğmesine taşınır (eski düğme görünmez alanda kalmasın) */
function focusActiveSlide(): void {
  const button = viewport.value?.querySelectorAll<HTMLButtonElement>('.product-gallery__zoom')[activeIndex.value]
  button?.focus({ preventScroll: true })
}

/** Görünmeyen bir slayt düğmesi odak alırsa (ör. lightbox kapanınca açan düğmeye dönüş) odak etkin slayda taşınır */
function onSlideFocus(index: number): void {
  if (index !== activeIndex.value) focusActiveSlide()
}

function prev(): void {
  goTo(activeIndex.value - 1)
}

function next(): void {
  goTo(activeIndex.value + 1)
}

/** Etkin küçük resmi şeridin görünür alanına getirir (sayfayı dikeyde kaydırmadan) */
function revealThumb(index: number): void {
  const list = thumbList.value
  const item = list?.children[index]
  if (!list || !(item instanceof HTMLElement) || list.scrollWidth <= list.clientWidth) return
  const left = item.offsetLeft - (list.clientWidth - item.offsetWidth) / 2
  list.scrollTo({ left: Math.max(0, left), behavior: prefersReducedMotion() ? 'auto' : 'smooth' })
}

/** Kaydırma konumundan etkin görseli hesaplar */
function syncFromScroll(): void {
  const element = viewport.value
  if (!element || element.clientWidth === 0) return
  const index = clampIndex(Math.round(element.scrollLeft / element.clientWidth))
  if (scrollTarget !== null) {
    if (index !== scrollTarget) return
    scrollTarget = null
  }
  if (index !== activeIndex.value) {
    activeIndex.value = index
    revealThumb(index)
  }
}

// Kaydırma (parmakla / izleme dörtgeniyle) → etkin görsel (hesap ucuz; değer değişmedikçe yeniden çizim olmaz)
function onScroll(): void {
  syncFromScroll()
}

// Pencere boyutu değişince etkin slayt hizalı kalsın
function onResize(): void {
  const element = viewport.value
  if (element) element.scrollTo({ left: activeIndex.value * element.clientWidth, behavior: 'auto' })
}

function onStageKeydown(event: KeyboardEvent): void {
  if (!hasMany.value) return
  if (event.key === 'ArrowLeft') {
    event.preventDefault()
    prev()
    focusActiveSlide()
  } else if (event.key === 'ArrowRight') {
    event.preventDefault()
    next()
    focusActiveSlide()
  } else if (event.key === 'Home' || event.key === 'End') {
    event.preventDefault()
    goTo(event.key === 'Home' ? 0 : count.value - 1)
    focusActiveSlide()
  }
}

// ── Lightbox ────────────────────────────────────────────────────────────────
const lightboxImage = computed(() => slides.value[lightboxIndex.value] ?? null)
const lightboxCounter = computed(() => `${lightboxIndex.value + 1} / ${count.value}`)

function openLightbox(index: number): void {
  lightboxIndex.value = clampIndex(index)
  lightboxOpen.value = true
}

function closeLightbox(): void {
  lightboxOpen.value = false
  // Lightbox'ta gezilen görsel sahneye de yansır
  if (lightboxIndex.value !== activeIndex.value) goTo(lightboxIndex.value, false)
}

function lightboxStep(delta: number): void {
  if (count.value === 0) return
  lightboxIndex.value = (lightboxIndex.value + delta + count.value) % count.value
}

function onLightboxKeydown(event: KeyboardEvent): void {
  if (!lightboxOpen.value || !hasMany.value || event.defaultPrevented) return
  if (event.key === 'ArrowLeft') {
    event.preventDefault()
    lightboxStep(-1)
  } else if (event.key === 'ArrowRight') {
    event.preventDefault()
    lightboxStep(1)
  } else if (event.key === 'Home' || event.key === 'End') {
    // Sahneyle aynı klavye modeli: Home ilk, End son görsel
    event.preventDefault()
    lightboxIndex.value = event.key === 'Home' ? 0 : count.value - 1
  }
}

watch(lightboxOpen, (open) => {
  if (!import.meta.client) return
  if (open) document.addEventListener('keydown', onLightboxKeydown)
  else document.removeEventListener('keydown', onLightboxKeydown)
})

// Görsel listesi değişirse (varyant geçişinde aynı bileşen) başa dön
watch(
  () => slides.value.map((image) => image.src).join('|'),
  () => {
    lightboxOpen.value = false
    activeIndex.value = 0
    lightboxIndex.value = 0
    void nextTick(() => goTo(0, false))
  },
)

onMounted(() => {
  window.addEventListener('resize', onResize, { passive: true })
})

onBeforeUnmount(() => {
  window.removeEventListener('resize', onResize)
  document.removeEventListener('keydown', onLightboxKeydown)
  clearTimeout(scrollTargetTimer)
})
</script>

<template>
  <section class="product-gallery" :aria-label="`${productName} görselleri`">
    <div class="product-gallery__stage" :class="{ 'product-gallery__stage--single': !hasMany }">
      <ul v-if="badgeList.length" class="product-gallery__badges" aria-label="Ürün etiketleri">
        <li v-for="badge in badgeList" :key="badge.key">
          <BaseBadge :variant="badge.variant" :icon="badge.icon">{{ badge.label }}</BaseBadge>
        </li>
      </ul>

      <p v-if="hasMany" class="product-gallery__counter" aria-hidden="true">{{ counterText }}</p>

      <div
        :id="`${galleryId}-viewport`"
        ref="viewport"
        class="product-gallery__viewport"
        @scroll.passive="onScroll"
        @keydown="onStageKeydown"
      >
        <div class="product-gallery__track">
          <div
            v-for="(image, index) in slides"
            :key="`${index}-${image.src}`"
            class="product-gallery__slide"
            role="group"
            aria-roledescription="slayt"
            :aria-label="`${index + 1} / ${count}`"
          >
            <button
              type="button"
              class="product-gallery__zoom"
              :tabindex="index === activeIndex ? 0 : -1"
              @focus="onSlideFocus(index)"
              :aria-label="hasMany ? `Görseli büyüt: ${image.alt} — diğer görseller için ok tuşları` : `Görseli büyüt: ${image.alt}`"
              @click="openLightbox(index)"
            >
              <BaseImage
                class="product-gallery__image"
                :src="image.src"
                :alt="image.alt"
                fit="contain"
                :loading="index === 0 ? 'eager' : 'lazy'"
                :fetchpriority="index === 0 ? 'high' : undefined"
                draggable="false"
              />
            </button>
          </div>
        </div>
        <div v-if="!slides.length" class="product-gallery__empty" role="img" :aria-label="`${productName} için görsel yok`">
          <BaseIcon name="image" :size="56" :stroke-width="1.25" />
        </div>
      </div>

      <span v-if="slides.length" class="product-gallery__zoom-hint" aria-hidden="true">
        <BaseIcon name="zoom-in" :size="20" />
      </span>

      <template v-if="hasMany">
        <button
          type="button"
          class="product-gallery__arrow product-gallery__arrow--prev"
          :disabled="activeIndex === 0"
          :aria-controls="`${galleryId}-viewport`"
          aria-label="Önceki görsel"
          @click="prev"
        >
          <BaseIcon name="chevron-left" :size="20" :stroke-width="2" />
        </button>
        <button
          type="button"
          class="product-gallery__arrow product-gallery__arrow--next"
          :disabled="activeIndex >= count - 1"
          :aria-controls="`${galleryId}-viewport`"
          aria-label="Sonraki görsel"
          @click="next"
        >
          <BaseIcon name="chevron-right" :size="20" :stroke-width="2" />
        </button>
      </template>
    </div>

    <p class="visually-hidden" role="status" aria-live="polite">{{ liveText }}</p>

    <!-- Mobil: nokta (çizgi) göstergesi -->
    <div v-if="hasMany" class="product-gallery__dots" role="group" aria-label="Görsel seçimi">
      <button
        v-for="(image, index) in slides"
        :key="`dot-${index}`"
        type="button"
        class="product-gallery__dot"
        :class="{ 'product-gallery__dot--active': index === activeIndex }"
        :aria-label="`Görsel ${index + 1}`"
        :aria-current="index === activeIndex ? 'true' : undefined"
        @click="goTo(index)"
      >
        <span class="product-gallery__dot-mark" aria-hidden="true" />
      </button>
    </div>

    <!-- ≥720px: küçük resim şeridi -->
    <ul v-if="hasMany" ref="thumbList" class="product-gallery__thumbs" aria-label="Küçük resimler">
      <li v-for="(image, index) in slides" :key="`thumb-${index}`" class="product-gallery__thumb-item">
        <button
          type="button"
          class="product-gallery__thumb"
          :class="{ 'product-gallery__thumb--active': index === activeIndex }"
          :aria-label="`Görsel ${index + 1}: ${image.alt}`"
          :aria-current="index === activeIndex ? 'true' : undefined"
          @click="goTo(index)"
        >
          <BaseImage :src="image.src" alt="" fit="contain" ratio="5/4" draggable="false" />
        </button>
      </li>
    </ul>

    <ModalShell :open="lightboxOpen" :title="productName" size="xl" @close="closeLightbox">
      <div class="product-gallery__lightbox">
        <div class="product-gallery__lightbox-stage">
          <BaseImage
            v-if="lightboxImage"
            :key="lightboxImage.src"
            class="product-gallery__lightbox-image"
            :src="lightboxImage.src"
            :alt="lightboxImage.alt"
            fit="contain"
            loading="eager"
          />
          <template v-if="hasMany">
            <BaseIconButton
              class="product-gallery__lightbox-arrow product-gallery__lightbox-arrow--prev"
              icon="chevron-left"
              label="Önceki görsel"
              variant="solid"
              @click="lightboxStep(-1)"
            />
            <BaseIconButton
              class="product-gallery__lightbox-arrow product-gallery__lightbox-arrow--next"
              icon="chevron-right"
              label="Sonraki görsel"
              variant="solid"
              @click="lightboxStep(1)"
            />
          </template>
        </div>
        <p v-if="hasMany" class="product-gallery__lightbox-meta" aria-live="polite">
          <span class="product-gallery__lightbox-counter">{{ lightboxCounter }}</span>
          <span class="product-gallery__lightbox-hint">← → tuşlarıyla gezinebilirsiniz (Home / End: ilk / son görsel)</span>
        </p>
        <ul v-if="hasMany" class="product-gallery__lightbox-thumbs" aria-label="Küçük resimler">
          <li v-for="(image, index) in slides" :key="`lb-${index}`">
            <button
              type="button"
              class="product-gallery__thumb"
              :class="{ 'product-gallery__thumb--active': index === lightboxIndex }"
              :aria-label="`Görsel ${index + 1}: ${image.alt}`"
              :aria-current="index === lightboxIndex ? 'true' : undefined"
              @click="lightboxIndex = index"
            >
              <BaseImage :src="image.src" alt="" fit="contain" ratio="5/4" />
            </button>
          </li>
        </ul>
      </div>
    </ModalShell>
  </section>
</template>

<style scoped>
.product-gallery {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
  min-width: 0;
}

/* ---- Sahne ---- */
.product-gallery__stage {
  position: relative;
  background: var(--color-surface);
}

.product-gallery__viewport {
  overflow-x: auto;
  overflow-y: hidden;
  scroll-snap-type: x mandatory;
  overscroll-behavior-x: contain;
  scrollbar-width: none;
  -webkit-overflow-scrolling: touch;
  border-radius: var(--radius-sm);
}

.product-gallery__viewport::-webkit-scrollbar {
  display: none;
}

.product-gallery__viewport:focus-visible {
  box-shadow: inset 0 0 0 3px var(--color-accent-light);
}

.product-gallery__track {
  display: flex;
}

.product-gallery__slide {
  flex: 0 0 100%;
  min-width: 0;
  scroll-snap-align: start;
  scroll-snap-stop: always;
}

.product-gallery__zoom,
.product-gallery__empty {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  aspect-ratio: 1 / 1;
  padding: var(--space-6) var(--space-4);
  background: var(--color-surface);
  cursor: zoom-in;
}

.product-gallery__empty {
  color: var(--color-text-muted);
  background: var(--color-surface-alt);
  cursor: default;
}

.product-gallery__zoom:focus-visible {
  box-shadow: inset 0 0 0 3px var(--color-accent-light);
}

.product-gallery__image {
  width: 100%;
  height: 100%;
}

.product-gallery__image :deep(.base-image__img) {
  width: 100%;
  height: 100%;
  object-fit: contain;
  user-select: none;
}

.product-gallery__image :deep(.base-image__placeholder) {
  width: 100% !important;
  height: 100%;
  aspect-ratio: auto !important;
}

/* Rozetler — sol üst */
.product-gallery__badges {
  position: absolute;
  top: var(--space-2);
  left: var(--space-2);
  z-index: 2;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: var(--space-1);
  max-width: calc(100% - 6rem);
  pointer-events: none;
}

/* Sayaç — sağ üst */
.product-gallery__counter {
  position: absolute;
  top: var(--space-2);
  right: var(--space-2);
  z-index: 2;
  color: var(--color-text);
  font-size: var(--fs-xs);
  font-weight: var(--fw-semibold);
  line-height: var(--lh-tight);
  font-variant-numeric: tabular-nums;
  pointer-events: none;
}

.product-gallery__zoom-hint {
  position: absolute;
  right: var(--space-2);
  bottom: var(--space-2);
  z-index: 2;
  display: none;
  align-items: center;
  justify-content: center;
  width: 2.25rem;
  height: 2.25rem;
  border-radius: 50%;
  background: var(--color-surface);
  color: var(--color-text-secondary);
  box-shadow: var(--shadow-sm);
  pointer-events: none;
}

/* Oklar (≥720px) — Profilo: kare, ince kenarlıklı; etkin olan turuncu */
.product-gallery__arrow {
  position: absolute;
  top: 50%;
  z-index: 2;
  display: none;
  align-items: center;
  justify-content: center;
  width: 2rem;
  height: 2rem;
  border: 1px solid var(--color-primary-strong);
  border-radius: var(--radius-sm);
  background: var(--color-surface);
  color: var(--color-primary-strong);
  transform: translateY(-50%);
  transition:
    background-color var(--transition-fast),
    color var(--transition-fast),
    border-color var(--transition-fast);
}

/* 44px dokunma alanı (görünen kutu 32px) */
.product-gallery__arrow::after {
  content: '';
  position: absolute;
  inset: -0.375rem;
}

.product-gallery__arrow--prev {
  left: 0;
}

.product-gallery__arrow--next {
  right: 0;
}

.product-gallery__arrow:disabled {
  border-color: var(--color-border-strong);
  color: var(--color-text-muted);
  cursor: default;
}

@media (hover: hover) {
  .product-gallery__arrow:not(:disabled):hover {
    background: var(--color-primary-soft);
  }
}

/* ---- Mobil noktalar ---- */
.product-gallery__dots {
  display: flex;
  justify-content: center;
  gap: 0;
  margin-top: calc(var(--space-2) * -1);
}

.product-gallery__dot {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 2.75rem;
  height: 2.75rem;
}

.product-gallery__dot-mark {
  display: block;
  width: 1.75rem;
  height: 3px;
  border-radius: 2px;
  background: var(--color-border);
  transition: background-color var(--transition-fast);
}

.product-gallery__dot--active .product-gallery__dot-mark {
  background: var(--color-text);
}

/* ---- Küçük resimler ---- */
.product-gallery__thumbs {
  display: none;
  gap: var(--space-4);
  padding: 0.25rem;
  margin: -0.25rem;
  overflow-x: auto;
  scrollbar-width: thin;
}

.product-gallery__thumb-item {
  flex: 0 0 auto;
}

.product-gallery__thumb {
  display: block;
  width: 6.5rem;
  padding: var(--space-2);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-sm);
  background: var(--color-surface);
  transition: border-color var(--transition-fast);
}

.product-gallery__thumb--active {
  border: 2px solid var(--color-primary);
  padding: calc(var(--space-2) - 1px);
}

@media (hover: hover) {
  .product-gallery__thumb:not(.product-gallery__thumb--active):hover {
    border-color: var(--color-primary-strong);
  }
}

/* ---- Lightbox ---- */
.product-gallery__lightbox {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
}

.product-gallery__lightbox-stage {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  height: min(62vh, 40rem);
  background: var(--color-surface);
}

.product-gallery__lightbox-image {
  width: 100%;
  height: 100%;
}

.product-gallery__lightbox-image :deep(.base-image__img) {
  width: 100%;
  height: 100%;
  object-fit: contain;
}

.product-gallery__lightbox-image :deep(.base-image__placeholder) {
  width: 100% !important;
  height: 100%;
  aspect-ratio: auto !important;
}

.product-gallery__lightbox-arrow {
  position: absolute;
  top: 50%;
  transform: translateY(-50%);
}

.product-gallery__lightbox-arrow--prev {
  left: 0;
}

.product-gallery__lightbox-arrow--next {
  right: 0;
}

.product-gallery__lightbox-meta {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-2) var(--space-4);
  color: var(--color-text-secondary);
  font-size: var(--fs-sm);
}

.product-gallery__lightbox-counter {
  color: var(--color-text);
  font-weight: var(--fw-semibold);
  font-variant-numeric: tabular-nums;
}

.product-gallery__lightbox-hint {
  display: none;
}

.product-gallery__lightbox-thumbs {
  display: flex;
  gap: var(--space-3);
  overflow-x: auto;
  padding: 0.25rem;
  margin: -0.25rem;
}

.product-gallery__lightbox-thumbs .product-gallery__thumb {
  width: 5rem;
}

@media (min-width: 720px) {
  .product-gallery {
    gap: var(--space-5);
  }

  .product-gallery__zoom,
  .product-gallery__empty {
    aspect-ratio: 4 / 3;
    padding: var(--space-8) var(--space-12);
  }

  .product-gallery__arrow,
  .product-gallery__zoom-hint {
    display: inline-flex;
  }

  .product-gallery__dots {
    display: none;
  }

  .product-gallery__thumbs {
    display: flex;
  }

  .product-gallery__lightbox-hint {
    display: inline;
  }

  .product-gallery__lightbox-thumbs .product-gallery__thumb {
    width: 6rem;
  }
}

@media (min-width: 1200px) {
  /* Profilo: geniş sol sütunda sabit yükseklikli sahne, görsel en çok 30rem; oklar sütun kenarlarında, sayaç sağ üstte */
  .product-gallery__zoom,
  .product-gallery__empty {
    aspect-ratio: auto;
    height: 32rem;
    padding: var(--space-4) var(--space-16);
  }

  .product-gallery__image {
    max-height: 30rem;
  }

  .product-gallery__counter {
    top: 0;
    right: 0;
  }

  .product-gallery__badges {
    top: 0;
    left: 0;
  }
}
</style>
