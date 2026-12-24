<script setup lang="ts">
/**
 * FilterGroup — "Tüm filtreler" çekmecesinde tek bir özelliğin (Yükseklik, Renk, Enerji sınıfı ...) alt görünümü.
 *
 * - Profilo görünümü: üstte 64px açık mavi-gri arama kutusu (16px büyüteç, 16/24 metin, "Aramak istediğiniz kelimeyi
 *   yazın ..."; seçenekleri adına göre süzer), 32px altında onay kutusu listesi — 48px satırlar, aralarında 8px; solda
 *   24px turuncu kutu + 14/20 yarı kalın etiket, sağda 12/16 soluk adet.
 * - Sonuç sayısı 0 olan seçenek (seçili değilse) devre dışıdır.
 * - Her değişiklikte `update:selected` tam listeyle (facet sırasına göre) yayılır; seçim çekmecede anında uygulanır
 *   (Profilo), görünüm açık kalır.
 * - Başlık (facet adı) çekmecenin başlık satırındadır; liste `aria-label` ile adlandırılır.
 */
import { computed, ref, useId } from 'vue'
import type { FacetOption, ProductFacet } from '~/types'

const props = defineProps<{
  facet: ProductFacet
  selected: string[]
}>()

const emit = defineEmits<{ 'update:selected': [values: string[]] }>()

const baseId = useId()
const searchId = `${baseId}-search`
const search = ref('')

const selectedSet = computed(() => new Set(props.selected))

/** Türkçe büyük/küçük harf duyarsız arama ("İ" / "ı") */
function normalize(text: string): string {
  return text.toLocaleLowerCase('tr-TR').trim()
}

const visibleOptions = computed<FacetOption[]>(() => {
  const term = normalize(search.value)
  if (term === '') return props.facet.options
  return props.facet.options.filter((option) => normalize(option.label).includes(term))
})

/** Kimlik facet içindeki sıradan üretilir (değerler kimlikte geçersiz karakter içerebilir) */
function optionId(option: FacetOption): string {
  return `${baseId}-option-${props.facet.options.indexOf(option)}`
}

/** Facet sırasını korur; facet'te olmayan (eski) değerler sona eklenir */
function orderValues(values: ReadonlySet<string>): string[] {
  const known = props.facet.options.map((option) => option.value).filter((value) => values.has(value))
  const unknown = [...values].filter((value) => !props.facet.options.some((option) => option.value === value))
  return [...known, ...unknown]
}

function onOptionChange(value: string, checked: boolean): void {
  const next = new Set(props.selected)
  if (checked) next.add(value)
  else next.delete(value)
  emit('update:selected', orderValues(next))
}

/** Arama kutusunda Enter formu göndermesin */
function onSearchKeydown(event: KeyboardEvent): void {
  if (event.key === 'Enter') event.preventDefault()
}
</script>

<template>
  <div class="filter-group">
    <label v-if="facet.options.length > 0" :for="searchId" class="filter-group__search">
      <BaseIcon name="search" :size="16" class="filter-group__search-icon" />
      <span class="visually-hidden">{{ facet.label }} seçeneklerinde ara</span>
      <input
        :id="searchId"
        v-model="search"
        type="search"
        class="filter-group__search-input"
        placeholder="Aramak istediğiniz kelimeyi yazın ..."
        autocomplete="off"
        enterkeyhint="search"
        @keydown="onSearchKeydown"
      />
    </label>

    <ul v-if="visibleOptions.length > 0" class="filter-group__options" :aria-label="`${facet.label} seçenekleri`">
      <li v-for="option in visibleOptions" :key="option.value" class="filter-group__item">
        <BaseCheckbox
          :id="optionId(option)"
          :model-value="selectedSet.has(option.value)"
          :value="option.value"
          :disabled="option.count === 0 && !selectedSet.has(option.value)"
          tone="primary"
          class="filter-group__checkbox"
          @update:model-value="onOptionChange(option.value, $event)"
        >
          <span class="filter-group__option-label">{{ option.label }}</span>
          <span class="filter-group__option-count">{{ option.count }}<span class="visually-hidden"> ürün</span></span>
        </BaseCheckbox>
      </li>
    </ul>
    <p v-else class="filter-group__empty" role="status">
      {{ facet.options.length > 0 ? 'Aramanıza uygun seçenek bulunamadı.' : 'Bu filtre için seçenek bulunmuyor.' }}
    </p>
  </div>
</template>

<style scoped>
.filter-group {
  display: flex;
  flex-direction: column;
  gap: var(--space-6);
  min-width: 0;
}

/* Profilo arama kutusu: 64px, açık mavi-gri zemin, 4px köşe, 0 16px iç boşluk */
.filter-group__search {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  min-height: 3rem;
  padding: 0 var(--space-4);
  border: 1px solid transparent;
  border-radius: var(--radius-sm);
  background: var(--color-surface-alt);
  cursor: text;
  transition: border-color var(--transition-fast);
}

.filter-group__search:focus-within {
  border-color: var(--color-accent-light);
}

.filter-group__search-icon {
  flex-shrink: 0;
  color: var(--color-text);
}

.filter-group__search-input {
  flex: 1 1 auto;
  min-width: 0;
  padding: 0 var(--space-2);
  border: 0;
  background: transparent;
  color: var(--color-text);
  font: inherit;
  font-size: var(--fs-md);
  line-height: 1.5rem;
  outline: none;
}

.filter-group__search-input::placeholder {
  color: color-mix(in srgb, var(--color-text) 65%, transparent);
}

.filter-group__options {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
}

.filter-group__item {
  display: flex;
}

.filter-group__item .filter-group__checkbox {
  width: 100%;
  min-height: 3rem;
  align-items: center;
}

.filter-group__checkbox :deep(.base-checkbox__label) {
  display: flex;
  flex: 1;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-4);
}

.filter-group__option-label {
  color: var(--color-text);
  font-size: var(--fs-sm);
  font-weight: var(--fw-semibold);
  line-height: 1.25rem;
}

/* Profilo: adet sağda, 12px, %65 opak */
.filter-group__option-count {
  flex-shrink: 0;
  color: color-mix(in srgb, var(--color-text) 65%, transparent);
  font-size: var(--fs-xs);
  font-weight: var(--fw-regular);
  line-height: 1rem;
}

.filter-group__empty {
  color: var(--color-text-secondary);
  font-size: var(--fs-sm);
}

@media (min-width: 720px) {
  .filter-group {
    gap: var(--space-8);
  }

  .filter-group__search {
    min-height: 4rem;
  }
}
</style>
