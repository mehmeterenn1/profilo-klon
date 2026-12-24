<script setup lang="ts">
/**
 * QuantitySelector — adet seçici: [−] sayı [+].
 *
 * - Sayı alanı doğrudan düzenlenebilir (yalnız rakam); blur veya Enter'da `min`–`max` aralığına kırpılarak
 *   `update:modelValue` yayılır. Geçersiz/boş giriş önceki değere döner.
 * - Alan ARIA `spinbutton`'dır (aria-label "Adet", aria-valuenow/min/max); Yukarı/Aşağı ok tuşları ±1,
 *   Home/End en az/en çok değeri seçer.
 * - Sınırdayken ilgili düğme yerel `disabled` yerine `aria-disabled="true"` alır: odakta kalır (odak <body>'ye düşmez),
 *   görünüm aynıdır ve etkinleştirilince hiçbir şey yapmaz; ↑/↓ da sınırda etkisizdir. `max < min` verilirse (ör. stok
 *   yok) iki düğme de sınırdadır. `disabled` → tüm denetimler yerel olarak kilitli.
 * - `itemLabel` (isteğe bağlı, ör. ürün adı) düğme ve grup adlarına eklenir: "Adedi artır: <ürün adı>" — aynı sayfada
 *   birden çok seçici olduğunda ekran okuyucu hangi ürünün adedinin değiştiğini söyler. Verilmezse "Adedi artır".
 */
import { computed, ref, watch } from 'vue'

const props = withDefaults(
  defineProps<{
    modelValue: number
    min?: number
    max?: number
    disabled?: boolean
    size?: 'sm' | 'md'
    itemLabel?: string
  }>(),
  { min: 1, max: 5, size: 'md', itemLabel: '' },
)

const emit = defineEmits<{ 'update:modelValue': [value: number] }>()

const lower = computed(() => (Number.isFinite(props.min) ? Math.floor(props.min) : 1))
const upper = computed(() => Math.max(lower.value, Number.isFinite(props.max) ? Math.floor(props.max) : lower.value))

function clampQuantity(value: number): number {
  if (!Number.isFinite(value)) return lower.value
  return Math.min(Math.max(Math.round(value), lower.value), upper.value)
}

const current = computed(() => clampQuantity(props.modelValue))
const draft = ref(String(current.value))

watch(current, (value) => {
  draft.value = String(value)
})

/** "Adedi azalt" → "Adedi azalt: <itemLabel>" */
function withItem(text: string): string {
  const item = props.itemLabel.trim()
  return item ? `${text}: ${item}` : text
}

/** Sınırda (en az / en çok): ilgili düğme aria-disabled olur */
const atMin = computed(() => current.value <= lower.value)
const atMax = computed(() => current.value >= upper.value)

function setQuantity(value: number): void {
  const next = clampQuantity(value)
  draft.value = String(next)
  if (next !== props.modelValue) emit('update:modelValue', next)
}

function commit(): void {
  const digits = draft.value.replace(/\D/g, '')
  if (digits === '') {
    draft.value = String(current.value)
    return
  }
  setQuantity(Number(digits))
}

function step(delta: number): void {
  if (props.disabled) return
  // Sınırda hiçbir şey yapılmaz (aria-disabled düğme ya da ↑/↓): aralık dışı modelValue kırpılıp ters yönde yayılmaz
  if ((delta < 0 && atMin.value) || (delta > 0 && atMax.value)) return
  setQuantity(current.value + delta)
}

function onKeydown(event: KeyboardEvent): void {
  if (props.disabled) return
  switch (event.key) {
    case 'ArrowUp':
      event.preventDefault()
      step(1)
      break
    case 'ArrowDown':
      event.preventDefault()
      step(-1)
      break
    case 'Home':
      event.preventDefault()
      setQuantity(lower.value)
      break
    case 'End':
      event.preventDefault()
      setQuantity(upper.value)
      break
  }
}
</script>

<template>
  <div
    class="quantity-selector"
    :class="[`quantity-selector--${size}`, { 'quantity-selector--disabled': disabled }]"
    role="group"
    :aria-label="withItem('Adet seçimi')"
  >
    <BaseIconButton
      icon="minus"
      :label="withItem('Adedi azalt')"
      :size="size === 'sm' ? 'sm' : 'md'"
      :disabled="disabled"
      :aria-disabled="!disabled && atMin ? 'true' : undefined"
      class="quantity-selector__button"
      @click="step(-1)"
    />
    <BaseInput
      v-model="draft"
      class="quantity-selector__input"
      inputmode="numeric"
      autocomplete="off"
      :maxlength="3"
      :disabled="disabled"
      role="spinbutton"
      aria-label="Adet"
      :aria-valuenow="current"
      :aria-valuemin="lower"
      :aria-valuemax="upper"
      :aria-valuetext="`${current} adet`"
      @blur="commit"
      @enter="commit"
      @keydown="onKeydown"
    />
    <BaseIconButton
      icon="plus"
      :label="withItem('Adedi artır')"
      :size="size === 'sm' ? 'sm' : 'md'"
      :disabled="disabled"
      :aria-disabled="!disabled && atMax ? 'true' : undefined"
      class="quantity-selector__button"
      @click="step(1)"
    />
  </div>
</template>

<style scoped>
.quantity-selector {
  --qs-field-width: 2.75rem;

  display: inline-flex;
  flex-shrink: 0;
  align-items: center;
  padding: 0.125rem;
  border: 1px solid var(--color-border-strong);
  border-radius: var(--radius-sm);
  background: var(--color-surface);
  color: var(--color-text);
  transition: border-color var(--transition-fast);
}

.quantity-selector--sm {
  --qs-field-width: 2.25rem;
}

.quantity-selector:focus-within {
  border-color: var(--color-accent);
}

.quantity-selector--disabled {
  opacity: 0.6;
}

.quantity-selector .quantity-selector__input {
  flex: 0 0 auto;
  width: var(--qs-field-width);
}

.quantity-selector :deep(.base-input__field) {
  width: 100%;
  height: 2.75rem;
  padding: 0;
  border: 0;
  border-radius: var(--radius-sm);
  background: transparent;
  font-size: var(--fs-md);
  font-weight: var(--fw-semibold);
  font-variant-numeric: tabular-nums;
  text-align: center;
}

.quantity-selector--sm :deep(.base-input__field) {
  height: 2.25rem;
  font-size: var(--fs-sm);
}

.quantity-selector :deep(.base-input__field:focus) {
  border: 0;
  background: var(--color-surface-alt);
  box-shadow: none;
}

.quantity-selector :deep(.base-input__field:disabled) {
  background: transparent;
  color: var(--color-text-muted);
}

@media (min-width: 1200px) {
  .quantity-selector--md {
    --qs-field-width: 3rem;
  }
}
</style>
