<script setup lang="ts">
/**
 * BaseBadge — ürün kartı / detayındaki küçük etiket ("Yeni", "İnternete Özel", "Kargo Bedava" ...).
 * Renk varyantları Profilo paletinden gelir; isteğe bağlı ikon metnin soluna çizilir.
 * `iconOnly` (ikon verilmişse): yalnız ikon görünür, metin ekran okuyucuya kalır (ürün kartı "Home Connect" rozeti).
 */
import type { BadgeVariant } from '~/types'
import { iconPaths, iconSvgAttrs, type IconName } from '~/utils/icons'

withDefaults(
  defineProps<{
    variant?: BadgeVariant
    size?: 'sm' | 'md'
    icon?: IconName
    iconOnly?: boolean
  }>(),
  { variant: 'orange', size: 'md', icon: undefined, iconOnly: false },
)
</script>

<template>
  <span
    class="base-badge"
    :class="[`base-badge--${variant}`, `base-badge--${size}`, { 'base-badge--icon-only': iconOnly && icon }]"
  >
    <svg v-if="icon" class="base-badge__icon" v-bind="iconSvgAttrs(icon, 2)" aria-hidden="true" focusable="false">
      <path v-for="(d, index) in iconPaths(icon)" :key="index" :d="d" />
    </svg>
    <span class="base-badge__text" :class="{ 'visually-hidden': iconOnly && icon }"><slot /></span>
  </span>
</template>

<style scoped>
.base-badge {
  display: inline-flex;
  align-items: center;
  gap: var(--space-1);
  max-width: 100%;
  height: 1.5rem;
  padding: 0 var(--space-2);
  border-radius: calc(var(--radius-sm) / 2);
  font-size: var(--fs-xs);
  font-weight: var(--fw-semibold);
  line-height: 1;
  white-space: nowrap;
  vertical-align: middle;
}

.base-badge--sm {
  gap: 0.1875rem;
  height: 1.25rem;
  padding: 0 0.375rem;
  font-size: var(--fs-2xs);
}

.base-badge__text {
  overflow: hidden;
  text-overflow: ellipsis;
}

.base-badge__icon {
  flex-shrink: 0;
  width: 0.875rem;
  height: 0.875rem;
}

.base-badge--sm .base-badge__icon {
  width: 0.75rem;
  height: 0.75rem;
}

/* Yalnız ikon: 32×24 (sm: 26×20) kutu, ikon ortada */
.base-badge--icon-only {
  justify-content: center;
  width: 2rem;
  padding: 0;
}

.base-badge--icon-only .base-badge__icon {
  width: 1rem;
  height: 1rem;
}

.base-badge--sm.base-badge--icon-only {
  width: 1.625rem;
}

.base-badge--sm.base-badge--icon-only .base-badge__icon {
  width: 0.875rem;
  height: 0.875rem;
}

/* ---- Renk varyantları ---- */
/* Beyaz 11-12px metin, Profilo turuncusu dolgu (--color-primary-fill): 3.11:1, bilinçli tercih (bkz. main.css) */
.base-badge--orange {
  background: var(--color-primary-fill);
  color: var(--color-text-inverse);
}

.base-badge--blue {
  background: var(--color-brand);
  color: var(--color-text-inverse);
}

.base-badge--purple {
  background: var(--color-purple);
  color: var(--color-text-inverse);
}

.base-badge--green {
  background: var(--color-success-text);
  color: var(--color-text-inverse);
}

.base-badge--grey {
  background: var(--color-surface-alt);
  color: var(--color-text);
}
</style>
