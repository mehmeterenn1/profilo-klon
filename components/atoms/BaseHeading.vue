<script setup lang="ts">
/**
 * BaseHeading — anlamsal düzey (`level` → h1…h6) ile görsel boyutu (`size`) ayırır.
 * `size` verilmezse düzeye göre varsayılan boyut kullanılır (h1 → 3xl … h6 → sm).
 * Büyük boyutlar mobil öncelikli olarak 720px / 1200px kırılımlarında büyür.
 */
import { computed } from 'vue'

type HeadingLevel = 1 | 2 | 3 | 4 | 5 | 6
type HeadingSize = '3xl' | '2xl' | 'xl' | 'lg' | 'md' | 'sm'

const props = withDefaults(
  defineProps<{
    level?: HeadingLevel
    size?: HeadingSize
    color?: 'default' | 'brand'
  }>(),
  { level: 2, size: undefined, color: 'default' },
)

const DEFAULT_SIZE: Record<HeadingLevel, HeadingSize> = {
  1: '3xl',
  2: '2xl',
  3: 'xl',
  4: 'lg',
  5: 'md',
  6: 'sm',
}

const tag = computed(() => `h${props.level}`)
const resolvedSize = computed<HeadingSize>(() => props.size ?? DEFAULT_SIZE[props.level])
</script>

<template>
  <component
    :is="tag"
    class="base-heading"
    :class="[`base-heading--${resolvedSize}`, `base-heading--${color}`]"
  >
    <slot />
  </component>
</template>

<style scoped>
.base-heading {
  margin: 0;
  font-weight: var(--fw-semibold);
  line-height: var(--lh-tight);
  overflow-wrap: break-word;
}

.base-heading--default {
  color: var(--color-text);
}

.base-heading--brand {
  color: var(--color-brand);
}

.base-heading--3xl {
  font-size: var(--fs-2xl);
}

.base-heading--2xl {
  font-size: var(--fs-xl);
}

.base-heading--xl {
  font-size: var(--fs-lg);
}

.base-heading--lg {
  font-size: var(--fs-lg);
}

.base-heading--md {
  font-size: var(--fs-md);
}

.base-heading--sm {
  font-size: var(--fs-sm);
}

@media (min-width: 720px) {
  .base-heading--3xl {
    font-size: var(--fs-3xl);
  }

  .base-heading--2xl {
    font-size: var(--fs-2xl);
  }

  .base-heading--xl {
    font-size: var(--fs-xl);
  }
}

@media (min-width: 1200px) {
  .base-heading--3xl {
    font-size: var(--fs-4xl);
  }
}
</style>
