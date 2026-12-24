<script setup lang="ts">
/**
 * CompareTable — ürün karşılaştırma tablosu (/compare).
 *
 * - Her ürün bir sütun: görsel, kod, ad (→ ürün detayı), fiyat, "Sepete Ekle", "Kaldır" (compare store).
 * - Satırlar: Genel bakış (puan, enerji sınıfı, stok, garanti, teslimat) + ürünlerin `specGroups` özelliklerinin birleşimi
 *   (utils/product-detail → buildCompareSections: aynı grup + etiket aynı satırda hizalanır, üründe yoksa "—").
 * - "Yalnız farkları göster" (BaseSwitch): yalnız ürünler arasında değeri farklı olan satırlar kalır.
 * - Tablo yatay kaydırılabilir kapta; ilk sütun (özellik adları) yapışkandır. Grup başlıkları da sola yapışık kalır.
 */
import type { Product } from '~/types'
import { getMaxCartQuantity } from '~/utils/cart'
import { buildCompareSections, compareValuesDiffer, toProductSummary } from '~/utils/product-detail'

const props = defineProps<{
  products: Product[]
}>()

type OverviewKind = 'rating' | 'energy' | 'stock' | 'text'

interface OverviewRow {
  key: string
  label: string
  kind: OverviewKind
  values: string[]
  isDifferent: boolean
}

const compare = useCompareStore()
const { add } = useCart()
const toast = useToast()
const uid = useId()

const onlyDifferences = ref(false)

const STOCK_LABELS: Record<Product['stockStatus'], string> = {
  in_stock: 'Stokta',
  low_stock: 'Sınırlı stok',
  out_of_stock: 'Stokta yok',
}

function ratingText(product: Product): string {
  return product.reviewCount > 0 ? `${product.rating.toFixed(1)} (${product.reviewCount})` : 'Değerlendirme yok'
}

const overviewRows = computed<OverviewRow[]>(() => {
  const rows: Omit<OverviewRow, 'isDifferent'>[] = [
    { key: 'rating', label: 'Puan', kind: 'rating', values: props.products.map(ratingText) },
    {
      key: 'energy',
      label: 'Enerji sınıfı',
      kind: 'energy',
      values: props.products.map((product) => product.energyClass ?? '—'),
    },
    {
      key: 'stock',
      label: 'Stok durumu',
      kind: 'stock',
      values: props.products.map((product) => STOCK_LABELS[product.stockStatus]),
    },
    { key: 'warranty', label: 'Garanti', kind: 'text', values: props.products.map((product) => product.warranty) },
    {
      key: 'delivery',
      label: 'Teslimat süresi',
      kind: 'text',
      values: props.products.map((product) => product.deliveryDays),
    },
  ]
  return rows.map((row) => ({ ...row, isDifferent: compareValuesDiffer(row.values) }))
})

const sections = computed(() => buildCompareSections(props.products))
const canCompare = computed(() => props.products.length > 1)
const diffMode = computed(() => onlyDifferences.value && canCompare.value)

const visibleOverview = computed(() =>
  diffMode.value ? overviewRows.value.filter((row) => row.isDifferent) : overviewRows.value,
)
const visibleSections = computed(() =>
  sections.value
    .map((section) => ({
      ...section,
      rows: diffMode.value ? section.rows.filter((row) => row.isDifferent) : section.rows,
    }))
    .filter((section) => section.rows.length > 0),
)
const differenceCount = computed(
  () =>
    overviewRows.value.filter((row) => row.isDifferent).length +
    sections.value.reduce((sum, section) => sum + section.rows.filter((row) => row.isDifferent).length, 0),
)
const columnCount = computed(() => props.products.length + 1)

function productPath(product: Product): string {
  return `/product/${encodeURIComponent(product.id)}`
}

function canBuy(product: Product): boolean {
  return getMaxCartQuantity(product) > 0
}

function addToCart(product: Product): void {
  add(toProductSummary(product), 1)
}

const root = ref<HTMLElement | null>(null)

/** Kaldırılan sütunun düğmesi DOM'dan çıkınca odak komşu sütunun "Kaldır" düğmesine (yoksa özete) taşınır */
async function removeProduct(product: Product): Promise<void> {
  const index = props.products.findIndex((item) => item.id === product.id)
  compare.remove(product.id)
  toast.info(`${product.id} karşılaştırma listesinden çıkarıldı.`)
  await nextTick()
  const buttons = root.value?.querySelectorAll<HTMLElement>('[data-compare-remove]')
  if (buttons && buttons.length) {
    buttons[Math.min(Math.max(index, 0), buttons.length - 1)]?.focus()
  } else {
    root.value?.querySelector<HTMLElement>('.compare-table__summary')?.focus()
  }
}
</script>

<template>
  <div ref="root" class="compare-table" :style="{ '--compare-count': products.length }">
    <div class="compare-table__toolbar">
      <p class="compare-table__summary" tabindex="-1">
        <strong>{{ products.length }}</strong> ürün karşılaştırılıyor
        <template v-if="canCompare">· {{ differenceCount }} farklı özellik</template>
      </p>
      <BaseSwitch
        :id="`${uid}-diff`"
        v-model="onlyDifferences"
        label="Yalnız farkları göster"
        :disabled="!canCompare"
      />
    </div>

    <div
      class="compare-table__scroller"
      tabindex="0"
      role="region"
      :aria-label="`Karşılaştırma tablosu, ${products.length} ürün — yatay kaydırılabilir`"
    >
      <table class="compare-table__table">
        <caption class="visually-hidden">
          Ürün karşılaştırma tablosu: {{ products.map((product) => product.id).join(', ') }}
        </caption>
        <colgroup>
          <col class="compare-table__col-label" />
          <col v-for="product in products" :key="product.id" class="compare-table__col-product" />
        </colgroup>

        <thead>
          <tr>
            <th scope="col" class="compare-table__sticky compare-table__corner">
              <span class="compare-table__corner-text">Ürünler</span>
            </th>
            <th v-for="product in products" :key="product.id" scope="col" class="compare-table__product">
              <div class="compare-table__product-card">
                <NuxtLink :to="productPath(product)" class="compare-table__media" tabindex="-1" aria-hidden="true">
                  <BaseImage :src="product.image" alt="" ratio="1/1" fit="contain" />
                </NuxtLink>
                <span class="compare-table__code">{{ product.id }}</span>
                <NuxtLink :to="productPath(product)" class="compare-table__name">{{ product.name }}</NuxtLink>
                <ProductPrice
                  class="compare-table__price"
                  :price="product.price"
                  :old-price="product.oldPrice"
                  :discount-rate="product.discountRate"
                  size="sm"
                />
                <div class="compare-table__actions">
                  <BaseButton
                    class="compare-table__cart"
                    size="sm"
                    block
                    icon-left="cart"
                    :disabled="!canBuy(product)"
                    @click="addToCart(product)"
                  >
                    {{ canBuy(product) ? 'Sepete Ekle' : 'Stokta yok' }}
                  </BaseButton>
                  <BaseButton
                    variant="ghost"
                    size="sm"
                    block
                    icon-left="trash"
                    data-compare-remove
                    :aria-label="`${product.id} ürününü karşılaştırmadan kaldır`"
                    @click="removeProduct(product)"
                  >
                    Kaldır
                  </BaseButton>
                </div>
              </div>
            </th>
          </tr>
        </thead>

        <tbody>
          <tr v-if="visibleOverview.length" class="compare-table__group">
            <th scope="colgroup" :colspan="columnCount">
              <span class="compare-table__group-title">Genel bakış</span>
            </th>
          </tr>
          <tr
            v-for="row in visibleOverview"
            :key="row.key"
            class="compare-table__row"
            :class="{ 'compare-table__row--different': canCompare && row.isDifferent }"
          >
            <th scope="row" class="compare-table__sticky compare-table__label">{{ row.label }}</th>
            <td v-for="(product, index) in products" :key="product.id" class="compare-table__cell">
              <span v-if="row.kind === 'rating'" class="compare-table__rating">
                <BaseRating :value="product.reviewCount > 0 ? product.rating : 0" size="sm" />
                <span>{{ row.values[index] }}</span>
              </span>
              <template v-else-if="row.kind === 'energy'">
                <BaseEnergyLabel v-if="product.energyClass" :energy-class="product.energyClass" size="sm" />
                <span v-else class="compare-table__empty">—</span>
              </template>
              <BaseStockStatus
                v-else-if="row.kind === 'stock'"
                :status="product.stockStatus"
                :quantity="product.stockStatus === 'low_stock' ? product.stock : undefined"
              />
              <template v-else>{{ row.values[index] }}</template>
            </td>
          </tr>

          <template v-for="section in visibleSections" :key="section.title">
            <tr class="compare-table__group">
              <th scope="colgroup" :colspan="columnCount">
                <span class="compare-table__group-title">{{ section.title }}</span>
              </th>
            </tr>
            <tr
              v-for="row in section.rows"
              :key="row.key"
              class="compare-table__row"
              :class="{ 'compare-table__row--different': canCompare && row.isDifferent }"
            >
              <th scope="row" class="compare-table__sticky compare-table__label">{{ row.label }}</th>
              <td v-for="(value, index) in row.values" :key="index" class="compare-table__cell">
                <span :class="{ 'compare-table__empty': value === '—' }">{{ value }}</span>
              </td>
            </tr>
          </template>

          <tr v-if="diffMode && !visibleOverview.length && !visibleSections.length">
            <td :colspan="columnCount" class="compare-table__no-diff">Seçili ürünler arasında fark bulunmuyor.</td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>

<style scoped>
.compare-table {
  --compare-label-width: 8.5rem;
  --compare-column-width: 11.5rem;

  display: flex;
  flex-direction: column;
  gap: var(--space-4);
  min-width: 0;
}

.compare-table__toolbar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-3) var(--space-6);
}

.compare-table__summary {
  color: var(--color-text-secondary);
  font-size: var(--fs-sm);
}

.compare-table__summary strong {
  color: var(--color-text);
  font-weight: var(--fw-semibold);
}

/* Ürün kartıyla aynı çerçeve: açık mavi yarı saydam çizgi, 8px köşe */
/*
 * position: relative → içerideki mutlak konumlu öğeler (ör. rozetlerin .visually-hidden metni) kaydırıcının içinde
 * kırpılır; aksi halde 375px'te sayfayı ~630px'e taşırıyor ve mobil düzen görünümünü genişletiyordu.
 */
.compare-table__scroller {
  position: relative;
  overflow-x: auto;
  border: 1px solid var(--color-border-soft);
  border-radius: var(--radius-md);
  background: var(--color-surface);
  overscroll-behavior-x: contain;
}

.compare-table__scroller:focus-visible {
  box-shadow: var(--focus-ring);
}

.compare-table__table {
  width: 100%;
  min-width: calc(var(--compare-label-width) + var(--compare-count) * var(--compare-column-width));
  border-collapse: separate;
  border-spacing: 0;
  table-layout: fixed;
  font-size: var(--fs-sm);
}

.compare-table__col-label {
  width: var(--compare-label-width);
}

.compare-table__table th,
.compare-table__table td {
  padding: var(--space-3) var(--space-3);
  border-bottom: 1px solid var(--color-border);
  text-align: left;
  vertical-align: top;
}

.compare-table__table td + td,
.compare-table__product + .compare-table__product {
  border-left: 1px solid var(--color-border);
}

/* Yapışkan ilk sütun */
.compare-table__sticky {
  position: sticky;
  left: 0;
  z-index: 1;
  background: var(--color-surface);
  box-shadow: inset -1px 0 0 var(--color-border);
}

.compare-table__corner {
  vertical-align: bottom !important;
}

.compare-table__corner-text {
  color: var(--color-text-secondary);
  font-size: var(--fs-xs);
  font-weight: var(--fw-semibold);
  text-transform: uppercase;
  letter-spacing: 0.04em;
}

.compare-table__product {
  font-weight: var(--fw-regular);
}

.compare-table__product-card {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
  height: 100%;
}

.compare-table__media {
  display: block;
  padding: var(--space-2);
}

/* Kod ve ad ürün kartıyla aynı: kod 12/16 metin rengi %65, ad 14/20 yarı kalın marka mavisi */
.compare-table__code {
  color: color-mix(in srgb, var(--color-text) 65%, transparent);
  font-size: var(--fs-xs);
  line-height: 1rem;
}

.compare-table__name {
  display: -webkit-box;
  overflow: hidden;
  color: var(--color-brand);
  font-size: var(--fs-sm);
  font-weight: var(--fw-semibold);
  line-height: 1.25rem;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 3;
  line-clamp: 3;
}

@media (hover: hover) {
  .compare-table__name:hover {
    text-decoration: underline;
  }
}

.compare-table__actions {
  display: flex;
  flex-direction: column;
  gap: var(--space-1);
  margin-top: auto;
  padding-top: var(--space-2);
}

/*
 * Ürün kartıyla aynı "Sepete Ekle": ölçüler BaseButton size="sm"den gelir (Profilo S, tam 32px); kart turuncusu dolgu
 * (hover / basılı tonları ve #f1f1f1 etiket dahil), kenarsız. Stokta yoksa sitenin pasif dolgusu.
 */
.compare-table .compare-table__cart {
  --btn-bg: var(--color-cta-card);
  --btn-border: transparent;
  --btn-fg: var(--color-cta-card-text);
  --btn-bg-hover: var(--color-cta-card-hover);
  --btn-border-hover: transparent;
  --btn-fg-hover: var(--color-cta-card-text);
  --btn-bg-active: var(--color-cta-card-pressed);
  --btn-border-active: transparent;
  --btn-fg-active: var(--color-cta-card-text);
}

.compare-table .compare-table__cart.base-button--disabled {
  --btn-bg: var(--color-accent-light);
  --btn-fg: var(--color-text);
}

.compare-table__group th {
  padding-top: var(--space-5);
  background: var(--color-surface-alt);
  color: var(--color-text);
  font-size: var(--fs-md);
  font-weight: var(--fw-semibold);
}

.compare-table__group-title {
  position: sticky;
  left: var(--space-3);
}

.compare-table__label {
  color: var(--color-text-secondary);
  font-weight: var(--fw-regular);
  overflow-wrap: anywhere;
}

.compare-table__cell {
  color: var(--color-text);
  overflow-wrap: anywhere;
}

.compare-table__row--different .compare-table__cell {
  background: var(--color-primary-soft);
}

.compare-table__row--different .compare-table__label {
  color: var(--color-text);
  font-weight: var(--fw-semibold);
}

.compare-table__rating {
  display: inline-flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-1) var(--space-2);
}

.compare-table__empty {
  color: var(--color-text-muted);
}

.compare-table__no-diff {
  padding: var(--space-8) var(--space-4) !important;
  color: var(--color-text-secondary);
  text-align: center !important;
}

@media (min-width: 720px) {
  .compare-table {
    --compare-label-width: 12rem;
    --compare-column-width: 14rem;
  }

  .compare-table__table th,
  .compare-table__table td {
    padding: var(--space-3) var(--space-4);
  }

  .compare-table__group-title {
    left: var(--space-4);
  }
}

@media (min-width: 1200px) {
  .compare-table {
    --compare-label-width: 14rem;
    --compare-column-width: 16rem;
  }

  .compare-table__table {
    font-size: var(--fs-md);
  }
}
</style>
