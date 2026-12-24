<script setup lang="ts">
/**
 * ProductInfoSections — ürün detayının bilgi bölümleri (Profilo sırası):
 *   Özet Teknik Bilgi → Öne Çıkanlar → Sertifikalar → Ek Ürün Bilgileri → [#after-specs yuvası] → Kılavuz ve Dokümanlar
 *
 * - Bölüm id'leri `PRODUCT_SECTION_IDS` (utils/product-detail) ile StickyProductBar sekmeleriyle aynıdır.
 *   Bölüm başlıkları `data-section-heading` + tabindex=-1 taşır (sekmeden gelince odak başlığa taşınır).
 * - Her bölüm kendi `.container-wide` kabını çizer; `after-specs` yuvasına sayfa tam genişlik bir bant
 *   (ör. "Benzer ürünler") koyabilir. Bölümler arası boşluk sayfanın `--pdp-section-gap` değişkenidir.
 * - Bölüm ritmi (Profilo): başlık satırı 20px dikey boşluklu (mobil 24px / 32px, tablet 28px / 36px, ≥1200 32px / 40px),
 *   başlık satırı → içerik → düğme arası 24 / 32 / 48px.
 * - Özet Teknik Bilgi ilk 4 özelliği gösterir (Profilo: masaüstünde tek satır); tamamı Ek Ürün Bilgileri'ndedir.
 * - "Tüm ürün bilgileri": Ek Ürün Bilgileri akordeonlarının tümünü açar ve o bölüme kaydırır.
 * - Öne Çıkanlar ilk 6 kutucuğu gösterir; "Tüm öne çıkanları göster" kalanları açar (düğme kaybolur, odak ilk yeni
 *   kutucuğa geçer). Kutucuk tıklanınca açıklama + ayrıntı ModalShell penceresinde gösterilir.
 * - Sertifikalar: Profilo'daki gibi tek rozet kartı; Profilo'nun CE uygunluk işareti görseli
 *   (`/images/badges/ce-isareti.webp`, 200 × 143) kare kutuya sığdırılır, ekranın altında olduğundan tembel yüklenir.
 * - Ek Ürün Bilgileri: akordeon satırları arasında 1px ayırıcı (ilk satırın üstünde ve son satırın altında çizgi yok);
 *   açılan grupta özellikler mobilde tek, ≥720 iki sütunlu (16px aralık) etiket + değer listesi, her öğenin altında çizgi.
 * - "Ürün bilgisi ara": Türkçe harf / büyük-küçük harf duyarsız; eşleşen gruplar açılır, eşleşmeyenler gizlenir,
 *   eşleşen satırlar ve kelimeler vurgulanır; sonuç sayısı ekran okuyucuya duyurulur.
 * - Doküman kartları demo bildirimi (toast) gösterir (gerçek dosya indirilmez).
 */
import type { Product, ProductDocument, ProductHighlight } from '~/types'
import { PRODUCT_SECTION_IDS, highlightSearchMatches, searchSpecGroups } from '~/utils/product-detail'

const props = defineProps<{
  product: Product
}>()

const toast = useToast()
const ids = PRODUCT_SECTION_IDS
const uid = useId()

/** Profilo: Özet Teknik Bilgi'de 4 özellik, Öne Çıkanlar'da ilk 6 kutucuk */
const SUMMARY_LIMIT = 4
const HIGHLIGHT_LIMIT = 6

const summarySpecs = computed(() => props.product.summarySpecs.slice(0, SUMMARY_LIMIT))

// ── Öne çıkanlar ─────────────────────────────────────────────────────────────
const showAllHighlights = ref(false)
const hasMoreHighlights = computed(() => props.product.highlights.length > HIGHLIGHT_LIMIT)
const highlightList = ref<HTMLElement | null>(null)
const highlightOpen = ref(false)
/** Pencerede gösterilen öğe; kapanış geçişi sırasında başlık boşalmasın diye kapanınca silinmez */
const activeHighlight = ref<ProductHighlight | null>(null)

/** Kalan kutucukları açar; düğme kaybolduğu için odak ilk yeni kutucuğa taşınır */
function revealHighlights(): void {
  showAllHighlights.value = true
  void nextTick(() => highlightList.value?.children[HIGHLIGHT_LIMIT]?.querySelector<HTMLElement>('button')?.focus())
}

function openHighlight(highlight: ProductHighlight): void {
  activeHighlight.value = highlight
  highlightOpen.value = true
}

function closeHighlight(): void {
  highlightOpen.value = false
}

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
  highlightOpen.value = false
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
</script>

<template>
  <div class="product-info">
    <!-- Özet Teknik Bilgi -->
    <section
      v-if="summarySpecs.length"
      :id="ids.summary"
      class="product-info__section container-wide"
      :aria-labelledby="`${uid}-summary`"
    >
      <h2 :id="`${uid}-summary`" class="product-info__title" tabindex="-1" data-section-heading>Özet Teknik Bilgi</h2>
      <SpecGrid class="product-info__summary" :specs="summarySpecs" :columns="4" />
      <BaseButton v-if="product.specGroups.length" class="product-info__more" variant="outline" @click="showAllSpecs">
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
      <ul :id="`${uid}-highlight-list`" ref="highlightList" class="product-info__highlights">
        <li
          v-for="(highlight, index) in product.highlights"
          v-show="showAllHighlights || index < HIGHLIGHT_LIMIT"
          :key="`${index}-${highlight.title}`"
          class="product-info__highlight"
        >
          <HighlightCard :highlight="highlight" @open="openHighlight" />
        </li>
      </ul>
      <BaseButton
        v-if="hasMoreHighlights && !showAllHighlights"
        class="product-info__more"
        variant="outline"
        :aria-controls="`${uid}-highlight-list`"
        @click="revealHighlights"
      >
        Tüm öne çıkanları göster
      </BaseButton>

      <ModalShell :open="highlightOpen" :title="activeHighlight?.title ?? ''" size="xl" @close="closeHighlight">
        <div v-if="activeHighlight" class="product-info__dialog">
          <p class="product-info__dialog-text">{{ activeHighlight.description }}</p>
          <p v-if="activeHighlight.detail" class="product-info__dialog-text">{{ activeHighlight.detail }}</p>
        </div>
      </ModalShell>
    </section>

    <!-- Sertifikalar (Profilo: tek rozet kartı) -->
    <section
      :id="ids.certificates"
      class="product-info__section container-wide"
      :aria-labelledby="`${uid}-certificates`"
    >
      <h2 :id="`${uid}-certificates`" class="product-info__title" tabindex="-1" data-section-heading>Sertifikalar</h2>
      <ul class="product-info__awards">
        <li class="product-info__award">
          <BaseImage
            class="product-info__award-image"
            src="/images/badges/ce-isareti.webp"
            alt="CE uygunluk işareti"
            width="200"
            height="143"
            ratio="1/1"
            fit="contain"
          />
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
          <BaseIcon v-else class="product-info__search-icon" name="search" :size="20" />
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
    </section>
  </div>
</template>

<style scoped>
/* Bölümler arasında çizgi yok (Profilo): yalnız dikey boşlukla ayrılır (sayfanın --pdp-section-gap değeri) */
.product-info {
  --product-info-content-gap: var(--space-6);

  display: flex;
  flex-direction: column;
  gap: var(--pdp-section-gap, var(--space-12));
}

.product-info__section {
  display: flex;
  flex-direction: column;
  align-items: stretch;
  gap: var(--product-info-content-gap);
  scroll-margin-top: var(--product-bar-offset, 0px);
}

/* Başlık satırı: 20px dikey boşluk + başlık (mobil 72px) */
.product-info__title {
  padding-block: var(--space-5);
  color: var(--color-text);
  font-size: var(--fs-xl);
  font-weight: var(--fw-semibold);
  line-height: 2rem;
  border-radius: var(--radius-sm);
}

.product-info__title:focus {
  outline: none;
}

.product-info__title:focus-visible {
  box-shadow: var(--focus-ring);
}

/* Profilo: 48px yüksek, 14px / 20px yarı kalın turuncu çerçeveli düğme (ikonsuz; BaseButton outline varsayılanı) */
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

.product-info__dialog {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
}

.product-info__dialog-text {
  color: var(--color-text);
  font-size: var(--fs-md);
  line-height: 1.5rem;
}

/*
 * ---- Sertifikalar: beyaz kare kart, 1px %70 açık mavi kenarlık, 8px köşe; Profilo CE görseli (200 × 143) kartın iç
 * boşluklu alanında kare kutuya `contain` ile sığar (Profilo: kart 144 / 176 / 232px, iç boşluk 16 / 24 / 32px → görsel
 * kutusu 110 / 126 / 166px; mobil / 720–1199 / ≥1200).
 */
.product-info__awards {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-4);
}

.product-info__award {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 9rem;
  height: 9rem;
  padding: var(--space-4);
  border: 1px solid var(--color-border-soft);
  border-radius: var(--radius-md);
  background: var(--color-surface);
}

.product-info__award-image {
  flex: 1 1 auto;
}

/*
 * ---- Ek ürün bilgileri: mobilde arama başlık satırının 24px altında, ≥720 sağında ve başlık satırıyla üstten hizalı
 * (Profilo: 344px genişlik) ----
 */
.product-info__specs-head {
  display: flex;
  flex-direction: column;
  gap: var(--product-info-content-gap);
}

.product-info__search {
  position: relative;
  width: 100%;
}

/* Profilo arama kutusu: 48px, #eff3f9 zemin, saydam kenarlık, 16px iç boşluk; büyüteç sağda */
.product-info__search-input :deep(.base-input__field) {
  height: 3rem;
  padding-right: 3rem;
  padding-left: var(--space-4);
  border-color: transparent;
  background: var(--color-surface-alt);
}

.product-info__search-input :deep(.base-input__field:focus) {
  border-color: var(--color-accent);
  background: var(--color-surface);
}

.product-info__search-icon {
  position: absolute;
  top: 50%;
  right: var(--space-4);
  z-index: 1;
  color: var(--color-text);
  transform: translateY(-50%);
  pointer-events: none;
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

/*
 * Akordeon ayırıcıları (Profilo): satırlar (AccordionItem: 48 / 60 / 80px) arasında %70 opak açık mavi 1px çizgi; listenin
 * üstünde ve son satırın altında çizgi yok. AccordionItem kök öğesi bu bileşenin kapsamını da taşır (:deep gerekmez).
 */
.product-info__groups > :last-child {
  border-bottom: 0;
}

/*
 * Açılan grubun içeriği (Profilo): etiket (12px / 16px yarı kalın) + 4px altında değer (12px / 16px), öğe altında 16px
 * boşluk ve 1px çizgi; öğeler arası 16px. Grubun alt boşluğu AccordionItem içeriğinden gelir (12 / 16 / 24px).
 */
.product-info__spec-list {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: var(--space-4);
  margin: 0;
}

.product-info__spec-row {
  display: flex;
  flex-direction: column;
  gap: var(--space-1);
  min-width: 0;
  padding-bottom: var(--space-4);
  border-bottom: 1px solid var(--color-border-soft);
}

/* Arama eşleşmesi (klon): açık turuncu zemin; gölge yayılımı metni kaydırmadan zemini 4px dışa taşır */
.product-info__spec-row--match {
  border-radius: var(--radius-sm);
  background: var(--color-primary-soft);
  box-shadow: 0 0 0 var(--space-1) var(--color-primary-soft);
}

.product-info__spec-label {
  color: var(--color-text);
  font-size: var(--fs-xs);
  font-weight: var(--fw-semibold);
  line-height: 1rem;
  overflow-wrap: anywhere;
}

.product-info__spec-value {
  margin: 0;
  color: var(--color-text);
  font-size: var(--fs-xs);
  font-weight: var(--fw-regular);
  line-height: 1rem;
  overflow-wrap: anywhere;
}

.product-info__mark {
  padding: 0 0.0625rem;
  border-radius: 2px;
  background: var(--color-primary-soft-2);
  color: inherit;
}

/* ---- Dokümanlar: mobil tek sütun, kartlar arası 12px (≥1200 16px) ---- */
.product-info__documents {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: var(--space-3);
}

@media (min-width: 720px) {
  .product-info {
    --product-info-content-gap: var(--space-8);
  }

  .product-info__title {
    font-size: var(--fs-2xl);
    line-height: 2.25rem;
  }

  .product-info__highlights {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .product-info__documents {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .product-info__specs-head {
    flex-direction: row;
    align-items: flex-start;
    justify-content: space-between;
    gap: var(--space-6);
  }

  .product-info__search {
    flex-shrink: 0;
    width: 21.5rem;
  }

  .product-info__award {
    width: 11rem;
    height: 11rem;
    padding: var(--space-6);
  }

  .product-info__spec-list {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (min-width: 1200px) {
  .product-info {
    --product-info-content-gap: var(--space-12);
  }

  .product-info__title {
    font-size: var(--fs-3xl);
    line-height: 2.5rem;
  }

  .product-info__highlights {
    gap: var(--space-6);
  }

  .product-info__documents {
    gap: var(--space-4);
  }

  .product-info__award {
    width: 14.5rem;
    height: 14.5rem;
    padding: var(--space-8);
  }

  /* Profilo 1440 / 2560: etiket ve değer 14px / 20px */
  .product-info__spec-label,
  .product-info__spec-value {
    font-size: var(--fs-sm);
    line-height: 1.25rem;
  }
}
</style>
