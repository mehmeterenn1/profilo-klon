<script setup lang="ts">
/**
 * BaseTextarea — çok satırlı metin girişi (v-model: string).
 * `showCount` → sağ altta karakter sayacı (aria-describedby ile alana bağlanır).
 * Tanımlanmamış öznitelikler (name, disabled, required, aria-label ...) <textarea>'ya,
 * `class`/`style` kapsayıcıya aktarılır.
 */
import { computed, useAttrs, useId } from 'vue'

defineOptions({ inheritAttrs: false })

const props = withDefaults(
  defineProps<{
    id?: string
    rows?: number
    maxlength?: number
    placeholder?: string
    invalid?: boolean
    describedby?: string
    showCount?: boolean
  }>(),
  { id: undefined, rows: 4, maxlength: undefined, placeholder: undefined, describedby: undefined },
)

const model = defineModel<string>({ required: true })

const emit = defineEmits<{ blur: [event: FocusEvent] }>()

const attrs = useAttrs()
const fallbackId = useId()
const fieldId = computed(() => props.id ?? fallbackId)
const countId = computed(() => `${fieldId.value}-count`)
const length = computed(() => (model.value ?? '').length)
const atLimit = computed(() => props.maxlength !== undefined && length.value >= props.maxlength)

const describedBy = computed(() => {
  const ids = [props.describedby, props.showCount ? countId.value : undefined].filter(Boolean)
  return ids.length ? ids.join(' ') : undefined
})

function rootAttrs(): Record<string, unknown> {
  return { class: attrs.class, style: attrs.style }
}

function controlAttrs(): Record<string, unknown> {
  const { class: _class, style: _style, ...rest } = attrs
  return rest
}
</script>

<template>
  <div v-bind="rootAttrs()" class="base-textarea" :class="{ 'base-textarea--invalid': invalid }">
    <textarea
      v-bind="controlAttrs()"
      :id="fieldId"
      v-model="model"
      class="base-textarea__field"
      :rows="rows"
      :maxlength="maxlength"
      :placeholder="placeholder"
      :aria-invalid="invalid ? 'true' : undefined"
      :aria-describedby="describedBy"
      @blur="emit('blur', $event)"
    />
    <p
      v-if="showCount"
      :id="countId"
      class="base-textarea__count"
      :class="{ 'base-textarea__count--limit': atLimit }"
    >
      {{ length }}<template v-if="maxlength !== undefined"> / {{ maxlength }}</template>
      <span class="visually-hidden"> karakter</span>
    </p>
  </div>
</template>

<style scoped>
.base-textarea {
  width: 100%;
}

.base-textarea__field {
  display: block;
  width: 100%;
  min-height: 6rem;
  padding: var(--space-3) var(--space-4);
  border: 1px solid var(--color-border-strong);
  border-radius: var(--radius-sm);
  background: var(--color-surface);
  color: var(--color-text);
  font-size: var(--fs-md);
  line-height: var(--lh-normal);
  resize: vertical;
  transition:
    border-color var(--transition-fast),
    box-shadow var(--transition-fast);
}

.base-textarea__field::placeholder {
  color: var(--color-text-muted);
  opacity: 1;
}

@media (hover: hover) {
  .base-textarea__field:hover:not(:disabled):not(:focus) {
    border-color: var(--color-text-muted);
  }
}

.base-textarea__field:focus {
  outline: none;
  border-color: var(--color-accent);
  box-shadow: var(--focus-ring);
}

.base-textarea--invalid .base-textarea__field,
.base-textarea--invalid .base-textarea__field:hover:not(:focus) {
  border-color: var(--color-danger);
}

.base-textarea--invalid .base-textarea__field:focus {
  border-color: var(--color-danger);
  box-shadow: 0 0 0 3px color-mix(in srgb, var(--color-danger) 22%, transparent);
}

.base-textarea__field:disabled {
  background: var(--color-surface-muted);
  color: var(--color-text-muted);
  cursor: not-allowed;
  resize: none;
}

.base-textarea__count {
  margin-top: var(--space-1);
  font-size: var(--fs-xs);
  color: var(--color-text-secondary);
  text-align: right;
  font-variant-numeric: tabular-nums;
}

.base-textarea__count--limit {
  color: var(--color-danger);
}
</style>
