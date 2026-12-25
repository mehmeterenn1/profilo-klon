<script setup lang="ts">
/**
 * SpotlightCard — Profilo "Öne Çıkanlar" kartı: dikey (4:5) görsel, altında koyulaşan geçişin üstünde beyaz başlık ve
 * turuncu "Ayrıntılı Bilgi" düğmesi. Kartın tamamı tıklanır (düğmenin görünmez katmanı kartı kaplar); klavye sırasında
 * kart başına tek bağlantı vardır. Kullanım: SpotlightCardSlider (/spotlight/:slug sayfaları).
 */
import type { GuideImage } from '~/types'

withDefaults(
  defineProps<{
    title: string
    image: GuideImage
    to: string
    /** Dikey kırpmada görselin odak noktası (CSS object-position) */
    imagePosition?: string
    ctaLabel?: string
  }>(),
  { imagePosition: '50% 50%', ctaLabel: 'Ayrıntılı Bilgi' },
)
</script>

<template>
  <article class="spotlight-card" :style="{ '--spotlight-card-position': imagePosition }">
    <BaseImage
      :src="image.src"
      :alt="image.alt"
      :width="image.width"
      :height="image.height"
      ratio="4/5"
      fit="cover"
      sizes="(min-width: 1200px) 420px, (min-width: 720px) 50vw, 100vw"
      class="spotlight-card__image"
    />
    <div class="spotlight-card__body">
      <h3 class="spotlight-card__title">{{ title }}</h3>
      <BaseButton :to="to" size="sm" class="spotlight-card__cta" :aria-label="`${ctaLabel}: ${title}`">
        {{ ctaLabel }}
      </BaseButton>
    </div>
  </article>
</template>

<style scoped>
.spotlight-card {
  position: relative;
  height: 100%;
  min-width: 0;
  overflow: hidden;
  border-radius: var(--radius-sm);
  background: var(--color-surface-alt);
}

.spotlight-card__image {
  display: block;
  width: 100%;
  height: 100%;
}

.spotlight-card__image :deep(img) {
  object-position: var(--spotlight-card-position);
}

/* Metnin okunması için görselin alt yarısı koyulaşır (Profilo'daki bulanık koyu zemin) */
.spotlight-card__body {
  position: absolute;
  inset: auto 0 0;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: var(--space-4);
  padding: var(--space-20) var(--space-6) var(--space-8);
  background: linear-gradient(to top, rgb(0 0 0 / 72%), rgb(0 0 0 / 48%) 55%, transparent);
}

.spotlight-card__title {
  display: -webkit-box;
  overflow: hidden;
  margin: 0;
  color: var(--color-text-inverse);
  font-size: var(--fs-xl);
  font-weight: var(--fw-semibold);
  line-height: 2rem;
  overflow-wrap: break-word;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 3;
  line-clamp: 3;
}

/* Genişletilmiş bağlantı: tıklama alanı kartın tamamı */
.spotlight-card .spotlight-card__cta {
  --btn-press: none;

  position: static;
}

.spotlight-card .spotlight-card__cta::after {
  position: absolute;
  inset: 0;
  content: '';
}

.spotlight-card:hover .spotlight-card__title {
  text-decoration: underline;
  text-underline-offset: 0.15em;
}

@media (min-width: 1200px) {
  .spotlight-card__title {
    font-size: var(--fs-2xl);
    line-height: 2.25rem;
  }
}
</style>
