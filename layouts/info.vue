<script setup lang="ts">
/**
 * Bilgi sayfaları şablonu (docs/ARCHITECTURE.md §14) — Profilo'nun spotlight / legal sayfaları gibi tek sütun:
 * AppHeader → `<main id="main">`: `.prose` içerik slotu + sayfa sonunda 4'lü bilgi kartları (InfoCardsSection) → AppFooter.
 * Profilo'da bu sayfalarda kırıntı, giriş paragrafı ya da "Bu bölümde" listesi yoktur; sayfa doğrudan H1 ile başlar.
 * - Kapsayıcı `.container-wide`: 1440'ta içerik x=68–1372 (1304px), Profilo ile aynı kenar.
 * - Dikey ritim Profilo'daki bölüm boşluğudur (X = 3rem / ≥720 4rem / ≥1200 5rem): başlık bölümünün üstü X,
 *   gövde bölümünün üstü/altı X, kart bölümünün üstü/altı X → son metin ile kartlar arası 2X, kartlar ile footer arası X.
 * - Sayfa tam genişlik kahraman görseliyle (InfoHero) başlıyorsa `definePageMeta({ layout: 'info', infoHero: true })`:
 *   üst boşluk kalkar → görsel doğrudan header'ın altına oturur. Sayfa tam genişlik bir kahramanla bitiyorsa
 *   `infoHeroEnd: true`: içeriğin alt bölüm boşluğu kalkar → kahraman ile kartlar arası tek X (kartların üst boşluğu).
 * - `infoCards: false`: sayfa sonundaki bilgi kartları ve `<main>`'in alt boşluğu çizilmez; footer'a kadarki boşluğu
 *   sayfanın son bölümü belirler (Profilo eski şablon satın alma rehberi detayları kartsızdır, kendi 3'lü servis
 *   yönlendirme şeridiyle biter; yeni şablonlu — `spotlight` — rehberde kartları sayfa kendisi çizer). Gerçek
 *   sitedeki diğer bilgi sayfalarının hepsinde 4'lü kart bandı vardır.
 * - Ortak zengin metin (Profilo "rich text") ve sayfa başlığı stilleri burada tanımlanır; sayfalar yalnız yapı kurar.
 * - Kahramanlı sayfaların metin / görsel satırları (`.info-rows` > `.info-row`; /contact, /about) da burada:
 *   Profilo'da <1200 alt alta (16:9 görsel üstte tam genişlik, 16px ara), ≥1200 iki eşit sütun (metin 616 + görsel
 *   640×360, 24px ara), ters satırda görsel solda. Satır CTA'sı BaseButton `size="sm-md"` (S 32px → ≥1200 M 48px).
 * - `<main>` `overflow-x: clip`: 100vw genişliğindeki bölümler yatay kaydırma çubuğu açmaz.
 * Template katmanı: yalnızca yerleşim — veri çekmez.
 */
import { computed } from 'vue'

const route = useRoute()
const hasHero = computed(() => route.meta.infoHero === true)
const hasHeroEnd = computed(() => route.meta.infoHeroEnd === true)
/** Varsayılan açık; yalnız `definePageMeta({ infoCards: false })` kapatır */
const hasInfoCards = computed(() => route.meta.infoCards !== false)
</script>

<template>
  <div class="layout-info">
    <a href="#main" class="skip-link">İçeriğe geç</a>
    <AppHeader />

    <main
      id="main"
      class="layout-info__main"
      :class="{
        'layout-info__main--hero': hasHero,
        'layout-info__main--hero-end': hasHeroEnd,
        'layout-info__main--no-cards': !hasInfoCards,
      }"
      tabindex="-1"
    >
      <div class="container-wide layout-info__content prose">
        <slot />
      </div>

      <div v-if="hasInfoCards" class="container-wide layout-info__cards">
        <InfoCardsSection />
      </div>
    </main>

    <AppFooter />
  </div>
</template>

<style scoped>
.layout-info {
  --info-section-space: var(--space-12);

  display: flex;
  flex-direction: column;
  min-height: 100vh;
  min-height: 100dvh;
}

.layout-info__main {
  flex: 1 0 auto;
  min-width: 0;
  overflow-x: clip;
  padding-bottom: var(--info-section-space);
}

/* Kartsız sayfa: footer'a kadarki boşluk sayfanın son bölümünden gelir */
.layout-info__main--no-cards {
  padding-bottom: 0;
}

.layout-info__main:focus {
  outline: none;
  box-shadow: none;
}

.layout-info__content {
  min-width: 0;
  padding-top: var(--info-section-space);
}

.layout-info__main--hero .layout-info__content {
  padding-top: 0;
}

.layout-info__cards {
  margin-top: calc(2 * var(--info-section-space));
}

/* Tam genişlik kahramanla biten sayfa (Profilo /mybenefits): kahraman ile kartlar arası yalnız kartların üst boşluğu */
.layout-info__main--hero-end .layout-info__cards {
  margin-top: var(--info-section-space);
}

/* ---- Sayfa başlığı (Profilo başlık bölümü: H1 36/44 → 42/56 → 64/72, dengeli satır kırılımı) ---- */
.layout-info__content :deep(.info-page__header) {
  margin: 0 0 var(--info-section-space);
}

.layout-info__content :deep(.info-page__title) {
  margin: 0;
  font-size: var(--fs-4xl);
  font-weight: var(--fw-semibold);
  line-height: 2.75rem;
  color: var(--color-text);
  text-wrap: balance;
  hyphens: auto;
}

/* ---- Zengin metin (Profilo rich text): bölüm başlığı 24/32 → 32/40, paragraf 14/20 → (≥1600) 16/24 ---- */
.layout-info__content :deep(.info-page__section + .info-page__section) {
  margin-top: var(--space-8);
}

.layout-info__content :deep(.info-page__section > *) {
  margin: 0;
}

.layout-info__content :deep(.info-page__section > * + *) {
  margin-top: var(--space-6);
}

.layout-info__content :deep(.info-page__section > p + p) {
  margin-top: var(--space-3);
}

.layout-info__content :deep(.info-page__section > :is(h2, h3) + *) {
  margin-top: var(--space-2);
}

.layout-info__content :deep(.info-page__section h2) {
  font-size: var(--fs-xl);
  font-weight: var(--fw-semibold);
  line-height: 2rem;
  color: var(--color-text);
  hyphens: auto;
}

/* Profilo garanti / yasal metin sayfaları: bölüm başlığı ayrı bir başlık gibi değil, kalın paragraf (14/20) gibi
   görünür ve bölümler tek bir metin akışı oluşturur (başlıklar anlamsal h2 olarak kalır) */
.layout-info__content :deep(.info-page--plain .info-page__section h2) {
  font-size: var(--fs-sm);
  font-weight: var(--fw-bold);
  line-height: 1.25rem;
}

.layout-info__content :deep(.info-page--plain .info-page__section + .info-page__section),
.layout-info__content :deep(.info-page--plain .info-page__section > :is(h2, h3) + *) {
  margin-top: var(--space-3);
}

.layout-info__content :deep(.info-page__section h3) {
  margin: 0;
  font-size: var(--fs-sm);
  font-weight: var(--fw-bold);
  line-height: 1.25rem;
  color: var(--color-text);
}

.layout-info__content :deep(.info-page__section :is(p, li, dt, dd)) {
  font-size: var(--fs-sm);
  line-height: 1.25rem;
  color: var(--color-text);
  hyphens: auto;
}

.layout-info__content :deep(.info-page__section :is(ul, ol)) {
  padding-left: var(--space-5);
}

.layout-info__content :deep(.info-page__section li + li) {
  margin-top: var(--space-1);
}

.layout-info__content :deep(.info-page__section a) {
  color: var(--color-primary);
  text-decoration: underline;
  text-underline-offset: 0.15em;
}

.layout-info__content :deep(.info-page__section a:hover) {
  color: var(--color-primary-dark);
}

/* ---- Zengin metin içi yapılar (birden çok sayfada): sade tablo, numaralı adımlar, terim listesi ---- */
.layout-info__content :deep(.info-table-wrap) {
  overflow-x: auto;
}

.layout-info__content :deep(.info-table) {
  width: 100%;
  border-collapse: collapse;
}

.layout-info__content :deep(.info-table :is(th, td)) {
  padding: var(--space-3) var(--space-4) var(--space-3) 0;
  border-bottom: 1px solid var(--color-border-soft);
  color: var(--color-text);
  font-size: var(--fs-sm);
  line-height: 1.25rem;
  text-align: left;
  vertical-align: top;
}

.layout-info__content :deep(.info-table thead th) {
  font-weight: var(--fw-bold);
}

.layout-info__content :deep(.info-table tbody th) {
  font-weight: var(--fw-semibold);
}

.layout-info__content :deep(.info-table__num) {
  white-space: nowrap;
}

/* Yığılan tablo (mobil önce): satırlar alt alta "etiket: değer"; ≥720 normal tablo */
.layout-info__content :deep(.info-table--stack thead) {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip: rect(0 0 0 0);
}

.layout-info__content :deep(.info-table--stack tr) {
  display: block;
  padding-block: var(--space-3);
  border-bottom: 1px solid var(--color-border-soft);
}

.layout-info__content :deep(.info-table--stack :is(th, td)) {
  display: block;
  padding: 0;
  border: 0;
}

.layout-info__content :deep(.info-table--stack td[data-label]::before) {
  content: attr(data-label) ': ';
  font-weight: var(--fw-semibold);
}

.layout-info__content :deep(.info-steps) {
  list-style: decimal;
}

.layout-info__content :deep(.info-steps__item + .info-steps__item) {
  margin-top: var(--space-3);
}

.layout-info__content :deep(.info-steps__text) {
  margin: 0;
}

.layout-info__content :deep(.info-terms) {
  margin: 0;
}

.layout-info__content :deep(.info-terms__row + .info-terms__row) {
  margin-top: var(--space-3);
}

.layout-info__content :deep(.info-terms dt) {
  font-weight: var(--fw-bold);
}

.layout-info__content :deep(.info-terms dd) {
  margin: 0;
}

/* ---- Metin / görsel satırları (Profilo "image + text" bileşeni; kahramanlı sayfalar) ----
   <1200 alt alta: 16:9 görsel üstte (tam genişlik), 16px ara, metin; ≥1200 iki sütunlu ızgara (aşağıda) */
.layout-info__content :deep(.info-rows) {
  display: flex;
  flex-direction: column;
  gap: var(--space-8);
  padding-top: var(--info-section-space);
}

.layout-info__content :deep(.info-row) {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
}

.layout-info__content :deep(.info-row__media) {
  order: -1;
  min-width: 0;
}

.layout-info__content :deep(.info-row__image) {
  display: block;
  width: 100%;
}

.layout-info__content :deep(.info-row__text) {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: var(--space-6);
  min-width: 0;
}

.layout-info__content :deep(.info-row__body > *) {
  margin: 0;
}

.layout-info__content :deep(.info-row__body > * + *) {
  margin-top: var(--space-6);
}

.layout-info__content :deep(.info-row__body > p + p) {
  margin-top: var(--space-3);
}

.layout-info__content :deep(.info-row__body > :is(h2, h3) + *) {
  margin-top: var(--space-2);
}

.layout-info__content :deep(.info-row__title) {
  color: var(--color-text);
  font-size: var(--fs-xl);
  font-weight: var(--fw-semibold);
  line-height: 2rem;
  hyphens: auto;
}

.layout-info__content :deep(.info-row__body :is(p, li)) {
  color: var(--color-text);
  font-size: var(--fs-sm);
  line-height: 1.25rem;
  hyphens: auto;
}

.layout-info__content :deep(.info-row__body :is(p, li) a),
.layout-info__content :deep(.info-row__links a) {
  color: var(--color-primary);
  text-decoration: underline;
  text-underline-offset: 0.15em;
}

.layout-info__content :deep(.info-row__body :is(p, li) a:hover),
.layout-info__content :deep(.info-row__links a:hover) {
  color: var(--color-primary-dark);
}

/* Profilo: satır sonundaki bağlantı listesi 16/24, aralarında 8px */
.layout-info__content :deep(.info-row__links) {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
  margin: 0;
  padding: 0;
  list-style: none;
}

.layout-info__content :deep(.info-row__links li) {
  margin: 0;
  font-size: var(--fs-md);
  line-height: 1.5rem;
}

/* Görsel yerine etkileşimli içerik (form) olan satır: <1200 metin üstte, ≥1200 sağ sütunda */
.layout-info__content :deep(.info-row--text-first .info-row__media) {
  order: 0;
}

@media (min-width: 720px) {
  .layout-info {
    --info-section-space: var(--space-16);
  }

  .layout-info__content :deep(.info-rows) {
    gap: var(--space-16);
  }

  .layout-info__content :deep(.info-page__title) {
    max-width: 42rem;
    font-size: var(--fs-5xl);
    line-height: 3.5rem;
  }

  .layout-info__content :deep(.info-page__section + .info-page__section) {
    margin-top: var(--space-16);
  }

  .layout-info__content :deep(.info-table--stack thead) {
    position: static;
    width: auto;
    height: auto;
    overflow: visible;
    clip: auto;
  }

  .layout-info__content :deep(.info-table--stack tr) {
    display: table-row;
    padding-block: 0;
    border-bottom: 0;
  }

  .layout-info__content :deep(.info-table--stack :is(th, td)) {
    display: table-cell;
    padding: var(--space-3) var(--space-4) var(--space-3) 0;
    border-bottom: 1px solid var(--color-border-soft);
  }

  .layout-info__content :deep(.info-table--stack td[data-label]::before) {
    content: none;
  }
}

@media (min-width: 1200px) {
  .layout-info {
    --info-section-space: var(--space-20);
  }

  .layout-info__content :deep(.info-page__title) {
    max-width: 60rem;
    font-size: 4rem;
    line-height: 4.5rem;
  }

  .layout-info__content :deep(.info-page__section + .info-page__section) {
    margin-top: var(--space-20);
  }

  .layout-info__content :deep(.info-page__section > * + *) {
    margin-top: var(--space-8);
  }

  .layout-info__content :deep(.info-page__section > p + p),
  .layout-info__content :deep(.info-page__section > :is(h2, h3) + *) {
    margin-top: var(--space-4);
  }

  .layout-info__content :deep(.info-page__section h2) {
    font-size: var(--fs-3xl);
    line-height: 2.5rem;
  }

  .layout-info__content :deep(.info-rows) {
    gap: var(--space-20);
  }

  /* İki eşit ızgara sütunu (1440: 640 + 24 + 640); metnin görsele bakan 24px iç boşluğu sütunun içinde kalır */
  .layout-info__content :deep(.info-row) {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    align-items: start;
    gap: var(--space-6);
  }

  .layout-info__content :deep(.info-row__media) {
    order: 0;
  }

  .layout-info__content :deep(.info-row--reverse .info-row__media) {
    grid-row: 1;
    grid-column: 1;
  }

  .layout-info__content :deep(.info-row--reverse .info-row__text) {
    grid-row: 1;
    grid-column: 2;
  }

  .layout-info__content :deep(.info-row__text) {
    gap: var(--space-8);
    padding-right: var(--space-6);
  }

  .layout-info__content :deep(.info-row--reverse .info-row__text) {
    padding-right: 0;
    padding-left: var(--space-6);
  }

  .layout-info__content :deep(.info-row__body > * + *) {
    margin-top: var(--space-8);
  }

  .layout-info__content :deep(.info-row__body > p + p),
  .layout-info__content :deep(.info-row__body > :is(h2, h3) + *) {
    margin-top: var(--space-4);
  }

  .layout-info__content :deep(.info-row__title) {
    font-size: var(--fs-3xl);
    line-height: 2.5rem;
  }

  .layout-info__content :deep(.info-page--plain .info-page__section h2) {
    font-size: var(--fs-sm);
    line-height: 1.25rem;
  }

  .layout-info__content :deep(.info-steps__item + .info-steps__item),
  .layout-info__content :deep(.info-terms__row + .info-terms__row) {
    margin-top: var(--space-4);
  }

  .layout-info__content :deep(.info-page--plain .info-page__section + .info-page__section),
  .layout-info__content :deep(.info-page--plain .info-page__section > :is(h2, h3) + *) {
    margin-top: var(--space-4);
  }
}

/* ≥1600 (Profilo geniş ekran): gövde metni 16/24 */
@media (min-width: 1600px) {
  .layout-info__content :deep(.info-page__section :is(p, li, dt, dd)),
  .layout-info__content :deep(.info-row__body :is(p, li)),
  .layout-info__content :deep(.info-page__section h3),
  .layout-info__content :deep(.info-page--plain .info-page__section h2) {
    font-size: var(--fs-md);
    line-height: 1.5rem;
  }
}
</style>
