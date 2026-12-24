<script setup lang="ts">
/**
 * CarouselControls — slider kontrolleri: ince ilerleme çubuğu (--color-accent) + Profilo kare okları.
 *
 * Oklar Profilo eylem düğmesidir (bsh-button-action; Profilo'nun bütün kaydırıcıları — ana sayfa, kategori kutucukları,
 * ürün detayı, servisler — bu görünümdedir): uzun ince chevron (`chevron-*-long`), 4px köşe, saydam zemin (renkli
 * bantta bandın rengi görünür), aralarında 16px. Etkin: turuncu kenarlık + ok; hover / klavye odağı #fef4e1 zemin,
 * #d36200 kenarlık/ok ve 0.5px iç çizgi; basılı #f9e3bf, #ba5700, 1px iç çizgi ve %98 ölçek; 600ms geçiş. Sınırda
 * (devre dışı) mavi (--color-accent) kenarlık, koyu ok, %40 opaklık, geçişsiz.
 *
 * - `size`: 32px (16px ok, 1px kenarlık) → 48px (20px ok, 1.5px kenarlık; 1x ekranda 1px çizilir) adımı.
 *   `sm-md` (vars.) ≥1200'de büyür (ana sayfa, kategori kutucukları, servisler); `sm-md-wide` ≥1600'de büyür (ürün
 *   detayı ve sepet kaydırıcıları: 1440'ta 32px, 2560'ta 48px); `sm` her genişlikte 32px. 32px'te görünmez genişletme
 *   ile 44px dokunma alanı.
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
    /** Ok boyutu: 32px → 48px adımı ≥1200 (`sm-md`, vars.) ya da ≥1600 (`sm-md-wide`); `sm` her genişlikte 32px */
    size?: 'sm' | 'sm-md' | 'sm-md-wide'
  }>(),
  { progress: undefined, label: 'Kaydırma kontrolleri', controls: undefined, size: 'sm-md' },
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
    :class="[`carousel-controls--${size}`, { 'carousel-controls--with-progress': hasProgress }]"
    role="group"
    :aria-label="label"
  >
    <div v-if="hasProgress" class="carousel-controls__progress" aria-hidden="true">
      <BaseProgressBar :value="progressPercent" :max="100" size="sm" class="carousel-controls__bar" />
    </div>

    <div class="carousel-controls__nav">
      <BaseIconButton
        icon="chevron-left-long"
        label="Önceki"
        variant="outline"
        class="carousel-controls__arrow"
        :disabled="!canPrev"
        :aria-controls="controls"
        @click="emit('prev')"
      />
      <BaseIconButton
        icon="chevron-right-long"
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

/* Profilo eylem düğmesi (32px adımı): saydam zemin, turuncu 1px kenarlık + ok, 4px köşe, 600ms geçiş */
.carousel-controls__nav .carousel-controls__arrow {
  --ib-size: 2rem;
  --ib-icon: 1rem;

  border-color: var(--color-primary);
  border-radius: var(--radius-sm);
  background: transparent;
  color: var(--color-primary);
  transition:
    color var(--transition-profilo),
    background-color var(--transition-profilo),
    border-color var(--transition-profilo),
    box-shadow var(--transition-profilo),
    transform var(--transition-profilo);
}

/* Sınırda: mavi kenarlık, metin rengi ok, %40 opaklık (BaseIconButton), geçiş yok */
.carousel-controls__nav .carousel-controls__arrow:disabled {
  border-color: var(--color-accent);
  background: transparent;
  color: var(--color-text);
  opacity: 0.4;
  transition: none;
}

@media (hover: hover) {
  .carousel-controls__nav .carousel-controls__arrow:not(:disabled):hover {
    border-color: var(--color-primary-dark);
    background: var(--color-primary-soft);
    box-shadow: inset 0 0 0 0.03125rem var(--color-primary-dark);
    color: var(--color-primary-dark);
  }
}

.carousel-controls__nav .carousel-controls__arrow:not(:disabled):focus-visible {
  border-color: var(--color-primary-dark);
  background: var(--color-primary-soft);
  box-shadow:
    inset 0 0 0 0.03125rem var(--color-primary-dark),
    var(--focus-ring);
  color: var(--color-primary-dark);
}

.carousel-controls__nav .carousel-controls__arrow:not(:disabled):active {
  border-color: var(--color-primary-pressed);
  background: var(--color-primary-soft-2);
  box-shadow: inset 0 0 0 0.0625rem var(--color-primary-pressed);
  color: var(--color-primary-pressed);
  transform: scale(0.98);
}

/* 32px kutuda görünmez genişletme ile 44px dokunma alanı */
.carousel-controls__nav .carousel-controls__arrow::after {
  content: '';
  position: absolute;
  inset: -0.375rem;
}

@media (min-width: 720px) {
  .carousel-controls--with-progress {
    gap: var(--space-6);
  }
}

/* 48px adımı (20px ok, 1.5px kenarlık): `sm-md` ≥1200 */
@media (min-width: 1200px) {
  .carousel-controls--sm-md .carousel-controls__nav .carousel-controls__arrow {
    --ib-size: 3rem;
    --ib-icon: 1.25rem;

    border-width: 0.09375rem;
  }

  .carousel-controls--sm-md .carousel-controls__nav .carousel-controls__arrow::after {
    inset: 0;
  }
}

/* 48px adımı: `sm-md-wide` ≥1600 (Profilo ürün detayı kaydırıcıları 1599px'e kadar 32px) */
@media (min-width: 1600px) {
  .carousel-controls--sm-md-wide .carousel-controls__nav .carousel-controls__arrow {
    --ib-size: 3rem;
    --ib-icon: 1.25rem;

    border-width: 0.09375rem;
  }

  .carousel-controls--sm-md-wide .carousel-controls__nav .carousel-controls__arrow::after {
    inset: 0;
  }
}
</style>
