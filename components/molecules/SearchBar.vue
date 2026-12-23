<script setup lang="ts">
/**
 * SearchBar — site içi arama kutusu (v-model: string).
 *
 * - `role="search"` form; Enter (örtük form gönderimi) veya büyüteç düğmesi → `submit(q)` (boşluklar kırpılır,
 *   boş sorgu gönderilmez). JS yüklenmeden de `/search?q=` adresine GET ile gönderilir (aşamalı geliştirme).
 * - Değer varken "Aramayı temizle" (×) düğmesi → model boşalır, `clear` yayılır, odak kutuya döner.
 * - `loading` → temizle düğmesinin yerinde dönen gösterge (öneriler yüklenirken).
 * - `autofocus` → bağlandığında kutuya odaklanır (arama katmanı açılınca). `focus()` dışa açıktır.
 */
import { computed, onMounted, ref, useId } from 'vue'

const props = withDefaults(
  defineProps<{
    placeholder?: string
    loading?: boolean
    autofocus?: boolean
    size?: 'md' | 'lg'
  }>(),
  { placeholder: 'Ürün, kategori veya model kodu arayın', size: 'md' },
)

const model = defineModel<string>({ required: true })

const emit = defineEmits<{
  submit: [query: string]
  clear: []
  focus: [event: FocusEvent]
}>()

const inputId = useId()
const form = ref<HTMLFormElement | null>(null)
const hasValue = computed(() => model.value.length > 0)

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
    :class="[`search-bar--${size}`, { 'search-bar--filled': hasValue }]"
    role="search"
    action="/search"
    method="get"
    novalidate
    @submit.prevent="onSubmit"
  >
    <label :for="inputId" class="visually-hidden">Sitede ara</label>
    <BaseInput
      :id="inputId"
      v-model="model"
      type="search"
      name="q"
      class="search-bar__input"
      :placeholder="placeholder"
      autocomplete="off"
      inputmode="search"
      enterkeyhint="search"
      spellcheck="false"
      :autofocus="autofocus"
      @focus="emit('focus', $event)"
    />

    <div class="search-bar__actions">
      <BaseSpinner v-if="loading" size="sm" label="Aranıyor" class="search-bar__spinner" />
      <BaseIconButton
        v-else-if="hasValue"
        icon="close"
        label="Aramayı temizle"
        size="sm"
        class="search-bar__clear"
        @click="onClear"
      />
      <BaseIconButton icon="search" label="Ara" class="search-bar__submit" @click="onSubmit" />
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
