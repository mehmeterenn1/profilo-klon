<script setup lang="ts">
/**
 * BaseButton — Profilo buton atomu.
 * - `to` → NuxtLink, `href` → <a>, aksi halde <button :type>.
 * - `disabled` veya `loading` iken bağlantı yerine (tıklanamayan) <button> çizilir.
 * - `loading`: satır içi dönen gösterge + aria-busy; odak korunur (disabled verilmez), tıklama engellenir.
 */
import { computed } from 'vue'
import { NuxtLink } from '#components'
import { iconPaths, iconSvgAttrs, type IconName } from '~/utils/icons'

type ButtonVariant = 'primary' | 'outline' | 'secondary' | 'ghost' | 'link' | 'danger'
type ButtonSize = 'sm' | 'md' | 'lg'

const props = withDefaults(
  defineProps<{
    variant?: ButtonVariant
    size?: ButtonSize
    type?: 'button' | 'submit' | 'reset'
    to?: string
    href?: string
    block?: boolean
    loading?: boolean
    disabled?: boolean
    iconLeft?: IconName
    iconRight?: IconName
    ariaLabel?: string
  }>(),
  {
    variant: 'primary',
    size: 'md',
    type: 'button',
    to: undefined,
    href: undefined,
    iconLeft: undefined,
    iconRight: undefined,
    ariaLabel: undefined,
  },
)

const emit = defineEmits<{ click: [event: MouseEvent] }>()

const inactive = computed(() => props.disabled || props.loading)

const tag = computed(() => {
  if (!inactive.value && props.to) return NuxtLink
  if (!inactive.value && props.href) return 'a'
  return 'button'
})

const elementAttrs = computed<Record<string, string | boolean | undefined>>(() => {
  if (!inactive.value && props.to) return { to: props.to }
  if (!inactive.value && props.href) return { href: props.href }
  return {
    type: props.type,
    disabled: props.disabled || undefined,
    'aria-disabled': props.loading && !props.disabled ? 'true' : undefined,
  }
})

function onClick(event: MouseEvent): void {
  if (inactive.value) {
    event.preventDefault()
    return
  }
  emit('click', event)
}
</script>

<template>
  <component
    :is="tag"
    v-bind="elementAttrs"
    class="base-button"
    :class="[
      `base-button--${variant}`,
      `base-button--${size}`,
      {
        'base-button--block': block,
        'base-button--loading': loading,
        'base-button--disabled': disabled,
        'base-button--inactive': inactive,
        'base-button--icon-only': !$slots.default,
      },
    ]"
    :aria-label="ariaLabel"
    :aria-busy="loading ? 'true' : undefined"
    @click="onClick"
  >
    <span v-if="loading" class="base-button__spinner" aria-hidden="true" />
    <svg
      v-else-if="iconLeft"
      class="base-button__icon"
      v-bind="iconSvgAttrs(iconLeft)"
      aria-hidden="true"
      focusable="false"
    >
      <path v-for="(d, index) in iconPaths(iconLeft)" :key="index" :d="d" />
    </svg>
    <span v-if="$slots.default" class="base-button__label"><slot /></span>
    <span v-if="loading" class="visually-hidden">Yükleniyor</span>
    <svg v-if="iconRight" class="base-button__icon" v-bind="iconSvgAttrs(iconRight)" aria-hidden="true" focusable="false">
      <path v-for="(d, index) in iconPaths(iconRight)" :key="index" :d="d" />
    </svg>
  </component>
</template>

<style scoped>
.base-button {
  --btn-height: 3rem;
  --btn-padding-x: var(--space-6);
  --btn-icon: 1.25rem;
  --btn-bg: transparent;
  --btn-fg: var(--color-text);
  --btn-border: transparent;
  --btn-bg-hover: var(--btn-bg);
  --btn-fg-hover: var(--btn-fg);
  --btn-border-hover: var(--btn-border);

  position: relative;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: var(--space-2);
  min-height: var(--btn-height);
  padding: var(--space-2) var(--btn-padding-x);
  border: 1px solid var(--btn-border);
  border-radius: var(--radius-sm);
  background: var(--btn-bg);
  color: var(--btn-fg);
  font-family: inherit;
  font-size: var(--fs-md);
  font-weight: var(--fw-semibold);
  line-height: var(--lh-tight);
  text-align: center;
  text-decoration: none;
  cursor: pointer;
  user-select: none;
  -webkit-tap-highlight-color: transparent;
  transition:
    background-color var(--transition-fast),
    border-color var(--transition-fast),
    color var(--transition-fast),
    box-shadow var(--transition-fast);
}

.base-button:focus-visible {
  outline: none;
  box-shadow: var(--focus-ring);
}

/* ---- Boyutlar ---- */
.base-button--sm {
  --btn-height: 2.25rem;
  --btn-padding-x: var(--space-4);
  --btn-icon: 1.125rem;
  gap: var(--space-1);
  font-size: var(--fs-sm);
}

.base-button--lg {
  --btn-height: 3.5rem;
  --btn-padding-x: var(--space-8);
  --btn-icon: 1.375rem;
}

.base-button--block {
  display: flex;
  width: 100%;
}

.base-button--icon-only {
  width: var(--btn-height);
  padding: 0;
}

/* ---- Varyantlar ---- */
/* Dolgu --color-primary-fill: beyaz metinle 4.72:1 (marka turuncusu #eb6e01 yalnız 3.11:1 — WCAG 1.4.3) */
.base-button--primary {
  --btn-bg: var(--color-primary-fill);
  --btn-border: var(--color-primary-fill);
  --btn-fg: var(--color-text-inverse);
  --btn-bg-hover: var(--color-primary-dark);
  --btn-border-hover: var(--color-primary-dark);
}

.base-button--outline {
  --btn-fg: var(--color-primary-strong);
  --btn-border: var(--color-primary-strong);
  --btn-bg-hover: var(--color-primary-soft);
  --btn-fg-hover: var(--color-primary-dark);
  --btn-border-hover: var(--color-primary-dark);
}

.base-button--secondary {
  --btn-fg: var(--color-brand);
  --btn-border: var(--color-brand);
  --btn-bg-hover: var(--color-surface-alt);
  --btn-fg-hover: var(--color-brand-dark);
  --btn-border-hover: var(--color-brand-dark);
}

.base-button--ghost {
  --btn-fg: var(--color-text);
  --btn-bg-hover: var(--color-surface-alt);
  --btn-fg-hover: var(--color-brand);
}

.base-button--danger {
  --btn-bg: var(--color-danger);
  --btn-border: var(--color-danger);
  --btn-fg: var(--color-text-inverse);
  --btn-bg-hover: color-mix(in srgb, var(--color-danger) 82%, var(--color-text));
  --btn-border-hover: var(--btn-bg-hover);
}

.base-button--link {
  --btn-height: 0;
  --btn-fg: var(--color-brand);
  --btn-fg-hover: var(--color-brand-dark);
  padding: 0;
  border: 0;
  text-align: left;
  text-underline-offset: 0.2em;
}

.base-button--link.base-button--icon-only {
  width: auto;
}

@media (hover: hover) {
  .base-button:not(.base-button--inactive):hover {
    background: var(--btn-bg-hover);
    border-color: var(--btn-border-hover);
    color: var(--btn-fg-hover);
  }

  .base-button--link:not(.base-button--inactive):hover {
    text-decoration: underline;
  }
}

/* ---- Durumlar ---- */
.base-button--disabled {
  opacity: 0.4;
  cursor: not-allowed;
}

.base-button--loading {
  cursor: progress;
}

/* ---- İç öğeler ---- */
.base-button__label {
  min-width: 0;
  overflow-wrap: anywhere;
}

.base-button__icon {
  display: block;
  flex-shrink: 0;
  width: var(--btn-icon);
  height: var(--btn-icon);
}

.base-button__spinner {
  flex-shrink: 0;
  width: calc(var(--btn-icon) - 0.125rem);
  height: calc(var(--btn-icon) - 0.125rem);
  border: 2px solid currentColor;
  border-right-color: transparent;
  border-radius: 50%;
  animation: base-button-spin 0.7s linear infinite;
}

@keyframes base-button-spin {
  to {
    transform: rotate(360deg);
  }
}
</style>
