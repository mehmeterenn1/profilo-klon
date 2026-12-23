<script setup lang="ts">
/**
 * ProductInfoSections — ürün detayının bilgi bölümleri (Profilo sırası):
 *   Özet Teknik Bilgi → Öne Çıkanlar → Sertifikalar → Ek Ürün Bilgileri → [#after-specs yuvası] → Kılavuz ve Dokümanlar
 *
 * - Bölüm id'leri `PRODUCT_SECTION_IDS` (utils/product-detail) ile StickyProductBar sekmeleriyle aynıdır.
 *   Bölüm başlıkları `data-section-heading` + tabindex=-1 taşır (sekmeden gelince odak başlığa taşınır).
 * - Her bölüm kendi `.container-wide` kabını çizer; `after-specs` yuvasına sayfa tam genişlik bir bant
 *   (ör. "Benzer Ürünler") koyabilir.
 * - "Tüm ürün bilgileri": Ek Ürün Bilgileri akordeonlarının tümünü açar ve o bölüme kaydırır.
 * - "Ürün bilgisi ara": Türkçe harf / büyük-küçük harf duyarsız; eşleşen gruplar açılır, eşleşmeyenler gizlenir,
 *   eşleşen satırlar ve kelimeler vurgulanır; sonuç sayısı ekran okuyucuya duyurulur.
 * - Doküman kartları demo bildirimi gösterir (gerçek dosya indirilmez).
 */
import type { Product, ProductDocument } from '~/types'
import { PRODUCT_SECTION_IDS, highlightSearchMatches, searchSpecGroups } from '~/utils/product-detail'

const props = defineProps<{
  product: Product
}>()

const toast = useToast()
const ids = PRODUCT_SECTION_IDS
const uid = useId()

const HIGHLIGHT_LIMIT = 4

// ── Öne çıkanlar ─────────────────────────────────────────────────────────────
const showAllHighlights = ref(false)
const hasMoreHighlights = computed(() => props.product.highlights.length > HIGHLIGHT_LIMIT)

// ── Ek ürün bilgileri: akordeon durumu + arama ─────────────────────────────────
const openGroups = ref<boolean[]>([])
const query = ref('')
let beforeSearch: boolean[] | null = null

const search = computed(() => searchSpecGroups(props.product.specGroups, query.value))
/** Sorgu boş değilse (kelime içeriyorsa) arama etkindir */
const searching = computed(() => search.value.query.length > 0)
const matchedGroups = computed(() => new Map(search.value.groups.map((group) => [group.index, group])))

const resultText = computed(() => {
  if (!searching.value) return ''
  const { rowCount, groups } = search.value
  if (groups.length === 0) return `"${search.value.query}" için sonuç bulunamadı.`
  if (rowCount === 0) return `"${search.value.query}" için ${groups.length} bölüm bulundu.`
  return `"${search.value.query}" için ${rowCount} bilgi bulundu.`
})

function resetGroups(): void {
  openGroups.value = props.product.specGroups.map(() => false)
  beforeSearch = null
  query.value = ''
  showAllHighlights.value = false
}

// Ürün değişince (varyant geçişi) durum sıfırlanır
watch(() => props.product.id, resetGroups, { immediate: true })

// Arama başlarken akordeon durumu saklanır; arama sürerken yalnız eşleşen gruplar açık; arama bitince eski durum geri gelir
watch(search, (result) => {
  if (result.query.length > 0) {
    if (!beforeSearch) beforeSearch = [...openGroups.value]
    const matched = new Set(result.groups.map((group) => group.index))
    openGroups.value = props.product.specGroups.map((_, index) => matched.has(index))
  } else if (beforeSearch) {
    openGroups.value = beforeSearch
    beforeSearch = null
  }
})

function isGroupVisible(index: number): boolean {
  return !searching.value || matchedGroups.value.has(index)
}

function isRowMatched(groupIndex: number, rowIndex: number): boolean {
  return searching.value && (matchedGroups.value.get(groupIndex)?.rows.includes(rowIndex) ?? false)
}

function setGroupOpen(index: number, open: boolean): void {
  const next = [...openGroups.value]
  next[index] = open
  openGroups.value = next
}

function clearSearch(): void {
  query.value = ''
  void nextTick(() => document.getElementById(`${uid}-search`)?.focus())
}

function prefersReducedMotion(): boolean {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

function focusSection(id: string): void {
  const section = document.getElementById(id)
  if (!section) return
  section.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth', block: 'start' })
  section.querySelector<HTMLElement>('[data-section-heading]')?.focus({ preventScroll: true })
}

/** "Tüm ürün bilgileri": aramayı temizler, tüm grupları açar, bölüme kaydırır */
function showAllSpecs(): void {
  query.value = ''
  beforeSearch = null
  void nextTick(() => {
    openGroups.value = props.product.specGroups.map(() => true)
    focusSection(ids.specs)
  })
}

function onDocumentOpen(document: ProductDocument): void {
  toast.info(`Demo: "${document.title}" dokümanı bu eğitim amaçlı klonda indirilemez.`)
}

const certificateCount = computed(
  () => 2 + (props.product.energyClass ? 1 : 0) + (props.product.homeConnect ? 1 : 0),
)
</script>

<template>
  <div class="product-info">
    <!-- Özet Teknik Bilgi -->
    <section
      v-if="product.summarySpecs.length"
      :id="ids.summary"
      class="product-info__section container-wide"
      :aria-labelledby="`${uid}-summary`"
    >
      <h2 :id="`${uid}-summary`" class="product-info__title" tabindex="-1" data-section-heading>Özet Teknik Bilgi</h2>
      <SpecGrid class="product-info__summary" :specs="product.summarySpecs" :columns="4" />
      <BaseButton
        v-if="product.specGroups.length"
        class="product-info__more"
        variant="outline"
        icon-right="chevron-down"
        @click="showAllSpecs"
      >
        Tüm ürün bilgileri
      </BaseButton>
    </section>

    <!-- Öne Çıkanlar -->
    <section
      v-if="product.highlights.length"
      :id="ids.highlights"
      class="product-info__section container-wide"
      :aria-labelledby="`${uid}-highlights`"
    >
      <h2 :id="`${uid}-highlights`" class="product-info__title" tabindex="-1" data-section-heading>Öne Çıkanlar</h2>
      <ul :id="`${uid}-highlight-list`" class="product-info__highlights">
        <li
          v-for="(highlight, index) in product.highlights"
          v-show="showAllHighlights || index < HIGHLIGHT_LIMIT"
          :key="`${index}-${highlight.title}`"
          class="product-info__highlight"
        >
          <HighlightCard :highlight="highlight" />
        </li>
      </ul>
      <BaseButton
        v-if="hasMoreHighlights"
        class="product-info__more"
        variant="outline"
        :icon-right="showAllHighlights ? 'chevron-up' : 'chevron-down'"
        :aria-expanded="showAllHighlights ? 'true' : 'false'"
        :aria-controls="`${uid}-highlight-list`"
        @click="showAllHighlights = !showAllHighlights"
      >
        {{ showAllHighlights ? 'Daha az göster' : 'Tüm öne çıkanları göster' }}
      </BaseButton>
    </section>

    <!-- Sertifikalar -->
    <section
      :id="ids.certificates"
      class="product-info__section container-wide"
      :aria-labelledby="`${uid}-certificates`"
    >
      <h2 :id="`${uid}-certificates`" class="product-info__title" tabindex="-1" data-section-heading>Sertifikalar</h2>
      <ul class="product-info__certificates" :aria-label="`${certificateCount} sertifika ve güvence`">
        <li v-if="product.energyClass" class="product-info__certificate">
          <span class="product-info__certificate-visual">
            <BaseEnergyLabel :energy-class="product.energyClass" size="lg" />
          </span>
          <span class="product-info__certificate-title">Enerji verimliliği sınıfı {{ product.energyClass }}</span>
          <span class="product-info__certificate-desc">AB enerji etiketi ölçeğine göre</span>
        </li>
        <li class="product-info__certificate">
          <span class="product-info__certificate-visual product-info__certificate-visual--mark" aria-hidden="true">CE</span>
          <span class="product-info__certificate-title">CE uygunluk işareti</span>
          <span class="product-info__certificate-desc">Avrupa güvenlik ve sağlık gereklilikleri</span>
        </li>
        <li class="product-info__certificate">
          <span class="product-info__certificate-visual product-info__certificate-visual--icon" aria-hidden="true">
            <BaseIcon name="shield" :size="44" :stroke-width="1.5" />
          </span>
          <span class="product-info__certificate-title">{{ product.warranty }}</span>
          <span class="product-info__certificate-desc">Yetkili servis güvencesiyle</span>
        </li>
        <li v-if="product.homeConnect" class="product-info__certificate">
          <span class="product-info__certificate-visual product-info__certificate-visual--icon" aria-hidden="true">
            <BaseIcon name="wifi" :size="44" :stroke-width="1.5" />
          </span>
          <span class="product-info__certificate-title">Home Connect uyumlu</span>
          <span class="product-info__certificate-desc">Uygulama ile uzaktan kontrol</span>
        </li>
      </ul>
    </section>

    <!-- Ek Ürün Bilgileri -->
    <section
      v-if="product.specGroups.length"
      :id="ids.specs"
      class="product-info__section container-wide"
      :aria-labelledby="`${uid}-specs`"
    >
      <div class="product-info__specs-head">
        <h2 :id="`${uid}-specs`" class="product-info__title" tabindex="-1" data-section-heading>Ek Ürün Bilgileri</h2>
        <div class="product-info__search" role="search">
          <label class="visually-hidden" :for="`${uid}-search`">Ürün bilgisi ara</label>
          <BaseIcon class="product-info__search-icon" name="search" :size="20" />
          <BaseInput
            :id="`${uid}-search`"
            v-model="query"
            class="product-info__search-input"
            type="search"
            placeholder="Ürün bilgisi ara"
            autocomplete="off"
            enterkeyhint="search"
            :maxlength="60"
            :describedby="`${uid}-search-status`"
            @keydown.esc="query ? clearSearch() : undefined"
          />
          <button
            v-if="query"
            type="button"
            class="product-info__search-clear"
            aria-label="Aramayı temizle"
            @click="clearSearch"
          >
            <BaseIcon name="close" :size="18" :stroke-width="2" />
          </button>
        </div>
      </div>

      <p :id="`${uid}-search-status`" class="product-info__search-status" role="status" aria-live="polite">
        <template v-if="searching">{{ resultText }}</template>
      </p>

      <div v-if="searching && !search.groups.length" class="product-info__no-result">
        <BaseIcon name="search" :size="28" :stroke-width="1.5" />
        <p>
          Aradığınız ifade bu ürünün bilgilerinde geçmiyor. Farklı bir kelime deneyin ya da
          <button type="button" class="product-info__link-button" @click="clearSearch">aramayı temizleyin</button>.
        </p>
      </div>

      <div class="product-info__groups">
        <AccordionItem
          v-for="(group, groupIndex) in product.specGroups"
          v-show="isGroupVisible(groupIndex)"
          :key="`${groupIndex}-${group.title}`"
          :title="group.title"
          :heading-level="3"
          :open="openGroups[groupIndex] ?? false"
          @update:open="setGroupOpen(groupIndex, $event)"
        >
          <dl class="product-info__spec-list">
            <div
              v-for="(spec, rowIndex) in group.specs"
              :key="`${rowIndex}-${spec.label}`"
              class="product-info__spec-row"
              :class="{ 'product-info__spec-row--match': isRowMatched(groupIndex, rowIndex) }"
            >
              <dt class="product-info__spec-label">
                <template v-if="isRowMatched(groupIndex, rowIndex)">
                  <template v-for="(part, partIndex) in highlightSearchMatches(spec.label, query)" :key="partIndex">
                    <mark v-if="part.match" class="product-info__mark">{{ part.text }}</mark>
                    <template v-else>{{ part.text }}</template>
                  </template>
                </template>
                <template v-else>{{ spec.label }}</template>
              </dt>
              <dd class="product-info__spec-value">
                <template v-if="isRowMatched(groupIndex, rowIndex)">
                  <template v-for="(part, partIndex) in highlightSearchMatches(spec.value, query)" :key="partIndex">
                    <mark v-if="part.match" class="product-info__mark">{{ part.text }}</mark>
                    <template v-else>{{ part.text }}</template>
                  </template>
                </template>
                <template v-else>{{ spec.value }}</template>
              </dd>
            </div>
          </dl>
        </AccordionItem>
      </div>
    </section>

    <slot name="after-specs" />

    <!-- Kılavuz ve Dokümanlar -->
    <section
      v-if="product.documents.length"
      :id="ids.documents"
      class="product-info__section container-wide"
      :aria-labelledby="`${uid}-documents`"
    >
      <h2 :id="`${uid}-documents`" class="product-info__title" tabindex="-1" data-section-heading>
        Kılavuz ve Dokümanlar
      </h2>
      <ul class="product-info__documents">
        <li v-for="(document, index) in product.documents" :key="`${index}-${document.title}`">
          <DocumentCard :document="document" @open="onDocumentOpen" />
        </li>
      </ul>
      <p class="product-info__note">
        <BaseIcon name="info" :size="16" />
        Dokümanlar eğitim amaçlı bu demoda temsilidir; indirme yapılmaz.
      </p>
    </section>
  </div>
</template>

<style scoped>
.product-info {
  display: flex;
  flex-direction: column;
}

/* Bölümler arasında çizgi yok (Profilo): yalnız dikey boşlukla ayrılır */
.product-info__section {
  display: flex;
  flex-direction: column;
  align-items: stretch;
  gap: var(--space-6);
  padding-block: var(--space-10);
  scroll-margin-top: var(--product-bar-offset, 0px);
}

.product-info__title {
  color: var(--color-text);
  font-size: var(--fs-2xl);
  font-weight: var(--fw-semibold);
  line-height: var(--lh-tight);
  border-radius: var(--radius-sm);
}

.product-info__title:focus {
  outline: none;
}

.product-info__title:focus-visible {
  box-shadow: var(--focus-ring);
}

.product-info__more {
  align-self: flex-start;
}

/* ---- Öne çıkanlar ---- */
.product-info__highlights {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: var(--space-4);
}

.product-info__highlight {
  min-width: 0;
}

/* ---- Sertifikalar ---- */
.product-info__certificates {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: var(--space-4);
}

.product-info__certificate {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: flex-start;
  gap: var(--space-2);
  min-width: 0;
  padding: var(--space-6) var(--space-4);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-sm);
  background: var(--color-surface);
  text-align: center;
}

.product-info__certificate-visual {
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 4.5rem;
  margin-bottom: var(--space-2);
}

.product-info__certificate-visual--mark {
  color: var(--color-text);
  font-size: 3.25rem;
  font-weight: var(--fw-bold);
  letter-spacing: -0.06em;
  font-family: var(--font-sans);
}

.product-info__certificate-visual--icon {
  color: var(--color-brand);
}

.product-info__certificate-title {
  color: var(--color-text);
  font-size: var(--fs-sm);
  font-weight: var(--fw-semibold);
  line-height: var(--lh-tight);
  overflow-wrap: anywhere;
}

.product-info__certificate-desc {
  color: var(--color-text-secondary);
  font-size: var(--fs-xs);
  line-height: var(--lh-normal);
}

/* ---- Ek ürün bilgileri ---- */
.product-info__specs-head {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
}

.product-info__search {
  position: relative;
  width: 100%;
}

.product-info__search-icon {
  position: absolute;
  top: 50%;
  left: var(--space-4);
  z-index: 1;
  color: var(--color-text-secondary);
  transform: translateY(-50%);
  pointer-events: none;
}

.product-info__search-input :deep(.base-input__field) {
  padding-right: 3rem;
  padding-left: 3rem;
  border-color: transparent;
  background: var(--color-surface-alt);
}

.product-info__search-input :deep(.base-input__field:focus) {
  border-color: var(--color-accent);
  background: var(--color-surface);
}

.product-info__search-clear {
  position: absolute;
  top: 50%;
  right: 0.125rem;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 2.75rem;
  height: 2.75rem;
  border-radius: var(--radius-sm);
  color: var(--color-text-secondary);
  transform: translateY(-50%);
}

@media (hover: hover) {
  .product-info__search-clear:hover {
    color: var(--color-text);
  }
}

.product-info__search-status {
  margin-top: calc(var(--space-4) * -1);
  color: var(--color-text-secondary);
  font-size: var(--fs-sm);
}

.product-info__search-status:empty {
  display: none;
}

.product-info__no-result {
  display: flex;
  align-items: flex-start;
  gap: var(--space-3);
  padding: var(--space-5);
  border-radius: var(--radius-sm);
  background: var(--color-surface-alt);
  color: var(--color-text-secondary);
  font-size: var(--fs-sm);
  line-height: var(--lh-normal);
}

.product-info__link-button {
  color: var(--color-accent-text);
  font-weight: var(--fw-semibold);
  text-decoration: underline;
  text-underline-offset: 0.2em;
}

.product-info__groups {
  border-top: 1px solid var(--color-border);
}

.product-info__spec-list {
  margin: 0;
  padding-bottom: var(--space-4);
}

.product-info__spec-row {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: var(--space-1);
  padding: var(--space-3) var(--space-3);
  border-radius: var(--radius-sm);
}

.product-info__spec-row:nth-child(odd) {
  background: var(--color-surface-alt);
}

.product-info__spec-row--match,
.product-info__spec-row--match:nth-child(odd) {
  background: var(--color-primary-soft);
  box-shadow: inset 3px 0 0 var(--color-primary);
}

.product-info__spec-label {
  color: var(--color-text-secondary);
  font-size: var(--fs-sm);
  line-height: var(--lh-normal);
}

.product-info__spec-value {
  margin: 0;
  color: var(--color-text);
  font-size: var(--fs-sm);
  font-weight: var(--fw-semibold);
  line-height: var(--lh-normal);
  overflow-wrap: anywhere;
}

.product-info__mark {
  padding: 0 0.0625rem;
  border-radius: 2px;
  background: var(--color-primary-soft-2);
  color: inherit;
}

/* ---- Dokümanlar ---- */
.product-info__documents {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: var(--space-4);
}

.product-info__note {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  color: var(--color-text-muted);
  font-size: var(--fs-xs);
}

@media (min-width: 720px) {
  .product-info__section {
    gap: var(--space-8);
    padding-block: var(--space-12);
  }

  .product-info__title {
    font-size: var(--fs-3xl);
  }

  .product-info__highlights {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: var(--space-6);
  }

  /* Profilo: doküman kartları arası 16px */
  .product-info__documents {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: var(--space-4);
  }

  .product-info__certificates {
    grid-template-columns: repeat(auto-fill, minmax(12.5rem, 14.5rem));
    gap: var(--space-6);
  }

  .product-info__specs-head {
    flex-direction: row;
    align-items: center;
    justify-content: space-between;
  }

  .product-info__search {
    width: min(24rem, 45%);
    flex-shrink: 0;
  }

  .product-info__spec-row {
    grid-template-columns: minmax(0, 2fr) minmax(0, 3fr);
    gap: var(--space-6);
    padding-inline: var(--space-4);
  }
}
</style>
