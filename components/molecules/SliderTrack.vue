<script lang="ts">
/** Kırılım başına görünür slayt sayısı — tip merkezi `types/ui.ts`'tedir; eski içe aktarmalar için yeniden dışa aktarılır */
import type { SliderPerView } from '~/types'

export type { SliderPerView }

const DEFAULT_PER_VIEW: Readonly<SliderPerView> = { mobile: 2.2, tablet: 4.2, desktop: 5 }
</script>

<script setup lang="ts">
/**
 * SliderTrack — CSS scroll-snap tabanlı yatay kaydırıcı (ürün, kampanya, özellik kartı slider'ları).
 *
 * - Default slot'taki her çocuk bir slayta sarılır (`role="group"`, `aria-roledescription="slayt"`, "3 / 12").
 *   `v-for` / `v-if` ile üretilen çocuklar düzleştirilir; slayt içeriği slayt yüksekliğini doldurur (eşit kart boyu).
 * - Görünür slayt sayısı `--per-view` CSS değişkeniyle kırılıma göre değişir (mobil / tablet / masaüstü,
 *   vars. 2.2 / 4.2 / 5). Slayt genişliği `calc((100% - boşluk sayısı × gap) / per-view)` ile hesaplanır;
 *   kesirli değerlerde bir sonraki slaytın bir kısmı görünür ("peek").
 * - JS olmadan da dokunma / izleme dörtgeni / Shift+tekerlek ile kaydırılabilir; SSR çıktısı tam çizilir.
 * - Kontroller: altta ince ilerleme çubuğu (`showProgress`) + sağda Profilo kare okları (`showControls`;
 *   mobil 32px / ≥720px 48px, etkin turuncu, sınırda mavi-gri — CarouselControls ile aynı).
 *   Oklar bir "sayfa" (tam görünen slayt sayısı kadar) kaydırır. Durum scroll olayından rAF ile hesaplanır.
 *   İçerik sığıyorsa (kaydırılamıyorsa) kontroller gizlenir (yer kaplamaya devam eder → düzen kayması yok).
 * - Okları bölüm başlığına taşımak için: `:show-controls="false"` + şablon ref'i ile dışa açılan
 *   `canPrev / canNext / progress / prev() / next()` değerlerini `CarouselControls`'a bağlayın.
 */
import {
  Comment,
  Fragment,
  Text,
  computed,
  isVNode,
  onBeforeUnmount,
  onMounted,
  onUpdated,
  ref,
  useId,
  type VNode,
} from 'vue'

const props = withDefaults(
  defineProps<{
    ariaLabel: string
    perView?: SliderPerView
    /** Slaytlar arası boşluk (CSS uzunluğu) */
    gap?: string
    /** Önceki / sonraki okları */
    showControls?: boolean
    /** Alttaki ince ilerleme çubuğu */
    showProgress?: boolean
  }>(),
  {
    perView: () => ({ ...DEFAULT_PER_VIEW }),
    gap: 'var(--space-4)',
    showControls: true,
    showProgress: true,
  },
)

const slots = defineSlots<{ default?: () => VNode[] }>()

const viewport = ref<HTMLElement | null>(null)
const viewportId = useId()

const mounted = ref(false)
/** SSR / ilk çizimde kaydırılabilir varsayılır; gerçek değer bağlanınca ölçülür */
const scrollable = ref(true)
const canPrev = ref(false)
const canNext = ref(true)
/** Görülen içerik oranı (0-1): (scrollLeft + görünür genişlik) / toplam genişlik */
const progress = ref(0)

const showFooter = computed(() => props.showControls || props.showProgress)

// ---------------------------------------------------------------------------
// Slaytlar
// ---------------------------------------------------------------------------

/** Slot çıktısını düzleştirir: Fragment (v-for) açılır, yorum (v-if) ve boş metin düğümleri atılır */
function collectSlides(nodes: readonly unknown[]): VNode[] {
  const slides: VNode[] = []
  for (const node of nodes) {
    if (!isVNode(node) || node.type === Comment) continue
    if (node.type === Fragment) {
      if (Array.isArray(node.children)) slides.push(...collectSlides(node.children))
      continue
    }
    if (node.type === Text && typeof node.children === 'string' && node.children.trim() === '') continue
    slides.push(node)
  }
  return slides
}

/** Şablonda (render sırasında) çağrılır → slot bağımlılıkları doğru izlenir */
function renderSlides(): VNode[] {
  return collectSlides(slots.default?.() ?? [])
}

// ---------------------------------------------------------------------------
// Yerleşim (CSS değişkenleri)
// ---------------------------------------------------------------------------

function sanitizePerView(value: number, fallback: number): number {
  return Number.isFinite(value) && value >= 1 ? value : fallback
}

/** Görünür alandaki boşluk sayısı: 5 → 4, 2.2 → 2 (2 tam slayt + kısmi üçüncü) */
function gapCount(perView: number): number {
  return Math.max(0, Math.ceil(perView) - 1)
}

const trackStyle = computed<Record<string, string>>(() => {
  const mobile = sanitizePerView(props.perView.mobile, DEFAULT_PER_VIEW.mobile)
  const tablet = sanitizePerView(props.perView.tablet, DEFAULT_PER_VIEW.tablet)
  const desktop = sanitizePerView(props.perView.desktop, DEFAULT_PER_VIEW.desktop)
  return {
    '--slider-gap': props.gap,
    '--per-view-mobile': String(mobile),
    '--per-view-tablet': String(tablet),
    '--per-view-desktop': String(desktop),
    '--gaps-mobile': String(gapCount(mobile)),
    '--gaps-tablet': String(gapCount(tablet)),
    '--gaps-desktop': String(gapCount(desktop)),
  }
})

// ---------------------------------------------------------------------------
// Kaydırma durumu (rAF ile)
// ---------------------------------------------------------------------------

function measure(): void {
  const element = viewport.value
  if (!element) return
  const maxScroll = element.scrollWidth - element.clientWidth
  const left = Math.abs(element.scrollLeft)
  scrollable.value = maxScroll > 1
  canPrev.value = left > 1
  canNext.value = left < maxScroll - 1
  const ratio = element.scrollWidth > 0 ? (left + element.clientWidth) / element.scrollWidth : 1
  progress.value = Math.round(Math.min(1, Math.max(0, ratio)) * 1000) / 1000
}

let frame = 0

function scheduleMeasure(): void {
  if (frame !== 0 || typeof window === 'undefined') return
  frame = window.requestAnimationFrame(() => {
    frame = 0
    measure()
  })
}

function scrollBehavior(): ScrollBehavior {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth'
}

function getSlideElements(element: HTMLElement): HTMLElement[] {
  return Array.from(element.children).filter((child): child is HTMLElement => child instanceof HTMLElement)
}

/** `index` numaralı slaytı görünür alanın başına kaydırır */
function scrollToIndex(index: number): void {
  const element = viewport.value
  if (!element) return
  const slides = getSlideElements(element)
  const first = slides[0]
  const target = slides[Math.min(Math.max(Math.round(index), 0), slides.length - 1)]
  if (!first || !target) return
  element.scrollTo({ left: target.offsetLeft - first.offsetLeft, behavior: scrollBehavior() })
}

/** Bir "sayfa" (tam görünen slayt sayısı kadar) ileri/geri kaydırır */
function scrollByPage(direction: 1 | -1): void {
  const element = viewport.value
  if (!element) return
  const slides = getSlideElements(element)
  const [first, second] = slides
  if (!first) return

  const step = second ? second.offsetLeft - first.offsetLeft : first.offsetWidth
  if (step <= 0) {
    element.scrollBy({ left: direction * element.clientWidth, behavior: scrollBehavior() })
    return
  }

  const gapSize = second ? Math.max(0, step - first.offsetWidth) : 0
  const styles = window.getComputedStyle(element)
  const innerWidth =
    element.clientWidth - (Number.parseFloat(styles.paddingLeft) || 0) - (Number.parseFloat(styles.paddingRight) || 0)
  const perPage = Math.max(1, Math.floor((innerWidth + gapSize + 1) / step))
  const currentIndex = Math.round(element.scrollLeft / step)
  scrollToIndex(currentIndex + direction * perPage)
}

function prev(): void {
  scrollByPage(-1)
}

function next(): void {
  scrollByPage(1)
}

let resizeObserver: ResizeObserver | null = null

onMounted(() => {
  mounted.value = true
  measure()
  if (typeof ResizeObserver !== 'undefined' && viewport.value) {
    resizeObserver = new ResizeObserver(scheduleMeasure)
    resizeObserver.observe(viewport.value)
  }
})

// Slayt sayısı değişince (slot güncellemesi) yeniden ölç
onUpdated(scheduleMeasure)

onBeforeUnmount(() => {
  resizeObserver?.disconnect()
  resizeObserver = null
  if (frame !== 0) window.cancelAnimationFrame(frame)
  frame = 0
})

defineExpose({ prev, next, scrollToIndex, canPrev, canNext, progress, scrollable })
</script>

<template>
  <div class="slider-track" role="region" aria-roledescription="carousel" :aria-label="ariaLabel" :style="trackStyle">
    <div :id="viewportId" ref="viewport" class="slider-track__viewport" @scroll.passive="scheduleMeasure">
      <template v-for="slides in [renderSlides()]" :key="'slides'">
        <div
          v-for="(slide, index) in slides"
          :key="slide.key ?? index"
          class="slider-track__slide"
          role="group"
          aria-roledescription="slayt"
          :aria-label="`${index + 1} / ${slides.length}`"
        >
          <component :is="slide" />
        </div>
      </template>
    </div>

    <div
      v-if="showFooter"
      class="slider-track__footer"
      :class="{ 'slider-track__footer--idle': mounted && !scrollable }"
    >
      <div v-if="showProgress" class="slider-track__progress" aria-hidden="true">
        <BaseProgressBar :value="progress * 100" :max="100" size="sm" class="slider-track__bar" />
      </div>
      <div v-if="showControls" class="slider-track__nav">
        <BaseIconButton
          icon="chevron-left"
          label="Önceki slaytlar"
          variant="outline"
          class="slider-track__arrow"
          :disabled="!canPrev"
          :aria-controls="viewportId"
          @click="prev"
        />
        <BaseIconButton
          icon="chevron-right"
          label="Sonraki slaytlar"
          variant="outline"
          class="slider-track__arrow"
          :disabled="!canNext"
          :aria-controls="viewportId"
          @click="next"
        />
      </div>
    </div>
  </div>
</template>

<style scoped>
.slider-track {
  --per-view: var(--per-view-mobile, 2.2);
  --gap-count: var(--gaps-mobile, 2);

  position: relative;
  min-width: 0;
}

/* Kaydırma alanı: odak halkası ve kart gölgeleri kırpılmasın diye küçük iç boşluk + eşit negatif dış boşluk */
.slider-track__viewport {
  position: relative;
  display: flex;
  gap: var(--slider-gap);
  margin: calc(-1 * var(--space-2)) -0.125rem;
  padding: var(--space-2) 0.125rem;
  overflow-x: auto;
  overflow-y: hidden;
  overscroll-behavior-x: contain;
  scroll-snap-type: x mandatory;
  scroll-padding-inline: 0.125rem;
  scrollbar-width: none;
  -webkit-overflow-scrolling: touch;
}

.slider-track__viewport::-webkit-scrollbar {
  display: none;
}

.slider-track__slide {
  display: flex;
  flex: 0 0 calc((100% - var(--gap-count) * var(--slider-gap)) / var(--per-view));
  flex-direction: column;
  min-width: 0;
  scroll-snap-align: start;
}

.slider-track__slide > :deep(*) {
  flex: 1 1 auto;
}

/* ---- Alt kontroller: ilerleme çubuğu + oklar ---- */
.slider-track__footer {
  display: flex;
  align-items: center;
  gap: var(--space-4);
  margin-top: var(--space-5);
}

.slider-track__footer--idle {
  visibility: hidden;
}

.slider-track__progress {
  flex: 1 1 auto;
  min-width: 0;
}

.slider-track .slider-track__bar {
  --progress-color: var(--color-accent);
}

.slider-track__nav {
  display: flex;
  flex-shrink: 0;
  gap: var(--space-4);
  margin-left: auto;
}

/* CarouselControls ile aynı Profilo okları: kare (4px köşe), etkin turuncu / sınırda mavi-gri + gri;
   mobilde 32px (görünmez genişletme ile 44px dokunma alanı), ≥720px'te 48px */
.slider-track__nav .slider-track__arrow {
  --ib-size: 2rem;
  --ib-icon: 1rem;

  border-color: var(--color-primary);
  border-radius: var(--radius-sm);
  color: var(--color-primary);
}

.slider-track__nav .slider-track__arrow:disabled {
  border-color: var(--color-border-blue-strong);
  color: var(--color-icon-muted);
  opacity: 1;
}

@media (hover: hover) {
  .slider-track__nav .slider-track__arrow:not(:disabled):hover {
    border-color: var(--color-primary-dark);
    background: var(--color-primary-soft);
    color: var(--color-primary-dark);
  }
}

.slider-track__nav .slider-track__arrow::after {
  content: '';
  position: absolute;
  inset: -0.375rem;
}

@media (min-width: 720px) {
  .slider-track {
    --per-view: var(--per-view-tablet, 4.2);
    --gap-count: var(--gaps-tablet, 4);
  }

  .slider-track__footer {
    margin-top: var(--space-6);
  }

  .slider-track__nav .slider-track__arrow {
    --ib-size: 3rem;
    --ib-icon: 1.25rem;
  }

  .slider-track__nav .slider-track__arrow::after {
    inset: 0;
  }
}

@media (min-width: 1200px) {
  .slider-track {
    --per-view: var(--per-view-desktop, 5);
    --gap-count: var(--gaps-desktop, 4);
  }
}
</style>
