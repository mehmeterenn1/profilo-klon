<script setup lang="ts">
/**
 * GuideSectionBlock — satın alma rehberinin tek bölümü (veri: `GuideSection`): başlık, paragraflar, maddeler, görsel,
 * tablo, ipuçları ve ilgili sayfa bağlantıları. Yalnız veride olan parçalar çizilir.
 *
 * - `template`: ölçüler rehberin şablonuna göredir. `classic` (Profilo eski şablonu): mavi başlık (16/20.8 → ≥720
 *   18/23.4), altında 30×2px turuncu çizgi, 16/24 metin. `spotlight` (yeni şablon): koyu başlık (24/32 → ≥1200 32/40),
 *   14/20 → ≥1600 16/24 metin.
 * - Başlık h2'dir; `level: 'sub'` bölümde h3 (ipuçları başlığı h4). `level: 'group'` altındaki satırları toplayan sayfa
 *   başlığı ölçüsünde h2'dir (36/44 → 42/56 → 64/72).
 * - Görselli bölüm Profilo'nun metin + görsel satırıdır: dar ekranda görsel üstte; iki eşit sütun `classic` ≥720,
 *   `spotlight` ≥1200. `mediaSide` görselin tarafıdır. Tablo, ipuçları ve bağlantılar satırın altında tam genişliktedir;
 *   yeni şablonda tablosu ve ipucu olmayan satırın bağlantıları metin sütununda kalır (`--inline-links`).
 * - Tablo dar ekranda kendi kabında yatay kayar, sayfa taşmaz.
 * - Kimlikler bölümün `id`'sinden türer (`<id>`, `<id>-baslik` ...): içindekiler bağlantıları `#<id>` çapasına gider.
 *   Bölümler arası boşluk ve çapa payı (`scroll-margin`) sayfanındır.
 */
import { computed } from 'vue'
import type { GuideMediaSide, GuideSection, GuideTemplate } from '~/types'
import { formatGuideTableCell } from '~/utils/guide'

const props = withDefaults(
  defineProps<{
    section: GuideSection
    template?: GuideTemplate
    /** Görselli bölümde görselin tarafı: 'start' sol, 'end' sağ (vars.) */
    mediaSide?: GuideMediaSide
  }>(),
  { template: 'classic', mediaSide: 'end' },
)

/** Bölüm görselinin genişliği: eski şablon ≥720 yarım sütun, yeni şablon ≥1200 640px */
const MEDIA_SIZES = {
  classic: '(min-width: 1200px) 510px, (min-width: 720px) 50vw, 100vw',
  spotlight: '(min-width: 1200px) 640px, 100vw',
} as const satisfies Record<GuideTemplate, string>

const isSub = computed(() => props.section.level === 'sub')
const images = computed(() => props.section.images ?? [])
const tips = computed(() => props.section.tips ?? [])
const links = computed(() => props.section.links ?? [])

/** Bağlantılar metnin hemen altında: listenin başlığı o zaman yalnız ekran okuyucular içindir (Profilo satırı) */
const hasInlineLinks = computed(
  () =>
    props.template === 'spotlight' &&
    images.value.length > 0 &&
    links.value.length > 0 &&
    tips.value.length === 0 &&
    !props.section.table,
)

/** Tablo genişliği: dar ekranda sütun başına ~7rem altına inmez → kendi kabında yatay kayar */
const tableMinWidth = computed(() => `${Math.max(2, props.section.table?.columns.length ?? 0) * 7}rem`)
</script>

<template>
  <section
    :id="section.id"
    class="guide-section"
    :class="[
      `guide-section--${template}`,
      {
        'guide-section--group': section.level === 'group',
        'guide-section--media': images.length > 0,
        'guide-section--media-start': images.length > 0 && mediaSide === 'start',
        'guide-section--inline-links': hasInlineLinks,
      },
    ]"
    :aria-labelledby="`${section.id}-baslik`"
  >
    <div class="guide-section__body">
      <component :is="isSub ? 'h3' : 'h2'" :id="`${section.id}-baslik`" class="guide-section__title">
        {{ section.title }}
      </component>
      <p v-for="(paragraph, index) in section.paragraphs" :key="index" class="guide-section__text">{{ paragraph }}</p>
      <ul v-if="section.bullets" class="guide-section__bullets">
        <li v-for="(bullet, index) in section.bullets" :key="index" class="guide-section__bullet">{{ bullet }}</li>
      </ul>
    </div>

    <div v-if="images.length > 0" class="guide-section__media">
      <GuideImageSlider
        :images="images"
        :label="`${section.title}: görseller`"
        :sizes="MEDIA_SIZES[template]"
        :data-testid="images.length > 1 ? `guide-slider-${section.id}` : undefined"
      />
    </div>

    <div
      v-if="section.table"
      class="guide-table"
      role="region"
      :aria-labelledby="`${section.id}-tablo`"
      tabindex="0"
    >
      <table class="guide-table__table" :style="{ '--guide-table-min': tableMinWidth }">
        <caption :id="`${section.id}-tablo`" class="guide-table__caption">
          <span class="guide-table__caption-text">{{ section.table.caption }}</span>
        </caption>
        <thead>
          <tr>
            <th v-for="column in section.table.columns" :key="column" scope="col">{{ formatGuideTableCell(column) }}</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="(row, rowIndex) in section.table.rows" :key="rowIndex">
            <template v-for="(cell, cellIndex) in row" :key="cellIndex">
              <th v-if="cellIndex === 0" scope="row">{{ formatGuideTableCell(cell) }}</th>
              <td v-else>{{ formatGuideTableCell(cell) }}</td>
            </template>
          </tr>
        </tbody>
      </table>
    </div>

    <div v-if="tips.length > 0" class="guide-tips">
      <component :is="isSub ? 'h4' : 'h3'" class="guide-tips__title">
        {{ tips.length > 1 ? 'İpuçları' : 'İpucu' }}
      </component>
      <ul class="guide-tips__list">
        <li v-for="(tip, index) in tips" :key="index" class="guide-tips__item">{{ tip }}</li>
      </ul>
    </div>

    <div v-if="links.length > 0" class="guide-links">
      <p
        :id="`${section.id}-baglantilar`"
        class="guide-links__label"
        :class="{ 'visually-hidden': hasInlineLinks }"
      >
        İlgili sayfalar
      </p>
      <ul class="guide-links__list" :aria-labelledby="`${section.id}-baglantilar`">
        <li v-for="link in links" :key="link.to" class="guide-links__item">
          <NuxtLink :to="link.to" class="guide-links__link">{{ link.label }}</NuxtLink>
        </li>
      </ul>
    </div>
  </section>
</template>

<style scoped>
/* ==== İki şablonda ortak ==== */
.guide-section {
  /* Bölümün parçaları (metin, görsel, tablo, ipuçları, bağlantılar) arası boşluk */
  --guide-part-gap: 1.25rem;
}

.guide-section--spotlight {
  --guide-part-gap: var(--space-4);
}

.guide-section__body,
.guide-section__media {
  min-width: 0;
}

.guide-section__title {
  margin: 0;
  font-weight: var(--fw-semibold);
}

.guide-section__text {
  margin: 0;
}

:is(.guide-section__text, .guide-tips__item, .guide-table__table) {
  color: var(--color-text);
  font-size: var(--fs-md);
  line-height: 1.5rem;
}

/* Maddeler: turuncu yuvarlak nokta (8px), metin noktanın başından 20px sonra. Nokta kenarlıkla çizilir: zemin rengi
   yüksek karşıtlık modunda ve arka plan grafikleri kapalı baskıda kaybolur */
.guide-section__bullets {
  margin: var(--space-6) 0 0;
  padding-left: var(--space-5);
  list-style: none;
}

.guide-section__bullet {
  position: relative;
  margin: 0;
  padding-left: var(--space-5);
  color: var(--color-text);
  font-size: var(--fs-sm);
  line-height: 1.25rem;
}

.guide-section__bullet + .guide-section__bullet {
  margin-top: var(--space-4);
}

.guide-section__bullet::before {
  content: '';
  position: absolute;
  top: calc(0.5lh - 0.25rem);
  left: 0;
  width: 0.5rem;
  height: 0.5rem;
  border: 0.25rem solid var(--color-primary);
  border-radius: 50%;
}

/* ---- Tablo: kendi kabında yatay kayar; sade ince çizgiler ---- */
.guide-table {
  /* cqi birimi için: başlık metni kabın görünen genişliğinde kırılır */
  container-type: inline-size;
  max-width: 100%;
  overflow-x: auto;
  overscroll-behavior-x: contain;
}

.guide-table:focus-visible {
  outline: none;
  box-shadow: var(--focus-ring);
}

.guide-table__table {
  width: 100%;
  min-width: var(--guide-table-min, 0);
  border-collapse: collapse;
}

.guide-table__caption {
  padding: 0 0 0.625rem;
  text-align: left;
  caption-side: top;
}

/* Dar ekranda tablo yana kayarken başlık kesilmesin: görünen alanda kalır ve kap genişliğinde satır kırar */
.guide-table__caption-text {
  position: sticky;
  left: 0;
  display: inline-block;
  max-width: 100cqi;
}

.guide-table th,
.guide-table td {
  padding: var(--space-2) var(--space-4) var(--space-2) 0;
  border-bottom: 1px solid var(--color-border-soft);
  text-align: left;
  vertical-align: top;
}

.guide-table thead th,
.guide-table tbody th {
  font-weight: var(--fw-bold);
}

/* ---- İpuçları (düz liste) ve ilgili sayfalar ---- */
.guide-tips__title,
.guide-links__label {
  margin: 0 0 0.625rem;
}

:is(.guide-table__caption, .guide-tips__title, .guide-links__label) {
  font-size: var(--fs-md);
  font-weight: var(--fw-semibold);
}

.guide-tips__list {
  margin: 0;
  padding-left: var(--space-5);
  list-style: disc;
}

.guide-tips__item {
  margin: 0;
}

.guide-tips__item + .guide-tips__item {
  margin-top: 0.3125rem;
}

.guide-links__list {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-2) var(--space-6);
  margin: 0;
  padding: 0;
  list-style: none;
}

.guide-links__item {
  margin: 0;
}

.guide-links__link {
  font-size: var(--fs-md);
  line-height: 1.5rem;
  text-decoration: underline;
  text-underline-offset: 0.15em;
}

/* ---- Parçaların dizilişi ---- */
.guide-section:not(.guide-section--media) > :is(.guide-table, .guide-tips, .guide-links) {
  margin-top: var(--guide-part-gap);
}

/* Görselli bölüm: dar ekranda görsel üstte, altında metin; tablo, ipuçları ve bağlantılar ardından */
.guide-section--media {
  display: flex;
  flex-direction: column;
  gap: var(--guide-part-gap);
}

/* Sütun yerleri yalnız iki sütunlu düzende (aşağıdaki kırılımlar) etkilidir: metin solda, görsel sağda */
.guide-section--media .guide-section__body {
  grid-row: 1;
  grid-column: 1;
}

.guide-section--media .guide-section__media {
  grid-row: 1;
  grid-column: 2;
  order: -1;
}

.guide-section--media-start .guide-section__body {
  grid-column: 2;
}

.guide-section--media-start .guide-section__media {
  grid-column: 1;
}

.guide-section--media > :is(.guide-table, .guide-tips, .guide-links) {
  grid-column: 1 / -1;
}

/* ==== Eski şablon (classic) ==== */
.guide-section--classic .guide-section__title {
  position: relative;
  color: var(--color-brand);
  font-size: var(--fs-md);
  line-height: 1.3;
}

.guide-section--classic .guide-section__title:not(:last-child) {
  margin-bottom: 1.25rem;
}

/* 30×2px turuncu çizgi (Profilo h2::after) */
.guide-section--classic .guide-section__title::after {
  content: '';
  position: absolute;
  bottom: -0.625rem;
  left: 0;
  width: 1.875rem;
  height: 2px;
  background: var(--color-primary);
}

.guide-section--classic .guide-section__text:not(:last-child) {
  margin-bottom: 0.625rem;
}

.guide-section--classic :is(.guide-table__caption, .guide-tips__title, .guide-links__label) {
  color: var(--color-brand);
  line-height: 1.3;
}

.guide-section--classic .guide-links__link {
  color: var(--color-brand);
}

@media (hover: hover) {
  .guide-section--classic .guide-links__link:hover {
    color: var(--color-brand-dark);
  }
}

@media (min-width: 720px) {
  .guide-section--classic
    :is(.guide-section__title, .guide-table__caption, .guide-tips__title, .guide-links__label) {
    font-size: 1.125rem;
  }

  /* İki eşit sütun; ara 2 × min(15px, 1.367vw) → 1440: 510 + 30 + 510 */
  .guide-section--classic.guide-section--media {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    column-gap: min(1.875rem, 2.734vw);
    align-items: start;
  }
}

/* ==== Yeni şablon (spotlight) ==== */
.guide-section--spotlight .guide-section__title {
  color: var(--color-text);
  font-size: var(--fs-xl);
  line-height: 2rem;
}

/* Metinsiz grupta satırlar başlıktan tam bir bölüm aralığı sonra başlar (başlık son öğeyse boşluğu yok) */
.guide-section--spotlight .guide-section__title:not(:last-child) {
  margin-bottom: var(--space-2);
}

.guide-section--spotlight :is(.guide-section__text, .guide-tips__item, .guide-table__table) {
  font-size: var(--fs-sm);
  line-height: 1.25rem;
}

.guide-section--spotlight .guide-section__text:not(:last-child) {
  margin-bottom: var(--space-3);
}

.guide-section--spotlight :is(.guide-table__caption, .guide-tips__title, .guide-links__label) {
  color: var(--color-text);
  line-height: 1.5rem;
}

/* Bağlantılar öbür spotlight sayfalarındaki gibi her genişlikte 16/24, turuncu ve altı çizili (`.info-row__links`) */
.guide-section--spotlight .guide-links__link {
  color: var(--color-primary);
}

@media (hover: hover) {
  .guide-section--spotlight .guide-links__link:hover {
    color: var(--color-primary-dark);
  }
}

/* Metnin hemen altındaki bağlantılar <1200 24px sonra (16px aralık + 8px; `.info-row__text`) */
.guide-section--inline-links > .guide-links {
  margin-top: var(--space-2);
}

/* Büyük grup başlığı: sayfa başlığı ölçüleri (info layout `.info-page__title`) */
.guide-section--group .guide-section__title {
  font-size: var(--fs-4xl);
  line-height: 2.75rem;
  text-wrap: balance;
}

@media (min-width: 720px) {
  .guide-section--group .guide-section__title {
    max-width: 42rem;
    font-size: var(--fs-5xl);
    line-height: 3.5rem;
  }
}

@media (min-width: 1200px) {
  .guide-section--spotlight {
    --guide-part-gap: var(--space-8);
  }

  .guide-section--spotlight .guide-section__title {
    font-size: var(--fs-3xl);
    line-height: 2.5rem;
  }

  .guide-section--spotlight .guide-section__title:not(:last-child),
  .guide-section--spotlight .guide-section__text:not(:last-child) {
    margin-bottom: var(--space-4);
  }

  .guide-section--group .guide-section__title {
    max-width: 60rem;
    font-size: 4rem;
    line-height: 4.5rem;
  }

  .guide-section__bullets {
    margin-top: var(--space-8);
    padding-left: var(--space-6);
  }

  .guide-section__bullet {
    font-size: var(--fs-md);
    line-height: 1.5rem;
  }

  /* İki eşit sütun, 24px ara; metnin görsele bakan 24px iç boşluğu sütunun içinde (616 + 24 + 24 + 640) */
  .guide-section--spotlight.guide-section--media {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    column-gap: var(--space-6);
    align-items: start;
  }

  .guide-section--spotlight.guide-section--media .guide-section__body,
  .guide-section--inline-links > .guide-links {
    padding-right: var(--space-6);
  }

  .guide-section--spotlight.guide-section--media-start .guide-section__body,
  .guide-section--inline-links.guide-section--media-start > .guide-links {
    padding-right: 0;
    padding-left: var(--space-6);
  }

  /* Bağlantılar metin sütununda: görsel iki satıra yayılır, metin ilk satırda, bağlantılar kalan yerdedir */
  .guide-section--inline-links {
    grid-template-rows: auto 1fr;
  }

  .guide-section--inline-links .guide-section__media {
    grid-row: 1 / span 2;
  }

  .guide-section--inline-links > .guide-links {
    grid-row: 2;
    grid-column: 1;
    margin-top: 0;
  }

  .guide-section--inline-links.guide-section--media-start > .guide-links {
    grid-column: 2;
  }
}

/* ≥1600 (Profilo geniş ekran): gövde metni 16/24 */
@media (min-width: 1600px) {
  .guide-section--spotlight :is(.guide-section__text, .guide-tips__item, .guide-table__table) {
    font-size: var(--fs-md);
    line-height: 1.5rem;
  }
}
</style>
