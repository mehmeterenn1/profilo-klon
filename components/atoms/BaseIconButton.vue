<script setup lang="ts">
/**
 * BaseIconButton — yalnızca ikon içeren buton/bağlantı.
 * - `label` zorunludur → aria-label (görünür metin yok).
 * - `pressed` tanımlıysa aç/kapa butonudur → aria-pressed (ör. favori kalbi).
 * - Dokunma alanı en az 44px (sm boyutunda görünmez genişletme ile).
 * - `to` verilirse NuxtLink çizilir (disabled iken buton).
 */
import { computed } from 'vue'
import { NuxtLink } from '#components'
import { iconPaths, iconSvgAttrs, type IconName } from '~/utils/icons'

const props = withDefaults(
  defineProps<{
    icon: IconName
    label: string
    size?: 'sm' | 'md' | 'lg'
    variant?: 'ghost' | 'solid' | 'outline'
    to?: string
    disabled?: boolean
    pressed?: boolean
  }>(),
  { size: 'md', variant: 'ghost', to: undefined, pressed: undefined },
)

const emit = defineEmits<{ click: [event: MouseEvent] }>()

const isLink = computed(() => Boolean(props.to) && !props.disabled)
const tag = computed(() => (isLink.value ? NuxtLink : 'button'))

const elementAttrs = computed<Record<string, string | boolean | undefined>>(() => {
  if (isLink.value) return { to: props.to }
  return {
    type: 'button',
    disabled: props.disabled || undefined,
    'aria-pressed': props.pressed === undefined ? undefined : String(props.pressed),
  }
})
</script>

<template>
  <component
    :is="tag"
    v-bind="elementAttrs"
    class="base-icon-button"
    :class="[`base-icon-button--${size}`, `base-icon-button--${variant}`]"
    :aria-label="label"
    @click="emit('click', $event)"
  >
    <svg class="base-icon-button__icon" v-bind="iconSvgAttrs(icon)" aria-hidden="true" focusable="false">
      <path v-for="(d, index) in iconPaths(icon)" :key="index" :d="d" />
    </svg>
  </component>
</template>

<style scoped>
.base-icon-button {
  --ib-size: 2.75rem;
  --ib-icon: 1.375rem;

  position: relative;
  display: inline-flex;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
  width: var(--ib-size);
  height: var(--ib-size);
  padding: 0;
  border: 1px solid transparent;
  border-radius: var(--radius-pill);
  background: transparent;
  color: inherit;
  line-height: 0;
  cursor: pointer;
  -webkit-tap-highlight-color: transparent;
  transition:
    background-color var(--transition-fast),
    border-color var(--transition-fast),
    color var(--transition-fast),
    box-shadow var(--transition-fast);
}

.base-icon-button:focus-visible {
  outline: none;
  box-shadow: var(--focus-ring);
}

.base-icon-button__icon {
  display: block;
  width: var(--ib-icon);
  height: var(--ib-icon);
}

/* ---- Boyutlar ---- */
.base-icon-button--sm {
  --ib-size: 2.25rem;
  --ib-icon: 1.125rem;
}

/* Görsel 36px, dokunma alanı 44px */
.base-icon-button--sm::after {
  content: '';
  position: absolute;
  inset: -0.25rem;
}

.base-icon-button--lg {
  --ib-size: 3rem;
  --ib-icon: 1.5rem;
}

/* ---- Varyantlar ---- */
.base-icon-button--solid {
  background: var(--color-surface);
  color: var(--color-text);
  box-shadow: var(--shadow-md);
}

.base-icon-button--outline {
  border-color: var(--color-border-strong);
  background: var(--color-surface);
  color: var(--color-text);
}

@media (hover: hover) {
  .base-icon-button--ghost:not(:disabled):hover {
    background: var(--color-surface-alt);
    color: var(--color-brand);
  }

  .base-icon-button--solid:not(:disabled):hover {
    color: var(--color-primary-strong);
  }

  .base-icon-button--outline:not(:disabled):hover {
    border-color: var(--color-brand);
    color: var(--color-brand);
  }

  .base-icon-button[aria-pressed='true']:not(:disabled):hover {
    color: var(--color-primary-dark);
  }
}

.base-icon-button--solid:focus-visible {
  box-shadow: var(--shadow-md), var(--focus-ring);
}

/* Basılı (aç/kapa) durum: örn. favorilere eklenmiş */
.base-icon-button[aria-pressed='true'] {
  color: var(--color-primary);
}

.base-icon-button:disabled {
  opacity: 0.4;
  cursor: not-allowed;
}
</style>
