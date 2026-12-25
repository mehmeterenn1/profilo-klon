<script setup lang="ts">
/**
 * BaseButton — Profilo buton atomu.
 * - `to` → NuxtLink, `href` → <a>, aksi halde <button :type>.
 * - `disabled` veya `loading` iken bağlantı yerine (tıklanamayan) <button> çizilir.
 * - `loading`: satır içi dönen gösterge + aria-busy; odak korunur (disabled verilmez), tıklama engellenir.
 * - Boyutlar Profilo (bsh-button) ölçüleriyle (rem: akışkan kök yazı boyutlu sayfalarda Profilo gibi ölçeklenir):
 *   sm = S (2rem = 32px, dikey boşluk yok, 16px yatay boşluk, 1px çerçeve, 12px/16px etiket),
 *   md = M (3rem = 48px, 24px, 1.5px, 14px/20px), lg = L (4rem = 64px, 32px, 2px, 16px/24px).
 *   Duyarlı boyutlar: `responsive` = S → M (≥720) → L (≥1200) (Profilo hero düğmesi); `sm-md` = S → M (≥1200)
 *   (iletişim/bilgi satırları, servis girişi, müşteri hizmetleri tanıtımları); `sm-md-wide` = S → M (≥1600)
 *   (kampanya/özellik/tanıtım kartları, servis kartları). Hepsi 4px köşe, 600 etiket; geçişler 600ms
 *   cubic-bezier(0.25, 0.1, 0, 1). Profilo etiketi tek satırda keser; klonda uzun etiket alt satıra geçer (M/L'de
 *   0.5rem dikey boşluk bunun için durur, tek satırda yükseklik yine 48/64px'tir).
 */
import { computed } from 'vue'
import { NuxtLink } from '#components'
import { iconPaths, iconSvgAttrs, type IconName } from '~/utils/icons'

type ButtonVariant = 'primary' | 'outline' | 'secondary' | 'ghost' | 'link' | 'danger'
type ButtonSize = 'sm' | 'md' | 'lg' | 'responsive' | 'sm-md' | 'sm-md-wide'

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
  /* Varsayılan = Profilo M */
  --btn-height: 3rem;
  --btn-padding-x: var(--space-6);
  --btn-padding-y: var(--space-2);
  --btn-gap: 0.375rem;
  --btn-icon: 1.25rem;
  --btn-border-width: 0.09375rem;
  --btn-bg: transparent;
  --btn-fg: var(--color-text);
  --btn-border: transparent;
  --btn-bg-hover: var(--btn-bg);
  --btn-fg-hover: var(--btn-fg);
  --btn-border-hover: var(--btn-border);
  --btn-bg-active: var(--btn-bg-hover);
  --btn-fg-active: var(--btn-fg-hover);
  --btn-border-active: var(--btn-border-hover);

  position: relative;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: var(--btn-gap);
  min-height: var(--btn-height);
  padding: var(--btn-padding-y) var(--btn-padding-x);
  border: var(--btn-border-width) solid var(--btn-border);
  border-radius: var(--radius-sm);
  background: var(--btn-bg);
  color: var(--btn-fg);
  font-family: inherit;
  font-size: var(--fs-sm);
  font-weight: var(--fw-semibold);
  line-height: 1.25rem;
  text-align: center;
  text-decoration: none;
  cursor: pointer;
  user-select: none;
  -webkit-tap-highlight-color: transparent;
  /* Çerçeveli düğmenin hover/basılı iç çizgisi (--btn-inset) odak halkasıyla birlikte çizilir */
  box-shadow: var(--btn-inset, 0 0 0 0 transparent);
  transition:
    background-color var(--transition-profilo),
    border-color var(--transition-profilo),
    color var(--transition-profilo),
    box-shadow var(--transition-profilo),
    transform var(--transition-profilo);
}

.base-button:focus-visible {
  outline: none;
  box-shadow: var(--btn-inset, 0 0 0 0 transparent), var(--focus-ring);
}

/* ---- Boyutlar (Profilo S / M / L) ---- */
/* S: tam 2rem (32px) — Profilo S gibi dikey boşluk yok (16px etiket + 2 × 1px çerçeve < 32px → yükseklik = min-height).
   Duyarlı boyutların hepsi S ile başlar; M / L adımları aşağıdaki medya sorgularında. */
.base-button--sm,
.base-button--responsive,
.base-button--sm-md,
.base-button--sm-md-wide {
  --btn-height: 2rem;
  --btn-padding-x: var(--space-4);
  --btn-padding-y: 0;
  --btn-gap: var(--space-1);
  --btn-icon: 1rem;
  --btn-border-width: 0.0625rem;
  font-size: var(--fs-xs);
  line-height: 1rem;
}

.base-button--lg {
  --btn-height: 4rem;
  --btn-padding-x: var(--space-8);
  --btn-gap: var(--space-2);
  --btn-icon: 1.5rem;
  --btn-border-width: 0.125rem;
  font-size: var(--fs-md);
  line-height: 1.5rem;
}

/* M adımı: responsive ≥720 */
@media (min-width: 720px) {
  .base-button--responsive {
    --btn-height: 3rem;
    --btn-padding-x: var(--space-6);
    --btn-padding-y: var(--space-2);
    --btn-gap: 0.375rem;
    --btn-icon: 1.25rem;
    --btn-border-width: 0.09375rem;
    font-size: var(--fs-sm);
    line-height: 1.25rem;
  }
}

/* L adımı: responsive ≥1200 · M adımı: sm-md ≥1200 */
@media (min-width: 1200px) {
  .base-button--responsive {
    --btn-height: 4rem;
    --btn-padding-x: var(--space-8);
    --btn-gap: var(--space-2);
    --btn-icon: 1.5rem;
    --btn-border-width: 0.125rem;
    font-size: var(--fs-md);
    line-height: 1.5rem;
  }

  .base-button--sm-md {
    --btn-height: 3rem;
    --btn-padding-x: var(--space-6);
    --btn-padding-y: var(--space-2);
    --btn-gap: 0.375rem;
    --btn-icon: 1.25rem;
    --btn-border-width: 0.09375rem;
    font-size: var(--fs-sm);
    line-height: 1.25rem;
  }
}

/* M adımı: sm-md-wide ≥1600 */
@media (min-width: 1600px) {
  .base-button--sm-md-wide {
    --btn-height: 3rem;
    --btn-padding-x: var(--space-6);
    --btn-padding-y: var(--space-2);
    --btn-gap: 0.375rem;
    --btn-icon: 1.25rem;
    --btn-border-width: 0.09375rem;
    font-size: var(--fs-sm);
    line-height: 1.25rem;
  }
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
/* Profilo dolgulu düğmesi: #eb6e01 → hover #d36200 → basılı #ba5700 (+ %98 ölçek);
   pasif: #95b0d3 zemin, koyu etiket, %40 opaklık */
.base-button--primary {
  --btn-bg: var(--color-primary-fill);
  --btn-border: var(--color-primary-fill);
  --btn-fg: var(--color-text-inverse);
  --btn-bg-hover: var(--color-primary-dark);
  --btn-border-hover: var(--color-primary-dark);
  --btn-bg-active: var(--color-primary-pressed);
  --btn-border-active: var(--color-primary-pressed);
}

/* Profilo çerçeveli düğmesi: turuncu çerçeve/etiket → hover #fef4e1 zemin + #d36200 (+ 0.5px iç çizgi) → basılı
   #f9e3bf zemin + #ba5700 (+ 1px iç çizgi); pasif: #527cb4 çerçeve, koyu etiket, %40 opaklık */
.base-button--outline {
  --btn-fg: var(--color-primary-strong);
  --btn-border: var(--color-primary-strong);
  --btn-bg-hover: var(--color-primary-soft);
  --btn-fg-hover: var(--color-primary-dark);
  --btn-border-hover: var(--color-primary-dark);
  --btn-bg-active: var(--color-primary-soft-2);
  --btn-fg-active: var(--color-primary-pressed);
  --btn-border-active: var(--color-primary-pressed);
}

.base-button--primary.base-button--disabled {
  --btn-bg: var(--color-accent-light);
  --btn-border: var(--color-accent-light);
  --btn-fg: var(--color-text);
}

.base-button--outline.base-button--disabled {
  --btn-border: var(--color-accent);
  --btn-fg: var(--color-text);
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

/* Metin bağlantısı görünümü: S/M/L ölçeğinin dışında (önceki gibi 16px, sm'de 14px; satır yüksekliği 1.2) */
.base-button--link {
  --btn-height: 0;
  --btn-fg: var(--color-brand);
  --btn-fg-hover: var(--color-brand-dark);
  padding: 0;
  border: 0;
  font-size: var(--fs-md);
  line-height: var(--lh-tight);
  text-align: left;
  text-underline-offset: 0.2em;
}

.base-button--link.base-button--sm {
  font-size: var(--fs-sm);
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

  .base-button--outline:not(.base-button--inactive):hover {
    --btn-inset: inset 0 0 0 0.03125rem var(--btn-border-hover);
  }
}

/* Basılı durum (Profilo): dolgulu/çerçeveli düğmede koyu ton + hafif küçülme. Bağlantısı `::after` ile kartı kaplayan
   düğmede kart `--btn-press: none` verir: transform düğmeyi `::after`ın kapsayıcı bloğu yapar, tıklama alanı basılıyken
   düğmeye küçülür ve fare bırakılınca tıklama bağlantıya ulaşmaz. */
.base-button--primary:not(.base-button--inactive):active,
.base-button--outline:not(.base-button--inactive):active {
  background: var(--btn-bg-active);
  border-color: var(--btn-border-active);
  color: var(--btn-fg-active);
  transform: var(--btn-press, scale(0.98));
}

.base-button--outline:not(.base-button--inactive):active {
  --btn-inset: inset 0 0 0 0.0625rem var(--btn-border-active);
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
