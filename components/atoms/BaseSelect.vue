<script setup lang="ts">
/**
 * BaseSelect — yerel <select> (klavye/mobil erişilebilirliği tarayıcıdan gelir) + özel görünüm ve chevron.
 * `placeholder` verilirse değeri "" olan seçilemez ilk seçenek olarak gösterilir.
 * v-model SSR'da da doğru seçeneği işaretler.
 * Tanımlanmamış öznitelikler (name, required, autocomplete, aria-label ...) <select>'e aktarılır.
 */
import { computed, useAttrs, useId } from 'vue'
import type { SelectOption } from '~/types'
import { iconPaths, iconSvgAttrs } from '~/utils/icons'

defineOptions({ inheritAttrs: false })

const props = withDefaults(
  defineProps<{
    options: SelectOption[]
    placeholder?: string
    id?: string
    invalid?: boolean
    disabled?: boolean
    describedby?: string
  }>(),
  { placeholder: undefined, id: undefined, describedby: undefined },
)

const model = defineModel<string>({ required: true })

const emit = defineEmits<{ change: [value: string] }>()

const attrs = useAttrs()
const fallbackId = useId()
const selectId = computed(() => props.id ?? fallbackId)
const showingPlaceholder = computed(() => Boolean(props.placeholder) && !model.value)

function rootAttrs(): Record<string, unknown> {
  return { class: attrs.class, style: attrs.style }
}

function controlAttrs(): Record<string, unknown> {
  const { class: _class, style: _style, ...rest } = attrs
  return rest
}

function onChange(event: Event): void {
  const target = event.target
  if (target instanceof HTMLSelectElement) emit('change', target.value)
}
</script>

<template>
  <div
    v-bind="rootAttrs()"
    class="base-select"
    :class="{
      'base-select--invalid': invalid,
      'base-select--disabled': disabled,
      'base-select--placeholder': showingPlaceholder,
    }"
  >
    <select
      v-bind="controlAttrs()"
      :id="selectId"
      v-model="model"
      class="base-select__field"
      :disabled="disabled"
      :aria-invalid="invalid ? 'true' : undefined"
      :aria-describedby="describedby"
      @change="onChange"
    >
      <option v-if="placeholder" value="" disabled>{{ placeholder }}</option>
      <option v-for="option in options" :key="option.value" :value="option.value" :disabled="option.disabled">
        {{ option.label }}
      </option>
    </select>
    <svg class="base-select__chevron" v-bind="iconSvgAttrs('chevron-down')" aria-hidden="true" focusable="false">
      <path v-for="(d, index) in iconPaths('chevron-down')" :key="index" :d="d" />
    </svg>
  </div>
</template>

<style scoped>
.base-select {
  position: relative;
  width: 100%;
}

.base-select__field {
  display: block;
  width: 100%;
  height: 3rem;
  padding: 0 3rem 0 var(--space-4);
  border: 1px solid var(--color-border-strong);
  border-radius: var(--radius-sm);
  background: var(--color-surface);
  color: var(--color-text);
  font-size: var(--fs-md);
  line-height: var(--lh-normal);
  text-overflow: ellipsis;
  appearance: none;
  cursor: pointer;
  transition:
    border-color var(--transition-fast),
    box-shadow var(--transition-fast);
}

.base-select__field option {
  color: var(--color-text);
}

.base-select--placeholder .base-select__field {
  color: var(--color-text-muted);
}

@media (hover: hover) {
  .base-select__field:hover:not(:disabled):not(:focus) {
    border-color: var(--color-text-muted);
  }
}

.base-select__field:focus {
  outline: none;
  border-color: var(--color-accent);
  box-shadow: var(--focus-ring);
}

.base-select--invalid .base-select__field,
.base-select--invalid .base-select__field:hover:not(:focus) {
  border-color: var(--color-danger);
}

.base-select--invalid .base-select__field:focus {
  border-color: var(--color-danger);
  box-shadow: 0 0 0 3px color-mix(in srgb, var(--color-danger) 22%, transparent);
}

.base-select__field:disabled {
  background: var(--color-surface-muted);
  color: var(--color-text-muted);
  cursor: not-allowed;
}

.base-select__chevron {
  position: absolute;
  top: 50%;
  right: var(--space-4);
  width: 1.25rem;
  height: 1.25rem;
  color: var(--color-text-secondary);
  pointer-events: none;
  transform: translateY(-50%);
}

.base-select--disabled .base-select__chevron {
  opacity: 0.4;
}
</style>
