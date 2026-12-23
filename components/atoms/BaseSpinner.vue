<script setup lang="ts">
/**
 * BaseSpinner — dönen halka yükleme göstergesi.
 * role="status" + görünmez etiket ("Yükleniyor") ekran okuyucuya duyurulur.
 * `inverse`: koyu/turuncu zemin üzerinde beyaz halka.
 */
withDefaults(
  defineProps<{
    size?: 'sm' | 'md' | 'lg'
    label?: string
    inverse?: boolean
  }>(),
  { size: 'md', label: 'Yükleniyor' },
)
</script>

<template>
  <span class="base-spinner" :class="[`base-spinner--${size}`, { 'base-spinner--inverse': inverse }]" role="status">
    <span class="base-spinner__ring" aria-hidden="true" />
    <span class="visually-hidden">{{ label }}</span>
  </span>
</template>

<style scoped>
.base-spinner {
  --spinner-size: 1.5rem;
  --spinner-width: 3px;
  --spinner-track: var(--color-border);
  --spinner-indicator: var(--color-primary);

  display: inline-flex;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
  vertical-align: middle;
}

.base-spinner--sm {
  --spinner-size: 1rem;
  --spinner-width: 2px;
}

.base-spinner--lg {
  --spinner-size: 2.5rem;
  --spinner-width: 4px;
}

.base-spinner--inverse {
  --spinner-track: color-mix(in srgb, var(--color-text-inverse) 30%, transparent);
  --spinner-indicator: var(--color-text-inverse);
}

.base-spinner__ring {
  display: block;
  width: var(--spinner-size);
  height: var(--spinner-size);
  border: var(--spinner-width) solid var(--spinner-track);
  border-top-color: var(--spinner-indicator);
  border-radius: 50%;
  animation: base-spinner-rotate 0.75s linear infinite;
}

@keyframes base-spinner-rotate {
  to {
    transform: rotate(360deg);
  }
}
</style>
