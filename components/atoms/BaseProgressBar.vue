<script setup lang="ts">
/**
 * BaseProgressBar — yatay ilerleme çubuğu (puan dağılımı, ücretsiz kargo eşiği, sipariş adımları).
 * role="progressbar" + aria-valuenow/min/max; aria-valuetext Türkçe yüzde ("%80").
 */
import { computed } from 'vue'

const props = withDefaults(
  defineProps<{
    value: number
    max?: number
    label?: string
    variant?: 'blue' | 'orange' | 'green'
    size?: 'xs' | 'sm' | 'md'
  }>(),
  { max: 100, label: undefined, variant: 'blue', size: 'sm' },
)

const percentFormatter = new Intl.NumberFormat('tr-TR', { style: 'percent', maximumFractionDigits: 0 })

const safeMax = computed(() => (Number.isFinite(props.max) && props.max > 0 ? props.max : 100))
const clampedValue = computed(() =>
  Number.isFinite(props.value) ? Math.min(Math.max(props.value, 0), safeMax.value) : 0,
)
const ratio = computed(() => clampedValue.value / safeMax.value)
</script>

<template>
  <div
    class="base-progress-bar"
    :class="[`base-progress-bar--${variant}`, `base-progress-bar--${size}`]"
    role="progressbar"
    aria-valuemin="0"
    :aria-valuemax="safeMax"
    :aria-valuenow="clampedValue"
    :aria-valuetext="percentFormatter.format(ratio)"
    :aria-label="label ?? 'İlerleme'"
  >
    <span class="base-progress-bar__fill" :style="{ width: `${ratio * 100}%` }" />
  </div>
</template>

<style scoped>
.base-progress-bar {
  --progress-height: 0.25rem;
  --progress-color: var(--color-brand);

  position: relative;
  width: 100%;
  height: var(--progress-height);
  overflow: hidden;
  border-radius: var(--radius-pill);
  background: var(--color-border);
}

.base-progress-bar--xs {
  --progress-height: 0.125rem;
}

.base-progress-bar--md {
  --progress-height: 0.5rem;
}

.base-progress-bar--orange {
  --progress-color: var(--color-primary);
}

.base-progress-bar--green {
  --progress-color: var(--color-success);
}

.base-progress-bar__fill {
  display: block;
  height: 100%;
  border-radius: inherit;
  background: var(--progress-color);
  transition: width var(--transition);
}
</style>
