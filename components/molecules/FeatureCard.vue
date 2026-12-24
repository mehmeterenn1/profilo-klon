<script setup lang="ts">
/**
 * FeatureCard — ana sayfa özellik kartı (FeatureSlider).
 * 4:3 görsel + başlık + metin. `to` verilirse kart bağlantıdır:
 * - `ctaLabel` de verilirse Profilo gibi turuncu çerçeveli CTA düğmesi (erişilebilir ad "<etiket>: <başlık>");
 * - `ctaLabel` yoksa görünür düğme çizilmez (Profilo'daki düğmesiz bilgi kartları), bağlantı başlıktadır.
 * Her iki durumda da bağlantının görünmez katmanı metin alanının tamamını kaplar; görsel de aynı sayfaya gider
 * (fare kullanıcıları için; klavye sırasında kart başına tek bağlantı kalır).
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
  { to: undefined, ctaLabel: undefined },
)

const titleId = useId()
</script>

<template>
  <article class="feature-card" :class="{ 'feature-card--link': to }" :aria-labelledby="titleId">
    <NuxtLink v-if="to" :to="to" class="feature-card__media" tabindex="-1" aria-hidden="true">
      <BaseImage class="feature-card__image" :src="image" :alt="title" ratio="4/3" fit="cover" />
    </NuxtLink>
    <div v-else class="feature-card__media">
      <BaseImage class="feature-card__image" :src="image" alt="" ratio="4/3" fit="cover" />
    </div>

    <div class="feature-card__body">
      <h3 :id="titleId" class="feature-card__title">
        <NuxtLink v-if="to && !ctaLabel" :to="to" class="feature-card__title-link">{{ title }}</NuxtLink>
        <template v-else>{{ title }}</template>
      </h3>
      <p class="feature-card__text">{{ text }}</p>
      <BaseButton
        v-if="to && ctaLabel"
        class="feature-card__cta"
        :to="to"
        variant="outline"
        size="sm-md-wide"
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

.feature-card__body {
  position: relative;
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

.feature-card__title-link {
  color: inherit;
  text-decoration: none;
}

.feature-card__text {
  color: var(--color-text-secondary);
  font-size: var(--fs-sm);
  line-height: var(--lh-normal);
}

/* Profilo ikincil CTA = BaseButton `sm-md-wide` (turuncu çerçeveli; 1600px altında S 32px, 12/16 yarı kalın,
   ≥1600 M 48px, 14/20; kartın dibine hizalı) */
.feature-card .feature-card__cta {
  position: static;
  margin-top: auto;
}

/* Genişletilmiş bağlantı: bağlantının (başlık ya da CTA) tıklama alanı metin alanının tamamı */
.feature-card .feature-card__cta::after,
.feature-card__title-link::after {
  position: absolute;
  inset: 0;
  content: '';
}

.feature-card__title-link:focus-visible {
  outline: none;
}

.feature-card__title-link:focus-visible::after {
  box-shadow: var(--focus-ring);
}

/* Metinle buton arasında en az 24px (Profilo: metin grubu – düğme arası 1.5rem) */
.feature-card__text:has(+ .feature-card__cta) {
  margin-bottom: var(--space-4);
}

@media (min-width: 1200px) {
  .feature-card__text {
    font-size: var(--fs-md);
  }
}
</style>
