<script setup lang="ts">
/**
 * CampaignSlider — ana sayfa "Öne Çıkan Yenilikler" kampanya kartı slider'ı.
 *
 * - Başlık satırı: `SectionHeader` + sağda `CarouselControls` okları (SliderTrack'in dışa açtığı durumla).
 * - `SliderTrack` (oklar başlıkta olduğu için `:show-controls="false"`, altta ilerleme çubuğu): mobil 1, tablet 2.2,
 *   masaüstü 3 kart görünür; kartlar `CampaignCard` (layout card). Profilo'daki gibi kartlar ince kenarlıklı çerçeve içindedir.
 * - Kaydırılacak içerik yoksa (kartlar sığıyorsa) başlıktaki oklar gizlenir (yer tutmaya devam eder).
 * - `campaigns` boşsa hiçbir şey çizilmez (bölümü sayfa yönetir).
 */
import { computed, useTemplateRef } from 'vue'
import type { Campaign } from '~/types'
import type SliderTrack from '~/components/molecules/SliderTrack.vue'

const props = withDefaults(
  defineProps<{
    campaigns: Campaign[]
    title?: string
  }>(),
  { title: 'Öne Çıkan Yenilikler' },
)

const slider = useTemplateRef<InstanceType<typeof SliderTrack>>('slider')

const canPrev = computed(() => slider.value?.canPrev ?? false)
const canNext = computed(() => slider.value?.canNext ?? true)
const controlsIdle = computed(() => slider.value ? !slider.value.scrollable : false)
const hasCampaigns = computed(() => props.campaigns.length > 0)
</script>

<template>
  <section v-if="hasCampaigns" class="campaign-slider" :aria-label="title">
    <SectionHeader :title="title" class="campaign-slider__header">
      <template #actions>
        <CarouselControls
          class="campaign-slider__controls"
          :class="{ 'campaign-slider__controls--idle': controlsIdle }"
          :can-prev="canPrev"
          :can-next="canNext"
          :label="`${title} kaydırma kontrolleri`"
          @prev="slider?.prev()"
          @next="slider?.next()"
        />
      </template>
    </SectionHeader>

    <SliderTrack
      ref="slider"
      class="campaign-slider__track"
      :ariaLabel="title"
      :per-view="{ mobile: 1, tablet: 2.2, desktop: 3 }"
      gap="var(--campaign-slider-gap)"
      :show-controls="false"
    >
      <CampaignCard
        v-for="campaign in campaigns"
        :key="campaign.slug"
        class="campaign-slider__card"
        :campaign="campaign"
        layout="card"
      />
    </SliderTrack>
  </section>
</template>

<style scoped>
.campaign-slider {
  --campaign-slider-gap: var(--space-4);

  min-width: 0;
}

.campaign-slider__controls--idle {
  visibility: hidden;
}

/* Oklar dar ekranda da başlıkla aynı satırda kalsın (başlık gerekirse kendi içinde satır kırar) */
.campaign-slider .campaign-slider__header {
  flex-wrap: nowrap;
  align-items: center;
}

/* Profilo kartı: ince kenarlıklı çerçeve, görsel kenardan kenara, metin iç boşluklu */
.campaign-slider .campaign-slider__card {
  overflow: hidden;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-sm);
  background: var(--color-surface);
}

.campaign-slider .campaign-slider__card :deep(.campaign-card__media) {
  border-radius: 0;
}

.campaign-slider .campaign-slider__card :deep(.campaign-card__body) {
  padding: var(--space-4) var(--space-4) var(--space-5);
}

.campaign-slider .campaign-slider__card :deep(.campaign-card__title) {
  font-size: var(--fs-xl);
}

.campaign-slider .campaign-slider__card :deep(.campaign-card__summary) {
  font-size: var(--fs-md);
}

@media (min-width: 720px) {
  .campaign-slider {
    --campaign-slider-gap: var(--space-5);
  }
}

@media (min-width: 1200px) {
  .campaign-slider {
    --campaign-slider-gap: var(--space-6);
  }

  .campaign-slider .campaign-slider__card :deep(.campaign-card__body) {
    padding: var(--space-5) var(--space-4) var(--space-6);
  }

  .campaign-slider .campaign-slider__card :deep(.campaign-card__title) {
    font-size: var(--fs-2xl);
  }
}
</style>
