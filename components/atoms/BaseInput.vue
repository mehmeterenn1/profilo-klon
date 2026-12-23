<script setup lang="ts">
/**
 * BaseInput — tek satırlık metin girişi (v-model: string).
 * - `type="password"` → göster/gizle düğmesi ("Şifreyi göster" / "Şifreyi gizle").
 * - `invalid` → kırmızı kenarlık + aria-invalid; `describedby` → aria-describedby (FormField hata/ipucu id'leri).
 * - Tanımlanmamış öznitelikler (aria-label, enterkeyhint, min, pattern, @keydown ...) doğrudan <input>'a aktarılır;
 *   `class`/`style` kapsayıcıya uygulanır.
 * - `type="number"` olsa da model her zaman string kalır (Vue'nun otomatik sayı dönüşümü kullanılmaz).
 */
import { computed, ref, useAttrs, useId } from 'vue'
import { iconPaths, iconSvgAttrs } from '~/utils/icons'

defineOptions({ inheritAttrs: false })

/** `date` → yerel tarih seçici; model YYYY-MM-DD string'idir (min/max öznitelik olarak verilir). */
type InputType = 'text' | 'email' | 'password' | 'tel' | 'number' | 'search' | 'date'
type InputMode = 'none' | 'text' | 'tel' | 'url' | 'email' | 'numeric' | 'decimal' | 'search'

const props = withDefaults(
  defineProps<{
    type?: InputType
    id?: string
    name?: string
    placeholder?: string
    autocomplete?: string
    inputmode?: InputMode
    maxlength?: number
    disabled?: boolean
    readonly?: boolean
    invalid?: boolean
    required?: boolean
    describedby?: string
  }>(),
  {
    type: 'text',
    id: undefined,
    name: undefined,
    placeholder: undefined,
    autocomplete: undefined,
    inputmode: undefined,
    maxlength: undefined,
    describedby: undefined,
  },
)

const model = defineModel<string>({ required: true })

const emit = defineEmits<{
  blur: [event: FocusEvent]
  focus: [event: FocusEvent]
  enter: [event: KeyboardEvent]
}>()

const attrs = useAttrs()
const fallbackId = useId()
const inputId = computed(() => props.id ?? fallbackId)

const revealed = ref(false)
const isPassword = computed(() => props.type === 'password')
const inputType = computed(() => (isPassword.value && revealed.value ? 'text' : props.type))
const toggleIcon = computed(() => (revealed.value ? 'eye-off' : 'eye'))

/** class/style kapsayıcıya, diğer öznitelikler <input>'a */
function rootAttrs(): Record<string, unknown> {
  return { class: attrs.class, style: attrs.style }
}

function controlAttrs(): Record<string, unknown> {
  const { class: _class, style: _style, ...rest } = attrs
  return rest
}

function onInput(event: Event): void {
  if (event instanceof InputEvent && event.isComposing) return
  const target = event.target
  if (target instanceof HTMLInputElement) model.value = target.value
}

function onKeydown(event: KeyboardEvent): void {
  if (event.key === 'Enter' && !event.isComposing) emit('enter', event)
}
</script>

<template>
  <div
    v-bind="rootAttrs()"
    class="base-input"
    :class="{
      'base-input--invalid': invalid,
      'base-input--disabled': disabled,
      'base-input--with-toggle': isPassword,
    }"
  >
    <input
      v-bind="controlAttrs()"
      :id="inputId"
      class="base-input__field"
      :type="inputType"
      :value="model"
      :name="name"
      :placeholder="placeholder"
      :autocomplete="autocomplete"
      :inputmode="inputmode"
      :maxlength="maxlength"
      :disabled="disabled"
      :readonly="readonly"
      :required="required"
      :aria-invalid="invalid ? 'true' : undefined"
      :aria-describedby="describedby"
      @input="onInput"
      @compositionend="onInput"
      @keydown="onKeydown"
      @blur="emit('blur', $event)"
      @focus="emit('focus', $event)"
    />
    <button
      v-if="isPassword"
      type="button"
      class="base-input__toggle"
      :aria-label="revealed ? 'Şifreyi gizle' : 'Şifreyi göster'"
      :aria-controls="inputId"
      :disabled="disabled"
      @click="revealed = !revealed"
    >
      <svg class="base-input__toggle-icon" v-bind="iconSvgAttrs(toggleIcon)" aria-hidden="true" focusable="false">
        <path v-for="(d, index) in iconPaths(toggleIcon)" :key="index" :d="d" />
      </svg>
    </button>
  </div>
</template>

<style scoped>
.base-input {
  position: relative;
  width: 100%;
}

.base-input__field {
  display: block;
  width: 100%;
  height: 3rem;
  padding: 0 var(--space-4);
  border: 1px solid var(--color-border-strong);
  border-radius: var(--radius-sm);
  background: var(--color-surface);
  color: var(--color-text);
  font-size: var(--fs-md);
  line-height: var(--lh-normal);
  appearance: none;
  transition:
    border-color var(--transition-fast),
    box-shadow var(--transition-fast),
    background-color var(--transition-fast);
}

.base-input__field::placeholder {
  color: var(--color-text-muted);
  opacity: 1;
}

@media (hover: hover) {
  .base-input__field:hover:not(:disabled):not(:focus) {
    border-color: var(--color-text-muted);
  }
}

.base-input__field:focus {
  outline: none;
  border-color: var(--color-accent);
  box-shadow: var(--focus-ring);
}

.base-input--invalid .base-input__field,
.base-input--invalid .base-input__field:hover:not(:focus) {
  border-color: var(--color-danger);
}

.base-input--invalid .base-input__field:focus {
  border-color: var(--color-danger);
  box-shadow: 0 0 0 3px color-mix(in srgb, var(--color-danger) 22%, transparent);
}

.base-input__field:disabled {
  background: var(--color-surface-muted);
  color: var(--color-text-muted);
  cursor: not-allowed;
}

.base-input__field[readonly]:not(:disabled) {
  background: var(--color-surface-muted);
}

/* Sayı alanında tarayıcı oklarını, aramada yerel temizle düğmesini gizle */
.base-input__field[type='number'] {
  -moz-appearance: textfield;
}

.base-input__field::-webkit-outer-spin-button,
.base-input__field::-webkit-inner-spin-button,
.base-input__field::-webkit-search-cancel-button,
.base-input__field::-webkit-search-decoration {
  -webkit-appearance: none;
  margin: 0;
}

/* Tarih alanı: iOS Safari değeri ortalar ve boşken alanı daraltır → sola yasla, genişliği koru */
.base-input__field[type='date'] {
  min-width: 0;
  text-align: left;
}

.base-input__field::-webkit-date-and-time-value {
  text-align: left;
}

.base-input__field::-webkit-calendar-picker-indicator {
  cursor: pointer;
}

/* ---- Şifre göster/gizle ---- */
.base-input--with-toggle .base-input__field {
  padding-right: 3rem;
}

.base-input__toggle {
  position: absolute;
  top: 50%;
  right: 0.25rem;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 2.5rem;
  height: 2.5rem;
  border-radius: var(--radius-sm);
  color: var(--color-text-secondary);
  transform: translateY(-50%);
  transition: color var(--transition-fast);
}

.base-input__toggle:hover:not(:disabled) {
  color: var(--color-brand);
}

.base-input__toggle:focus-visible {
  outline: none;
  box-shadow: var(--focus-ring);
}

.base-input__toggle:disabled {
  cursor: not-allowed;
  opacity: 0.4;
}

.base-input__toggle-icon {
  width: 1.25rem;
  height: 1.25rem;
}
</style>
