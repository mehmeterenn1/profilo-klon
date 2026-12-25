<script setup lang="ts">
/**
 * SpotlightContent — içerik ("spotlight") sayfasının blokları; veri türüne göre çizer:
 * - `rows`: metin + görsel satırları (info layout'undaki ortak `.info-rows` / `.info-row`); görselli satırlarda görsel
 *   sırayla sağda / solda, görselsiz satır tam genişlikte. Satırda paragraf, madde, "etiket: değer" listesi, düğme ve
 *   bağlantılar olabilir.
 * - `cards`: SpotlightCardSlider · `text`: zengin metin bölümü (`.info-page__section`) · `faq`: AccordionItem listesi.
 * Bloklar arası boşluk layout'un bölüm boşluğudur (48 / 64 / 80px). Yalnız props kullanır; veri çekmez.
 */
import type { SpotlightBlock, SpotlightRow, SpotlightRowsBlock } from '~/types'

defineProps<{ blocks: SpotlightBlock[] }>()

/** Satır görseli: <1200 tam genişlik (alt alta), ≥1200 640px sütun */
const IMAGE_SIZES = '(min-width: 1200px) 640px, 100vw'

/** Görselli satırların ikincisi, dördüncüsü ... ters dizilir (görsel solda) */
function isReversed(block: SpotlightRowsBlock, row: SpotlightRow): boolean {
  return block.rows.filter((item) => item.image).indexOf(row) % 2 === 1
}

/** 4:3–16:9 sahne fotoğrafları kutuyu doldurur; rozetler ve başka oranlı görseller (ör. geniş banner) kırpılmaz */
function imageFit(row: SpotlightRow): 'cover' | 'contain' {
  if (row.image?.src.startsWith('/images/badges/')) return 'contain'
  const ratio = row.image ? row.image.width / row.image.height : 1
  return ratio >= 1.3 && ratio <= 1.95 ? 'cover' : 'contain'
}
</script>

<template>
  <div class="spotlight-content">
    <template v-for="(block, blockIndex) in blocks" :key="blockIndex">
      <section v-if="block.type === 'rows'" class="spotlight-content__rows" :aria-label="block.title">
        <h2 v-if="block.title" class="spotlight-content__title">{{ block.title }}</h2>
        <div class="info-rows spotlight-content__list">
          <div
            v-for="row in block.rows"
            :key="row.title"
            class="info-row"
            :class="{ 'info-row--reverse': isReversed(block, row), 'spotlight-content__row--plain': !row.image }"
          >
            <div class="info-row__text">
              <div class="info-row__body">
                <component :is="block.title ? 'h3' : 'h2'" class="info-row__title">{{ row.title }}</component>
                <p v-for="(paragraph, index) in row.paragraphs" :key="index">{{ paragraph }}</p>
                <dl v-if="row.facts" class="spotlight-content__facts">
                  <div v-for="fact in row.facts" :key="fact.label">
                    <dt>{{ fact.label }}:</dt>
                    <dd>{{ fact.value }}</dd>
                  </div>
                </dl>
                <ul v-if="row.bullets">
                  <li v-for="(bullet, index) in row.bullets" :key="index">{{ bullet }}</li>
                </ul>
              </div>
              <ul v-if="row.links" class="info-row__links">
                <li v-for="link in row.links" :key="link.to + link.label">
                  <NuxtLink :to="link.to">{{ link.label }}</NuxtLink>
                </li>
              </ul>
              <BaseButton v-if="row.cta" :to="row.cta.to" variant="outline" size="sm-md">{{ row.cta.label }}</BaseButton>
            </div>
            <div v-if="row.image" class="info-row__media">
              <BaseImage
                :src="row.image.src"
                :alt="row.image.alt"
                :width="row.image.width"
                :height="row.image.height"
                ratio="16/9"
                :fit="imageFit(row)"
                :sizes="IMAGE_SIZES"
                class="info-row__image"
              />
            </div>
          </div>
        </div>
      </section>

      <SpotlightCardSlider v-else-if="block.type === 'cards'" :title="block.title" :cards="block.cards" />

      <section v-else-if="block.type === 'text'" class="info-page__section" :aria-label="block.title">
        <h2 v-if="block.title">{{ block.title }}</h2>
        <p v-for="(paragraph, index) in block.paragraphs" :key="index">{{ paragraph }}</p>
        <ul v-if="block.bullets">
          <li v-for="(bullet, index) in block.bullets" :key="index">{{ bullet }}</li>
        </ul>
        <ul v-if="block.links" class="spotlight-content__links">
          <li v-for="link in block.links" :key="link.to + link.label">
            <NuxtLink :to="link.to">{{ link.label }}</NuxtLink>
          </li>
        </ul>
      </section>

      <section v-else class="spotlight-content__faq" :aria-label="block.title">
        <h2 v-if="block.title" class="spotlight-content__title">{{ block.title }}</h2>
        <div class="spotlight-content__questions">
          <AccordionItem
            v-for="item in block.items"
            :key="item.question"
            :title="item.question"
            :heading-level="block.title ? 3 : 2"
          >
            <p class="spotlight-content__answer">{{ item.answer }}</p>
          </AccordionItem>
        </div>
      </section>
    </template>
  </div>
</template>

<style scoped>
/* Blok sınırları tek yerden: ortak satır / bölüm stillerinin kendi dış boşlukları burada sıfırlanır */
.spotlight-content {
  display: flex;
  flex-direction: column;
  gap: var(--info-section-space, var(--space-12));
  min-width: 0;
}

.spotlight-content > .info-page__section {
  margin: 0;
}

.spotlight-content .spotlight-content__list {
  padding-top: 0;
}

/* Bölüm başlığı: 24/32 → ≥1200 32/40 */
.spotlight-content__title {
  margin: 0 0 var(--space-6);
  color: var(--color-text);
  font-size: var(--fs-xl);
  font-weight: var(--fw-semibold);
  line-height: 2rem;
  hyphens: auto;
}

.spotlight-content__facts {
  display: flex;
  flex-direction: column;
  gap: var(--space-1);
}

.spotlight-content__facts :is(dt, dd) {
  display: inline;
  margin: 0;
  color: var(--color-text);
  font-size: var(--fs-sm);
  line-height: 1.25rem;
}

.spotlight-content__facts dt {
  margin-right: 0.25em;
  font-weight: var(--fw-semibold);
}

/* Bağlantılar metinle aynı hizada (info düzeninin liste girintisi yalnız maddeler içindir) */
.spotlight-content .info-page__section .spotlight-content__links {
  padding: 0;
  list-style: none;
}

/* SSS sayfasındaki gibi son sorunun altında ayırıcı çizgi yoktur */
.spotlight-content__questions > :last-child {
  border-bottom: 0;
}

.spotlight-content__answer {
  margin: 0;
}

@media (min-width: 1200px) {
  /* Görselsiz satır iki sütuna bölünmez */
  .spotlight-content .spotlight-content__row--plain {
    grid-template-columns: minmax(0, 60rem);
  }

  .spotlight-content__title {
    margin-bottom: var(--space-8);
    font-size: var(--fs-3xl);
    line-height: 2.5rem;
  }
}

@media (min-width: 1600px) {
  .spotlight-content__facts :is(dt, dd) {
    font-size: var(--fs-md);
    line-height: 1.5rem;
  }
}
</style>
