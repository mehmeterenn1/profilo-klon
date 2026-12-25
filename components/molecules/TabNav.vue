<script lang="ts">
/** Sekme tipi merkezi `types/ui.ts`'tedir; eski içe aktarmalar için yeniden dışa aktarılır */
import type { TabNavItem } from '~/types'

export type { TabNavItem }
</script>

<script setup lang="ts">
/**
 * TabNav — yatay sekme şeridi: ürün detayının ve satın alma rehberinin yapışkan bölüm çubukları, sipariş filtreleri.
 *
 * - Bilerek `role="tablist"` DEĞİLDİR: sayfa içi bölümlere bağlantı olarak da kullanılır → `<nav>` + liste. Sekmenin
 *   `href`'i varsa gerçek bağlantıdır (`<a href="#bolum">`; adres çubuğuna yazılır, JavaScript'siz de çalışır) ve etkin
 *   olan `aria-current="location"` alır; yoksa düğmedir (`aria-current="true"`). Seçim iki durumda da `select(id)` ile
 *   bildirilir (düğmede kaydırma / içerik değişimi üst bileşenin işidir).
 * - `segment`: Profilo'nun sayfa içi bölüm çubuğu — ortalı kutu sekmeler: 32px (12/16 yazı), ≥1200 44px (14/20), etkin
 *   olan açık mavi-gri zeminli (ürün çubuğu birkaç ölçüsünü üstten verir). Sekmeler sığmayınca şeridin ucunda beyaza
 *   geçişli bir ok belirir; her tıklamada Profilo'daki gibi bir sekme ilerler. Oklar yalnız fare / dokunma kolaylığıdır
 *   (`aria-hidden`, Tab sırasında değil): klavyeyle odaklanan sekme kendiliğinden okun altından çıkar. İlk render'da
 *   (SSR) ok çizilmez.
 *   `pill`: yuvarlak hap düğmeler, etkin olan mavi dolgulu.
 * - Şerit yatay kaydırılır; etkin sekme değişince görünür alana (yalnız yatayda) kaydırılır: bölüm şeritlerinde
 *   Profilo'daki gibi başa, `pill`'de ortaya.
 */
import { nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'

const props = withDefaults(
  defineProps<{
    tabs: TabNavItem[]
    active: string
    variant?: 'segment' | 'pill'
    /** <nav> öğesinin erişilebilir adı */
    ariaLabel?: string
  }>(),
  { variant: 'segment', ariaLabel: 'Sayfa bölümleri' },
)

const emit = defineEmits<{ select: [id: string] }>()

const list = ref<HTMLUListElement | null>(null)

function prefersReducedMotion(): boolean {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

/** Şeridi yatayda kaydırır (tarayıcı sınırlara kırpar) */
function scrollStrip(container: HTMLElement, left: number, smooth: boolean): void {
  container.scrollTo({ left: Math.max(0, left), behavior: smooth && !prefersReducedMotion() ? 'smooth' : 'auto' })
}

/** Sekmenin şeritte duracağı yer: `pill`'de orta; bölüm şeritlerinde baş (`segment`'te sol okun hemen sağı) */
function tabInset(container: HTMLElement, item: HTMLElement): number {
  if (props.variant === 'pill') return (container.clientWidth - item.offsetWidth) / 2
  const styles = getComputedStyle(container)
  return Number.parseFloat(styles.scrollPaddingLeft) || Number.parseFloat(styles.paddingLeft) || 0
}

/** Sekmeyi görünür alana getirir (sayfayı dikeyde kaydırmadan) */
function revealTab(item: Element | null | undefined, smooth: boolean): void {
  const container = list.value
  if (!container || !(item instanceof HTMLElement) || container.scrollWidth <= container.clientWidth) return
  scrollStrip(container, item.offsetLeft - tabInset(container, item), smooth)
}

function revealActive(smooth: boolean): void {
  revealTab(list.value?.children[props.tabs.findIndex((tab) => tab.id === props.active)], smooth)
}

/** Klavye odağı: tarayıcı yarısı okun altında kalan sekmeyi "görünür" sayabilir. Fareyle basarken şerit oynamaz. */
function onTabFocus(event: FocusEvent): void {
  const tab = event.target
  if (tab instanceof HTMLElement && tab.matches(':focus-visible')) revealTab(tab.closest('li'), true)
}

// ---- `segment` okları: o yönde gizli kalan sekme varsa görünür ----
const canScrollBack = ref(false)
const canScrollForward = ref(false)
let resizeObserver: ResizeObserver | null = null
/** Okla süren kaydırmanın hedefi: art arda tıklamada adım yutulmaz; şerit durunca silinir */
let arrowTarget: number | null = null
let settleTimer: ReturnType<typeof setTimeout> | undefined

function measureOverflow(): void {
  const container = list.value
  if (!container || props.variant !== 'segment') return
  // Yalnız şeridin kenar boşluğu gizliyse uçtaki sekme tam görünür → ok onun üstünü örtmesin
  const edge = Number.parseFloat(getComputedStyle(container).paddingLeft) || 0
  canScrollBack.value = container.scrollLeft > edge
  canScrollForward.value = container.scrollWidth - container.clientWidth - container.scrollLeft > edge
}

function onStripScroll(): void {
  measureOverflow()
  clearTimeout(settleTimer)
  settleTimer = setTimeout(() => {
    arrowTarget = null
  }, 150)
}

/** Sıradaki (ya da bir önceki) sekmeyi şeridin başına getirir */
function onArrow(direction: 1 | -1): void {
  const container = list.value
  if (!container) return
  const from = arrowTarget ?? container.scrollLeft
  const max = container.scrollWidth - container.clientWidth
  const stops = Array.from(container.querySelectorAll<HTMLElement>('.tab-nav__item'), (item) => item.offsetLeft - tabInset(container, item))
  const next = direction === 1 ? stops.find((stop) => stop > from + 1) : stops.filter((stop) => stop < from - 1).at(-1)
  arrowTarget = Math.min(Math.max(next ?? (direction === 1 ? max : 0), 0), max)
  scrollStrip(container, arrowTarget, true)
}

/** Şerit yeni görünür olduğunda (ürün çubuğu) ya da genişliği değiştiğinde: etkin sekme görünürde, oklar güncel */
function syncStrip(): void {
  revealActive(false)
  measureOverflow()
}

onMounted(() => {
  revealActive(false)
  if (!list.value) return
  measureOverflow()
  resizeObserver = new ResizeObserver(syncStrip)
  resizeObserver.observe(list.value)
  // Web yazı tipi sonradan yüklenirse sekmeler genişler ama şeridin kendi kutusu değişmez → yeniden ölçülür
  void document.fonts.ready.then(syncStrip)
})

onBeforeUnmount(() => {
  resizeObserver?.disconnect()
  resizeObserver = null
  clearTimeout(settleTimer)
})

watch(
  () => props.active,
  () => {
    void nextTick(() => revealActive(true))
  },
)

watch(
  () => props.tabs,
  () => {
    void nextTick(measureOverflow)
  },
)
</script>

<template>
  <nav class="tab-nav" :class="`tab-nav--${variant}`" :aria-label="ariaLabel">
    <ul ref="list" class="tab-nav__list" @scroll.passive="onStripScroll" @focusin="onTabFocus">
      <li v-for="tab in tabs" :key="tab.id" class="tab-nav__item">
        <a
          v-if="tab.href"
          :href="tab.href"
          class="tab-nav__tab"
          :class="{ 'tab-nav__tab--active': tab.id === active }"
          :aria-current="tab.id === active ? 'location' : undefined"
          @click="emit('select', tab.id)"
        >
          {{ tab.label }}
        </a>
        <button
          v-else
          type="button"
          class="tab-nav__tab"
          :class="{ 'tab-nav__tab--active': tab.id === active }"
          :aria-current="tab.id === active ? 'true' : undefined"
          @click="emit('select', tab.id)"
        >
          {{ tab.label }}
        </button>
      </li>
    </ul>
    <!-- mousedown.prevent: ekran okuyucudan gizli ok tıklanınca odağı almasın -->
    <button
      v-if="canScrollBack"
      type="button"
      class="tab-nav__arrow tab-nav__arrow--back"
      tabindex="-1"
      aria-hidden="true"
      @mousedown.prevent
      @click="onArrow(-1)"
    >
      <BaseIcon name="chevron-left-long" size="1em" />
    </button>
    <button
      v-if="canScrollForward"
      type="button"
      class="tab-nav__arrow tab-nav__arrow--forward"
      tabindex="-1"
      aria-hidden="true"
      @mousedown.prevent
      @click="onArrow(1)"
    >
      <BaseIcon name="chevron-right-long" size="1em" />
    </button>
  </nav>
</template>

<style scoped>
.tab-nav {
  min-width: 0;
}

.tab-nav__list {
  position: relative;
  display: flex;
  overflow-x: auto;
  scrollbar-width: none;
  -webkit-overflow-scrolling: touch;
  overscroll-behavior-x: contain;
}

.tab-nav__list::-webkit-scrollbar {
  display: none;
}

.tab-nav__item {
  display: flex;
  flex-shrink: 0;
}

.tab-nav__tab {
  position: relative;
  display: inline-flex;
  align-items: center;
  white-space: nowrap;
  font-weight: var(--fw-semibold);
  line-height: var(--lh-tight);
  transition:
    color var(--transition-fast),
    background-color var(--transition-fast),
    border-color var(--transition-fast);
}

/* Kaydırma alanı kırpmasın diye içe doğru odak halkası. Saydam çerçeve forced-colors modunda (box-shadow çizilmez)
   main.css kuralıyla sistem rengine boyanır; -2px ile o modda da içeride kalır. */
.tab-nav__tab:focus-visible {
  outline: 2px solid transparent;
  outline-offset: -2px;
  box-shadow: inset 0 0 0 2px var(--color-accent);
}

/* ---- pill ---- */
.tab-nav--pill .tab-nav__list {
  gap: var(--space-2);
}

.tab-nav--pill .tab-nav__tab {
  min-height: 2.75rem;
  padding: 0 var(--space-4);
  border: 1px solid var(--color-border-strong);
  border-radius: var(--radius-pill);
  background: var(--color-surface);
  color: var(--color-text);
  font-size: var(--fs-sm);
}

.tab-nav--pill .tab-nav__tab--active {
  border-color: var(--color-brand);
  background: var(--color-brand);
  color: var(--color-text-inverse);
}

.tab-nav--pill .tab-nav__tab--active:focus-visible {
  box-shadow: var(--focus-ring);
}

/* ---- segment: ölçüler Profilo'dan; kenar boşluğu sayfa kabıyla aynı (1 / 2 / 3rem) ---- */
.tab-nav--segment {
  /* Ok: kenar boşluğu + ikon + 1rem iç boşluk (375: 48px, 1440: 84px) */
  --tab-nav-arrow-width: calc(var(--container-wide-pad) + 1rem + var(--space-4));

  position: relative;
}

.tab-nav--segment .tab-nav__list {
  gap: var(--space-2);
  padding: var(--space-2) var(--container-wide-pad);
  /* Etkin ve odaklanan sekme okların altında kalmaz (tabInset bu değeri okur) */
  scroll-padding-inline: var(--tab-nav-arrow-width);
}

/* Otomatik kenar boşlukları sekmeleri ortalar; sığmayınca sıfırlanır (kaydırmada baş kırpılmaz) */
.tab-nav--segment .tab-nav__item:first-child {
  margin-inline-start: auto;
}

.tab-nav--segment .tab-nav__item:last-child {
  margin-inline-end: auto;
}

/* Pasif metin Profilo'da %65 opaktır (beyazda 4.3:1); %68 ile 4.6:1 olur (WCAG 1.4.3) */
.tab-nav--segment .tab-nav__tab {
  min-height: 2rem;
  padding: var(--space-2) var(--space-3);
  border-radius: var(--radius-sm);
  color: color-mix(in srgb, var(--color-text) 68%, transparent);
  font-size: var(--fs-xs);
  line-height: 1rem;
  text-decoration: none;
  transition:
    color var(--transition-profilo),
    background-color var(--transition-profilo);
}

.tab-nav--segment .tab-nav__tab--active {
  background: var(--color-surface-alt);
  color: color-mix(in srgb, var(--color-text) 80%, transparent);
}

.tab-nav__arrow {
  position: absolute;
  top: 0;
  bottom: 0;
  display: flex;
  align-items: center;
  width: var(--tab-nav-arrow-width);
  color: color-mix(in srgb, var(--color-text) 65%, transparent);
  font-size: 1rem;
  transition: color var(--transition-profilo);
}

.tab-nav__arrow--back {
  left: 0;
  justify-content: flex-start;
  padding-left: var(--container-wide-pad);
  background: linear-gradient(270deg, transparent, var(--color-surface) 65%);
}

.tab-nav__arrow--forward {
  right: 0;
  justify-content: flex-end;
  padding-right: var(--container-wide-pad);
  background: linear-gradient(90deg, transparent, var(--color-surface) 65%);
}

@media (hover: hover) {
  .tab-nav--segment .tab-nav__tab:hover {
    color: var(--color-text);
  }

  .tab-nav__arrow:hover {
    color: color-mix(in srgb, var(--color-text) 80%, transparent);
  }

  .tab-nav--pill .tab-nav__tab:not(.tab-nav__tab--active):hover {
    border-color: var(--color-brand);
    color: var(--color-brand);
  }
}

/* Yüksek karşıtlık modunda zemin renkleri ve geçişler çizilmez: ok sekme yazısının üstüne binmesin, etkin sekme ayrılsın */
@media (forced-colors: active) {
  .tab-nav .tab-nav__arrow {
    background: Canvas;
  }

  .tab-nav .tab-nav__tab--active {
    text-decoration: underline;
    text-underline-offset: 0.25em;
  }
}

@media (min-width: 720px) {
  .tab-nav--segment {
    --tab-nav-arrow-width: calc(var(--container-wide-pad) + 1.25rem + var(--space-4));
  }

  .tab-nav__arrow {
    font-size: 1.25rem;
  }
}

@media (min-width: 1200px) {
  .tab-nav--segment .tab-nav__tab {
    min-height: 2.75rem;
    padding: var(--space-3) var(--space-4);
    font-size: var(--fs-sm);
    line-height: 1.25rem;
  }
}

@media (min-width: 1600px) {
  .tab-nav--segment .tab-nav__list {
    gap: var(--space-3);
    padding-block: var(--space-3);
  }

  .tab-nav--segment .tab-nav__tab {
    padding-inline: var(--space-6);
  }
}
</style>
