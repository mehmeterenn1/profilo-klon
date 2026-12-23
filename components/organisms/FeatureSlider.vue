<script setup lang="ts">
/**
 * FeatureSlider — ana sayfa özellik kartları slider'ı (XXL buzdolabı, kendini temizleyen filtre, 11 kg kapasite ...).
 *
 * - Kartlar `FeatureCard` (4:3 görsel + başlık + metin + banner bağlantısı); `SliderTrack` ile mobil 1, tablet 2.2,
 *   masaüstü 3 kart görünür, altta ilerleme çubuğu. Oklar başlık satırının sağında (`CarouselControls`).
 * - `title` verilmezse Profilo'daki gibi görünür başlık çizilmez; bölüm yine de görünmez bir h2 ile adlandırılır
 *   (başlık hiyerarşisi ve ekran okuyucu gezinmesi için).
 * - `banners` boşsa hiçbir şey çizilmez.
 */
import { computed, useTemplateRef } from 'vue'
import type { Banner } from '~/types'
import type SliderTrack from '~/components/molecules/SliderTrack.vue'

const props = withDefaults(
  defineProps<{
    banners: Banner[]
    title?: string
  }>(),
  { title: undefined },
)

const FALLBACK_LABEL = 'Öne çıkan özellikler'

const slider = useTemplateRef<InstanceType<typeof SliderTrack>>('slider')

const label = computed(() => props.title?.trim() || FALLBACK_LABEL)
const canPrev = computed(() => slider.value?.canPrev ?? false)
const canNext = computed(() => slider.value?.canNext ?? true)
const controlsIdle = computed(() => (slider.value ? !slider.value.scrollable : false))
</script>

<template>
  <section v-if="banners.length > 0" class="feature-slider" :aria-label="label">
    <div class="feature-slider__header" :class="{ 'feature-slider__header--plain': !title }">
      <SectionHeader v-if="title" :title="title">
        <template #actions>
          <CarouselControls
            :class="{ 'feature-slider__controls--idle': controlsIdle }"
            :can-prev="canPrev"
            :can-next="canNext"
            :label="`${label} kaydırma kontrolleri`"
            @prev="slider?.prev()"
            @next="slider?.next()"
          />
        </template>
      </SectionHeader>
      <template v-else>
        <h2 class="visually-hidden">{{ label }}</h2>
        <CarouselControls
          :class="{ 'feature-slider__controls--idle': controlsIdle }"
          :can-prev="canPrev"
          :can-next="canNext"
          :label="`${label} kaydırma kontrolleri`"
          @prev="slider?.prev()"
          @next="slider?.next()"
        />
      </template>
    </div>

    <SliderTrack
      ref="slider"
      :ariaLabel="label"
      :per-view="{ mobile: 1, tablet: 2.2, desktop: 3 }"
      gap="var(--feature-slider-gap)"
      :show-controls="false"
    >
      <FeatureCard
        v-for="banner in banners"
        :key="banner.id"
        class="feature-slider__card"
        :title="banner.title"
        :text="banner.text"
        :image="banner.image"
        :to="banner.link || undefined"
        :cta-label="banner.ctaLabel || undefined"
      />
    </SliderTrack>
  </section>
</template>

<style scoped>
.feature-slider {
  --feature-slider-gap: var(--space-4);

  min-width: 0;
}

/* Görünür başlık yokken oklar sağa yaslı tek satır */
.feature-slider__header--plain {
  display: flex;
  justify-content: flex-end;
  margin-bottom: var(--space-5);
}

.feature-slider__controls--idle {
  visibility: hidden;
}

/* Profilo kartı: ince kenarlıklı çerçeve, görsel kenardan kenara, metin iç boşluklu */
.feature-slider .feature-slider__card {
  overflow: hidden;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-sm);
  background: var(--color-surface);
}

.feature-slider .feature-slider__card :deep(.feature-card__media) {
  border-radius: 0;
}

.feature-slider .feature-slider__card :deep(.feature-card__body) {
  padding: var(--space-4) var(--space-4) var(--space-3);
}

.feature-slider .feature-slider__card :deep(.feature-card__title) {
  font-size: var(--fs-xl);
}

@media (min-width: 720px) {
  .feature-slider {
    --feature-slider-gap: var(--space-5);
  }

  .feature-slider__header--plain {
    margin-bottom: var(--space-8);
  }
}

@media (min-width: 1200px) {
  .feature-slider {
    --feature-slider-gap: var(--space-6);
  }

  .feature-slider__header--plain {
    margin-bottom: var(--space-12);
  }

  .feature-slider .feature-slider__card :deep(.feature-card__body) {
    padding: var(--space-5) var(--space-4) var(--space-4);
  }

  .feature-slider .feature-slider__card :deep(.feature-card__title) {
    font-size: var(--fs-2xl);
  }
}
</style>
