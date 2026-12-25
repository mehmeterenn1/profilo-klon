<script setup lang="ts">
/**
 * GuideImageSlider — satın alma rehberi bölümünün görselleri (molekül: yalnız props; store/API kullanmaz).
 *
 * - Tek görsel düz 16:9 resimdir. Birden çok görsel ince çerçeveli kaydırıcıdır: önceki / sonraki okları görselin
 *   üstünde (70×70, saydam), geçiş döngülü (son görselden sonra ilki), nokta göstergesi yok. Görselin sırası ekran
 *   okuyucuya duyurulur.
 * - 4:3–16:9 sahne fotoğrafları kutuyu doldurur; ürün çekimi gibi farklı oranlı görseller kırpılmadan sığdırılır.
 * - İlk görselle başlar (SSR çıktısıyla aynı); görseller değişirse yine ilk görsele döner.
 * - SliderTrack ve CarouselControls kullanılmaz: ikisi kart şeridi içindir (uçlarda durur, okları çerçevelidir ve
 *   içeriğin dışındadır); Profilo'nun rehber görseli döngülüdür, okları görselin üstüne biner.
 */
import { computed, ref, watch } from 'vue'
import type { GuideImage } from '~/types'

const props = withDefaults(
  defineProps<{
    images: GuideImage[]
    /** Kaydırıcı bölgesinin erişilebilir adı (tek görselde kullanılmaz) */
    label: string
    /** <img sizes>: görselin ekrandaki genişliği */
    sizes?: string
  }>(),
  { sizes: undefined },
)

const index = ref(0)

const slides = computed(() =>
  props.images.map(({ src, alt, width, height }) => {
    const ratio = width / height
    const fit: 'cover' | 'contain' = ratio >= 1.3 && ratio <= 1.95 ? 'cover' : 'contain'
    return { src, alt, width, height, fit, ratio: '16/9', sizes: props.sizes }
  }),
)

function move(step: 1 | -1): void {
  const count = slides.value.length
  index.value = (index.value + step + count) % count
}

watch(
  () => props.images,
  () => {
    index.value = 0
  },
)
</script>

<template>
  <BaseImage v-if="slides.length === 1" v-bind="slides[0]" />
  <div v-else class="guide-slider" role="region" aria-roledescription="carousel" :aria-label="label">
    <div class="guide-slider__viewport">
      <!-- Slaytlar liste değil: <li>'ye role="group" verilemez (SliderTrack ve ProductGallery ile aynı işaretleme). -->
      <div class="guide-slider__track" :style="{ transform: `translateX(-${index * 100}%)` }">
        <div
          v-for="(slide, slideIndex) in slides"
          :key="slide.src"
          class="guide-slider__slide"
          role="group"
          aria-roledescription="slayt"
          :aria-label="`${slideIndex + 1} / ${slides.length}`"
          :aria-hidden="slideIndex === index ? undefined : 'true'"
        >
          <BaseImage v-bind="slide" />
        </div>
      </div>
    </div>
    <button
      type="button"
      class="guide-slider__arrow guide-slider__arrow--prev"
      aria-label="Önceki görsel"
      @click="move(-1)"
    >
      <BaseIcon name="chevron-left-long" :size="40" :stroke-width="1" />
    </button>
    <button
      type="button"
      class="guide-slider__arrow guide-slider__arrow--next"
      aria-label="Sonraki görsel"
      @click="move(1)"
    >
      <BaseIcon name="chevron-right-long" :size="40" :stroke-width="1" />
    </button>
    <p class="visually-hidden" aria-live="polite" aria-atomic="true">Görsel {{ index + 1 }} / {{ slides.length }}</p>
  </div>
</template>

<style scoped>
/* 1px açık gri çerçeve; dikey iç boşluk 10px, bulunduğu sütun ≥ 430px ise 20px (yüzde: sütunun genişliği) */
.guide-slider {
  position: relative;
  padding-block: clamp(0.625rem, 100% - 26.25rem, 1.25rem);
  border: 1px solid var(--color-border);
  background: var(--color-surface);
}

.guide-slider__viewport {
  overflow: hidden;
}

.guide-slider__track {
  display: flex;
  transition: transform 0.4s ease;
}

.guide-slider__slide {
  flex: 0 0 100%;
  min-width: 0;
}

.guide-slider__arrow {
  position: absolute;
  top: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 4.375rem;
  height: 4.375rem;
  padding: 0;
  border: 0;
  border-radius: 0;
  background: transparent;
  color: var(--color-brand);
  cursor: pointer;
  transform: translateY(-50%);
  transition: color var(--transition-fast);
}

.guide-slider__arrow--prev {
  left: 1.5625rem;
}

.guide-slider__arrow--next {
  right: 1.5625rem;
}

@media (hover: hover) {
  .guide-slider__arrow:hover {
    color: var(--color-brand-dark);
  }
}

.guide-slider__arrow:focus-visible {
  outline: none;
  box-shadow: var(--focus-ring);
}
</style>
