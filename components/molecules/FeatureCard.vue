<script setup lang="ts">
/**
 * FeatureCard — ana sayfa özellik kartı (FeatureSlider) ve seri/bilgi sayfalarındaki tanıtım kartları.
 * 4:3 görsel + başlık + metin + isteğe bağlı CTA (`to` verilirse; Profilo gibi turuncu çerçeveli 32px buton,
 * etiket `ctaLabel`, vars. "Daha fazla bilgi"; erişilebilir ad "<etiket>: <başlık>").
 * `to` varsa görsel de aynı sayfaya gider (fare kullanıcıları için; klavye sırasında tek bağlantı kalır).
 */
import { useId } from 'vue'

withDefaults(
  defineProps<{
    title: string
    text: string
    image: string
    to?: string
    ctaLabel?: string
  }>(),
  { to: undefined, ctaLabel: 'Daha fazla bilgi' },
)

const titleId = useId()
</script>

<template>
  <article class="feature-card" :aria-labelledby="titleId">
    <NuxtLink v-if="to" :to="to" class="feature-card__media" tabindex="-1" aria-hidden="true">
      <BaseImage class="feature-card__image" :src="image" :alt="title" ratio="4/3" fit="cover" />
    </NuxtLink>
    <div v-else class="feature-card__media">
      <BaseImage class="feature-card__image" :src="image" alt="" ratio="4/3" fit="cover" />
    </div>

    <div class="feature-card__body">
      <h3 :id="titleId" class="feature-card__title">{{ title }}</h3>
      <p class="feature-card__text">{{ text }}</p>
      <BaseButton
        v-if="to"
        class="feature-card__cta"
        :to="to"
        variant="outline"
        size="sm"
        :aria-label="`${ctaLabel}: ${title}`"
      >
        {{ ctaLabel }}
      </BaseButton>
    </div>
  </article>
</template>

<style scoped>
.feature-card {
  display: flex;
  flex-direction: column;
  height: 100%;
  min-width: 0;
  color: var(--color-text);
}

.feature-card__media {
  display: block;
  flex-shrink: 0;
  overflow: hidden;
  border-radius: var(--radius-md);
  background: var(--color-surface-alt);
}

.feature-card__image {
  transition: transform var(--transition);
}

@media (hover: hover) {
  a.feature-card__media:hover .feature-card__image {
    transform: scale(1.03);
  }
}

.feature-card__body {
  display: flex;
  flex: 1;
  flex-direction: column;
  align-items: flex-start;
  gap: var(--space-2);
  padding-top: var(--space-4);
}

.feature-card__title {
  font-size: var(--fs-lg);
  font-weight: var(--fw-semibold);
  line-height: var(--lh-tight);
  overflow-wrap: break-word;
}

.feature-card__text {
  color: var(--color-text-secondary);
  font-size: var(--fs-sm);
  line-height: var(--lh-normal);
}

/* Profilo ikincil CTA: turuncu çerçeveli 32px buton, 12px kalın metin (kartın dibine hizalı);
   görünmez genişletme ile 44px dokunma alanı */
.feature-card .feature-card__cta {
  --btn-height: 2rem;
  --btn-padding-x: var(--space-4);

  margin-top: auto;
  padding-block: 0;
  font-size: var(--fs-xs);
  font-weight: var(--fw-bold);
}

.feature-card .feature-card__cta::after {
  position: absolute;
  inset: -0.375rem 0;
  content: '';
}

/* Metinle buton arasında en az 16px (8px boşluk + 8px gap) */
.feature-card__text:has(+ .feature-card__cta) {
  margin-bottom: var(--space-2);
}

@media (min-width: 1200px) {
  .feature-card__text {
    font-size: var(--fs-md);
  }
}
</style>
