<script setup lang="ts">
/**
 * GuideCard — satın alma rehberi satırı (molekül: yalnız props; store/API kullanmaz).
 *
 * Profilo "Satın Alma Rehberleri" listesindeki metin / görsel satırı: başlık (h2/h3), özet ve turuncu altı çizili
 * bağlantı + 16:9 görsel. <1200 alt alta (görsel üstte tam genişlik, 16px ara); ≥1200 iki eşit sütun
 * (1440'ta metin 616 + görsel 640×360, 24px ara), `reverse` ile görsel solda (liste satırları dönüşümlü).
 * - Satır metinleri veriden gelir: başlık `cardTitle` (ör. "Buzdolapları"; yoksa `title`), metin `intro` (yoksa
 *   `summary`), bağlantı `cardCta` (ör. "Buzdolabı rehberi için tıklayın"; yoksa `ctaLabel`). Bağlantının erişilebilir
 *   adı görünen metinle başlar ve rehberin tam başlığıyla sürer (aynı metinli bağlantılar ayırt edilsin).
 * - Görsel de rehbere bağlanır (fareyle tıklanabilir); klavye ve ekran okuyucu için tek odak noktası metin
 *   bağlantısıdır → görsel bağlantısı `tabindex="-1"` + `aria-hidden`.
 * - info layout'unun `.prose` alanında kullanıldığından başlık ve paragraf boşlukları açıkça sıfırlanır.
 */
import { computed, useId } from 'vue'
import type { BuyingGuideSummary } from '~/types'
import { guidePath } from '~/utils/guide'

const props = withDefaults(
  defineProps<{
    guide: BuyingGuideSummary
    /** Başlık düzeyi: sayfa H1'inin hemen altında 2, bir bölüm başlığı (h2) altında 3 */
    headingLevel?: 2 | 3
    /** Görsel solda (≥1200; dönüşümlü satırlar için) */
    reverse?: boolean
    ctaLabel?: string
  }>(),
  { headingLevel: 3, reverse: false, ctaLabel: 'Rehberi oku' },
)

const titleId = useId()
const href = computed(() => guidePath(props.guide.slug))
const headingTag = computed(() => (props.headingLevel === 2 ? 'h2' : 'h3'))
const heading = computed(() => props.guide.cardTitle ?? props.guide.title)
const text = computed(() => props.guide.intro ?? props.guide.summary)
const cta = computed(() => props.guide.cardCta ?? props.ctaLabel)
</script>

<template>
  <article class="guide-card" :class="{ 'guide-card--reverse': reverse }" :aria-labelledby="titleId">
    <div class="guide-card__text">
      <div class="guide-card__body">
        <component :is="headingTag" :id="titleId" class="guide-card__title">{{ heading }}</component>
        <p class="guide-card__summary">{{ text }}</p>
      </div>
      <NuxtLink :to="href" class="guide-card__link" :aria-label="`${cta}: ${guide.title}`">{{ cta }}</NuxtLink>
    </div>

    <NuxtLink :to="href" class="guide-card__media" tabindex="-1" aria-hidden="true">
      <BaseImage
        :src="guide.image"
        :alt="guide.imageAlt"
        :width="guide.imageWidth"
        :height="guide.imageHeight"
        ratio="16/9"
        fit="cover"
        sizes="(min-width: 1200px) 640px, 100vw"
        class="guide-card__image"
      />
    </NuxtLink>
  </article>
</template>

<style scoped>
.guide-card {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
  min-width: 0;
  color: var(--color-text);
}

/* ---- Görsel (<1200 metnin üstünde) ---- */
.guide-card__media {
  display: block;
  order: -1;
  min-width: 0;
}

.guide-card__image {
  display: block;
  width: 100%;
}

/* ---- Metin (Profilo zengin metin: başlık → paragraf 8px, metin → bağlantı 24px; ≥1200 16 / 32px) ---- */
.guide-card__text {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: var(--space-6);
  min-width: 0;
}

.guide-card__body > * {
  margin: 0;
}

.guide-card__body > * + * {
  margin-top: var(--space-2);
}

.guide-card__title {
  color: var(--color-text);
  font-size: var(--fs-xl);
  font-weight: var(--fw-semibold);
  line-height: 2rem;
  hyphens: auto;
}

.guide-card__summary {
  color: var(--color-text);
  font-size: var(--fs-sm);
  line-height: 1.25rem;
}

/* Profilo: turuncu, altı çizili metin bağlantısı (16/24) */
.guide-card__link {
  color: var(--color-primary);
  font-size: var(--fs-md);
  line-height: 1.5rem;
  text-decoration: underline;
  text-underline-offset: 0.15em;
  transition: color var(--transition-fast);
}

@media (hover: hover) {
  .guide-card__link:hover {
    color: var(--color-primary-dark);
  }
}

.guide-card__link:active {
  color: var(--color-primary-pressed);
}

/* ≥1200: iki eşit ızgara sütunu (1440: 640 + 24 + 640); metnin görsele bakan 24px iç boşluğu sütunun içinde kalır */
@media (min-width: 1200px) {
  .guide-card {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    align-items: start;
    gap: var(--space-6);
  }

  .guide-card__media {
    order: 0;
  }

  .guide-card--reverse .guide-card__media {
    grid-row: 1;
    grid-column: 1;
  }

  .guide-card--reverse .guide-card__text {
    grid-row: 1;
    grid-column: 2;
  }

  .guide-card__text {
    gap: var(--space-8);
    padding-right: var(--space-6);
  }

  .guide-card--reverse .guide-card__text {
    padding-right: 0;
    padding-left: var(--space-6);
  }

  .guide-card__body > * + * {
    margin-top: var(--space-4);
  }

  .guide-card__title {
    font-size: var(--fs-3xl);
    line-height: 2.5rem;
  }
}

@media (min-width: 1600px) {
  .guide-card__summary {
    font-size: var(--fs-md);
    line-height: 1.5rem;
  }
}
</style>
