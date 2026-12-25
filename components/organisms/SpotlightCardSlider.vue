<script setup lang="ts">
/**
 * SpotlightCardSlider — Profilo "Öne Çıkanlar" kart bölümü: solda bölüm başlığı, sağda oklar, altında dikey kartlar
 * (SpotlightCard; mobil 1, tablet 2, masaüstü 3 kart, 16 → ≥1200 24px ara) ve ince kaydırma çubuğu. Kartların hepsi
 * sığıyorsa oklar ve çubuk çizilmez (kırılım başına CSS ile; hidrasyon farkı yok).
 */
import { computed, useTemplateRef } from 'vue'
import type { SpotlightCard as SpotlightCardData } from '~/types'
import type SliderTrack from '~/components/molecules/SliderTrack.vue'

const props = defineProps<{
  title: string
  cards: SpotlightCardData[]
}>()

/** Kırılım başına görünen kart sayısı */
const PER_VIEW = { mobile: 1, tablet: 2, desktop: 3 } as const

const slider = useTemplateRef<InstanceType<typeof SliderTrack>>('slider')
const canPrev = computed(() => slider.value?.canPrev ?? false)
const canNext = computed(() => slider.value?.canNext ?? true)
const fitClasses = computed(() => ({
  'spotlight-slider--fits-mobile': props.cards.length <= PER_VIEW.mobile,
  'spotlight-slider--fits-tablet': props.cards.length <= PER_VIEW.tablet,
  'spotlight-slider--fits-desktop': props.cards.length <= PER_VIEW.desktop,
}))
</script>

<template>
  <section class="spotlight-slider" :class="fitClasses" :aria-label="title">
    <div class="spotlight-slider__header">
      <h2 class="spotlight-slider__title">{{ title }}</h2>
      <CarouselControls
        class="spotlight-slider__controls"
        :can-prev="canPrev"
        :can-next="canNext"
        :label="`${title} kaydırma kontrolleri`"
        @prev="slider?.prev()"
        @next="slider?.next()"
      />
    </div>

    <SliderTrack
      ref="slider"
      :ariaLabel="`${title} kaydırıcısı`"
      :per-view="PER_VIEW"
      gap="var(--spotlight-slider-gap)"
      :show-controls="false"
      progress-variant="thumb"
    >
      <SpotlightCard
        v-for="card in cards"
        :key="card.to"
        :title="card.title"
        :image="card.image"
        :image-position="card.imagePosition"
        :to="card.to"
      />
    </SliderTrack>
  </section>
</template>

<style scoped>
.spotlight-slider {
  --spotlight-slider-gap: var(--space-4);

  min-width: 0;
}

.spotlight-slider__header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-4);
  margin-bottom: var(--space-6);
}

/* Profilo bölüm başlığı: 24/32 → ≥1200 32/40 */
.spotlight-slider__title {
  min-width: 0;
  margin: 0;
  color: var(--color-text);
  font-size: var(--fs-xl);
  font-weight: var(--fw-semibold);
  line-height: 2rem;
  hyphens: auto;
}

.spotlight-slider__controls {
  flex-shrink: 0;
}

.spotlight-slider--fits-mobile .spotlight-slider__controls {
  display: none;
}

@media (min-width: 720px) {
  .spotlight-slider__header {
    margin-bottom: var(--space-8);
  }

  .spotlight-slider--fits-tablet .spotlight-slider__controls {
    display: none;
  }
}

@media (min-width: 1200px) {
  .spotlight-slider {
    --spotlight-slider-gap: var(--space-6);
  }

  .spotlight-slider__header {
    margin-bottom: var(--space-12);
  }

  .spotlight-slider__title {
    font-size: var(--fs-3xl);
    line-height: 2.5rem;
  }

  .spotlight-slider--fits-desktop .spotlight-slider__controls {
    display: none;
  }
}
</style>
