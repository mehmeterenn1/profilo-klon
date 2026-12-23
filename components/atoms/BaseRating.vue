<script setup lang="ts">
/**
 * BaseRating — yıldız puanı.
 * - Gösterim modu: değer en yakın 0,5'e yuvarlanır (4,5 → dört dolu + bir yarım yıldız);
 *   role="img" + aria-label ("5 üzerinden 4,5 puan").
 * - Etkileşimli mod (`interactive`): role="radiogroup" içinde her yıldız role="radio" bir düğmedir.
 *   Ok tuşları/Home/End seçer ve odağı taşır, Enter/Boşluk seçer; fareyle üzerine gelince önizleme gösterir.
 *   Seçim `select(value)` ile bildirilir — `value` üst bileşen tarafından güncellenir.
 */
import { computed, ref, useTemplateRef } from 'vue'
import { iconPaths, iconSvgAttrs, type IconName } from '~/utils/icons'

const props = withDefaults(
  defineProps<{
    value: number
    max?: number
    size?: 'sm' | 'md' | 'lg'
    interactive?: boolean
    label?: string
  }>(),
  { max: 5, size: 'md', label: undefined },
)

const emit = defineEmits<{ select: [value: number] }>()

const decimalFormatter = new Intl.NumberFormat('tr-TR', { maximumFractionDigits: 1 })

const starCount = computed(() => Math.max(1, Math.round(props.max)))
const safeValue = computed(() => (Number.isFinite(props.value) ? props.value : 0))
const clampedValue = computed(() => Math.min(Math.max(safeValue.value, 0), starCount.value))
/** Gösterim: en yakın yarım yıldıza yuvarla */
const displayValue = computed(() => Math.round(clampedValue.value * 2) / 2)
/** Etkileşimli modda seçili tam yıldız sayısı (0 = seçim yok) */
const selected = computed(() => Math.round(clampedValue.value))

const hovered = ref(0)
const group = useTemplateRef<HTMLElement>('group')

const ariaLabel = computed(
  () => props.label ?? `${starCount.value} üzerinden ${decimalFormatter.format(clampedValue.value)} puan`,
)

function staticIcon(index: number): IconName {
  if (displayValue.value >= index) return 'star-filled'
  if (displayValue.value >= index - 0.5) return 'star-half'
  return 'star'
}

function interactiveIcon(index: number): IconName {
  const current = hovered.value || selected.value
  return current >= index ? 'star-filled' : 'star'
}

function tabIndexFor(index: number): number {
  const focusTarget = selected.value || 1
  return index === focusTarget ? 0 : -1
}

function choose(index: number, moveFocus = false): void {
  const next = Math.min(Math.max(index, 1), starCount.value)
  emit('select', next)
  if (moveFocus) {
    group.value?.querySelectorAll<HTMLButtonElement>('[role="radio"]')[next - 1]?.focus()
  }
}

function onKeydown(event: KeyboardEvent, index: number): void {
  switch (event.key) {
    case 'ArrowRight':
    case 'ArrowUp':
      event.preventDefault()
      choose(index + 1, true)
      break
    case 'ArrowLeft':
    case 'ArrowDown':
      event.preventDefault()
      choose(index - 1, true)
      break
    case 'Home':
      event.preventDefault()
      choose(1, true)
      break
    case 'End':
      event.preventDefault()
      choose(starCount.value, true)
      break
    case 'Enter':
    case ' ':
      event.preventDefault()
      choose(index)
      break
    default:
      break
  }
}
</script>

<template>
  <div
    v-if="interactive"
    ref="group"
    class="base-rating base-rating--interactive"
    :class="`base-rating--${size}`"
    role="radiogroup"
    :aria-label="label ?? 'Puanınız'"
    @mouseleave="hovered = 0"
  >
    <button
      v-for="index in starCount"
      :key="index"
      type="button"
      class="base-rating__option"
      role="radio"
      :aria-checked="selected === index ? 'true' : 'false'"
      :aria-label="`${index} yıldız`"
      :tabindex="tabIndexFor(index)"
      @click="choose(index)"
      @keydown="onKeydown($event, index)"
      @mouseenter="hovered = index"
    >
      <svg
        class="base-rating__star"
        v-bind="iconSvgAttrs(interactiveIcon(index))"
        aria-hidden="true"
        focusable="false"
      >
        <path v-for="(d, pathIndex) in iconPaths(interactiveIcon(index))" :key="pathIndex" :d="d" />
      </svg>
    </button>
  </div>

  <span v-else class="base-rating" :class="`base-rating--${size}`" role="img" :aria-label="ariaLabel">
    <svg
      v-for="index in starCount"
      :key="index"
      class="base-rating__star"
      v-bind="iconSvgAttrs(staticIcon(index))"
      aria-hidden="true"
      focusable="false"
    >
      <path v-for="(d, pathIndex) in iconPaths(staticIcon(index))" :key="pathIndex" :d="d" />
    </svg>
  </span>
</template>

<style scoped>
.base-rating {
  --star-size: 1.125rem;
  --star-gap: 0.125rem;

  display: inline-flex;
  align-items: center;
  gap: var(--star-gap);
  color: var(--color-star);
  vertical-align: middle;
}

.base-rating--sm {
  --star-size: 0.875rem;
  --star-gap: 0.0625rem;
}

.base-rating--lg {
  --star-size: 1.75rem;
  --star-gap: 0.25rem;
}

.base-rating__star {
  display: block;
  flex-shrink: 0;
  width: var(--star-size);
  height: var(--star-size);
}

/* ---- Etkileşimli mod ---- */
.base-rating--interactive {
  gap: 0;
}

.base-rating__option {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: calc(var(--star-gap) + 0.25rem);
  border-radius: var(--radius-sm);
  color: var(--color-star);
  cursor: pointer;
  transition: transform var(--transition-fast);
}

.base-rating__option:focus-visible {
  outline: none;
  box-shadow: var(--focus-ring);
}

@media (hover: hover) {
  .base-rating__option:hover {
    transform: scale(1.12);
  }
}
</style>
