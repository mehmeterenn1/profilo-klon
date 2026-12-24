<script setup lang="ts">
/**
 * FilterPanel — "Tüm filtreler" çekmecesi (Profilo; DrawerShell `variant="menu"`, sağdan). Genişlik `--drawer-width-filter`
 *   (main.css): <720 21.5rem (375'te 344px), 720–1199 23.5rem (Profilo 768/1024'te 376px), ≥1200 26rem.
 *
 * - Açık/kapalı durumu ui store'dadır (`ui.drawers.filter`); FilterBar açar, Esc / karartma / "×" / alttaki
 *   "Sonuçları göster (N ürün)" kapatır. Gezinmede (başka sayfaya geçince) ui-reset middleware'i kapatır.
 * - Ana görünüm (Profilo): "Filtreler" başlığı + yanında her zaman görünen "Tüm filtreleri kaldır"; her facet için bir
 *   satır düğmesi (16/24 yarı kalın ad, sağda seçili değerlerin özeti ve chevron) → özelliğin alt görünümüne iner;
 *   "Fiyat" bölümü (PriceRangeFilter: En Az / En Fazla + çift tutamaçlı kaydırıcı); "Online stok durumu" ve
 *   "Promosyon" satırları (alt görünümde "Stokta olanlar" / "İndirimli ürünler" onay kutuları).
 * - Alt görünüm: başlıkta × yerine tam genişlikte geri oku (ana görünüme döner, odak geldiği satıra taşınır), başlık
 *   özelliğin adı, altında FilterGroup (arama kutusu + onay kutuları).
 * - Her değişiklik anında URL'ye yazılır (useProductFilters → sayfa 1, replace); sayfa listeyi yeniden çeker ve
 *   `total` güncellenir. "Sonuçları göster (N ürün)" Profilo'daki gibi kaydırılan içeriğin sonundadır (içerik kısaysa
 *   çekmecenin altına itilir) ve yalnız çekmeceyi kapatır. Sonuç sayısı çekmecenin içinden duyurulur (aria-live).
 */
import { computed, nextTick, ref, useId, watch } from 'vue'
import type { FacetKey, PriceRange, PriceRangeValue, ProductFacet } from '~/types'

type PanelView = { kind: 'main' } | { kind: 'facet'; key: FacetKey } | { kind: 'availability' } | { kind: 'promotion' }
type ViewKind = PanelView['kind']

const props = withDefaults(
  defineProps<{
    facets: ProductFacet[]
    priceRange: PriceRange
    total: number
    /** Liste yeniden yüklenirken "Sonuçları göster (N ürün)" yerine bekleme metni gösterilir */
    loading?: boolean
  }>(),
  { loading: false },
)

const baseId = useId()
const priceHeadingId = `${baseId}-price`

const ui = useUiStore()
const { query, setFilter, setPriceRange, setInStock, setOnSale, clearAll } = useProductFilters(() => props.facets)

const open = computed(() => ui.drawers.filter)

// ---- Görünüm (ana liste / özellik alt görünümü) ----
const view = ref<PanelView>({ kind: 'main' })

const activeFacet = computed<ProductFacet | null>(() => {
  const current = view.value
  if (current.kind !== 'facet') return null
  return props.facets.find((facet) => facet.key === current.key) ?? null
})

/** Alt görünümdeki özellik listeden kalktıysa ana görünüm gösterilir */
const viewKind = computed<ViewKind>(() => (view.value.kind === 'facet' && !activeFacet.value ? 'main' : view.value.kind))

const viewTitle = computed(() => {
  switch (viewKind.value) {
    case 'facet':
      return activeFacet.value?.label ?? 'Filtreler'
    case 'availability':
      return 'Online stok durumu'
    case 'promotion':
      return 'Promosyon'
    default:
      return 'Filtreler'
  }
})

const panelRoot = ref<HTMLElement | null>(null)
const backButton = ref<HTMLButtonElement | null>(null)
/** Ana görünüme dönünce odağın taşınacağı satır */
let returnRow: string | null = null

/** Çekmece gövdesi (kaydırılan alan) görünüm değişince başa alınır */
function scrollBodyToTop(): void {
  panelRoot.value?.parentElement?.scrollTo({ top: 0 })
}

async function openView(next: PanelView, row: string): Promise<void> {
  returnRow = row
  view.value = next
  await nextTick()
  scrollBodyToTop()
  backButton.value?.focus({ preventScroll: true })
}

function openFacet(facet: ProductFacet): void {
  void openView({ kind: 'facet', key: facet.key }, facet.key)
}

async function backToMain(): Promise<void> {
  view.value = { kind: 'main' }
  await nextTick()
  const row = returnRow
  returnRow = null
  const target = row ? panelRoot.value?.querySelector<HTMLElement>(`[data-row="${row}"]`) : null
  if (target) target.focus()
  else scrollBodyToTop()
}

// Kapanınca bir sonraki açılış ana görünümle başlar
watch(open, (isOpen) => {
  if (isOpen) return
  view.value = { kind: 'main' }
  returnRow = null
})

// ---- Değerler ----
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

function selectedFor(facet: ProductFacet): string[] {
  return query.value.filters?.[facet.key] ?? []
}

/** Satırın sağındaki özet: seçili seçeneklerin adları (facet sırasıyla) */
function facetSummary(facet: ProductFacet): string {
  const selected = new Set(selectedFor(facet))
  return facet.options
    .filter((option) => selected.has(option.value))
    .map((option) => option.label)
    .join(', ')
}

const safeTotal = computed(() => (Number.isFinite(props.total) ? Math.max(0, Math.floor(props.total)) : 0))

const showLabel = computed(() => {
  if (props.loading) return 'Sonuçlar güncelleniyor…'
  return safeTotal.value === 0 ? 'Uygun ürün yok' : `Sonuçları göster (${safeTotal.value.toLocaleString('tr-TR')} ürün)`
})

/** Çekmece aria-modal olduğundan sonuç sayısı çekmecenin içinden duyurulur */
const statusText = computed(() =>
  props.loading ? 'Sonuçlar güncelleniyor' : `${safeTotal.value.toLocaleString('tr-TR')} ürün bulundu`,
)

// ---- Odak yönetimi ----
const footer = ref<HTMLElement | null>(null)

/**
 * Değişiklikten sonra odaklı öğe kaybolduysa (ör. listeden kalkan seçenek) odak çekmeceden dışarı (body'ye)
 * düşmesin: "Sonuçları göster" düğmesine taşınır.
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

function onClear(): void {
  void run(clearAll())
}

function close(): void {
  ui.closeDrawer('filter')
}
</script>

<template>
  <DrawerShell :open="open" :title="viewTitle" side="right" width="var(--drawer-width-filter)" variant="menu" @close="close">
    <template #header="{ close: requestClose }">
      <div class="filter-panel__head">
        <button
          v-if="viewKind !== 'main'"
          ref="backButton"
          type="button"
          class="filter-panel__back"
          aria-label="Tüm filtrelere geri dön"
          @click="backToMain"
        >
          <BaseIcon name="arrow-left" :size="20" />
        </button>
        <BaseIconButton
          v-else
          icon="close"
          label="Filtreleri kapat"
          size="lg"
          variant="action"
          class="filter-panel__close"
          @click="requestClose"
        />
      </div>
    </template>

    <div ref="panelRoot" class="filter-panel" :class="`filter-panel--${viewKind}`">
      <div class="filter-panel__content">
        <div class="filter-panel__title-row">
          <h2 class="filter-panel__title">{{ viewTitle }}</h2>
          <button v-if="viewKind === 'main'" type="button" class="filter-panel__clear" @click="onClear">
            Tüm filtreleri kaldır
          </button>
        </div>

        <div v-if="viewKind === 'main'" class="filter-panel__main">
          <ul v-if="facets.length > 0" class="filter-panel__rows" aria-label="Özellikler">
            <li v-for="facet in facets" :key="facet.key" class="filter-panel__rows-item">
              <button type="button" class="filter-panel__row" :data-row="facet.key" @click="openFacet(facet)">
                <span class="filter-panel__row-label">{{ facet.label }}</span>
                <span v-if="facetSummary(facet)" class="filter-panel__row-value">{{ facetSummary(facet) }}</span>
                <BaseIcon name="chevron-right" :size="20" class="filter-panel__row-icon" />
              </button>
            </li>
          </ul>

          <section class="filter-panel__price" :aria-labelledby="priceHeadingId">
            <h3 :id="priceHeadingId" class="filter-panel__price-title">Fiyat</h3>
            <PriceRangeFilter
              :min="priceBounds.min"
              :max="priceBounds.max"
              :model-value="priceValue"
              @update:model-value="onPriceChange"
            />
          </section>

          <ul class="filter-panel__rows" aria-label="Stok ve promosyon">
            <li class="filter-panel__rows-item">
              <button
                type="button"
                class="filter-panel__row"
                data-row="availability"
                @click="openView({ kind: 'availability' }, 'availability')"
              >
                <span class="filter-panel__row-label">Online stok durumu</span>
                <span v-if="inStock" class="filter-panel__row-value">Stokta olanlar</span>
                <BaseIcon name="chevron-right" :size="20" class="filter-panel__row-icon" />
              </button>
            </li>
            <li class="filter-panel__rows-item">
              <button
                type="button"
                class="filter-panel__row"
                data-row="promotion"
                @click="openView({ kind: 'promotion' }, 'promotion')"
              >
                <span class="filter-panel__row-label">Promosyon</span>
                <span v-if="onSale" class="filter-panel__row-value">İndirimli ürünler</span>
                <BaseIcon name="chevron-right" :size="20" class="filter-panel__row-icon" />
              </button>
            </li>
          </ul>
        </div>

        <FilterGroup
          v-else-if="activeFacet"
          :facet="activeFacet"
          :selected="selectedFor(activeFacet)"
          @update:selected="onFacetChange(activeFacet, $event)"
        />

        <ul v-else class="filter-panel__checks" :aria-label="viewTitle">
          <li v-if="viewKind === 'availability'" class="filter-panel__checks-item">
            <BaseCheckbox tone="primary" class="filter-panel__check" :model-value="inStock" @update:model-value="onInStockChange">
              <span class="filter-panel__check-label">Stokta olanlar</span>
            </BaseCheckbox>
          </li>
          <li v-else class="filter-panel__checks-item">
            <BaseCheckbox tone="primary" class="filter-panel__check" :model-value="onSale" @update:model-value="onOnSaleChange">
              <span class="filter-panel__check-label">İndirimli ürünler</span>
            </BaseCheckbox>
          </li>
        </ul>
      </div>

      <div ref="footer" class="filter-panel__footer">
        <BaseButton class="filter-panel__show" block @click="close">{{ showLabel }}</BaseButton>
      </div>
      <p class="visually-hidden" role="status" aria-live="polite">{{ statusText }}</p>
    </div>
  </DrawerShell>
</template>

<style scoped>
/*
 * Ölçüler Profilo'dan (çekmece kenarından): ≥1200 başlık 48px içeride, satırlar 32px, fiyat içeriği 56px, alt görünüm
 * 48px, düğme 48px içeride ve alttan 32px; <1200 başlık 32px, satırlar 20px, düğme 32px içeride. DrawerShell gövdesi
 * mobilde 16px, ≥720 24px iç boşluk verir — aşağıdaki değerler o boşluğa eklenen farklardır.
 */
.filter-panel {
  --filter-panel-row-inset: var(--space-1);
  --filter-panel-title-inset: var(--space-4);
  --filter-panel-footer-inset: var(--space-4);

  display: flex;
  flex-direction: column;
  min-height: 100%;
}

/* ---- Başlık şeridi: ana görünümde turuncu ×, alt görünümde tam genişlikte geri oku ---- */
.filter-panel__head {
  display: flex;
  align-items: flex-start;
  justify-content: flex-end;
  width: 100%;
}

.filter-panel__head .filter-panel__close {
  --ib-icon: 1.25rem;

  color: var(--color-primary);
}

/* Profilo geri düğmesi: tam genişlik, 44px, 20px sol ok, hover açık mavi-gri */
.filter-panel__back {
  display: flex;
  flex: 1 1 auto;
  align-items: center;
  min-height: 2.75rem;
  padding: var(--space-3) var(--space-4);
  border-radius: var(--radius-sm);
  color: var(--color-text);
  transition: background-color var(--transition-profilo);
}

@media (hover: hover) {
  .filter-panel__back:hover {
    background: var(--color-surface-alt);
  }
}

.filter-panel__back:active {
  background: var(--color-surface-alt);
}

/* ---- İçerik ---- */
.filter-panel__content {
  display: flex;
  flex-direction: column;
  gap: var(--space-6);
  padding: var(--space-2) var(--filter-panel-row-inset) var(--space-8);
}

.filter-panel__title-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-4);
  padding-inline: calc(var(--filter-panel-title-inset) - var(--filter-panel-row-inset));
}

/* Profilo: <1200 20/28, ≥1200 24/32, yarı kalın */
.filter-panel__title {
  min-width: 0;
  margin: 0;
  font-size: var(--fs-lg);
  font-weight: var(--fw-semibold);
  line-height: 1.75rem;
  overflow-wrap: anywhere;
}

/* "Tüm filtreleri kaldır": 32px, 0 16px iç boşluk + 1px saydam çerçeve (Profilo 134px), 12/16 yarı kalın turuncu */
.filter-panel__clear {
  flex-shrink: 0;
  min-height: 2rem;
  padding: 0 var(--space-4);
  border: 1px solid transparent;
  border-radius: var(--radius-sm);
  color: var(--color-primary-strong);
  font-size: var(--fs-xs);
  font-weight: var(--fw-semibold);
  line-height: 1rem;
  white-space: nowrap;
  transition:
    background-color var(--transition-fast),
    color var(--transition-fast);
}

@media (hover: hover) {
  .filter-panel__clear:hover {
    background: var(--color-primary-soft);
    color: var(--color-primary-dark);
  }
}

/* Ana görünüm (Profilo): özellik satırları, fiyat bölümü ve stok/promosyon satırları tek sütunda 8px aralıkla */
.filter-panel__main,
.filter-panel__rows {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
}

.filter-panel__rows-item {
  display: flex;
}

/* Satır düğmesi (Profilo): beyaz, 4px köşe; <1200 44px (12/16 iç boşluk, 14/20), ≥1200 48px (12/24, 16/24) */
.filter-panel__row {
  display: flex;
  flex: 1 1 auto;
  align-items: center;
  gap: var(--space-3);
  min-width: 0;
  min-height: 2.75rem;
  padding: var(--space-3) var(--space-4);
  border-radius: var(--radius-sm);
  background: var(--color-surface);
  color: var(--color-text);
  font-size: var(--fs-sm);
  font-weight: var(--fw-semibold);
  line-height: 1.25rem;
  text-align: left;
  transition: background-color var(--transition-profilo);
}

@media (hover: hover) {
  .filter-panel__row:hover {
    background: var(--color-surface-alt);
  }
}

.filter-panel__row:active {
  background: var(--color-surface-alt);
}

.filter-panel__row-label {
  flex: 0 1 auto;
  min-width: 0;
}

/* Seçili değerlerin özeti: 14/20 normal, sağa yaslı, taşan kısım "…" */
.filter-panel__row-value {
  flex: 1 1 0;
  min-width: 0;
  overflow: hidden;
  color: color-mix(in srgb, var(--color-text) 80%, transparent);
  font-size: var(--fs-sm);
  font-weight: var(--fw-regular);
  line-height: 1.25rem;
  text-align: right;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.filter-panel__row-icon {
  flex-shrink: 0;
  margin-left: auto;
}

.filter-panel__row-value + .filter-panel__row-icon {
  margin-left: 0;
}

/* Fiyat bölümü: satırlarla aynı iç boşluk (12/16, ≥1200 12/24); başlık 14/20 (≥1200 16/24), alanlar 24px altında */
.filter-panel__price {
  display: flex;
  flex-direction: column;
  gap: var(--space-6);
  padding: var(--space-3) var(--space-4);
}

.filter-panel__price-title {
  margin: 0;
  font-size: var(--fs-sm);
  font-weight: var(--fw-semibold);
  line-height: 1.25rem;
}

/* Stok / promosyon alt görünümü: tek onay kutusu satırı */
.filter-panel__checks {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
  padding-inline: calc(var(--filter-panel-title-inset) - var(--filter-panel-row-inset));
}

.filter-panel__checks-item {
  display: flex;
}

.filter-panel__checks-item .filter-panel__check {
  min-height: 3rem;
  align-items: center;
}

.filter-panel__check-label {
  color: var(--color-text);
  font-size: var(--fs-sm);
  font-weight: var(--fw-semibold);
  line-height: 1.25rem;
}

/* Alt görünümde içerik başlıkla aynı hizada (Profilo: 48px içeride, öğeler arası 32px) */
.filter-panel--facet .filter-panel__content {
  padding-inline: var(--filter-panel-title-inset);
}

.filter-panel--facet .filter-panel__title-row {
  padding-inline: 0;
}

/* ---- "Sonuçları göster": içeriğin sonunda, kısa içerikte çekmecenin altına itilir ---- */
.filter-panel__footer {
  display: flex;
  margin-top: auto;
  padding: 0 var(--filter-panel-footer-inset) var(--filter-panel-footer-inset);
}

/* Profilo: mobilde BaseButton M (48px, 14/20) */
.filter-panel__footer .filter-panel__show {
  flex: 1 1 auto;
}

/*
 * 720–1199 (Profilo 768/1024 ölçümü): çekmece 376px olsa da başlık, satırlar ve düğme mobil ölçülerdedir (20/28 başlık,
 * 44px 14/20 satırlar, 312×48 M düğme). DrawerShell gövdesi burada 24px iç boşluk verdiğinden içerik 4px dışa alınır:
 * satırlar kenardan 20px, başlık ve düğme 32px içeride; başlık satırı çekmecenin 88px altında (gövde üst boşluğu 16px).
 */
@media (min-width: 720px) {
  .filter-panel {
    --filter-panel-row-inset: 0px;
    --filter-panel-title-inset: var(--space-3);
    --filter-panel-footer-inset: var(--space-3);

    margin-inline: calc(var(--space-1) * -1);
  }

  .filter-panel__content {
    padding-top: 0;
  }

  /* Düğmenin altında 32px (gövde 24 + 8) */
  .filter-panel__footer {
    padding-bottom: var(--space-2);
  }
}

@media (min-width: 1200px) {
  .filter-panel {
    --filter-panel-row-inset: var(--space-2);
    --filter-panel-title-inset: var(--space-6);
    --filter-panel-footer-inset: var(--space-6);

    margin-inline: 0;
  }

  .filter-panel__content {
    padding-top: var(--space-2);
  }

  .filter-panel__title {
    font-size: var(--fs-xl);
    line-height: 2rem;
  }

  .filter-panel__row {
    min-height: 3rem;
    padding: var(--space-3) var(--space-6);
    font-size: var(--fs-md);
    line-height: 1.5rem;
  }

  .filter-panel__price {
    padding: var(--space-3) var(--space-6);
  }

  .filter-panel__price-title {
    font-size: var(--fs-md);
    line-height: 1.5rem;
  }

  .filter-panel--facet .filter-panel__content {
    gap: var(--space-8);
  }

  /* Profilo ≥1200: 320×64 L düğme (16/24 etiket, 32px yan boşluk), alttan 32px. Mobil ve tablette M olduğundan
     (BaseButton `responsive` mobilde S'dir) L ölçüsü burada yerel olarak verilir */
  .filter-panel__footer .filter-panel__show {
    --btn-height: 4rem;
    --btn-padding-x: var(--space-8);

    font-size: var(--fs-md);
    line-height: 1.5rem;
  }
}
</style>
