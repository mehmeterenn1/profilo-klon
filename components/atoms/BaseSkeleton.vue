<script setup lang="ts">
/**
 * BaseSkeleton — içerik yüklenirken gösterilen parıltılı yer tutucu (aria-hidden).
 * - text: satır yüksekliğinde çubuk; `lines > 1` → çok satır (son satır %60 genişlik).
 * - rect: kutu (görsel, kart); circle: daire (avatar, ikon).
 * Boyutlar sayı (px) veya CSS uzunluğu olarak verilebilir. prefers-reduced-motion'da animasyon kapanır.
 */
import { computed } from 'vue'

const props = withDefaults(
  defineProps<{
    width?: number | string
    height?: number | string
    radius?: number | string
    variant?: 'text' | 'rect' | 'circle'
    lines?: number
  }>(),
  { width: undefined, height: undefined, radius: undefined, variant: 'text', lines: 1 },
)

function toCss(value: number | string | undefined): string | undefined {
  if (value === undefined || value === '') return undefined
  return typeof value === 'number' ? `${value}px` : value
}

const lineCount = computed(() => Math.max(1, Math.floor(props.lines)))

const boxStyle = computed<Record<string, string | undefined>>(() => {
  const width = toCss(props.width)
  const height = toCss(props.height)
  if (props.variant === 'circle') {
    const diameter = width ?? height ?? '2.5rem'
    return { width: diameter, height: height ?? diameter, borderRadius: toCss(props.radius) ?? '50%' }
  }
  return { width, height, borderRadius: toCss(props.radius) }
})

function lineStyle(index: number): Record<string, string | undefined> {
  const isLast = index === lineCount.value
  return {
    width: isLast ? '60%' : '100%',
    height: toCss(props.height),
    borderRadius: toCss(props.radius),
  }
}
</script>

<template>
  <span
    v-if="variant === 'text' && lineCount > 1"
    class="base-skeleton-lines"
    :style="{ width: toCss(width) }"
    aria-hidden="true"
  >
    <span v-for="index in lineCount" :key="index" class="base-skeleton base-skeleton--text" :style="lineStyle(index)" />
  </span>
  <span v-else class="base-skeleton" :class="`base-skeleton--${variant}`" :style="boxStyle" aria-hidden="true" />
</template>

<style scoped>
.base-skeleton-lines {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
  width: 100%;
}

.base-skeleton {
  display: block;
  width: 100%;
  border-radius: var(--radius-sm);
  background-color: var(--color-surface-alt);
  background-image: linear-gradient(
    90deg,
    transparent 0%,
    color-mix(in srgb, var(--color-surface) 70%, transparent) 50%,
    transparent 100%
  );
  background-repeat: no-repeat;
  background-size: 200% 100%;
  animation: base-skeleton-shimmer 1.4s ease-in-out infinite;
}

.base-skeleton--text {
  height: 1em;
  min-height: 0.75rem;
}

.base-skeleton--rect {
  height: 100%;
  min-height: 1rem;
}

.base-skeleton--circle {
  flex-shrink: 0;
}

@keyframes base-skeleton-shimmer {
  from {
    background-position: 150% 0;
  }

  to {
    background-position: -50% 0;
  }
}

@media (prefers-reduced-motion: reduce) {
  .base-skeleton {
    animation: none;
    background-image: none;
  }
}
</style>
