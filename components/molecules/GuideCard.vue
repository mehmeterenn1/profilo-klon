<script setup lang="ts">
/**
 * GuideCard — satın alma rehberi kartı (molekül: yalnız props; store/API kullanmaz).
 *
 * - 16:9 görsel (fareyle tıklanabilir; klavye ve ekran okuyucu için tek odak noktası CTA'dır → görsel bağlantısı
 *   `tabindex="-1"` + `aria-hidden`), isteğe bağlı kategori üst başlığı, başlık (h2/h3), 3 satırlık özet,
 *   saat ikonlu okuma süresi ve kartın dibine hizalı "Rehberi oku" butonu (CampaignCard deseni).
 * - Izgarada yan yana kartların butonları aynı hizada kalır (kart `height: 100%`, buton `margin-top: auto`).
 * - info layout'unun `.prose` alanında da kullanıldığından başlık ve paragraf boşlukları açıkça sıfırlanır.
 */
import { computed, useId } from 'vue'
import type { BuyingGuideSummary } from '~/types'
import { formatGuideReadingTime, guidePath } from '~/utils/guide'

const props = withDefaults(
  defineProps<{
    guide: BuyingGuideSummary
    /** Başlık düzeyi: sayfa H1'inin hemen altındaki ızgarada 2, bir bölüm (h2) altında 3 */
    headingLevel?: 2 | 3
    /** Kategori adı (ör. "Çamaşır Makinesi") — verilmezse üst başlık çizilmez */
    categoryLabel?: string
    ctaLabel?: string
  }>(),
  { headingLevel: 3, categoryLabel: undefined, ctaLabel: 'Rehberi oku' },
)

const titleId = useId()
const href = computed(() => guidePath(props.guide.slug))
const headingTag = computed(() => (props.headingLevel === 2 ? 'h2' : 'h3'))
const readingTime = computed(() => formatGuideReadingTime(props.guide.readingMinutes))
</script>

<template>
  <article class="guide-card" :aria-labelledby="titleId">
    <NuxtLink :to="href" class="guide-card__media" tabindex="-1" aria-hidden="true">
      <BaseImage
        :src="guide.image"
        :alt="guide.imageAlt"
        :width="guide.imageWidth"
        :height="guide.imageHeight"
        ratio="16/9"
        fit="cover"
        class="guide-card__image"
      />
    </NuxtLink>

    <div class="guide-card__body">
      <p v-if="categoryLabel" class="guide-card__eyebrow">{{ categoryLabel }}</p>
      <component :is="headingTag" :id="titleId" class="guide-card__title">{{ guide.title }}</component>
      <p class="guide-card__summary">{{ guide.summary }}</p>
      <p class="guide-card__meta">
        <BaseIcon name="clock" :size="16" class="guide-card__meta-icon" />
        <span>{{ readingTime }}</span>
      </p>
      <BaseButton :to="href" variant="outline" size="sm" class="guide-card__cta" :aria-label="`${ctaLabel}: ${guide.title}`">
        {{ ctaLabel }}
      </BaseButton>
    </div>
  </article>
</template>

<style scoped>
.guide-card {
  display: flex;
  flex-direction: column;
  height: 100%;
  min-width: 0;
  color: var(--color-text);
}

/* ---- Görsel ---- */
.guide-card__media {
  display: block;
  flex-shrink: 0;
  overflow: hidden;
  border-radius: var(--radius-md);
  background: var(--color-surface-alt);
}

.guide-card__image {
  transition: transform var(--transition);
}

@media (hover: hover) {
  .guide-card__media:hover .guide-card__image {
    transform: scale(1.03);
  }
}

/* ---- Metin ---- */
.guide-card__body {
  display: flex;
  flex: 1;
  flex-direction: column;
  align-items: flex-start;
  gap: var(--space-2);
  min-width: 0;
  padding-top: var(--space-4);
}

.guide-card__eyebrow {
  margin: 0;
  color: var(--color-primary-strong);
  font-size: var(--fs-xs);
  font-weight: var(--fw-bold);
  line-height: var(--lh-tight);
  letter-spacing: 0.04em;
  text-transform: uppercase;
}

.guide-card .guide-card__title {
  margin: 0;
  font-size: var(--fs-lg);
  font-weight: var(--fw-semibold);
  line-height: var(--lh-tight);
  overflow-wrap: break-word;
}

.guide-card__summary {
  display: -webkit-box;
  margin: 0;
  overflow: hidden;
  color: var(--color-text-secondary);
  font-size: var(--fs-sm);
  line-height: var(--lh-normal);
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 3;
  line-clamp: 3;
}

.guide-card__meta {
  display: inline-flex;
  align-items: center;
  gap: var(--space-2);
  margin: 0 0 var(--space-2);
  color: var(--color-text-secondary);
  font-size: var(--fs-xs);
  line-height: var(--lh-tight);
}

.guide-card__meta-icon {
  flex-shrink: 0;
  color: var(--color-primary);
}

/* Profilo ikincil CTA: 32px yükseklik, 12px kalın metin; görünmez genişletme ile 44px dokunma alanı */
.guide-card .guide-card__cta {
  --btn-height: 2rem;
  --btn-padding-x: var(--space-4);

  margin-top: auto;
  padding-block: 0;
  font-size: var(--fs-xs);
  font-weight: var(--fw-bold);
}

.guide-card .guide-card__cta::after {
  position: absolute;
  inset: -0.375rem 0;
  content: '';
}
</style>
