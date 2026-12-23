<script setup lang="ts">
/**
 * FormField — etiket + giriş alanı + ipucu + hata mesajı sarmalayıcısı.
 *
 * - Etiket `BaseLabel` ile alanın id'sine bağlanır (`for`); zorunlu alanda kırmızı yıldız gösterilir.
 * - İpucu `${id}-hint`, hata `${id}-error` id'sini taşır; ikisi de alanın `aria-describedby` değerine eklenir.
 * - Default slot'a `{ id, describedby, invalid }` slot props'u verilir:
 *
 *     <FormField id="email" label="E-posta" required :error="errors.email" v-slot="{ id, describedby, invalid }">
 *       <BaseInput :id="id" v-model="values.email" type="email" :describedby="describedby" :invalid="invalid" />
 *     </FormField>
 *
 * - Hata metni `role="alert"` ile ekran okuyucuya duyurulur (blur / submit sonrası görünür olduğunda).
 */
import { computed } from 'vue'

const props = withDefaults(
  defineProps<{
    label: string
    id: string
    error?: string
    hint?: string
    required?: boolean
  }>(),
  { error: undefined, hint: undefined },
)

const hintId = computed(() => `${props.id}-hint`)
const errorId = computed(() => `${props.id}-error`)
const hasHint = computed(() => Boolean(props.hint?.trim()))
const hasError = computed(() => Boolean(props.error?.trim()))

/** Alanın aria-describedby değeri: görünür ipucu ve hata metninin id'leri (yoksa undefined) */
const describedby = computed(() => {
  const ids: string[] = []
  if (hasHint.value) ids.push(hintId.value)
  if (hasError.value) ids.push(errorId.value)
  return ids.length > 0 ? ids.join(' ') : undefined
})
</script>

<template>
  <div class="form-field" :class="{ 'form-field--invalid': hasError }">
    <BaseLabel :for="id" :required="required" class="form-field__label">{{ label }}</BaseLabel>

    <div class="form-field__control">
      <slot :id="id" :describedby="describedby" :invalid="hasError" />
    </div>

    <p v-if="hasHint" :id="hintId" class="form-field__hint">{{ hint }}</p>

    <p v-if="hasError" :id="errorId" class="form-field__error" role="alert">
      <BaseIcon name="alert-circle" :size="16" class="form-field__error-icon" />
      <span>{{ error }}</span>
    </p>
  </div>
</template>

<style scoped>
.form-field {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
  min-width: 0;
}

.form-field__label {
  align-self: flex-start;
}

.form-field__control {
  min-width: 0;
}

.form-field__hint {
  color: var(--color-text-secondary);
  font-size: var(--fs-xs);
  line-height: var(--lh-normal);
}

.form-field__error {
  display: flex;
  align-items: flex-start;
  gap: var(--space-1);
  color: var(--color-danger);
  font-size: var(--fs-sm);
  line-height: 1.35;
}

.form-field__error-icon {
  margin-top: 0.0625rem;
}

@media (min-width: 720px) {
  .form-field__hint {
    font-size: var(--fs-sm);
  }
}
</style>
