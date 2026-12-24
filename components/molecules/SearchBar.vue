<script setup lang="ts">
/**
 * SearchBar — site içi arama kutusu (v-model: string).
 *
 * - `role="search"` form; Enter (örtük form gönderimi) veya büyüteç düğmesi → `submit(q)` (boşluklar kırpılır,
 *   boş sorgu gönderilmez). JS yüklenmeden de `/search?q=` adresine GET ile gönderilir (aşamalı geliştirme).
 * - Kutu en çok 100 karakter alır (`maxlength`, arama API'sinin sınırı): daha uzun terim 400 ile reddedilirdi.
 * - Değer varken "Aramayı temizle" (×) düğmesi → model boşalır, `clear` yayılır, odak kutuya döner.
 * - `loading` → temizle düğmesinin yerinde dönen gösterge (öneriler yüklenirken).
 * - `autofocus` → bağlandığında kutuya odaklanır (arama katmanı açılınca). `focus()` dışa açıktır.
 * - `variant="flyout"` (Profilo arama katmanı): büyüteç düğmesi yok (gönderim Enter ile); sağda 24px genişliğinde turuncu
 *   temizle (backspace) düğmesi her zaman görünür. `leading` yuvası alanın soluna yerleşir (katmanda: mobilde geri oku,
 *   ≥720 büyüteç). Kutu boşken ve odak yokken metin yerinde "Ara" etiketi durur (16px/24px, %80); odakta etiket gizlenir,
 *   yer tutucu belirir. Yazılan metin %80, yer tutucu %32 opaklıkta (Profilo: kutu %80 × yer tutucu %40). Erişilebilir ad
 *   her iki varyantta "Sitede ara"dır (görünen "Ara" bu adın içinde — WCAG 2.5.3).
 */
import { computed, onMounted, ref, useId, useSlots } from 'vue'

const props = withDefaults(
  defineProps<{
    placeholder?: string
    loading?: boolean
    autofocus?: boolean
    size?: 'md' | 'lg'
    variant?: 'default' | 'flyout'
  }>(),
  { placeholder: 'Ürün, kategori veya model kodu arayın', size: 'md', variant: 'default' },
)

/**
 * Arama teriminin en çok uzunluğu — GET /api/search sınırıyla aynı (server-api/routes/search.ts MAX_QUERY_LENGTH;
 * dışa açık ortak bir sabit yok). Değişirse ikisi birlikte güncellenir.
 */
const MAX_QUERY_LENGTH = 100

const model = defineModel<string>({ required: true })

const emit = defineEmits<{
  submit: [query: string]
  clear: []
  focus: [event: FocusEvent]
}>()

const slots = useSlots()
const inputId = useId()
const form = ref<HTMLFormElement | null>(null)
const hasValue = computed(() => model.value.length > 0)
const hasLeading = computed(() => Boolean(slots.leading))

function getInput(): HTMLInputElement | null {
  return form.value?.querySelector('input') ?? null
}

function focus(): void {
  getInput()?.focus()
}

function onSubmit(): void {
  const query = model.value.trim()
  if (!query) {
    focus()
    return
  }
  emit('submit', query)
}

function onClear(): void {
  model.value = ''
  emit('clear')
  focus()
}

onMounted(() => {
  if (props.autofocus) focus()
})

defineExpose({ focus })
</script>

<template>
  <form
    ref="form"
    class="search-bar"
    :class="[`search-bar--${size}`, `search-bar--${variant}`, { 'search-bar--filled': hasValue, 'search-bar--leading': hasLeading }]"
    role="search"
    action="/search"
    method="get"
    novalidate
    @submit.prevent="onSubmit"
  >
    <label v-if="variant === 'flyout'" :for="inputId" class="search-bar__label">
      <span class="search-bar__label-text" aria-hidden="true">Ara</span>
      <span class="visually-hidden">Sitede ara</span>
    </label>
    <label v-else :for="inputId" class="visually-hidden">Sitede ara</label>
    <span v-if="hasLeading" class="search-bar__leading">
      <slot name="leading" />
    </span>
    <BaseInput
      :id="inputId"
      v-model="model"
      type="search"
      name="q"
      class="search-bar__input"
      :placeholder="placeholder"
      :maxlength="MAX_QUERY_LENGTH"
      autocomplete="off"
      inputmode="search"
      enterkeyhint="search"
      spellcheck="false"
      :autofocus="autofocus"
      @focus="emit('focus', $event)"
    />

    <div class="search-bar__actions">
      <BaseSpinner v-if="loading" size="sm" label="Aranıyor" class="search-bar__spinner" />
      <button
        v-else-if="variant === 'flyout'"
        type="button"
        class="search-bar__clear-inline"
        aria-label="Aramayı temizle"
        @click="onClear"
      >
        <BaseIcon name="backspace" :size="16" />
      </button>
      <BaseIconButton
        v-else-if="hasValue"
        icon="close"
        label="Aramayı temizle"
        size="sm"
        class="search-bar__clear"
        @click="onClear"
      />
      <BaseIconButton v-if="variant === 'default'" icon="search" label="Ara" class="search-bar__submit" @click="onSubmit" />
    </div>
  </form>
</template>

<style scoped>
.search-bar {
  --search-height: 3rem;

  position: relative;
  display: block;
  width: 100%;
}

.search-bar--lg {
  --search-height: 3.5rem;
}

.search-bar :deep(.base-input__field) {
  height: var(--search-height);
  padding-left: var(--space-4);
  padding-right: 5.5rem;
}

.search-bar--lg :deep(.base-input__field) {
  font-size: var(--fs-md);
}

.search-bar__actions {
  position: absolute;
  top: 0;
  right: var(--space-1);
  bottom: 0;
  display: flex;
  align-items: center;
  gap: 0.125rem;
  color: var(--color-text-secondary);
}

.search-bar__spinner {
  width: 2.25rem;
}

.search-bar__actions .search-bar__submit {
  color: var(--color-brand);
}

/* ---- Profilo arama katmanı (flyout): alan 1rem iç boşluk + 24px yuva + 0.5rem → metin iki yanda 3rem içeride ---- */
.search-bar--flyout :deep(.base-input__field) {
  padding-right: 3rem;
  color: color-mix(in srgb, var(--color-text) 80%, transparent);
}

/* Profilo: boş ve odaksız kutuda yer tutucu yerine "Ara" etiketi; odakta etiket kalkar, yer tutucu %32 (0.8 × 0.4) */
.search-bar--flyout :deep(.base-input__field::placeholder) {
  opacity: 0;
}

.search-bar--flyout :deep(.base-input__field:focus::placeholder) {
  opacity: 0.32;
}

.search-bar__label {
  position: absolute;
  top: 50%;
  left: calc(var(--space-4) + 1px);
  z-index: 1;
  color: var(--color-text);
  font-size: var(--fs-md);
  line-height: 1.5rem;
  opacity: 0.8;
  transform: translateY(-50%);
  pointer-events: none;
}

.search-bar--leading .search-bar__label {
  left: calc(3rem + 1px);
}

.search-bar__label-text {
  display: block;
}

.search-bar--flyout:focus-within .search-bar__label-text,
.search-bar--filled .search-bar__label-text {
  visibility: hidden;
}

.search-bar--leading :deep(.base-input__field) {
  padding-left: 3rem;
}

.search-bar__leading {
  position: absolute;
  top: 0;
  bottom: 0;
  left: calc(var(--space-4) + 1px);
  z-index: 1;
  display: flex;
  align-items: center;
}

.search-bar--flyout .search-bar__actions {
  right: calc(var(--space-4) + 1px);
  gap: 0;
}

.search-bar__clear-inline {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 1.5rem;
  height: var(--search-height);
  padding: 0 var(--space-1);
  border-radius: var(--radius-sm);
  color: var(--color-primary);
  transition: color var(--transition-profilo);
}

@media (hover: hover) {
  .search-bar__clear-inline:hover {
    color: var(--color-primary-dark);
  }
}

.search-bar__clear-inline:focus-visible {
  outline: none;
  box-shadow: var(--focus-ring);
}

@media (min-width: 720px) {
  .search-bar--lg :deep(.base-input__field) {
    padding-left: var(--space-5);
    font-size: var(--fs-lg);
  }
}

@media (min-width: 1200px) {
  .search-bar--lg {
    --search-height: 3.75rem;
  }
}
</style>
