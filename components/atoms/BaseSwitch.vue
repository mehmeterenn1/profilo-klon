<script setup lang="ts">
/**
 * BaseSwitch — aç/kapa anahtarı (v-model: boolean).
 * Yerel checkbox + role="switch": ekran okuyucu "açık/kapalı" olarak okur, Boşluk tuşuyla değişir.
 * Tanımlanmamış öznitelikler <input>'a aktarılır.
 */
import { computed, useAttrs, useId } from 'vue'

defineOptions({ inheritAttrs: false })

const props = withDefaults(
  defineProps<{
    label: string
    id?: string
    disabled?: boolean
  }>(),
  { id: undefined },
)

const model = defineModel<boolean>({ required: true })

const attrs = useAttrs()
const fallbackId = useId()
const inputId = computed(() => props.id ?? fallbackId)

function rootAttrs(): Record<string, unknown> {
  return { class: attrs.class, style: attrs.style }
}

function controlAttrs(): Record<string, unknown> {
  const { class: _class, style: _style, ...rest } = attrs
  return rest
}
</script>

<template>
  <label
    v-bind="rootAttrs()"
    class="base-switch"
    :class="{ 'base-switch--on': model, 'base-switch--disabled': disabled }"
  >
    <input
      v-bind="controlAttrs()"
      :id="inputId"
      v-model="model"
      class="base-switch__input visually-hidden"
      type="checkbox"
      role="switch"
      :disabled="disabled"
    />
    <span class="base-switch__track" aria-hidden="true">
      <span class="base-switch__thumb" />
    </span>
    <span class="base-switch__label">{{ label }}</span>
  </label>
</template>

<style scoped>
.base-switch {
  position: relative;
  display: inline-flex;
  align-items: center;
  gap: var(--space-3);
  min-height: 2rem;
  color: var(--color-text);
  font-size: var(--fs-sm);
  line-height: 1.25rem;
  cursor: pointer;
  -webkit-tap-highlight-color: transparent;
}

.base-switch__track {
  position: relative;
  flex-shrink: 0;
  width: 2.5rem;
  height: 1.5rem;
  border-radius: var(--radius-pill);
  background: var(--color-border-strong);
  transition:
    background-color var(--transition-fast),
    box-shadow var(--transition-fast);
}

.base-switch__thumb {
  position: absolute;
  top: 0.1875rem;
  left: 0.1875rem;
  width: 1.125rem;
  height: 1.125rem;
  border-radius: 50%;
  background: var(--color-surface);
  box-shadow: var(--shadow-sm);
  transition: transform var(--transition-fast);
}

.base-switch__label {
  min-width: 0;
}

.base-switch__input:checked + .base-switch__track {
  background: var(--color-brand);
}

.base-switch__input:checked + .base-switch__track .base-switch__thumb {
  transform: translateX(1rem);
}

@media (hover: hover) {
  .base-switch:not(.base-switch--disabled):hover .base-switch__input:not(:checked) + .base-switch__track {
    background: var(--color-text-muted);
  }

  .base-switch:not(.base-switch--disabled):hover .base-switch__input:checked + .base-switch__track {
    background: var(--color-brand-dark);
  }
}

.base-switch__input:focus-visible + .base-switch__track {
  box-shadow: var(--focus-ring);
}

/* forced-colors: halka (box-shadow) çizilmez, gizli girdinin çerçevesi de kırpılır → görünen raya sistem vurgu rengi */
@media (forced-colors: active) {
  .base-switch__input:focus-visible + .base-switch__track {
    outline: 2px solid Highlight;
    outline-offset: 2px;
  }
}

.base-switch--disabled {
  cursor: not-allowed;
  opacity: 0.4;
}
</style>
