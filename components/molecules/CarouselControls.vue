<script setup lang="ts">
/**
 * CarouselControls — slider kontrolleri: ince ilerleme çubuğu (--color-accent) + Profilo kare okları
 * (mobil 32px / ≥720px 48px, 4px köşe; etkin: turuncu kenarlık + ok, sınırda: mavi-gri kenarlık + gri ok).
 *
 * - `progress` (0-1) verilirse soldaki çubuk görünen içerik oranını gösterir; verilmezse yalnızca oklar çizilir
 *   (ör. bölüm başlığının sağ üstünde, `SectionHeader` → `actions` slot'u).
 * - Oklar sınırdayken devre dışıdır (`canPrev` / `canNext`); `prev` / `next` yayar.
 * - `controls`: kaydırılan alanın id'si → okların `aria-controls` değeri (isteğe bağlı).
 * - Durum genelde `SliderTrack`'in dışa açtığı değerlerden gelir:
 *     <CarouselControls :can-prev="slider?.canPrev ?? false" :can-next="slider?.canNext ?? false"
 *                       @prev="slider?.prev()" @next="slider?.next()" />
 */
import { computed } from 'vue'

const props = withDefaults(
  defineProps<{
    canPrev: boolean
    canNext: boolean
    /** 0-1 arası; verilmezse ilerleme çubuğu çizilmez */
    progress?: number
    /** Kontrol grubunun erişilebilir adı */
    label?: string
    /** Kaydırılan öğenin id'si (aria-controls) */
    controls?: string
  }>(),
  { progress: undefined, label: 'Kaydırma kontrolleri', controls: undefined },
)

const emit = defineEmits<{
  prev: []
  next: []
}>()

const hasProgress = computed(() => typeof props.progress === 'number' && Number.isFinite(props.progress))
const progressPercent = computed(() => Math.min(Math.max(props.progress ?? 0, 0), 1) * 100)
</script>

<template>
  <div
    class="carousel-controls"
    :class="{ 'carousel-controls--with-progress': hasProgress }"
    role="group"
    :aria-label="label"
  >
    <div v-if="hasProgress" class="carousel-controls__progress" aria-hidden="true">
      <BaseProgressBar :value="progressPercent" :max="100" size="sm" class="carousel-controls__bar" />
    </div>

    <div class="carousel-controls__nav">
      <BaseIconButton
        icon="chevron-left"
        label="Önceki"
        variant="outline"
        class="carousel-controls__arrow"
        :disabled="!canPrev"
        :aria-controls="controls"
        @click="emit('prev')"
      />
      <BaseIconButton
        icon="chevron-right"
        label="Sonraki"
        variant="outline"
        class="carousel-controls__arrow"
        :disabled="!canNext"
        :aria-controls="controls"
        @click="emit('next')"
      />
    </div>
  </div>
</template>

<style scoped>
.carousel-controls {
  display: inline-flex;
  align-items: center;
  gap: var(--space-4);
}

.carousel-controls--with-progress {
  display: flex;
  width: 100%;
}

.carousel-controls__progress {
  flex: 1 1 auto;
  min-width: 0;
}

.carousel-controls .carousel-controls__bar {
  --progress-color: var(--color-accent);
}

.carousel-controls__nav {
  display: flex;
  flex-shrink: 0;
  gap: var(--space-4);
  margin-left: auto;
}

/* Profilo okları: kare (4px köşe), etkinken turuncu kenarlık + ok; sınırdayken mavi-gri kenarlık + gri ok.
   Mobilde 32px (görünmez genişletme ile 44px dokunma alanı), ≥720px'te 48px. */
.carousel-controls__nav .carousel-controls__arrow {
  --ib-size: 2rem;
  --ib-icon: 1rem;

  border-color: var(--color-primary);
  border-radius: var(--radius-sm);
  color: var(--color-primary);
}

.carousel-controls__nav .carousel-controls__arrow:disabled {
  border-color: var(--color-border-blue-strong);
  color: var(--color-icon-muted);
  opacity: 1;
}

@media (hover: hover) {
  .carousel-controls__nav .carousel-controls__arrow:not(:disabled):hover {
    border-color: var(--color-primary-dark);
    background: var(--color-primary-soft);
    color: var(--color-primary-dark);
  }
}

.carousel-controls__nav .carousel-controls__arrow::after {
  content: '';
  position: absolute;
  inset: -0.375rem;
}

@media (min-width: 720px) {
  .carousel-controls--with-progress {
    gap: var(--space-6);
  }

  .carousel-controls__nav .carousel-controls__arrow {
    --ib-size: 3rem;
    --ib-icon: 1.25rem;
  }

  .carousel-controls__nav .carousel-controls__arrow::after {
    inset: 0;
  }
}
</style>
