<script setup lang="ts">
/**
 * FilterPanel — "Tüm filtreler" / mobil "Filtrele" çekmecesi (DrawerShell, sağdan; mobilde tam genişlik).
 *
 * - Açık/kapalı durumu ui store'dadır (`ui.drawers.filter`); FilterBar açar, Esc / karartma / "×" / alttaki
 *   "N ürünü göster" kapatır. Gezinmede (başka sayfaya geçince) ui-reset middleware'i kapatır.
 * - İçerik: seçili filtre çipleri, tüm facet'ler (FilterGroup akordeonları; ilk üçü ve seçimi olanlar açık),
 *   fiyat aralığı (PriceRangeFilter — "Uygula" ile), "Stokta olanlar" / "İndirimli ürünler" anahtarları.
 * - Her değişiklik anında URL'ye yazılır (useProductFilters → sayfa 1, replace); sayfa listeyi yeniden çeker ve
 *   `total` güncellenir. "Temizle" tüm filtreleri kaldırır (sıralama korunur).
 */
import { computed, nextTick, ref, useId } from 'vue'
import type { ActiveFilterChip, PriceRange, PriceRangeValue, ProductFacet } from '~/types'

/** Çekmece açıldığında baştan açık gelen facet grubu sayısı */
const INITIALLY_OPEN_GROUPS = 3

const props = withDefaults(
  defineProps<{
    facets: ProductFacet[]
    priceRange: PriceRange
    total: number
    /** Liste yeniden yüklenirken "N ürünü göster" yerine bekleme metni gösterilir */
    loading?: boolean
  }>(),
  { loading: false },
)

const baseId = useId()
const priceHeadingId = `${baseId}-price`
const availabilityHeadingId = `${baseId}-availability`

const ui = useUiStore()
const {
  query,
  activeFilters,
  hasActiveFilters,
  setFilter,
  setPriceRange,
  setInStock,
  setOnSale,
  removeFilter,
  clearAll,
} = useProductFilters(() => props.facets)

const open = computed(() => ui.drawers.filter)

const priceValue = computed<PriceRangeValue>(() => {
  const value: PriceRangeValue = {}
  if (query.value.minPrice !== undefined) value.min = query.value.minPrice
  if (query.value.maxPrice !== undefined) value.max = query.value.maxPrice
  return value
})

/** Bağlamda ürün yoksa API { min: 0, max: 0 } döndürür; alanlar yine de kullanılabilir kalsın */
const priceBounds = computed<PriceRange>(() => ({
  min: Number.isFinite(props.priceRange.min) ? Math.max(0, Math.floor(props.priceRange.min)) : 0,
  max: Number.isFinite(props.priceRange.max) ? Math.max(0, Math.ceil(props.priceRange.max)) : 0,
}))

const inStock = computed(() => query.value.inStock === true)
const onSale = computed(() => query.value.onSale === true)

const safeTotal = computed(() => (Number.isFinite(props.total) ? Math.max(0, Math.floor(props.total)) : 0))

const showLabel = computed(() => {
  if (props.loading) return 'Sonuçlar güncelleniyor…'
  return safeTotal.value === 0 ? 'Uygun ürün yok' : `${safeTotal.value.toLocaleString('tr-TR')} ürünü göster`
})

/** Çekmece aria-modal olduğundan sonuç sayısı çekmecenin içinden duyurulur */
const statusText = computed(() =>
  props.loading ? 'Sonuçlar güncelleniyor' : `${safeTotal.value.toLocaleString('tr-TR')} ürün bulundu`,
)

function selectedFor(facet: ProductFacet): string[] {
  return query.value.filters?.[facet.key] ?? []
}

function isInitiallyOpen(facet: ProductFacet, index: number): boolean {
  return index < INITIALLY_OPEN_GROUPS || selectedFor(facet).length > 0
}

// ---- Odak yönetimi ----
const footer = ref<HTMLElement | null>(null)

/**
 * Değişiklikten sonra odaklı öğe kaybolduysa (kaldırılan çip, devre dışı kalan "Temizle", fiyat "Temizle" bağlantısı)
 * odak çekmeceden dışarı (body'ye) düşmesin: "N ürünü göster" düğmesine taşınır.
 */
async function keepFocus(): Promise<void> {
  await nextTick()
  const active = document.activeElement
  if (active instanceof HTMLElement && active !== document.body && active.isConnected && !active.matches(':disabled')) return
  footer.value?.querySelector<HTMLElement>('.filter-panel__show')?.focus({ preventScroll: true })
}

async function run(change: Promise<void>): Promise<void> {
  await change
  await keepFocus()
}

function onFacetChange(facet: ProductFacet, values: string[]): void {
  void run(setFilter(facet.key, values))
}

function onPriceChange(value: PriceRangeValue): void {
  void run(setPriceRange(value.min, value.max))
}

function onInStockChange(value: boolean): void {
  void run(setInStock(value))
}

function onOnSaleChange(value: boolean): void {
  void run(setOnSale(value))
}

function onRemoveChip(chip: ActiveFilterChip): void {
  void run(removeFilter(chip))
}

function onClear(): void {
  void run(clearAll())
}

function close(): void {
  ui.closeDrawer('filter')
}
</script>

<template>
  <DrawerShell :open="open" title="Filtreler" side="right" width="27rem" @close="close">
    <div class="filter-panel">
      <div v-if="hasActiveFilters" class="filter-panel__active">
        <h3 class="filter-panel__subheading">Seçili filtreler</h3>
        <FilterChips :chips="activeFilters" @remove="onRemoveChip" @clear-all="onClear" />
      </div>

      <div v-if="facets.length > 0" class="filter-panel__groups">
        <FilterGroup
          v-for="(facet, index) in facets"
          :key="facet.key"
          :facet="facet"
          :selected="selectedFor(facet)"
          :initially-open="isInitiallyOpen(facet, index)"
          @update:selected="onFacetChange(facet, $event)"
        />
      </div>

      <section class="filter-panel__section" :aria-labelledby="priceHeadingId">
        <h3 :id="priceHeadingId" class="filter-panel__subheading">Fiyat aralığı</h3>
        <PriceRangeFilter
          :min="priceBounds.min"
          :max="priceBounds.max"
          :model-value="priceValue"
          @update:model-value="onPriceChange"
        />
      </section>

      <section class="filter-panel__section" :aria-labelledby="availabilityHeadingId">
        <h3 :id="availabilityHeadingId" class="filter-panel__subheading">Stok ve indirim</h3>
        <div class="filter-panel__switches">
          <BaseSwitch
            class="filter-panel__switch"
            label="Stokta olanlar"
            :model-value="inStock"
            @update:model-value="onInStockChange"
          />
          <BaseSwitch
            class="filter-panel__switch"
            label="İndirimli ürünler"
            :model-value="onSale"
            @update:model-value="onOnSaleChange"
          />
        </div>
      </section>
    </div>

    <template #footer>
      <div ref="footer" class="filter-panel__footer">
        <BaseButton variant="outline" class="filter-panel__clear" :disabled="!hasActiveFilters" @click="onClear">
          Temizle
        </BaseButton>
        <BaseButton class="filter-panel__show" @click="close">{{ showLabel }}</BaseButton>
      </div>
      <p class="visually-hidden" role="status" aria-live="polite">{{ statusText }}</p>
    </template>
  </DrawerShell>
</template>

<style scoped>
.filter-panel {
  display: flex;
  flex-direction: column;
  gap: var(--space-6);
}

.filter-panel__subheading {
  margin-bottom: var(--space-3);
  font-size: var(--fs-md);
  font-weight: var(--fw-semibold);
}

.filter-panel__active {
  padding-bottom: var(--space-4);
  border-bottom: 1px solid var(--color-border);
}

.filter-panel__groups {
  margin-top: calc(var(--space-3) * -1);
}

.filter-panel__section {
  padding-bottom: var(--space-6);
  border-bottom: 1px solid var(--color-border);
}

.filter-panel__section:last-child {
  padding-bottom: 0;
  border-bottom: 0;
}

.filter-panel__switches {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
}

.filter-panel__switch {
  min-height: 2.75rem;
}

.filter-panel__footer {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 2fr);
  gap: var(--space-3);
}
</style>
