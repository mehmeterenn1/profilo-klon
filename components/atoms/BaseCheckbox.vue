<script setup lang="ts">
/**
 * BaseCheckbox — özel görünümlü onay kutusu (v-model: boolean).
 * Yerel <input type="checkbox"> görsel olarak gizlenir ama odaklanabilir/klavyeyle (Boşluk) çalışır;
 * <label> sarmalayıcısı sayesinde metne tıklamak da işaretler.
 * Zengin etiket (ör. "KVKK metnini okudum" + bağlantı) için default slot kullanılır.
 * Tanımlanmamış öznitelikler (aria-describedby, required, value ...) <input>'a aktarılır.
 * `tone="primary"`: Profilo "Karşılaştırın" görünümü — 24px turuncu kenarlı kutu + yarı kalın etiket.
 */
import { computed, useAttrs, useId } from 'vue'
import { iconPaths, iconSvgAttrs } from '~/utils/icons'

defineOptions({ inheritAttrs: false })

const props = withDefaults(
  defineProps<{
    label?: string
    id?: string
    name?: string
    disabled?: boolean
    invalid?: boolean
    tone?: 'default' | 'primary'
  }>(),
  { label: undefined, id: undefined, name: undefined, tone: 'default' },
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
    class="base-checkbox"
    :class="{
      'base-checkbox--checked': model,
      'base-checkbox--disabled': disabled,
      'base-checkbox--invalid': invalid,
      'base-checkbox--primary': tone === 'primary',
    }"
  >
    <input
      v-bind="controlAttrs()"
      :id="inputId"
      v-model="model"
      class="base-checkbox__input visually-hidden"
      type="checkbox"
      :name="name"
      :disabled="disabled"
      :aria-invalid="invalid ? 'true' : undefined"
    />
    <span class="base-checkbox__box" aria-hidden="true">
      <svg class="base-checkbox__tick" v-bind="iconSvgAttrs('check', 2.5)" focusable="false">
        <path v-for="(d, index) in iconPaths('check')" :key="index" :d="d" />
      </svg>
    </span>
    <span v-if="label || $slots.default" class="base-checkbox__label">
      <slot>{{ label }}</slot>
    </span>
  </label>
</template>

<style scoped>
.base-checkbox {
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

.base-checkbox__box {
  display: inline-flex;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
  width: 1.25rem;
  height: 1.25rem;
  border: 1.5px solid var(--color-border-strong);
  border-radius: calc(var(--radius-sm) / 2);
  background: var(--color-surface);
  color: var(--color-text-inverse);
  transition:
    background-color var(--transition-fast),
    border-color var(--transition-fast),
    box-shadow var(--transition-fast);
}

.base-checkbox__tick {
  width: 0.875rem;
  height: 0.875rem;
  opacity: 0;
  transform: scale(0.6);
  transition:
    opacity var(--transition-fast),
    transform var(--transition-fast);
}

.base-checkbox__label {
  min-width: 0;
}

@media (hover: hover) {
  .base-checkbox:not(.base-checkbox--disabled):hover .base-checkbox__box {
    border-color: var(--color-brand);
  }
}

.base-checkbox__input:checked + .base-checkbox__box {
  border-color: var(--color-brand);
  background: var(--color-brand);
}

.base-checkbox__input:checked + .base-checkbox__box .base-checkbox__tick {
  opacity: 1;
  transform: scale(1);
}

.base-checkbox__input:focus-visible + .base-checkbox__box {
  box-shadow: var(--focus-ring);
}

/* forced-colors: halka (box-shadow) çizilmez, gizli girdinin çerçevesi de kırpılır → görünen kutuya sistem vurgu rengi */
@media (forced-colors: active) {
  .base-checkbox__input:focus-visible + .base-checkbox__box {
    outline: 2px solid Highlight;
    outline-offset: 2px;
  }
}

.base-checkbox--invalid .base-checkbox__box {
  border-color: var(--color-danger);
}

.base-checkbox--disabled {
  cursor: not-allowed;
  opacity: 0.4;
}

/* ---- Turuncu ton (ürün kartı / detay "Karşılaştırın") ---- */
.base-checkbox--primary {
  align-items: center;
  font-weight: var(--fw-semibold);
}

.base-checkbox--primary .base-checkbox__box {
  width: 1.5rem;
  height: 1.5rem;
  border: 1px solid var(--color-primary);
  border-radius: var(--radius-sm);
}

@media (hover: hover) {
  .base-checkbox--primary:not(.base-checkbox--disabled):hover .base-checkbox__box {
    border-color: var(--color-primary-dark);
  }
}

/* İşaretli: beyaz tik, Profilo turuncusu dolgu (--color-primary-fill) */
.base-checkbox--primary .base-checkbox__input:checked + .base-checkbox__box {
  border-color: var(--color-primary-fill);
  background: var(--color-primary-fill);
}
</style>
