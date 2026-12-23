<script setup lang="ts">
/**
 * CouponForm — sepet / ödeme özetindeki indirim kodu alanı.
 *
 * - Kod uygulanmamışken: "İndirim kodu" etiketi + giriş + "Uygula" (yüklenirken dönen gösterge).
 *   Boş gönderimde yerel uyarı verilir; geçerli gönderim `apply(code)` yayar (kırpılmış; büyük harfe
 *   çevirme işi sepet store'undadır). Kod uygulanınca giriş temizlenir.
 * - Kod uygulanmışken: yeşil kod çipi + "uygulandı" notu + "Kaldır" (`remove`); bölüm `role="status"`.
 *   "Kaldır" sonrası odak, yeniden görünen giriş alanına taşınır.
 * - `error` (ör. "Geçersiz indirim kodu") `role="alert"` ile gösterilir; kullanıcı yeni kod yazmaya
 *   başlayınca gizlenir, yeni bir hata gelince tekrar görünür.
 */
import { computed, nextTick, ref, useId, watch } from 'vue'

const props = withDefaults(
  defineProps<{
    appliedCode?: string | null
    loading?: boolean
    error?: string
  }>(),
  { appliedCode: null, loading: false, error: undefined },
)

const emit = defineEmits<{
  apply: [code: string]
  remove: []
}>()

const baseId = useId()
const inputId = `${baseId}-code`
const errorId = `${baseId}-error`

const code = ref('')
const localError = ref('')
const hidePropError = ref(false)
const removeRequested = ref(false)

const isApplied = computed(() => Boolean(props.appliedCode))
const displayError = computed(() => {
  if (localError.value) return localError.value
  if (!hidePropError.value && props.error) return props.error
  return ''
})
const hasError = computed(() => displayError.value !== '')

// Yeni bir hata gelince ya da istek bitince (aynı hata metni tekrar gelse bile) hata yeniden görünür
watch(
  () => props.error,
  () => {
    hidePropError.value = false
  },
)

watch(
  () => props.loading,
  (isLoading, wasLoading) => {
    if (wasLoading && !isLoading) hidePropError.value = false
  },
)

watch(code, () => {
  localError.value = ''
  hidePropError.value = true
})

watch(
  () => props.appliedCode,
  async (applied) => {
    if (applied) {
      code.value = ''
      localError.value = ''
      return
    }
    if (!removeRequested.value) return
    removeRequested.value = false
    await nextTick()
    document.getElementById(inputId)?.focus()
  },
)

function onSubmit(): void {
  if (props.loading) return
  const trimmed = code.value.trim()
  if (trimmed === '') {
    localError.value = 'Lütfen bir indirim kodu girin.'
    return
  }
  localError.value = ''
  emit('apply', trimmed)
}

function onRemove(): void {
  if (props.loading) return
  removeRequested.value = true
  emit('remove')
}
</script>

<template>
  <div class="coupon-form">
    <div v-if="isApplied" class="coupon-form__applied" role="status">
      <BaseBadge variant="green" icon="tag" class="coupon-form__code">{{ appliedCode }}</BaseBadge>
      <span class="coupon-form__note">indirim kodu uygulandı</span>
      <BaseButton variant="link" size="sm" class="coupon-form__remove" :loading="loading" @click="onRemove">
        Kaldır<span class="visually-hidden">: {{ appliedCode }} indirim kodu</span>
      </BaseButton>
    </div>

    <form v-else class="coupon-form__form" novalidate @submit.prevent="onSubmit">
      <BaseLabel :for="inputId" class="coupon-form__label">İndirim kodu</BaseLabel>
      <div class="coupon-form__row">
        <BaseInput
          :id="inputId"
          v-model="code"
          name="coupon"
          placeholder="Kodunuzu girin"
          autocomplete="off"
          autocapitalize="characters"
          spellcheck="false"
          enterkeyhint="done"
          :maxlength="32"
          :invalid="hasError"
          :describedby="hasError ? errorId : undefined"
          class="coupon-form__input"
        />
        <BaseButton type="submit" variant="outline" :loading="loading" class="coupon-form__submit">Uygula</BaseButton>
      </div>
    </form>

    <p v-if="hasError" :id="errorId" class="coupon-form__error" role="alert">
      <BaseIcon name="alert-circle" :size="16" class="coupon-form__error-icon" />
      <span>{{ displayError }}</span>
    </p>
  </div>
</template>

<style scoped>
.coupon-form {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
  min-width: 0;
}

.coupon-form__form {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
}

.coupon-form__label {
  align-self: flex-start;
}

.coupon-form__row {
  display: flex;
  align-items: stretch;
  gap: var(--space-2);
}

.coupon-form__row .coupon-form__input {
  flex: 1 1 auto;
  min-width: 0;
}

.coupon-form__row .coupon-form__submit {
  flex-shrink: 0;
  min-width: 6.5rem;
}

.coupon-form__applied {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-2) var(--space-3);
  min-height: 2.75rem;
  padding: var(--space-2) var(--space-3);
  border: 1px dashed var(--color-success-text);
  border-radius: var(--radius-sm);
  background: color-mix(in srgb, var(--color-success) 10%, var(--color-surface));
}

.coupon-form__applied .coupon-form__code {
  font-size: var(--fs-sm);
  letter-spacing: 0.02em;
}

.coupon-form__note {
  color: var(--color-success-text);
  font-size: var(--fs-sm);
  font-weight: var(--fw-semibold);
}

.coupon-form__applied .coupon-form__remove {
  margin-left: auto;
}

.coupon-form__error {
  display: flex;
  align-items: flex-start;
  gap: var(--space-1);
  color: var(--color-danger);
  font-size: var(--fs-sm);
  line-height: 1.35;
}

.coupon-form__error-icon {
  flex-shrink: 0;
  margin-top: 0.0625rem;
}

@media (min-width: 720px) {
  .coupon-form__row .coupon-form__submit {
    min-width: 7.5rem;
  }
}

@media (min-width: 1200px) {
  .coupon-form__applied {
    padding: var(--space-2) var(--space-4);
  }
}
</style>
