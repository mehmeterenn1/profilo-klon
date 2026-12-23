<script setup lang="ts">
/**
 * BaseRadio — özel görünümlü radyo düğmesi (v-model: string; seçiliyse model === value).
 * Aynı `name`'i paylaşan radyolar arasında yerel ok tuşu gezinmesi çalışır.
 * Zengin içerik (ör. kargo seçeneği + fiyat) default slot ile verilir.
 * Tanımlanmamış öznitelikler <input>'a aktarılır.
 */
import { computed, useAttrs, useId } from 'vue'

defineOptions({ inheritAttrs: false })

const props = withDefaults(
  defineProps<{
    value: string
    name: string
    label?: string
    id?: string
    disabled?: boolean
  }>(),
  { label: undefined, id: undefined },
)

const model = defineModel<string>({ required: true })

const attrs = useAttrs()
const fallbackId = useId()
const inputId = computed(() => props.id ?? fallbackId)
const checked = computed(() => model.value === props.value)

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
    class="base-radio"
    :class="{ 'base-radio--checked': checked, 'base-radio--disabled': disabled }"
  >
    <input
      v-bind="controlAttrs()"
      :id="inputId"
      v-model="model"
      class="base-radio__input visually-hidden"
      type="radio"
      :value="value"
      :name="name"
      :disabled="disabled"
    />
    <span class="base-radio__circle" aria-hidden="true" />
    <span v-if="label || $slots.default" class="base-radio__label">
      <slot>{{ label }}</slot>
    </span>
  </label>
</template>

<style scoped>
.base-radio {
  position: relative;
  display: inline-flex;
  align-items: flex-start;
  gap: var(--space-3);
  min-height: 2rem;
  padding-block: 0.375rem;
  color: var(--color-text);
  font-size: var(--fs-sm);
  line-height: 1.25rem;
  cursor: pointer;
  -webkit-tap-highlight-color: transparent;
}

.base-radio__circle {
  position: relative;
  flex-shrink: 0;
  width: 1.25rem;
  height: 1.25rem;
  border: 1.5px solid var(--color-border-strong);
  border-radius: 50%;
  background: var(--color-surface);
  transition:
    border-color var(--transition-fast),
    box-shadow var(--transition-fast);
}

.base-radio__circle::after {
  content: '';
  position: absolute;
  inset: 0.1875rem;
  border-radius: 50%;
  background: var(--color-brand);
  transform: scale(0);
  transition: transform var(--transition-fast);
}

.base-radio__label {
  min-width: 0;
}

@media (hover: hover) {
  .base-radio:not(.base-radio--disabled):hover .base-radio__circle {
    border-color: var(--color-brand);
  }
}

.base-radio__input:checked + .base-radio__circle {
  border-color: var(--color-brand);
}

.base-radio__input:checked + .base-radio__circle::after {
  transform: scale(1);
}

.base-radio__input:focus-visible + .base-radio__circle {
  box-shadow: var(--focus-ring);
}

/* forced-colors: halka (box-shadow) çizilmez, gizli girdinin çerçevesi de kırpılır → görünen daireye sistem vurgu rengi */
@media (forced-colors: active) {
  .base-radio__input:focus-visible + .base-radio__circle {
    outline: 2px solid Highlight;
    outline-offset: 2px;
  }
}

.base-radio__input[aria-invalid='true'] + .base-radio__circle {
  border-color: var(--color-danger);
}

.base-radio--disabled {
  cursor: not-allowed;
  opacity: 0.4;
}
</style>
