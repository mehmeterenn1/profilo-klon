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
 *   kesirli değerlerde bir sonraki slaytın bir kısmı görünür ("peek"). Boşluk sayısı `sizing` ile seçilir:
 *   `swiper` — Profilo'daki Swiper'ın `slidesPerView` + `spaceBetween` formülü, perView − 1 (kesirli) boşluk:
 *   (genişlik − (perView − 1) × gap) / perView; Profilo'nun gerçek değerleri doğrudan verilir (ör. 2.15 → 768'de
 *   (704 − 1.15 × 16) / 2.15 = 318.9px). `legacy` (vars., geriye uyumluluk) — ⌈perView⌉ − 1 tam boşluk; bu düzene
 *   göre ayarlanmış eski değerler (2.12, 4.09 ...) değişmeden çizilir. Tam sayı perView'de ikisi aynıdır.
 * - JS olmadan da dokunma / izleme dörtgeni / Shift+tekerlek ile kaydırılabilir; SSR çıktısı tam çizilir.
 * - Kontroller: altta ince ilerleme çubuğu (`showProgress`) + sağda Profilo kare okları (`showControls`; saydam
 *   zeminli Profilo eylem düğmesi, 1200px altında 32px / ≥1200px 48px, etkin turuncu, sınırda mavi kenarlıklı %40
 *   opak — CarouselControls `size="sm-md"` ile aynı).
 *   `progressVariant`: `bar` (vars.) soldan dolan çubuk; `thumb` Profilo ana sayfa slider'larındaki kaydırma çubuğu —
 *   açık mavi-gri iz üzerinde, genişliği görünen içerik oranı kadar olan ve kaydırmayla birlikte ilerleyen mavi tutamaç.
 *   Ok adımı Swiper'daki gibidir (`step`): `slide` (vars.; Profilo `slidesPerGroup: 1` — ana sayfa, servis ve ürün
 *   kaydırıcıları) her tıklamada bir slayt, `page` (Profilo kategori kutucukları: `slidesPerGroup = slidesPerView`)
 *   kırılımdaki tam görünen slayt sayısı kadar ilerler. Durak noktaları Swiper'ın `snapGrid`'i gibidir: adım başına
 *   slayt konumları + son konum (son kart sağ kenara hizalı); son adım sona kırpılır, geri ok sondan bir önceki
 *   durağa döner. Kaydırma sürerken art arda tıklamalar hedeften devam eder (tıklama kaybolmaz).
 *   Durum scroll olayından rAF ile hesaplanır (kaydırma çubuğu tutamacı ve okların pasif hâli kaydırmayı izler).
 *   Sınırdaki ok yerel `disabled` yerine `aria-disabled="true"` alır (odaktaki ok sona varınca odak <body>'ye düşmez;
 *   görünüm aynı); `prev()` / `next()` sınırda (`canPrev` / `canNext` false) hiçbir şey yapmaz.
 * - Swiper `watchOverflow` (Profilo): bütün slaytlar sığıyorsa alt satır (kaydırma çubuğu + oklar) hiç çizilmez ve
 *   yer de ayrılmaz. Eşit genişlikli slaytlarda "sığar" ⇔ slayt sayısı ≤ kırılımdaki perView olduğundan karar slayt
 *   sayısından CSS değişkenleriyle verilir (kırılım başına; SSR çıktısıyla aynı → hidrasyon uyumsuzluğu ve bağlanınca
 *   düzen kayması yok, pencere boyutu değişince medya sorgusu uygular). Bağlandıktan sonraki ölçüm (ResizeObserver ile
 *   yeniden boyutlandırmada da) kaydırılacak içerik bulamazsa alt satır yine kaldırılır. `scrollable` dışa açıktır
 *   (başlıktaki CarouselControls için).
 * - Okları bölüm başlığına taşımak için: `:show-controls="false"` + şablon ref'i ile dışa açılan
 *   `canPrev / canNext / progress / prev() / next()` değerlerini `CarouselControls`'a bağlayın.
 * - `bleed` (Profilo ana sayfa slider'ları): kaydırma alanı sayfa kenarına kadar uzanır, kartlar içerik kapsayıcısı
 *   hizasından başlar ve sağ kenarda bir sonraki kart görünür. Kenar boşluğu 1rem / 2rem (≥720) /
 *   max(3rem, %50 − 40.75rem) (≥1200; 87.5rem kabın içerik kenarı); ≥1600'de alan içerik genişliğine kırpılır.
 *   Kaydırma çubuğu her zaman içerik genişliğindedir. Bileşen tam genişlikte bir kapsayıcıda kullanılmalıdır.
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
  type ComponentPublicInstance,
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
    /** İlerleme göstergesi biçimi: soldan dolan çubuk ya da kaydırmayla ilerleyen tutamaç (kaydırma çubuğu) */
    progressVariant?: 'bar' | 'thumb'
    /** Tam genişlik kaydırma alanı (sayfa kenarına uzanır, kartlar içerik hizasından başlar) */
    bleed?: boolean
    /** Ok başına kaydırma: bir slayt (Swiper `slidesPerGroup: 1`) ya da görünen tam slayt sayısı kadar sayfa */
    step?: 'slide' | 'page'
    /** Kesirli perView'de boşluk sayısı: Swiper formülü (perView − 1) ya da eski tam sayı (⌈perView⌉ − 1) */
    sizing?: 'swiper' | 'legacy'
  }>(),
  {
    perView: () => ({ ...DEFAULT_PER_VIEW }),
    gap: 'var(--space-4)',
    showControls: true,
    showProgress: true,
    progressVariant: 'bar',
    bleed: false,
    step: 'slide',
    sizing: 'legacy',
  },
)

const slots = defineSlots<{ default?: () => VNode[] }>()

const viewport = ref<HTMLElement | null>(null)
const viewportId = useId()

/**
 * Kaydırma alanı şablonda tek turluk bir v-for içinde (slayt sayısı alt çubukla paylaşılır); dize ref'i v-for içinde
 * diziye dönüşeceği için işlev ref'i kullanılır.
 */
function bindViewport(element: Element | ComponentPublicInstance | null): void {
  viewport.value = element instanceof HTMLElement ? element : null
}

const mounted = ref(false)
/** SSR / ilk çizimde kaydırılabilir varsayılır; gerçek değer bağlanınca ölçülür */
const scrollable = ref(true)
const canPrev = ref(false)
const canNext = ref(true)
/** Görülen içerik oranı (0-1): (scrollLeft + görünür genişlik) / toplam genişlik */
const progress = ref(0)
/**
 * Kaydırma çubuğu tutamacı (`thumb`): genişlik = görünür / toplam içerik genişliği, başlangıç = scrollLeft / toplam
 * (kaydırma alanının yatay iç boşlukları hariç — `bleed` kenar boşluğu tutamacı büyütmez). İlk ölçüme kadar tutamaç
 * CSS ile kırılımdaki görünür slayt oranı kadar çizilir (SSR / hidrasyon öncesi boş çubuk görünmez).
 */
const thumbSize = ref(0)
const thumbStart = ref(0)
const measured = ref(false)

const showFooter = computed(() => props.showControls || props.showProgress)

const thumbStyle = computed((): Record<string, string> => {
  const style: Record<string, string> = {}
  if (measured.value) {
    style.width = `${thumbSize.value * 100}%`
    style.left = `${thumbStart.value * 100}%`
  }
  return style
})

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

/**
 * Görünür alandaki boşluk sayısı. `swiper`: perView − 1 (Swiper: 2.15 → 1.15, 5 → 4); `legacy`: ⌈perView⌉ − 1
 * (2.2 → 2: 2 tam slayt + kısmi üçüncü). Sonuç 3 ondalığa yuvarlanır (CSS değişkeninde kayan nokta artığı kalmasın).
 */
function gapCount(perView: number): number {
  const count = props.sizing === 'swiper' ? perView - 1 : Math.ceil(perView) - 1
  return Math.max(0, Math.round(count * 1000) / 1000)
}

/** Kırılım başına doğrulanmış görünür slayt sayısı */
const perViewValues = computed<SliderPerView>(() => ({
  mobile: sanitizePerView(props.perView.mobile, DEFAULT_PER_VIEW.mobile),
  tablet: sanitizePerView(props.perView.tablet, DEFAULT_PER_VIEW.tablet),
  desktop: sanitizePerView(props.perView.desktop, DEFAULT_PER_VIEW.desktop),
}))

const trackStyle = computed<Record<string, string>>(() => {
  const { mobile, tablet, desktop } = perViewValues.value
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

/**
 * Alt satırın kırılım başına görünürlüğü (Swiper `watchOverflow`): slayt genişliği (alan − boşluklar) / perView
 * olduğundan n slaytın toplamı alana ancak n ≤ perView iken sığar → o kırılımda `none` (yer ayrılmaz), değilse `flex`.
 * `--slide-count` kaydırma çubuğu tutamacının ilk (ölçüm öncesi) genişliği içindir.
 */
function footerStyle(count: number): Record<string, string> {
  const { mobile, tablet, desktop } = perViewValues.value
  const display = (perView: number): string => (count <= perView + 0.001 ? 'none' : 'flex')
  return {
    '--slide-count': String(Math.max(1, count)),
    '--footer-display-mobile': display(mobile),
    '--footer-display-tablet': display(tablet),
    '--footer-display-desktop': display(desktop),
  }
}

// ---------------------------------------------------------------------------
// Kaydırma durumu (rAF ile)
// ---------------------------------------------------------------------------

/** Kaydırma alanının yatay iç boşlukları toplamı (`bleed` kenar boşluğu ya da odak halkası payı) */
function inlinePadding(element: HTMLElement): number {
  const styles = window.getComputedStyle(element)
  return (Number.parseFloat(styles.paddingLeft) || 0) + (Number.parseFloat(styles.paddingRight) || 0)
}

/**
 * Oklarla başlatılan yumuşak kaydırmanın hedefi: kaydırma sürerken gelen tıklama bu hedeften devam eder (Swiper'da
 * geçiş sırasında ikinci tıklama bir sonraki slayda geçer). Hedefe varınca ya da süre dolunca (kullanıcı kaydırmayı
 * dokunarak kestiyse) unutulur.
 */
const PENDING_SCROLL_MS = 700
let pendingScroll: { left: number; at: number } | null = null

function pendingLeft(): number | null {
  if (!pendingScroll) return null
  if (performance.now() - pendingScroll.at > PENDING_SCROLL_MS) {
    pendingScroll = null
    return null
  }
  return pendingScroll.left
}

function measure(): void {
  const element = viewport.value
  if (!element) return
  const maxScroll = element.scrollWidth - element.clientWidth
  const left = Math.abs(element.scrollLeft)
  if (pendingScroll && Math.abs(left - pendingScroll.left) <= 1) pendingScroll = null
  scrollable.value = maxScroll > 1
  canPrev.value = left > 1
  canNext.value = left < maxScroll - 1
  const ratio = element.scrollWidth > 0 ? (left + element.clientWidth) / element.scrollWidth : 1
  progress.value = Math.round(Math.min(1, Math.max(0, ratio)) * 1000) / 1000
  const padding = inlinePadding(element)
  const content = element.scrollWidth - padding
  const visible = element.clientWidth - padding
  const size = content > 0 ? Math.min(1, Math.max(0, visible / content)) : 1
  const start = content > 0 ? left / content : 0
  thumbSize.value = Math.round(size * 1000) / 1000
  thumbStart.value = Math.round(Math.min(1 - size, Math.max(0, start)) * 1000) / 1000
  measured.value = true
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

/**
 * Slaytların ilk slayta göre konumları (alt piksel: kesirli slayt genişliklerinde `offsetLeft` yuvarlanır). İkisi de
 * aynı kaydırmayla kaydığından fark kaydırma konumundan bağımsızdır; `bleed` kenar boşluğu da düşülmüş olur.
 */
function slideOffsets(element: HTMLElement): number[] {
  const slides = getSlideElements(element)
  const first = slides[0]
  if (!first) return []
  const origin = first.getBoundingClientRect().left
  return slides.map((slide) => slide.getBoundingClientRect().left - origin)
}

/** Kırılımdaki görünür slayt sayısı (CSS `--per-view`, medya sorgusuyla değişir) */
function currentPerView(element: HTMLElement): number {
  const value = Number.parseFloat(window.getComputedStyle(element).getPropertyValue('--per-view'))
  return Number.isFinite(value) && value > 0 ? value : 1
}

/**
 * Okların durak noktaları (Swiper `snapGrid`): adım başına bir slayt konumu (`page`: tam görünen slayt sayısı kadar
 * slaytta bir), en çok kaydırma sınırına kadar; son durak her zaman sondur (son slayt sağ kenara hizalı).
 */
function snapPositions(element: HTMLElement): number[] {
  const maxScroll = Math.max(0, element.scrollWidth - element.clientWidth)
  const group = props.step === 'page' ? Math.max(1, Math.floor(currentPerView(element) + 0.001)) : 1
  const snaps = slideOffsets(element).filter((offset, index) => index % group === 0 && offset <= maxScroll + 1)
  const last = snaps[snaps.length - 1] ?? 0
  if (snaps.length === 0) snaps.push(0)
  if (maxScroll - last > 1) snaps.push(maxScroll)
  return snaps
}

function scrollToLeft(element: HTMLElement, left: number): void {
  const behavior = scrollBehavior()
  pendingScroll = behavior === 'smooth' ? { left, at: performance.now() } : null
  element.scrollTo({ left, behavior })
}

/** `index` numaralı slaytı görünür alanın başına kaydırır (tarayıcı sona kırpar) */
function scrollToIndex(index: number): void {
  const element = viewport.value
  if (!element) return
  const offsets = slideOffsets(element)
  const target = offsets[Math.min(Math.max(Math.round(index), 0), offsets.length - 1)]
  if (target === undefined) return
  scrollToLeft(element, target)
}

/**
 * Bir durak ileri / geri (Swiper slideNext / slidePrev): bulunulan konumdan (sürüyorsa hedeften) sonraki durak.
 * Sınırda (ok `aria-disabled`) hiçbir şey yapılmaz — odakta kalan pasif ok yerel `disabled` gibi etkisizdir.
 */
function scrollByStep(direction: 1 | -1): void {
  if (direction > 0 ? !canNext.value : !canPrev.value) return
  const element = viewport.value
  if (!element) return
  const snaps = snapPositions(element)
  const current = pendingLeft() ?? Math.abs(element.scrollLeft)
  const target =
    direction > 0 ? snaps.find((snap) => snap > current + 1) : [...snaps].reverse().find((snap) => snap < current - 1)
  if (target === undefined) return
  scrollToLeft(element, target)
}

/**
 * Klavye odağı yarım görünen bir slayta gelince slaytın tamamı görünür (yalnız yatayda; sağdaki slaytta onu sığdıran
 * ilk durak). Fareyle tıklamada (`:focus-visible` değil) şerit oynamaz.
 */
function revealFocused(event: FocusEvent): void {
  const element = viewport.value
  const target = event.target
  if (!element || !(target instanceof HTMLElement) || !target.matches(':focus-visible')) return
  const slides = getSlideElements(element)
  const index = slides.findIndex((item) => item.contains(target))
  const slide = slides[index]
  const offsets = slideOffsets(element)
  const start = offsets[index]
  if (!slide || start === undefined) return
  const left = pendingLeft() ?? Math.abs(element.scrollLeft)
  const fit = start + slide.offsetWidth - (element.clientWidth - inlinePadding(element))
  if (start < left - 1) scrollToLeft(element, start)
  else if (fit > left + 1) scrollToLeft(element, offsets.find((offset) => offset >= fit - 1) ?? start)
}

function prev(): void {
  scrollByStep(-1)
}

function next(): void {
  scrollByStep(1)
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
  <div
    class="slider-track"
    :class="{ 'slider-track--bleed': bleed }"
    role="region"
    aria-roledescription="carousel"
    :aria-label="ariaLabel"
    :style="trackStyle"
  >
    <!-- Slaytlar render sırasında bir kez toplanır; sayısı kaydırma çubuğu tutamacının ilk genişliğinde de kullanılır -->
    <template v-for="slides in [renderSlides()]" :key="'slides'">
      <div
        :id="viewportId"
        :ref="bindViewport"
        class="slider-track__viewport"
        @scroll.passive="scheduleMeasure"
        @focusin="revealFocused"
      >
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
      </div>

      <div
        v-if="showFooter"
        class="slider-track__footer"
        :class="{ 'slider-track__footer--idle': mounted && !scrollable }"
        :style="footerStyle(slides.length)"
      >
        <div v-if="showProgress" class="slider-track__progress" aria-hidden="true">
          <div v-if="progressVariant === 'thumb'" class="slider-track__scrollbar">
            <span class="slider-track__thumb" :style="thumbStyle" />
          </div>
          <BaseProgressBar v-else :value="progress * 100" :max="100" size="sm" class="slider-track__bar" />
        </div>
        <div v-if="showControls" class="slider-track__nav">
          <BaseIconButton
            icon="chevron-left-long"
            label="Önceki slaytlar"
            variant="outline"
            class="slider-track__arrow"
            :aria-disabled="canPrev ? undefined : 'true'"
            :aria-controls="viewportId"
            @click="prev"
          />
          <BaseIconButton
            icon="chevron-right-long"
            label="Sonraki slaytlar"
            variant="outline"
            class="slider-track__arrow"
            :aria-disabled="canNext ? undefined : 'true'"
            :aria-controls="viewportId"
            @click="next"
          />
        </div>
      </div>
    </template>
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

/* ---- Tam genişlik (bleed): alan sayfa kenarına uzanır, kartlar ve kaydırma çubuğu içerik hizasından başlar ---- */
.slider-track--bleed {
  --slider-inset: var(--space-4);
}

.slider-track--bleed .slider-track__viewport {
  margin-inline: 0;
  padding-inline: var(--slider-inset);
  scroll-padding-inline: var(--slider-inset);
}

.slider-track--bleed .slider-track__footer {
  margin-inline: var(--slider-inset);
}

/* ---- Alt kontroller: ilerleme çubuğu + oklar; kırılımda bütün slaytlar sığıyorsa çizilmez (footerStyle) ---- */
.slider-track__footer {
  display: var(--footer-display-mobile, flex);
  align-items: center;
  gap: var(--space-4);
  margin-top: var(--space-5);
}

.slider-track__progress {
  flex: 1 1 auto;
  min-width: 0;
}

.slider-track .slider-track__bar {
  --progress-color: var(--color-accent);
}

/* Profilo kaydırma çubuğu: 4px, iz #eff3f9, tutamaç #7396c3 (vurgu mavisi ile açık tonunun yarı yarıya karışımı) */
.slider-track__scrollbar {
  position: relative;
  height: 0.25rem;
  overflow: hidden;
  border-radius: var(--radius-pill);
  background: var(--slider-scrollbar-track, var(--color-surface-alt));
}

/* İlk ölçüme kadar (SSR / hidrasyon) tutamaç, kırılımdaki görünür slayt sayısının toplam slayta oranı kadardır */
.slider-track__thumb {
  position: absolute;
  top: 0;
  bottom: 0;
  left: 0;
  width: calc(min(1, var(--per-view) / var(--slide-count, 1)) * 100%);
  border-radius: inherit;
  background: var(--slider-scrollbar-thumb, color-mix(in srgb, var(--color-accent), var(--color-accent-light)));
}

.slider-track__nav {
  display: flex;
  flex-shrink: 0;
  gap: var(--space-4);
  margin-left: auto;
}

/* CarouselControls ile aynı Profilo eylem düğmesi okları: saydam zemin, kare (4px köşe), etkin turuncu, 600ms geçiş;
   hover / odak #fef4e1 zemin + 0.5px iç çizgi, basılı #f9e3bf + %98 ölçek; sınırda (aria-disabled, odaklanabilir) mavi
   kenarlık, metin rengi ok, %40 soluk (öğe değil boya: ok BaseIconButton'da, kenarlık burada → odak halkası tam
   renkte). 1200px altında 32px (görünmez genişletme ile 44px dokunma alanı), ≥1200px'te
   48px / 1.5px kenarlık */
.slider-track__nav .slider-track__arrow {
  --ib-size: 2rem;
  --ib-icon: 1rem;

  border-color: var(--color-primary);
  border-radius: var(--radius-sm);
  background: transparent;
  color: var(--color-primary);
  transition:
    color var(--transition-profilo),
    background-color var(--transition-profilo),
    border-color var(--transition-profilo),
    box-shadow var(--transition-profilo),
    transform var(--transition-profilo);
}

.slider-track__nav .slider-track__arrow[aria-disabled='true'] {
  border-color: color-mix(in srgb, var(--color-accent) 40%, transparent);
  background: transparent;
  color: var(--color-text);
  transition: none;
}

@media (hover: hover) {
  .slider-track__nav .slider-track__arrow:not([aria-disabled='true']):hover {
    border-color: var(--color-primary-dark);
    background: var(--color-primary-soft);
    box-shadow: inset 0 0 0 0.03125rem var(--color-primary-dark);
    color: var(--color-primary-dark);
  }
}

.slider-track__nav .slider-track__arrow:not([aria-disabled='true']):focus-visible {
  border-color: var(--color-primary-dark);
  background: var(--color-primary-soft);
  box-shadow:
    inset 0 0 0 0.03125rem var(--color-primary-dark),
    var(--focus-ring);
  color: var(--color-primary-dark);
}

.slider-track__nav .slider-track__arrow:not([aria-disabled='true']):active {
  border-color: var(--color-primary-pressed);
  background: var(--color-primary-soft-2);
  box-shadow: inset 0 0 0 0.0625rem var(--color-primary-pressed);
  color: var(--color-primary-pressed);
  transform: scale(0.98);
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

  .slider-track--bleed {
    --slider-inset: var(--space-8);
  }

  .slider-track__footer {
    display: var(--footer-display-tablet, flex);
    margin-top: var(--space-6);
  }
}

@media (min-width: 1200px) {
  .slider-track {
    --per-view: var(--per-view-desktop, 5);
    --gap-count: var(--gaps-desktop, 4);
  }

  .slider-track__footer {
    display: var(--footer-display-desktop, flex);
  }

  /* 87.5rem kabın içerik kenarı (Profilo: max(3rem, %50 − 40.75rem)); %, tam genişlikteki kapsayıcıya göredir */
  .slider-track--bleed {
    --slider-inset: max(var(--space-12), 50% - var(--container-wide) / 2);
  }

  .slider-track__nav .slider-track__arrow {
    --ib-size: 3rem;
    --ib-icon: 1.25rem;

    border-width: 0.09375rem;
  }

  .slider-track__nav .slider-track__arrow::after {
    inset: 0;
  }
}

/* ≥1600 (Profilo): kaydırma alanı içerik genişliğine (81.5rem) kırpılır — kartlar kenar boşluğuna taşmaz */
@media (min-width: 1600px) {
  .slider-track--bleed .slider-track__viewport {
    margin-inline: var(--slider-inset);
    padding-inline: 0;
    scroll-padding-inline: 0;
  }
}

/* Bağlandıktan sonraki ölçümde kaydırılacak içerik yoksa alt satır yer kaplamaz (kırılım kurallarından sonra, daha özgül) */
.slider-track .slider-track__footer--idle {
  display: none;
}
</style>
