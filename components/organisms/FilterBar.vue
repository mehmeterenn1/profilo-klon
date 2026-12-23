<script setup lang="ts">
/**
 * FilterBar — listeleme sayfalarının yatay, yapışkan (sticky) filtre çubuğu + aktif filtre çipleri.
 *
 * - Tablet/masaüstü: Sıralama | kategoriye özgü ilk facet'ler için açılır filtre menüleri (FilterDropdown, en fazla
 *   `maxInline`) | "Tüm filtreler" (huni ikonu → ui.openDrawer('filter') → FilterPanel) | sağda "N ürün".
 *   Kaç açılır menünün sığdığı tek satıra göre ölçülür (ResizeObserver; sığmayanlar yalnız çekmecede kalır).
 *   SSR/ilk çizim için güvenli varsayılan: tablet 1, masaüstü 3 menü. Mobil: yalnız "Sıralama" + "Filtrele (N)".
 * - Durum URL'dedir: useProductFilters(facets) — seçim/sıralama değişince sayfa 1'e döner (navigateTo replace;
 *   sayfa geçişleri ise push → geri tuşu önceki sayfaya döner).
 *   Tarayıcı geri/ileri tuşları ve yenileme aynı filtreleri geri getirir.
 * - Çubuk kompakt header'ın altında yapışır (`top: --header-height-compact`); yapıştığında alt çizgi belirir.
 *   Kökü `display: contents` olduğundan yapışma alanı, bileşeni içeren liste bölümünün tamamıdır (ızgara boyunca
 *   yapışık kalır); çipler çubuğun altında normal akışta durur. Sayfa, FilterBar'ı ürün ızgarasıyla aynı kapsayıcıya koymalıdır.
 */
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import type { ActiveFilterChip, ProductFacet, ProductSort } from '~/types'

/** Ölçüm yapılana kadar (SSR ve ilk çizim) gösterilen açılır filtre sayısı: tablet / masaüstü */
const BASE_TABLET_FACETS = 1
const BASE_DESKTOP_FACETS = 3

const props = withDefaults(
  defineProps<{
    facets: ProductFacet[]
    total: number
    loading?: boolean
    /** Masaüstünde açılır menü olarak gösterilecek en fazla facet sayısı */
    maxInline?: number
  }>(),
  { loading: false, maxInline: 4 },
)

const ui = useUiStore()
const { query, activeFilters, hasActiveFilters, setFilter, setSort, removeFilter, clearAll } = useProductFilters(
  () => props.facets,
)

const sort = computed<ProductSort>(() => query.value.sort ?? 'recommended')
const inlineFacets = computed(() => props.facets.slice(0, Math.max(0, Math.floor(props.maxInline))))
const activeCount = computed(() => activeFilters.value.length)
const panelOpen = computed(() => ui.drawers.filter)

const totalText = computed(() => {
  const total = Number.isFinite(props.total) ? Math.max(0, Math.floor(props.total)) : 0
  return `${total.toLocaleString('tr-TR')} ürün`
})

function selectedFor(facet: ProductFacet): string[] {
  return query.value.filters?.[facet.key] ?? []
}

function onSortChange(value: ProductSort): void {
  void setSort(value)
}

function onFacetChange(facet: ProductFacet, values: string[]): void {
  void setFilter(facet.key, values)
}

/** Çip kaldırılınca odaklı düğme DOM'dan çıkar; odak kaybolduysa "Tüm filtreler" düğmesine taşınır */
function keepFocus(): void {
  const active = document.activeElement
  if (active && active !== document.body && active.isConnected) return
  allButton.value?.focus({ preventScroll: true })
}

async function onRemoveChip(chip: ActiveFilterChip): Promise<void> {
  await removeFilter(chip)
  await nextTick()
  keepFocus()
}

async function onClearAll(): Promise<void> {
  await clearAll()
  await nextTick()
  keepFocus()
}

function openPanel(): void {
  ui.openDrawer('filter')
}

// ---- Tek satıra sığan açılır filtre sayısı ----
const controls = ref<HTMLElement | null>(null)
const allButton = ref<HTMLElement | null>(null)
const totalEl = ref<HTMLElement | null>(null)
/** null → CSS varsayılanı (ölçülmedi); sayı → ölçülen, tek satıra sığan menü sayısı */
const fitCount = ref<number | null>(null)
let fitting = false
let refitRequested = false
let lastWidth = -1
let resizeObserver: ResizeObserver | null = null

function facetClass(index: number): Record<string, boolean> {
  if (fitCount.value !== null) return { 'filter-bar__facet--fit': index < fitCount.value }
  return {
    'filter-bar__facet--tablet': index < BASE_TABLET_FACETS,
    'filter-bar__facet--desktop': index < BASE_DESKTOP_FACETS,
  }
}

/** "Tüm filtreler" düğmesi ya da ürün sayısı ikinci satıra düştü mü? */
function rowWraps(): boolean {
  const first = controls.value?.firstElementChild
  if (!(first instanceof HTMLElement)) return false
  const firstBottom = first.getBoundingClientRect().bottom
  return [allButton.value, totalEl.value].some(
    (element) => element !== null && element.offsetParent !== null && element.getBoundingClientRect().top >= firstBottom - 1,
  )
}

async function fitFacets(): Promise<void> {
  if (!controls.value) return
  if (fitting) {
    refitRequested = true
    return
  }
  // Mobilde açılır menüler hiç gösterilmez
  if (!window.matchMedia('(min-width: 720px)').matches) {
    fitCount.value = null
    return
  }
  fitting = true
  try {
    let count = inlineFacets.value.length
    fitCount.value = count
    await nextTick()
    while (count > 0 && rowWraps()) {
      count -= 1
      fitCount.value = count
      await nextTick()
    }
  } finally {
    fitting = false
    if (refitRequested) {
      refitRequested = false
      void fitFacets()
    }
  }
}

// ---- Liste durumu değişince listenin başına kaydırma ----
const root = ref<HTMLElement | null>(null)
const bar = ref<HTMLElement | null>(null)
let revealOnPanelClose = false

function stickyOffset(): number {
  const element = bar.value
  return element ? Number.parseFloat(window.getComputedStyle(element).top) || 0 : 0
}

/**
 * Kullanıcı listenin içine kaydırmışken filtre/sıralama/sayfa değişirse, listeyi içeren bölümün başını
 * (çubuğun doğal konumu) görünür alana getirir; bölümün başı zaten görünüyorsa kaydırmaz.
 */
function revealListStart(): void {
  if (!import.meta.client) return
  const container = root.value?.parentElement
  if (!container || container.getBoundingClientRect().top >= stickyOffset()) return
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  container.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' })
}

const listState = computed(() => JSON.stringify(query.value))

/** Menü etiketleri ya da seçim sayıları (düğme genişlikleri) değişince yeniden ölç */
const facetSignature = computed(() => inlineFacets.value.map((facet) => `${facet.key}:${facet.label}`).join('|'))

watch([facetSignature, listState], () => void fitFacets(), { flush: 'post' })

watch(listState, () => {
  // Çekmece açıkken arka plan kaydırılmaz; çekmece kapanınca listenin başı gösterilir
  if (panelOpen.value) {
    revealOnPanelClose = true
    return
  }
  revealListStart()
})

watch(panelOpen, (open) => {
  if (open || !revealOnPanelClose) return
  revealOnPanelClose = false
  revealListStart()
})

// ---- Yapışma durumu (alt çizgi için) ----
const stuck = ref(false)
let observer: IntersectionObserver | null = null

onMounted(() => {
  const container = controls.value
  if (container && typeof ResizeObserver !== 'undefined') {
    resizeObserver = new ResizeObserver(([entry]) => {
      const width = entry ? Math.round(entry.contentRect.width) : -1
      if (width === lastWidth) return
      lastWidth = width
      void fitFacets()
    })
    resizeObserver.observe(container)
  }
  // Web yazı tipi yüklenince düğme genişlikleri değişir
  void document.fonts?.ready.then(() => fitFacets())

  const element = bar.value
  if (!element || typeof IntersectionObserver === 'undefined') return
  const offset = stickyOffset()
  observer = new IntersectionObserver(
    ([entry]) => {
      if (!entry) return
      stuck.value = entry.intersectionRatio < 1 && entry.boundingClientRect.top <= offset + 1
    },
    { rootMargin: `-${Math.ceil(offset) + 1}px 0px 0px 0px`, threshold: [1] },
  )
  observer.observe(element)
})

onBeforeUnmount(() => {
  observer?.disconnect()
  observer = null
  resizeObserver?.disconnect()
  resizeObserver = null
})
</script>

<template>
  <div ref="root" class="filter-bar">
    <div ref="bar" class="filter-bar__bar" :class="{ 'filter-bar__bar--stuck': stuck }">
      <div ref="controls" class="filter-bar__controls" role="group" aria-label="Sıralama ve filtreler">
        <SortDropdown class="filter-bar__sort" :model-value="sort" @update:model-value="onSortChange" />

        <template v-if="inlineFacets.length > 0">
          <span
            class="filter-bar__divider"
            :class="{ 'filter-bar__divider--hidden': fitCount === 0 }"
            aria-hidden="true"
          />
          <FilterDropdown
            v-for="(facet, index) in inlineFacets"
            :key="facet.key"
            class="filter-bar__facet"
            :class="facetClass(index)"
            :facet="facet"
            :selected="selectedFor(facet)"
            @update:selected="onFacetChange(facet, $event)"
          />
        </template>

        <button
          ref="allButton"
          type="button"
          class="filter-bar__all"
          :class="{ 'filter-bar__all--active': activeCount > 0 }"
          aria-haspopup="dialog"
          :aria-expanded="panelOpen ? 'true' : 'false'"
          @click="openPanel"
        >
          <span class="filter-bar__all-label filter-bar__all-label--wide">Tüm filtreler</span>
          <span class="filter-bar__all-label filter-bar__all-label--narrow">
            Filtrele<template v-if="activeCount > 0"> ({{ activeCount }})</template>
          </span>
          <span v-if="activeCount > 0" class="filter-bar__count">
            {{ activeCount }}<span class="visually-hidden"> filtre seçili</span>
          </span>
          <BaseIcon name="filter" :size="20" class="filter-bar__all-icon" />
        </button>

        <p ref="totalEl" class="filter-bar__total" aria-hidden="true">
          <BaseSpinner v-if="loading" size="sm" label="Ürünler yükleniyor" class="filter-bar__spinner" />
          <span>{{ totalText }}</span>
        </p>
      </div>
    </div>

    <FilterChips
      v-if="hasActiveFilters"
      class="filter-bar__chips"
      :chips="activeFilters"
      @remove="onRemoveChip"
      @clear-all="onClearAll"
    />
  </div>
</template>

<style scoped>
/* Kök kutu üretmez: yapışkan çubuk, FilterBar'ı içeren liste bölümü boyunca yapışık kalır */
.filter-bar {
  display: contents;
}

.filter-bar__bar {
  position: sticky;
  top: var(--header-height-compact);
  z-index: var(--z-sticky);
  padding-block: var(--space-3);
  background: var(--color-surface-alt);
}

/* Yapıştığında tam genişlikte zemin + alt çizgi (gölge ile taşma oluşturmadan kenarlara uzatılır) */
.filter-bar__bar::before,
.filter-bar__bar::after {
  content: '';
  position: absolute;
  right: 0;
  left: 0;
  pointer-events: none;
  clip-path: inset(0 -100vmax);
}

.filter-bar__bar::before {
  top: 0;
  bottom: 0;
  z-index: -1;
  background: var(--color-surface-alt);
  box-shadow: 0 0 0 100vmax var(--color-surface-alt);
}

.filter-bar__bar::after {
  bottom: 0;
  height: 1px;
  background: var(--color-border-strong);
  box-shadow: 0 0 0 100vmax var(--color-border-strong);
  opacity: 0;
  transition: opacity var(--transition-fast);
}

.filter-bar__bar--stuck::after {
  opacity: 1;
}

.filter-bar__controls {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-3) var(--space-4);
  min-width: 0;
}

.filter-bar__divider {
  display: block;
  align-self: center;
  width: 1px;
  height: 1.5rem;
  background: var(--color-border-blue);
}

/* Mobilde açılır filtreler gizli: tümü "Filtrele" çekmecesinde.
   Özgüllük (.filter-bar__controls öneki) FilterDropdown kökünün `display: inline-block` kuralından bağımsızdır:
   stil dosyalarının yüklenme sırası değişse de SSR varsayılanı korunur (düzen kayması yok). */
.filter-bar__controls .filter-bar__facet {
  display: none;
}

/* ---- "Tüm filtreler / Filtrele (N)" — Profilo: beyaz, kenarlıksız; huni ikonu sağda ---- */
.filter-bar__all {
  position: relative;
  display: inline-flex;
  flex-shrink: 0;
  align-items: center;
  gap: var(--space-3);
  min-height: 2rem;
  padding: 0 var(--space-3);
  border: 1px solid transparent;
  border-radius: var(--radius-sm);
  background: var(--color-surface);
  color: var(--color-text);
  font-size: var(--fs-xs);
  font-weight: var(--fw-semibold);
  line-height: var(--lh-tight);
  white-space: nowrap;
  transition:
    border-color var(--transition-fast),
    color var(--transition-fast);
}

/* Mobilde 32px düğme, 44px dokunma alanı */
.filter-bar__all::after {
  position: absolute;
  inset: -0.375rem 0;
  content: '';
}

.filter-bar__all--active {
  border-color: var(--color-brand);
  color: var(--color-brand);
}

.filter-bar__all-label--wide,
.filter-bar__count {
  display: none;
}

.filter-bar__all-icon {
  color: currentColor;
}

@media (hover: hover) {
  .filter-bar__all:hover {
    border-color: var(--color-border-blue);
  }

  .filter-bar__all--active:hover {
    border-color: var(--color-brand);
  }
}

.filter-bar__count {
  align-items: center;
  justify-content: center;
  min-width: 1.25rem;
  height: 1.25rem;
  padding: 0 0.375rem;
  border-radius: var(--radius-pill);
  background: var(--color-brand);
  color: var(--color-text-inverse);
  font-size: var(--fs-2xs);
  font-weight: var(--fw-bold);
  line-height: 1;
}

/* ---- Sağdaki ürün sayısı ---- */
.filter-bar__total {
  display: none;
  align-items: center;
  gap: var(--space-2);
  margin-left: auto;
  color: var(--color-text-secondary);
  font-size: var(--fs-sm);
  white-space: nowrap;
}

/* ---- Aktif filtre çipleri ---- */
.filter-bar__chips {
  margin-top: calc(var(--space-1) * -1);
}

@media (min-width: 720px) {
  .filter-bar__bar {
    padding-block: var(--space-4);
  }

  .filter-bar__controls {
    gap: var(--space-4) var(--space-6);
  }

  .filter-bar__divider--hidden {
    display: none;
  }

  /* Ölçüm öncesi tablet varsayılanı ya da ölçülen sığan menüler */
  .filter-bar__controls .filter-bar__facet--tablet,
  .filter-bar__controls .filter-bar__facet--fit {
    display: inline-block;
  }

  .filter-bar__all {
    min-height: 3rem;
    padding: 0 var(--space-5);
    font-size: var(--fs-sm);
  }

  .filter-bar__all::after {
    content: none;
  }

  .filter-bar__all-label--wide {
    display: inline;
  }

  .filter-bar__all-label--narrow {
    display: none;
  }

  .filter-bar__count {
    display: inline-flex;
  }

  .filter-bar__total {
    display: inline-flex;
  }
}

@media (min-width: 1200px) {
  .filter-bar__controls .filter-bar__facet--desktop {
    display: inline-block;
  }
}
</style>
