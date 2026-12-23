<script setup lang="ts">
/**
 * BaseTag — gri "chip": seçili filtreler, popüler aramalar, kategori kısayolları.
 * - `active` tanımlıysa aç/kapa düğmesidir (aria-pressed); `@click` dinleniyorsa da <button> çizilir,
 *   aksi halde yalnızca görsel bir <span>'dır.
 * - `removable` → sağda "x" düğmesi (aria-label "Kaldır", etiket metniyle aria-describedby bağlantılı).
 *   İç içe <button> oluşmaması için ana kısım ve kaldır düğmesi kardeş öğelerdir.
 */
import { computed, getCurrentInstance, useId } from 'vue'
import { iconPaths, iconSvgAttrs } from '~/utils/icons'

const props = withDefaults(
  defineProps<{
    label?: string
    active?: boolean
    removable?: boolean
    size?: 'sm' | 'md'
  }>(),
  { label: undefined, active: undefined, size: 'md' },
)

const emit = defineEmits<{
  click: [event: MouseEvent]
  remove: [event: MouseEvent]
}>()

const labelId = useId()
const hasClickListener = Boolean(getCurrentInstance()?.vnode.props?.onClick)
const interactive = computed(() => props.active !== undefined || hasClickListener)
</script>

<template>
  <span
    class="base-tag"
    :class="[
      `base-tag--${size}`,
      {
        'base-tag--active': active,
        'base-tag--interactive': interactive,
        'base-tag--removable': removable,
      },
    ]"
  >
    <button
      v-if="interactive"
      :id="labelId"
      type="button"
      class="base-tag__main"
      :aria-pressed="active"
      @click="emit('click', $event)"
    >
      <slot>{{ label }}</slot>
    </button>
    <span v-else :id="labelId" class="base-tag__main">
      <slot>{{ label }}</slot>
    </span>
    <button
      v-if="removable"
      type="button"
      class="base-tag__remove"
      aria-label="Kaldır"
      :aria-describedby="labelId"
      @click="emit('remove', $event)"
    >
      <svg class="base-tag__remove-icon" v-bind="iconSvgAttrs('close', 2)" aria-hidden="true" focusable="false">
        <path v-for="(d, index) in iconPaths('close')" :key="index" :d="d" />
      </svg>
    </button>
  </span>
</template>

<style scoped>
.base-tag {
  --tag-height: 2.25rem;

  display: inline-flex;
  align-items: center;
  max-width: 100%;
  min-height: var(--tag-height);
  border: 1px solid transparent;
  border-radius: var(--radius-pill);
  background: var(--color-surface-alt);
  color: var(--color-text);
  font-size: var(--fs-sm);
  line-height: var(--lh-tight);
  vertical-align: middle;
  transition:
    background-color var(--transition-fast),
    border-color var(--transition-fast),
    color var(--transition-fast);
}

.base-tag--sm {
  --tag-height: 1.75rem;
  font-size: var(--fs-xs);
}

.base-tag__main {
  display: inline-flex;
  align-items: center;
  gap: var(--space-1);
  min-width: 0;
  min-height: calc(var(--tag-height) - 2px);
  padding: 0 var(--space-4);
  border-radius: inherit;
  color: inherit;
  font-size: inherit;
  font-weight: inherit;
  line-height: inherit;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.base-tag--sm .base-tag__main {
  padding: 0 var(--space-3);
}

.base-tag--removable .base-tag__main {
  padding-right: var(--space-1);
}

button.base-tag__main {
  cursor: pointer;
}

.base-tag__remove {
  display: inline-flex;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
  width: calc(var(--tag-height) - 0.25rem);
  height: calc(var(--tag-height) - 0.25rem);
  margin-right: 0.125rem;
  border-radius: 50%;
  color: var(--color-text-secondary);
  transition:
    background-color var(--transition-fast),
    color var(--transition-fast);
}

.base-tag__remove-icon {
  width: 0.875rem;
  height: 0.875rem;
}

@media (hover: hover) {
  .base-tag--interactive:not(.base-tag--active):hover {
    border-color: var(--color-border-blue);
  }

  .base-tag__remove:hover {
    background: var(--color-surface);
    color: var(--color-brand);
  }
}

.base-tag--active {
  border-color: var(--color-brand);
  background: var(--color-surface);
  color: var(--color-brand);
  font-weight: var(--fw-semibold);
}

.base-tag__main:focus-visible,
.base-tag__remove:focus-visible {
  outline: none;
  box-shadow: var(--focus-ring);
}
</style>
