<script setup lang="ts">
/**
 * FilterBar — listeleme sayfalarının yatay filtre çubuğu + aktif filtre çipleri.
 *
 * - Sıralama | kategoriye özgü ilk facet'ler için açılır filtre menüleri (FilterDropdown, en fazla `maxInline`;
 *   yalnız ≥720) | "Tüm filtreler" (huni ikonu → ui.openDrawer('filter') → FilterPanel). Profilo gibi çubukta ürün
 *   sayısı ve seçim rozeti yoktur (toplam başlıkta: "Toplam N Ürün"); `total` geriye dönük uyum için kabul edilir.
 *   Kaç açılır menünün sığdığı tek satıra göre ölçülür (ResizeObserver; sığmayanlar yalnız çekmecede kalır).
 *   Denetimler arası boşluk ve satırın sonunda bırakılan pay 720–1199'da 16px, ≥1200'de 24px'tir (Profilo); sığan
 *   menü sayısı etiketlerin uzunluğuna bağlıdır (çamaşır makinesinde 1024'te iki, 1440'ta dört).
 *   SSR/ilk çizim için güvenli varsayılan: tablet 1, masaüstü 3, ≥1600 5 menü. Mobil: "Sıralama" + "Tüm filtreler".
 * - Durum URL'dedir: useProductFilters(facets) — seçim/sıralama değişince sayfa 1'e döner (navigateTo replace).
 *   Tarayıcı geri/ileri tuşları ve yenileme aynı filtreleri geri getirir.
 * - Yapışma (Profilo): çubuğun akıştaki yeri (yuva), kompakt header'ın 16px üstüne gelince çubuk ekranın üstüne
 *   SABİTLENİR (`position: fixed; top: 0`; tam genişlikte beyaz şerit, 16px dikey iç boşluk + 1px alt çizgi → masaüstü
 *   81px, mobil 65px; altında yumuşak gölge; içerik sayfa kabıyla hizalı) ve `ui.hideHeader('filter-bar')` ile
 *   kompakt header yukarı kayar. Yuva yüksekliğini korur (içerik kaymaz). Liste bölümünün (FilterBar'ı içeren öğe)
 *   altı, çubuğun iki katı yükseklikten yukarı çıkınca çubuk yerine döner ve header geri gelir; bileşen kalkarken de
 *   (`onBeforeUnmount`) header serbest bırakılır.
 * - Filtre/sıralama değişince, çubuk sabitken liste başı çubuğun altına getirilir ("Daha fazla görüntüle" ile
 *   sayfa sayısının artması kaydırma yapmaz).
 * - Çipler (FilterChips) yuvanın 24px altında normal akışta durur.
 */
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import type { ActiveFilterChip, ProductFacet, ProductSort } from '~/types'

/** Ölçüm yapılana kadar (SSR ve ilk çizim) gösterilen açılır filtre sayısı: tablet / masaüstü / ≥1600 */
const BASE_TABLET_FACETS = 1
const BASE_DESKTOP_FACETS = 3
const BASE_WIDE_FACETS = 5
/** ui store'daki header gizleme anahtarı */
const HEADER_KEY = 'filter-bar'

const props = withDefaults(
  defineProps<{
    facets: ProductFacet[]
    /** Toplam ürün sayısı (çubukta gösterilmez; Profilo'da toplam başlıktadır) */
    total: number
    /** Liste yenilenirken denetim grubu `aria-busy` olur */
    loading?: boolean
    /** Masaüstünde açılır menü olarak gösterilecek en fazla facet sayısı (Profilo 2560'ta 5 menü) */
    maxInline?: number
  }>(),
  { loading: false, maxInline: 5 },
)

const ui = useUiStore()
const { query, activeFilters, hasActiveFilters, setFilter, setSort, removeFilter, clearAll } = useProductFilters(
  () => props.facets,
)

const sort = computed<ProductSort>(() => query.value.sort ?? 'recommended')
const inlineFacets = computed(() => props.facets.slice(0, Math.max(0, Math.floor(props.maxInline))))
const activeCount = computed(() => activeFilters.value.length)
const panelOpen = computed(() => ui.drawers.filter)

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
    'filter-bar__facet--wide': index < BASE_WIDE_FACETS,
  }
}

/** "Tüm filtreler" düğmesi ikinci satıra düştü mü? */
function rowWraps(): boolean {
  const first = controls.value?.firstElementChild
  const element = allButton.value
  if (!(first instanceof HTMLElement) || !element || element.offsetParent === null) return false
  return element.getBoundingClientRect().top >= first.getBoundingClientRect().bottom - 1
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

// ---- Yapışma (sabitlenme) ----
const root = ref<HTMLElement | null>(null)
const slotEl = ref<HTMLElement | null>(null)
const stuck = ref(false)
/** Yuvanın üstü bu değerin (kompakt header − 16px; CSS `scroll-margin-top`) üstüne çıkınca çubuk sabitlenir */
let stickAt = 0
/** Sabit çubuğun dikey iç boşluğu (CSS `scroll-padding-top` → 16px) */
let stuckPadding = 0
let frame = 0

function readMetrics(): void {
  const element = slotEl.value
  if (!element) return
  const style = window.getComputedStyle(element)
  stickAt = Number.parseFloat(style.scrollMarginTop) || 0
  stuckPadding = Number.parseFloat(style.scrollPaddingTop) || 0
}

function updateStuck(): void {
  frame = 0
  const element = slotEl.value
  if (!element) return
  const top = element.getBoundingClientRect().top
  // Liste bölümü bitmek üzereyse (altı, sabit çubuğun iki katı yükseklikten yukarıda) çubuk yerine döner
  const container = root.value?.parentElement
  const barHeight = element.offsetHeight + 2 * stuckPadding + 1
  const listEnded = container ? container.getBoundingClientRect().bottom < 2 * barHeight : false
  const next = top < stickAt && !listEnded
  if (next !== stuck.value) stuck.value = next
}

function scheduleUpdate(): void {
  if (frame === 0) frame = window.requestAnimationFrame(updateStuck)
}

function onResize(): void {
  readMetrics()
  scheduleUpdate()
}

watch(stuck, (value) => {
  if (value) ui.hideHeader(HEADER_KEY)
  else ui.showHeader(HEADER_KEY)
})

// ---- Filtre/sıralama değişince liste başına dönüş ----
let revealOnPanelClose = false

/**
 * Çubuk sabitken (kullanıcı listenin içindeyken) filtre/sıralama değişirse, yuva sabit çubuğun hizasına getirilir:
 * çubuk sabit kalır ve yeni listenin başı hemen altında görünür. Çubuk akıştaysa kaydırılmaz.
 */
function revealListStart(): void {
  if (!import.meta.client || !stuck.value) return
  const element = slotEl.value
  if (!element) return
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const top = window.scrollY + element.getBoundingClientRect().top - stuckPadding
  window.scrollTo({ top: Math.max(0, top), behavior: reduceMotion ? 'auto' : 'smooth' })
}

/** Sayfa sayısı (`page`, "Daha fazla görüntüle") liste durumundan sayılmaz: yükleme kaydırma yapmaz */
const listState = computed(() => {
  const { page: _page, ...rest } = query.value
  return JSON.stringify(rest)
})

/** Menü etiketleri (düğme genişlikleri) değişince yeniden ölç */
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

  readMetrics()
  updateStuck()
  window.addEventListener('scroll', scheduleUpdate, { passive: true })
  window.addEventListener('resize', onResize, { passive: true })
})

onBeforeUnmount(() => {
  resizeObserver?.disconnect()
  resizeObserver = null
  window.removeEventListener('scroll', scheduleUpdate)
  window.removeEventListener('resize', onResize)
  if (frame !== 0) window.cancelAnimationFrame(frame)
  frame = 0
  ui.showHeader(HEADER_KEY)
})
</script>

<template>
  <div ref="root" class="filter-bar">
    <div ref="slotEl" class="filter-bar__slot">
      <div class="filter-bar__bar" :class="{ 'filter-bar__bar--stuck': stuck }" data-testid="filter-bar">
        <div class="filter-bar__inner" :class="{ 'container-wide': stuck }">
          <div
            ref="controls"
            class="filter-bar__controls"
            role="group"
            aria-label="Sıralama ve filtreler"
            :aria-busy="loading ? 'true' : undefined"
          >
            <SortDropdown class="filter-bar__sort" :model-value="sort" @update:model-value="onSortChange" />

            <span class="filter-bar__divider" aria-hidden="true" />

            <FilterDropdown
              v-for="(facet, index) in inlineFacets"
              :key="facet.key"
              class="filter-bar__facet"
              :class="facetClass(index)"
              :facet="facet"
              :selected="selectedFor(facet)"
              @update:selected="onFacetChange(facet, $event)"
            />

            <button
              ref="allButton"
              type="button"
              class="filter-bar__all"
              aria-haspopup="dialog"
              :aria-expanded="panelOpen ? 'true' : 'false'"
              @click="openPanel"
            >
              <span class="filter-bar__all-label">Tüm filtreler</span>
              <span v-if="activeCount > 0" class="visually-hidden">, {{ activeCount }} filtre seçili</span>
              <BaseIcon name="filter" size="var(--filter-bar-icon)" class="filter-bar__all-icon" />
            </button>
          </div>
        </div>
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
.filter-bar {
  /* Huni ikonu (BaseIcon `size` değişkeni okur): mobil 16px, ≥720 24px (Profilo) */
  --filter-bar-icon: 1rem;

  min-width: 0;
}

/*
 * Akıştaki yuva: çubuk sabitlenince de yerini korur (mobil 32px, ≥720 48px düğme yüksekliği).
 * scroll-margin-top → sabitlenme eşiği (kompakt header − 16px), scroll-padding-top → sabit çubuğun iç boşluğu;
 * ikisi de betik tarafından okunur (rem/kırılım değişse de tek kaynak CSS'tir).
 */
.filter-bar__slot {
  min-height: 2rem;
  scroll-margin-top: calc(var(--header-height-compact) - var(--space-4));
  scroll-padding-top: var(--space-4);
}

/* Sabit çubuk (Profilo): tam genişlikte beyaz şerit, 16px dikey iç boşluk, 1px beyaz alt çizgi, yumuşak gölge */
.filter-bar__bar--stuck {
  position: fixed;
  top: 0;
  right: 0;
  left: 0;
  z-index: var(--z-sticky);
  padding-block: var(--space-4);
  border-bottom: 1px solid var(--color-surface);
  background: var(--color-surface);
  box-shadow: 0 0.125rem 0.5rem color-mix(in srgb, var(--color-text) 12%, transparent);
}

/* Kâğıtta sabit çubuk listenin üstüne basılmasın: akıştaki yuvasına döner */
@media print {
  .filter-bar__bar--stuck {
    position: static;
  }
}

.filter-bar__controls {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-3) var(--space-4);
  min-width: 0;
}

/* Profilo: "Sıralama"dan sonra 16px'lik ince, yuvarlak uçlu açık mavi çizgi */
.filter-bar__divider {
  display: block;
  align-self: center;
  width: 1px;
  height: 1rem;
  border-radius: var(--radius-pill);
  background: var(--color-border-soft);
}

/* Mobilde açılır filtreler gizli: tümü "Tüm filtreler" çekmecesinde.
   Özgüllük (.filter-bar__controls öneki) FilterDropdown kökünün `display: inline-block` kuralından bağımsızdır:
   stil dosyalarının yüklenme sırası değişse de SSR varsayılanı korunur (düzen kayması yok). */
.filter-bar__controls .filter-bar__facet {
  display: none;
}

/* ---- "Tüm filtreler" — Profilo: beyaz, kenarlıksız; huni ikonu sağda. Mobil 101×32 (10/12 etiket, 6px aralık) ---- */
.filter-bar__all {
  position: relative;
  display: inline-flex;
  flex-shrink: 0;
  align-items: center;
  gap: 0.375rem;
  min-height: 2rem;
  padding: 0 var(--space-3);
  border: 1px solid transparent;
  border-radius: var(--radius-sm);
  background: var(--color-surface);
  color: var(--color-text);
  font-size: 0.625rem;
  font-weight: var(--fw-semibold);
  line-height: 0.75rem;
  white-space: nowrap;
  transition: border-color var(--transition-fast);
}

/* Mobilde 32px düğme, 44px dokunma alanı */
.filter-bar__all::after {
  position: absolute;
  inset: -0.375rem 0;
  content: '';
}

.filter-bar__all-icon {
  color: currentColor;
}

@media (hover: hover) {
  .filter-bar__all:hover {
    border-color: var(--color-border-blue);
  }
}

/* ---- Aktif filtre çipleri: yuvanın 24px altında ---- */
.filter-bar__chips {
  margin-top: var(--space-6);
}

@media (min-width: 720px) {
  .filter-bar {
    --filter-bar-icon: 1.5rem;
  }

  .filter-bar__slot {
    min-height: 3rem;
  }

  .filter-bar__controls {
    gap: var(--space-4);
    padding-inline-end: var(--space-4);
  }

  /* Sabit çubuk tablette kenara 8px yaklaşır → bir menü daha sığabilir */
  .filter-bar__bar--stuck .filter-bar__inner {
    padding-inline: var(--space-2);
  }

  /* Ölçüm öncesi tablet varsayılanı ya da ölçülen sığan menüler */
  .filter-bar__controls .filter-bar__facet--tablet,
  .filter-bar__controls .filter-bar__facet--fit {
    display: inline-block;
  }

  /* Profilo ≥720: 153×48, 20px iç boşluk, etiket ile 24px huni arası 12px */
  .filter-bar__all {
    gap: var(--space-3);
    min-height: 3rem;
    padding: 0 var(--space-5);
    font-size: var(--fs-sm);
    line-height: 1.25rem;
  }

  .filter-bar__all::after {
    content: none;
  }
}

@media (min-width: 1200px) {
  .filter-bar__controls {
    column-gap: var(--space-6);
    padding-inline-end: var(--space-6);
  }

  .filter-bar__bar--stuck .filter-bar__inner {
    padding-inline: var(--container-wide-pad);
  }

  .filter-bar__controls .filter-bar__facet--desktop {
    display: inline-block;
  }
}

/* ≥1600 içerik 1304px: ölçüm öncesi de Profilo gibi 5 menüye yer var */
@media (min-width: 1600px) {
  .filter-bar__controls .filter-bar__facet--wide {
    display: inline-block;
  }
}
</style>
