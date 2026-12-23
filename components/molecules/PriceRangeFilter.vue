<script lang="ts">
/** Fiyat filtresi değeri (alt/üst sınır, TL) — tip merkezi `types/ui.ts`'tedir; eski içe aktarmalar için yeniden dışa aktarılır */
import type { PriceRangeValue } from '~/types'

export type { PriceRangeValue }
</script>

<script setup lang="ts">
/**
 * PriceRangeFilter — en düşük / en yüksek fiyat (₺) girişleri + "Uygula".
 *
 * - Girişler serbest metindir (mobilde sayısal klavye); Türkçe biçim kabul edilir ("15.000", "1.299,90").
 * - Doğrulama "Uygula"da (veya alanda Enter'da) yapılır: geçersiz tutar ve min > max hata verir
 *   (`role="alert"`, alanlar `aria-invalid`). Geçerliyse ve değer değiştiyse `update:modelValue` yayılır.
 * - `min` / `max` props'u katalogdaki fiyat aralığıdır (ipucu ve yer tutucu olarak gösterilir).
 * - Bir sınır uygulanmışken "Temizle" fiyat filtresini kaldırır.
 * - İç içe <form> oluşmasın diye kök öğe <fieldset>'tir (filtre paneli bir formun içinde olabilir).
 */
import { computed, ref, useId, watch } from 'vue'

const props = defineProps<{
  min: number
  max: number
  modelValue: PriceRangeValue
}>()

const emit = defineEmits<{ 'update:modelValue': [value: PriceRangeValue] }>()

const baseId = useId()
const minId = `${baseId}-min`
const maxId = `${baseId}-max`
const hintId = `${baseId}-hint`
const errorId = `${baseId}-error`

const minText = ref('')
const maxText = ref('')
const error = ref('')

// Ayrı kaynaklar: yalnız sınır değerleri gerçekten değişince (nesne yeniden oluşturulunca değil) eşitlenir
watch(
  [() => props.modelValue.min, () => props.modelValue.max],
  ([lower, upper]) => {
    minText.value = lower !== undefined ? String(lower) : ''
    maxText.value = upper !== undefined ? String(upper) : ''
    error.value = ''
  },
  { immediate: true },
)

// Kullanıcı yazmaya başlayınca önceki hata kalkar
watch([minText, maxText], () => {
  error.value = ''
})

const numberFormatter = new Intl.NumberFormat('tr-TR', { maximumFractionDigits: 0 })

function formatBound(value: number): string {
  return numberFormatter.format(Number.isFinite(value) ? value : 0)
}

const hasError = computed(() => error.value !== '')
const hasValue = computed(() => props.modelValue.min !== undefined || props.modelValue.max !== undefined)
const describedby = computed(() => (hasError.value ? `${hintId} ${errorId}` : hintId))

type ParseResult = { ok: true; value: number | undefined } | { ok: false }

/** "15.000" → 15000, "1.299,90" → 1299.9, "" → undefined; geçersiz metin → ok: false */
function parseAmount(text: string): ParseResult {
  const compact = text.replace(/[\s₺]/g, '')
  if (compact === '') return { ok: true, value: undefined }
  const normalized = compact.replace(/\./g, '').replace(',', '.')
  if (!/^\d+(\.\d{1,2})?$/.test(normalized)) return { ok: false }
  return { ok: true, value: Number(normalized) }
}

function apply(): void {
  const lower = parseAmount(minText.value)
  const upper = parseAmount(maxText.value)
  if (!lower.ok || !upper.ok) {
    error.value = 'Lütfen geçerli bir tutar girin (yalnızca rakam).'
    return
  }
  if (lower.value !== undefined && upper.value !== undefined && lower.value > upper.value) {
    error.value = 'En düşük fiyat, en yüksek fiyattan büyük olamaz.'
    return
  }

  const next: PriceRangeValue = {}
  if (lower.value !== undefined) next.min = lower.value
  if (upper.value !== undefined) next.max = upper.value
  if (next.min !== props.modelValue.min || next.max !== props.modelValue.max) emit('update:modelValue', next)
}

function clear(): void {
  minText.value = ''
  maxText.value = ''
  if (hasValue.value) emit('update:modelValue', {})
}
</script>

<template>
  <fieldset class="price-range" :class="{ 'price-range--invalid': hasError }">
    <legend class="visually-hidden">Fiyat aralığı</legend>

    <div class="price-range__fields">
      <div class="price-range__field">
        <BaseLabel :for="minId" class="price-range__label">
          En düşük<span class="visually-hidden"> fiyat (TL)</span>
        </BaseLabel>
        <div class="price-range__control">
          <span class="price-range__currency" aria-hidden="true">₺</span>
          <BaseInput
            :id="minId"
            v-model="minText"
            inputmode="numeric"
            autocomplete="off"
            enterkeyhint="done"
            :maxlength="12"
            :placeholder="formatBound(min)"
            :invalid="hasError"
            :describedby="describedby"
            @enter="apply"
          />
        </div>
      </div>

      <span class="price-range__dash" aria-hidden="true">–</span>

      <div class="price-range__field">
        <BaseLabel :for="maxId" class="price-range__label">
          En yüksek<span class="visually-hidden"> fiyat (TL)</span>
        </BaseLabel>
        <div class="price-range__control">
          <span class="price-range__currency" aria-hidden="true">₺</span>
          <BaseInput
            :id="maxId"
            v-model="maxText"
            inputmode="numeric"
            autocomplete="off"
            enterkeyhint="done"
            :maxlength="12"
            :placeholder="formatBound(max)"
            :invalid="hasError"
            :describedby="describedby"
            @enter="apply"
          />
        </div>
      </div>
    </div>

    <p :id="hintId" class="price-range__hint">Katalogdaki fiyatlar: ₺{{ formatBound(min) }} – ₺{{ formatBound(max) }}</p>

    <p v-if="hasError" :id="errorId" class="price-range__error" role="alert">
      <BaseIcon name="alert-circle" :size="16" class="price-range__error-icon" />
      <span>{{ error }}</span>
    </p>

    <div class="price-range__actions">
      <BaseButton variant="outline" size="sm" class="price-range__apply" @click="apply">Uygula</BaseButton>
      <BaseButton v-if="hasValue" variant="link" size="sm" class="price-range__clear" @click="clear">Temizle</BaseButton>
    </div>
  </fieldset>
</template>

<style scoped>
.price-range {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
  min-width: 0;
}

.price-range__fields {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr);
  align-items: end;
  gap: var(--space-2);
}

.price-range__field {
  display: flex;
  flex-direction: column;
  gap: var(--space-1);
  min-width: 0;
}

.price-range__label {
  align-self: flex-start;
  color: var(--color-text-secondary);
  font-weight: var(--fw-regular);
}

.price-range__control {
  position: relative;
}

.price-range__currency {
  position: absolute;
  top: 50%;
  left: var(--space-3);
  z-index: 1;
  color: var(--color-text-secondary);
  font-weight: var(--fw-semibold);
  transform: translateY(-50%);
  pointer-events: none;
}

.price-range__control :deep(.base-input__field) {
  padding-left: 1.75rem;
  padding-right: var(--space-2);
  font-variant-numeric: tabular-nums;
}

.price-range__dash {
  display: flex;
  align-items: center;
  height: 3rem;
  color: var(--color-text-muted);
}

.price-range__hint {
  color: var(--color-text-secondary);
  font-size: var(--fs-xs);
}

.price-range__error {
  display: flex;
  align-items: flex-start;
  gap: var(--space-1);
  color: var(--color-danger);
  font-size: var(--fs-sm);
  line-height: 1.35;
}

.price-range__error-icon {
  margin-top: 0.0625rem;
}

.price-range__actions {
  display: flex;
  align-items: center;
  gap: var(--space-4);
}

.price-range__actions .price-range__apply {
  flex: 1 1 auto;
}

@media (min-width: 720px) {
  .price-range__actions .price-range__apply {
    flex: 0 0 auto;
    min-width: 8rem;
  }
}

@media (min-width: 1200px) {
  .price-range__hint {
    font-size: var(--fs-sm);
  }
}
</style>
