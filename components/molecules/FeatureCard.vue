<script setup lang="ts">
/**
 * FeatureCard — Profilo tanıtım kartı. Kullanım: ana sayfanın özellik kartları ve rehber sonundaki yönlendirme kartları
 * (FeatureSlider), ürün ızgarasının arasındaki tanıtım kartı (ProductGrid `promo`).
 *
 * - İnce mavi-gri çerçeve, 4px köşe; kenardan kenara 4:3 görsel, altında başlık ve metin ('md' kartta en çok 3 ve 8,
 *   ≥720px 7 satır). Metin alanının üzerine gelince zemin açık griye döner, düğme vurgulanır.
 * - `size`: 'md' (vars., kaydırıcı kartı) başlık 24/32 → ≥1200 28/36 → ≥1600 32/40; iç boşluk 24·16px, ≥1600 32·24px;
 *   düğme S, ≥1600 M. 'lg' (ızgara hücresi) aynı büyük ölçülere ≥1200'de geçer.
 * - `to` verilirse kart bağlantıdır; `ctaLabel` de verilirse Profilo gibi turuncu çerçeveli düğme çizilir (erişilebilir
 *   ad "<etiket>: <başlık>"), verilmezse bağlantı başlıktadır (Profilo'daki düğmesiz bilgi kartları). İki durumda da
 *   bağlantının görünmez katmanı metin alanının tamamını kaplar; görsel de aynı sayfaya gider (fare kullanıcıları için;
 *   klavye sırasında kart başına tek bağlantı kalır).
 */
import { useId } from 'vue'

withDefaults(
  defineProps<{
    title: string
    text: string
    image: string
    to?: string
    ctaLabel?: string
    size?: 'md' | 'lg'
  }>(),
  { to: undefined, ctaLabel: undefined, size: 'md' },
)

const titleId = useId()
</script>

<template>
  <article
    class="feature-card"
    :class="[`feature-card--${size}`, { 'feature-card--link': to }]"
    :aria-labelledby="titleId"
  >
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
        :size="size === 'lg' ? 'sm-md' : 'sm-md-wide'"
        :aria-label="`${ctaLabel}: ${title}`"
      >
        {{ ctaLabel }}
      </BaseButton>
    </div>
  </article>
</template>

<style scoped>
.feature-card {
  --feature-gap: var(--space-2);
  --feature-padding: var(--space-6) var(--space-4);
  --feature-title-size: var(--fs-xl);
  --feature-title-line: 2rem;

  display: flex;
  flex-direction: column;
  height: 100%;
  min-width: 0;
  overflow: hidden;
  border: 1px solid var(--color-border-soft);
  border-radius: var(--radius-sm);
  background: var(--color-surface);
  color: var(--color-text);
}

.feature-card__media {
  display: block;
  flex-shrink: 0;
  overflow: hidden;
  background: var(--color-surface-alt);
}

.feature-card__body {
  position: relative;
  display: flex;
  flex: 1;
  flex-direction: column;
  align-items: flex-start;
  gap: var(--feature-gap);
  padding: var(--feature-padding);
  transition: background-color var(--transition);
}

/* En çok 3 satır, satırlara dengeli bölünür */
.feature-card__title {
  display: -webkit-box;
  overflow: hidden;
  font-size: var(--feature-title-size);
  font-weight: var(--fw-semibold);
  line-height: var(--feature-title-line);
  text-wrap: balance;
  overflow-wrap: break-word;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 3;
  line-clamp: 3;
}

.feature-card__title-link {
  color: inherit;
  text-decoration: none;
}

/* 16/24, metin renginin %80'i, en çok 8 satır (≥720px 7; dengeli) */
.feature-card__text {
  display: -webkit-box;
  overflow: hidden;
  color: color-mix(in srgb, var(--color-text) 80%, transparent);
  font-size: var(--fs-md);
  line-height: 1.5rem;
  text-wrap: balance;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 8;
  line-clamp: 8;
}

/* Metin grubu ile düğme arası en az 24px; düğme kartın dibine hizalı */
.feature-card__text:has(+ .feature-card__cta) {
  margin-bottom: calc(var(--space-6) - var(--feature-gap));
}

.feature-card .feature-card__cta {
  --btn-press: none;

  position: static;
  margin-top: auto;
}

/* Izgara kartının boyu serbesttir: yazı büyütülünce metin kesilmez, kart uzar */
.feature-card--lg .feature-card__title,
.feature-card--lg .feature-card__text {
  -webkit-line-clamp: none;
  line-clamp: none;
}

/* Genişletilmiş bağlantı: bağlantının (başlık ya da düğme) tıklama alanı metin alanının tamamı */
.feature-card .feature-card__cta::after,
.feature-card__title-link::after {
  position: absolute;
  inset: 0;
  content: '';
}

/* Odak halkası satır içi bağlantıda değil, metin alanının iç kenarında: kart taşmayı kırpar. Saydam çerçeve, halkanın
   çizilmediği forced-colors modunda sistem rengine boyanır. */
.feature-card__title-link:focus-visible {
  outline: none;
  box-shadow: none;
}

.feature-card__title-link:focus-visible::after {
  outline: 2px solid transparent;
  outline-offset: -2px;
  box-shadow:
    inset 0 0 0 2px var(--color-brand),
    inset 0 0 0 4px var(--color-surface);
}

@media (hover: hover) {
  .feature-card__body:hover {
    background: var(--color-surface-muted);
  }

  .feature-card__body:hover .feature-card__cta {
    border-color: var(--btn-border-hover);
    background: var(--btn-bg-hover);
    color: var(--btn-fg-hover);
  }
}

@media (min-width: 720px) {
  .feature-card--md .feature-card__text {
    -webkit-line-clamp: 7;
    line-clamp: 7;
  }
}

@media (min-width: 1200px) {
  .feature-card {
    --feature-title-size: var(--fs-2xl);
    --feature-title-line: 2.25rem;
  }

  .feature-card--lg {
    --feature-gap: var(--space-3);
    --feature-padding: var(--space-8) var(--space-6);
    --feature-title-size: var(--fs-3xl);
    --feature-title-line: 2.5rem;
  }
}

@media (min-width: 1600px) {
  .feature-card {
    --feature-gap: var(--space-3);
    --feature-padding: var(--space-8) var(--space-6);
    --feature-title-size: var(--fs-3xl);
    --feature-title-line: 2.5rem;
  }
}
</style>
