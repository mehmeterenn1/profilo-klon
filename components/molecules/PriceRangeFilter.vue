<script lang="ts">
/** Fiyat filtresi değeri (alt/üst sınır, TL) — tip merkezi `types/ui.ts`'tedir; eski içe aktarmalar için yeniden dışa aktarılır */
import type { PriceRangeValue } from '~/types'

export type { PriceRangeValue }
</script>

<script setup lang="ts">
/**
 * PriceRangeFilter — "Tüm filtreler" çekmecesindeki fiyat aralığı: "En Az" / "En Fazla" alanları + çift tutamaçlı
 * kaydırıcı (Profilo görünümü).
 *
 * - Alanlar: açık mavi-gri 48px kutu, üstte 12/16 etiket, altında 16/24 tutar; aralarında "-". Profilo gibi alanlarda
 *   her zaman geçerli alt/üst sınır yazılıdır (filtre yoksa katalog aralığı: `min` / `max` props'u).
 *   Türkçe biçim kabul edilir ("15.000", "1.299,90"). Doğrulama alandan çıkınca (change) ya da Enter'da yapılır:
 *   geçersiz tutar ve alt > üst hata verir (`role="alert"`, alanlar `aria-invalid`); tutarlar aralığa sıkıştırılır.
 * - Kaydırıcı: iki yerel `<input type="range">` üst üste (klavyeyle ←/→, Home/End); 4px açık mavi-gri iz, tutamaçlar
 *   arası turuncu dolgu, 32px beyaz + 2px turuncu çerçeveli yuvarlak tutamaçlar. Sürüklerken alanlar güncellenir,
 *   bırakınca (art arda tuş basışları birleştirilerek) değer uygulanır.
 * - Katalog sınırına eşit uç filtre sayılmaz: `update:modelValue` yalnız sınırdan farklı uçları taşır ({} → filtre yok).
 * - İç içe <form> oluşmasın diye kök öğe <fieldset>'tir (filtre paneli bir formun içinde olabilir).
 */
import { computed, onBeforeUnmount, ref, useId, watch } from 'vue'
import { formatPrice } from '~/utils/format'

/** Kaydırıcıda art arda gelen değişiklikler (ör. ok tuşu basılı tutulunca) bu süre içinde tek uygulamada birleşir */
const COMMIT_DELAY_MS = 300

const props = defineProps<{
  min: number
  max: number
  modelValue: PriceRangeValue
}>()

const emit = defineEmits<{ 'update:modelValue': [value: PriceRangeValue] }>()

const baseId = useId()
const minId = `${baseId}-min`
const maxId = `${baseId}-max`
const errorId = `${baseId}-error`

/** Katalog aralığı (tam sayı, alt ≤ üst) */
const lowerBound = computed(() => Math.max(0, Math.floor(Number.isFinite(props.min) ? props.min : 0)))
const upperBound = computed(() => Math.max(lowerBound.value, Math.ceil(Number.isFinite(props.max) ? props.max : 0)))
const sliderDisabled = computed(() => upperBound.value <= lowerBound.value)

/** Yerel (henüz uygulanmamış olabilir) alt / üst değer — kaydırıcı ve alanlar bunu gösterir */
const lower = ref(0)
const upper = ref(0)
const minText = ref('')
const maxText = ref('')
const error = ref('')

function clamp(value: number): number {
  return Math.min(Math.max(Math.round(value), lowerBound.value), upperBound.value)
}

function syncFromModel(): void {
  let nextLower = clamp(props.modelValue.min ?? lowerBound.value)
  let nextUpper = clamp(props.modelValue.max ?? upperBound.value)
  if (nextLower > nextUpper) [nextLower, nextUpper] = [nextUpper, nextLower]
  lower.value = nextLower
  upper.value = nextUpper
  minText.value = String(nextLower)
  maxText.value = String(nextUpper)
  error.value = ''
}

// Ayrı kaynaklar: yalnız sınır değerleri gerçekten değişince (nesne yeniden oluşturulunca değil) eşitlenir
watch([() => props.modelValue.min, () => props.modelValue.max, lowerBound, upperBound], syncFromModel, {
  immediate: true,
})

const hasError = computed(() => error.value !== '')

/** Tutamaçlar arası turuncu dolgunun konumu (%) */
const fillStyle = computed(() => {
  const span = upperBound.value - lowerBound.value
  if (span <= 0) return { left: '0%', right: '0%' }
  const start = ((lower.value - lowerBound.value) / span) * 100
  const end = ((upper.value - lowerBound.value) / span) * 100
  return { left: `${start}%`, right: `${100 - end}%` }
})

/** İki tutamaç üst sınırda üst üste gelirse alt tutamaç üstte kalsın (sola sürüklenebilsin) */
const lowerOnTop = computed(() => lower.value >= upper.value && lower.value > lowerBound.value)

/** Katalog sınırına eşit uç filtre değildir */
function commit(nextLower: number, nextUpper: number): void {
  const next: PriceRangeValue = {}
  if (nextLower > lowerBound.value) next.min = nextLower
  if (nextUpper < upperBound.value) next.max = nextUpper
  if (next.min !== props.modelValue.min || next.max !== props.modelValue.max) emit('update:modelValue', next)
}

// ---- Alanlar ----
type ParseResult = { ok: true; value: number | undefined } | { ok: false }

/** "15.000" → 15000, "1.299,90" → 1299.9, "" → undefined; geçersiz metin → ok: false */
function parseAmount(text: string): ParseResult {
  const compact = text.replace(/[\s₺]|TL/gi, '')
  if (compact === '') return { ok: true, value: undefined }
  const normalized = compact.replace(/\./g, '').replace(',', '.')
  if (!/^\d+(\.\d{1,2})?$/.test(normalized)) return { ok: false }
  return { ok: true, value: Number(normalized) }
}

function applyFields(): void {
  const parsedLower = parseAmount(minText.value)
  const parsedUpper = parseAmount(maxText.value)
  if (!parsedLower.ok || !parsedUpper.ok) {
    error.value = 'Lütfen geçerli bir tutar girin (yalnızca rakam).'
    return
  }
  const nextLower = clamp(parsedLower.value ?? lowerBound.value)
  const nextUpper = clamp(parsedUpper.value ?? upperBound.value)
  if (nextLower > nextUpper) {
    error.value = 'En düşük fiyat, en yüksek fiyattan büyük olamaz.'
    return
  }
  error.value = ''
  lower.value = nextLower
  upper.value = nextUpper
  minText.value = String(nextLower)
  maxText.value = String(nextUpper)
  commit(nextLower, nextUpper)
}

function onFieldKeydown(event: KeyboardEvent): void {
  if (event.key !== 'Enter') return
  event.preventDefault()
  applyFields()
}

// Kullanıcı yazmaya başlayınca önceki hata kalkar
watch([minText, maxText], () => {
  error.value = ''
})

// ---- Kaydırıcı ----
let commitTimer: ReturnType<typeof setTimeout> | undefined

function rangeValue(event: Event): number | null {
  const target = event.target
  return target instanceof HTMLInputElement && Number.isFinite(target.valueAsNumber) ? target.valueAsNumber : null
}

function onLowerInput(event: Event): void {
  const value = rangeValue(event)
  if (value === null) return
  lower.value = Math.min(clamp(value), upper.value)
  // Tutamaç üst değeri geçemez: yerel input da sınırda tutulur
  if (event.target instanceof HTMLInputElement) event.target.value = String(lower.value)
  minText.value = String(lower.value)
  error.value = ''
}

function onUpperInput(event: Event): void {
  const value = rangeValue(event)
  if (value === null) return
  upper.value = Math.max(clamp(value), lower.value)
  if (event.target instanceof HTMLInputElement) event.target.value = String(upper.value)
  maxText.value = String(upper.value)
  error.value = ''
}

function scheduleCommit(): void {
  if (commitTimer !== undefined) clearTimeout(commitTimer)
  commitTimer = setTimeout(() => {
    commitTimer = undefined
    commit(lower.value, upper.value)
  }, COMMIT_DELAY_MS)
}

onBeforeUnmount(() => {
  if (commitTimer === undefined) return
  clearTimeout(commitTimer)
  commitTimer = undefined
  commit(lower.value, upper.value)
})
</script>

<template>
  <fieldset class="price-range" :class="{ 'price-range--invalid': hasError }">
    <legend class="visually-hidden">Fiyat aralığı (TL)</legend>

    <div class="price-range__fields">
      <div class="price-range__field">
        <label :for="minId" class="price-range__label">En Az<span class="visually-hidden"> fiyat (TL)</span></label>
        <input
          :id="minId"
          v-model="minText"
          class="price-range__input"
          type="text"
          inputmode="numeric"
          autocomplete="off"
          enterkeyhint="done"
          maxlength="12"
          :aria-invalid="hasError ? 'true' : undefined"
          :aria-describedby="hasError ? errorId : undefined"
          @change="applyFields"
          @keydown="onFieldKeydown"
        />
      </div>

      <span class="price-range__dash" aria-hidden="true">-</span>

      <div class="price-range__field">
        <label :for="maxId" class="price-range__label">En Fazla<span class="visually-hidden"> fiyat (TL)</span></label>
        <input
          :id="maxId"
          v-model="maxText"
          class="price-range__input"
          type="text"
          inputmode="numeric"
          autocomplete="off"
          enterkeyhint="done"
          maxlength="12"
          :aria-invalid="hasError ? 'true' : undefined"
          :aria-describedby="hasError ? errorId : undefined"
          @change="applyFields"
          @keydown="onFieldKeydown"
        />
      </div>
    </div>

    <p v-if="hasError" :id="errorId" class="price-range__error" role="alert">
      <BaseIcon name="alert-circle" :size="16" class="price-range__error-icon" />
      {{ error }}
    </p>

    <div class="price-range__slider" :class="{ 'price-range__slider--disabled': sliderDisabled }">
      <span class="price-range__track" aria-hidden="true">
        <span class="price-range__fill" :style="fillStyle" />
      </span>
      <input
        class="price-range__thumb"
        :class="{ 'price-range__thumb--top': lowerOnTop }"
        type="range"
        :min="lowerBound"
        :max="upperBound"
        step="1"
        :value="lower"
        :disabled="sliderDisabled"
        aria-label="En düşük fiyat"
        :aria-valuetext="formatPrice(lower)"
        @input="onLowerInput"
        @change="scheduleCommit"
      />
      <input
        class="price-range__thumb"
        type="range"
        :min="lowerBound"
        :max="upperBound"
        step="1"
        :value="upper"
        :disabled="sliderDisabled"
        aria-label="En yüksek fiyat"
        :aria-valuetext="formatPrice(upper)"
        @input="onUpperInput"
        @change="scheduleCommit"
      />
    </div>
  </fieldset>
</template>

<style scoped>
.price-range {
  /* Tutamaç çapı (Profilo 32px); iz tutamaç merkezleri arasında kalır */
  --price-range-thumb: 2rem;

  display: flex;
  flex-direction: column;
  min-width: 0;
  margin: 0;
  padding: 0;
  border: 0;
}

/* İki alan, aralarında "-" (Profilo: 133px'lik iki kutu, 37px aralık) */
.price-range__fields {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr);
  align-items: center;
  gap: var(--space-4);
}

.price-range__field {
  display: flex;
  flex-direction: column;
  justify-content: center;
  min-width: 0;
  min-height: 3rem;
  padding: 0 var(--space-6);
  border: 1px solid transparent;
  border-radius: var(--radius-sm);
  background: var(--color-surface-alt);
  cursor: text;
  transition: border-color var(--transition-fast);
}

.price-range__field:focus-within {
  border-color: var(--color-accent-light);
}

.price-range--invalid .price-range__field {
  border-color: var(--color-danger);
}

.price-range__label {
  color: var(--color-text);
  font-size: var(--fs-xs);
  line-height: 1rem;
  cursor: text;
}

.price-range__input {
  width: 100%;
  min-width: 0;
  padding: 0;
  border: 0;
  background: transparent;
  color: var(--color-text);
  font: inherit;
  font-size: var(--fs-md);
  line-height: 1.5rem;
  outline: none;
}

.price-range__dash {
  color: var(--color-text);
  font-size: var(--fs-md);
  line-height: 1.5rem;
}

.price-range__error {
  display: flex;
  align-items: flex-start;
  gap: var(--space-2);
  margin-top: var(--space-3);
  color: var(--color-danger);
  font-size: var(--fs-xs);
  line-height: 1rem;
}

.price-range__error-icon {
  flex-shrink: 0;
}

/* ---- Kaydırıcı: 32px yükseklik, ortada 4px iz (Profilo: alanların 30px altında) ---- */
.price-range__slider {
  position: relative;
  height: var(--price-range-thumb);
  margin: 1.875rem calc(var(--price-range-thumb) / -2) 0;
}

.price-range__track {
  position: absolute;
  top: 50%;
  right: calc(var(--price-range-thumb) / 2);
  left: calc(var(--price-range-thumb) / 2);
  height: 0.25rem;
  overflow: hidden;
  border-radius: var(--radius-pill);
  background: var(--color-surface-alt);
  transform: translateY(-50%);
}

.price-range__fill {
  position: absolute;
  top: 0;
  bottom: 0;
  background: var(--color-primary);
}

/* İki yerel kaydırıcı üst üste: izleri görünmez ve tıklamayı geçirir, yalnız tutamaçlar etkileşimlidir */
.price-range__thumb {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  margin: 0;
  background: transparent;
  pointer-events: none;
  appearance: none;
}

.price-range__thumb--top {
  z-index: 1;
}

.price-range__thumb:focus {
  outline: none;
}

.price-range__thumb::-webkit-slider-runnable-track {
  height: 100%;
  background: transparent;
}

.price-range__thumb::-moz-range-track {
  height: 100%;
  background: transparent;
}

.price-range__thumb::-webkit-slider-thumb {
  width: var(--price-range-thumb);
  height: var(--price-range-thumb);
  border: 2px solid var(--color-primary);
  border-radius: var(--radius-pill);
  background: var(--color-surface);
  cursor: grab;
  pointer-events: auto;
  appearance: none;
}

.price-range__thumb::-moz-range-thumb {
  box-sizing: border-box;
  width: var(--price-range-thumb);
  height: var(--price-range-thumb);
  border: 2px solid var(--color-primary);
  border-radius: var(--radius-pill);
  background: var(--color-surface);
  cursor: grab;
  pointer-events: auto;
}

.price-range__thumb:focus-visible::-webkit-slider-thumb {
  box-shadow: var(--focus-ring);
}

.price-range__thumb:focus-visible::-moz-range-thumb {
  box-shadow: var(--focus-ring);
}

.price-range__thumb:disabled::-webkit-slider-thumb {
  border-color: var(--color-border-strong);
  cursor: default;
}

.price-range__thumb:disabled::-moz-range-thumb {
  border-color: var(--color-border-strong);
  cursor: default;
}

.price-range__slider--disabled .price-range__fill {
  background: var(--color-border-strong);
}

@media (hover: hover) {
  .price-range__thumb:not(:disabled)::-webkit-slider-thumb:hover {
    background: var(--color-primary-soft);
  }

  .price-range__thumb:not(:disabled)::-moz-range-thumb:hover {
    background: var(--color-primary-soft);
  }
}
</style>
