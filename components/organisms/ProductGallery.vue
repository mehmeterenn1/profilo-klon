<script setup lang="ts">
/**
 * ProductGallery — ürün detayı galerisi (Profilo: sol sütun; mobilde başlık ile satın alma kutusu arasında).
 *
 * - Yerleşim (Profilo ölçüleri): üstte sağa yaslı "1 / 3" sayacı (12px / 16px), 24px altında görsel, en altta mobilde ince
 *   çizgi göstergesi, ≥720px'te küçük resim şeridi (104×80, 12px aralık, ortalı; etkin olan turuncu kenarlıklı).
 *   Görsel yüksekliği: mobil 382px, 720–1199px 432px (galeri 40rem), ≥1200px görünür yüksekliği doldurur
 *   (`--product-gallery-height` − 13rem). Görseller beyaz zeminde `contain` ile sığar; rozet / büyüteç ipucu yok (Profilo).
 *   Sahne CSS scroll-snap ile yatay kaydırılır (mobilde parmakla kaydırma; masaüstünde oklar/küçük resimler/klavye).
 * - ≥1200px: görselin iki yanında 32px önceki/sonraki okları (1.5rem aralık, 3rem kenar; dokunma alanı 44px). İlk / son
 *   görselde ilgili ok yerel `disabled` yerine `aria-disabled="true"` alır: odakta kalır (odak <body>'ye düşmez),
 *   görünüm aynıdır ve etkinleştirilince hiçbir şey yapmaz (sahnedeki ←/→ de sınırda etkisizdir).
 * - Görsele tıklamak büyütür: ModalShell (xl) içinde lightbox; ←/→/Home/End ile gezinme (sahneyle aynı klavye modeli),
 *   Esc kapatır (ModalShell).
 * - Sahne odaktayken ←/→/Home/End tuşları önceki/sonraki/ilk/son görsele geçer; değişiklik ekran okuyucuya duyurulur.
 */
import type { ProductImage } from '~/types'

const props = defineProps<{
  images: ProductImage[]
  productName: string
}>()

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
/** Sınırdaki ok (ilk / son görsel) `aria-disabled` olur */
const atFirst = computed(() => activeIndex.value <= 0)
const atLast = computed(() => activeIndex.value >= count.value - 1)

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

// Sınırda hiçbir şey yapılmaz: goTo kırpıp aynı görseli yeniden duyurur, sahneyi ve küçük resim şeridini kaydırırdı
function prev(): void {
  if (atFirst.value) return
  goTo(activeIndex.value - 1)
}

function next(): void {
  if (atLast.value) return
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

      <template v-if="hasMany">
        <button
          type="button"
          class="product-gallery__arrow product-gallery__arrow--prev"
          :aria-disabled="atFirst ? 'true' : undefined"
          :aria-controls="`${galleryId}-viewport`"
          aria-label="Önceki görsel"
          @click="prev"
        >
          <BaseIcon name="chevron-left" size="var(--product-gallery-arrow-icon)" :stroke-width="2" />
        </button>
        <button
          type="button"
          class="product-gallery__arrow product-gallery__arrow--next"
          :aria-disabled="atLast ? 'true' : undefined"
          :aria-controls="`${galleryId}-viewport`"
          aria-label="Sonraki görsel"
          @click="next"
        >
          <BaseIcon name="chevron-right" size="var(--product-gallery-arrow-icon)" :stroke-width="2" />
        </button>
      </template>
    </div>

    <p class="visually-hidden" role="status" aria-live="polite">{{ liveText }}</p>

    <!-- Mobil: ince çizgi göstergesi (Profilo: 184×2px, ortalı; her görsel bir parça) -->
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
          <BaseImage :src="image.src" alt="" fit="contain" ratio="7/5" draggable="false" />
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
/*
 * Profilo ölçüleri: mobil (375) 0 üst boşluk + sayaç satırı 16 + 24 + görsel 382 + 24 + çizgi 2 + 32 = 480;
 * 720–1199 32 + 16 + 24 + görsel 432 + 32 + küçük resimler 80 + 24 = 640 (40rem);
 * ≥1200 aynı dizilim, görsel = --product-gallery-height − 13rem (1440×900: 676 − 208 = 468).
 */
.product-gallery {
  display: flex;
  flex-direction: column;
  gap: var(--space-6);
  min-width: 0;
  padding-bottom: var(--space-8);
}

/* ---- Sahne: üstte sayaç satırı, altında görsel (≥1200 iki yanında oklar) ---- */
.product-gallery__stage {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  row-gap: var(--space-6);
  padding-inline: var(--gutter);
  background: var(--color-surface);
}

.product-gallery__viewport {
  grid-row: 2;
  overflow-x: auto;
  overflow-y: hidden;
  scroll-snap-type: x mandatory;
  overscroll-behavior-x: contain;
  scrollbar-width: none;
  -webkit-overflow-scrolling: touch;
  border-radius: var(--radius-sm);
}

/* Tek görselde sayaç yok → görsel ilk satıra çıkar */
.product-gallery__stage--single .product-gallery__viewport {
  grid-row: 1;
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
  height: 23.875rem;
  padding: 0;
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

/* Sayaç — sağa yaslı kendi satırında (Profilo: 12px / 16px normal ağırlık) */
.product-gallery__counter {
  grid-row: 1;
  justify-self: end;
  color: var(--color-text);
  font-size: var(--fs-xs);
  font-weight: var(--fw-regular);
  line-height: 1rem;
  font-variant-numeric: tabular-nums;
}

/*
 * Oklar (≥1200px) — Profilo eylem düğmesi (bsh-button-action, kaydırıcı oklarıyla aynı): 32px kare, 4px köşe, saydam
 * zemin, 1px turuncu kenarlık + 16px ok; hover / odak #fef4e1 zemin, #d36200 kenarlık/ok + 0.5px iç çizgi; basılı
 * #f9e3bf, #ba5700, 1px iç çizgi, %98 ölçek; 600ms geçiş.
 */
.product-gallery__arrow {
  --product-gallery-arrow-icon: 1rem;

  position: relative;
  display: none;
  grid-row: 2;
  align-self: center;
  align-items: center;
  justify-content: center;
  width: 2rem;
  height: 2rem;
  padding: 0;
  border: 1px solid var(--color-primary-strong);
  border-radius: var(--radius-sm);
  background: transparent;
  color: var(--color-primary-strong);
  cursor: pointer;
  transition:
    color var(--transition-profilo),
    background-color var(--transition-profilo),
    border-color var(--transition-profilo),
    box-shadow var(--transition-profilo),
    transform var(--transition-profilo);
}

/* 44px dokunma alanı (görünen kutu 32px) */
.product-gallery__arrow::after {
  content: '';
  position: absolute;
  inset: -0.375rem;
}

.product-gallery__arrow--prev {
  grid-column: 1;
}

.product-gallery__arrow--next {
  grid-column: 3;
}

/* Pasif ok (aria-disabled; odaklanabilir kalır): Profilo'daki gibi mavi kenarlık + metin rengi ok, %40 soluk, geçişsiz
   (slider oklarıyla aynı). Öğe değil boyası soluklaşır (zemin saydam) → odak halkası tam renkte kalır */
.product-gallery__arrow[aria-disabled='true'] {
  border-color: color-mix(in srgb, var(--color-accent) 40%, transparent);
  color: color-mix(in srgb, var(--color-text) 40%, transparent);
  cursor: not-allowed;
  transition: none;
}

@media (hover: hover) {
  .product-gallery__arrow:not([aria-disabled='true']):hover {
    border-color: var(--color-primary-dark);
    background: var(--color-primary-soft);
    box-shadow: inset 0 0 0 0.03125rem var(--color-primary-dark);
    color: var(--color-primary-dark);
  }
}

/* Klavye odağı (genel --focus-ring halkası + saydam outline korunur): hover görünümü */
.product-gallery__arrow:not([aria-disabled='true']):focus-visible {
  border-color: var(--color-primary-dark);
  background: var(--color-primary-soft);
  box-shadow:
    inset 0 0 0 0.03125rem var(--color-primary-dark),
    var(--focus-ring);
  color: var(--color-primary-dark);
}

.product-gallery__arrow:not([aria-disabled='true']):active {
  border-color: var(--color-primary-pressed);
  background: var(--color-primary-soft-2);
  box-shadow: inset 0 0 0 0.0625rem var(--color-primary-pressed);
  color: var(--color-primary-pressed);
  transform: scale(0.98);
}

/* ---- Mobil çizgi göstergesi: 184×2px, her görsel eşit parça; dokunma alanı 44px (komşu boşluklara taşar) ---- */
.product-gallery__dots {
  display: flex;
  align-self: center;
  width: 11.5rem;
  height: 2px;
}

.product-gallery__dot {
  display: flex;
  flex: 1 1 0;
  align-items: center;
  min-width: 0;
  height: 2.75rem;
  margin-block: -1.3125rem;
}

.product-gallery__dot-mark {
  display: block;
  width: 100%;
  height: 2px;
  background: var(--color-border-blue);
  transition: background-color var(--transition-fast);
}

.product-gallery__dot:first-child .product-gallery__dot-mark {
  border-radius: 1px 0 0 1px;
}

.product-gallery__dot:last-child .product-gallery__dot-mark {
  border-radius: 0 1px 1px 0;
}

.product-gallery__dot--active .product-gallery__dot-mark {
  background: var(--color-accent);
}

.product-gallery__dot:focus-visible {
  outline: none;
  box-shadow: inset 0 0 0 2px var(--color-accent);
}

/* ---- Küçük resimler (Profilo: 104×80 kutu, 12px aralık, şerit sığıyorsa ortalı) ---- */
.product-gallery__thumbs {
  display: none;
  gap: var(--space-3);
  padding: 0.25rem;
  margin: -0.25rem;
  overflow-x: auto;
  scrollbar-width: thin;
}

.product-gallery__thumb-item {
  flex: 0 0 auto;
}

/* Otomatik kenar boşlukları şeridi ortalar; sığmayınca sıfırlanır (justify-content: center gibi başı kırpmaz) */
.product-gallery__thumb-item:first-child {
  margin-inline-start: auto;
}

.product-gallery__thumb-item:last-child {
  margin-inline-end: auto;
}

/* 2px kenarlık: pasifte %40 opak açık mavi, etkinde turuncu (Profilo) */
.product-gallery__thumb {
  display: block;
  width: 6.5rem;
  padding: var(--space-2);
  border: 2px solid color-mix(in srgb, var(--color-border-blue) 40%, transparent);
  border-radius: var(--radius-sm);
  background: var(--color-surface);
  transition: border-color var(--transition-fast);
}

.product-gallery__thumb--active {
  border-color: var(--color-primary);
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

/* 720–1199px (Profilo 1024 / 768): galeri 40rem — 32 üst, sayaç, 24, görsel 432, 32, küçük resimler 80, 24 alt */
@media (min-width: 720px) {
  .product-gallery {
    gap: var(--space-8);
    padding-top: var(--space-8);
    padding-bottom: var(--space-6);
  }

  .product-gallery__stage {
    padding-inline: var(--space-8);
  }

  .product-gallery__zoom,
  .product-gallery__empty {
    height: 27rem;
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

/*
 * ≥1200px (Profilo 1440): galeri görünür yüksekliği doldurur — max(100dvh − 14rem, 600px); görsel bu değerden 13rem
 * eksik. Sahne ızgaradır: üstte sağa yaslı sayaç, altında 2rem ok | görsel | 2rem ok (1.5rem aralık, 3rem kenar).
 */
@media (min-width: 1200px) {
  .product-gallery {
    --product-gallery-height: max(100dvh - 14rem, 600px);
  }

  .product-gallery__stage {
    grid-template-columns: 2rem minmax(0, 1fr) 2rem;
    column-gap: var(--space-6);
    padding-inline: var(--space-12);
  }

  .product-gallery__counter {
    grid-column: 1 / -1;
  }

  .product-gallery__viewport {
    grid-column: 2;
  }

  .product-gallery__zoom,
  .product-gallery__empty {
    height: calc(var(--product-gallery-height) - 13rem);
  }

  .product-gallery__arrow {
    display: inline-flex;
  }
}

/*
 * ≥1600px (Profilo 2560): galeri sütun içinde 87.5rem'de ortalanır (3rem iç boşluk + sahnenin 3rem kenarı) ve alt boşluk
 * 3.5rem olur → görsel yüksekliği --product-gallery-height değerinden 15rem eksik.
 */
@media (min-width: 1600px) {
  .product-gallery {
    width: 100%;
    max-width: var(--container-max);
    margin-inline: auto;
    padding: var(--space-8) var(--space-12) calc(var(--space-8) + var(--space-6));
  }

  .product-gallery__zoom,
  .product-gallery__empty {
    height: calc(var(--product-gallery-height) - 15rem);
  }
}
</style>
