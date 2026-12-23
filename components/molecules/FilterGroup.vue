<script lang="ts">
/** Bu sayıdan fazla seçenek varsa liste kısaltılır ve "Daha fazla göster" düğmesi çıkar */
const VISIBLE_OPTION_LIMIT = 6
</script>

<script setup lang="ts">
/**
 * FilterGroup — filtre panelindeki tek bir özellik grubu (Enerji sınıfı, Kapasite, Renk ...).
 *
 * - Başlık (`facet.label`) + seçili sayısı; `collapsible` ise başlık bir aç/kapa düğmesidir
 *   (`aria-expanded`, `aria-controls`), içerik yumuşak açılır.
 * - Seçenekler onay kutusu listesidir: etiket + "(adet)". Sonuç sayısı 0 olan seçenek (seçili değilse) devre dışıdır.
 * - 6'dan fazla seçenekte ilk 6'sı görünür, "Daha fazla göster (N)" ile tamamı açılır
 *   (gizli kalan bir seçenek seçiliyse liste baştan açık gelir).
 * - Her değişiklikte `update:selected` tam listeyle (facet sırasına göre) yayılır.
 */
import { computed, ref, useId, watch } from 'vue'
import type { ProductFacet } from '~/types'

const props = withDefaults(
  defineProps<{
    facet: ProductFacet
    selected: string[]
    collapsible?: boolean
    initiallyOpen?: boolean
  }>(),
  { collapsible: true, initiallyOpen: true },
)

const emit = defineEmits<{ 'update:selected': [values: string[]] }>()

const baseId = useId()
const headingId = `${baseId}-heading`
const panelId = `${baseId}-panel`

const open = ref(props.collapsible ? props.initiallyOpen : true)
watch(
  () => props.collapsible,
  (collapsible) => {
    if (!collapsible) open.value = true
  },
)

const selectedSet = computed(() => new Set(props.selected))
const selectedCount = computed(() => props.facet.options.filter((option) => selectedSet.value.has(option.value)).length)

const hasMore = computed(() => props.facet.options.length > VISIBLE_OPTION_LIMIT)
const hiddenSelected = computed(() =>
  props.facet.options.slice(VISIBLE_OPTION_LIMIT).some((option) => selectedSet.value.has(option.value)),
)
const showAll = ref(hiddenSelected.value)
const hiddenCount = computed(() => Math.max(0, props.facet.options.length - VISIBLE_OPTION_LIMIT))
const visibleOptions = computed(() =>
  showAll.value || !hasMore.value ? props.facet.options : props.facet.options.slice(0, VISIBLE_OPTION_LIMIT),
)

function optionId(index: number): string {
  return `${baseId}-option-${index}`
}

function isSelected(value: string): boolean {
  return selectedSet.value.has(value)
}

function toggleOption(value: string, checked: boolean): void {
  const next = new Set(props.selected)
  if (checked) next.add(value)
  else next.delete(value)
  // Facet sırasını koru; facet'te olmayan (eski) değerler sona eklenir
  const known = props.facet.options.map((option) => option.value).filter((optionValue) => next.has(optionValue))
  const unknown = [...next].filter((optionValue) => !props.facet.options.some((option) => option.value === optionValue))
  emit('update:selected', [...known, ...unknown])
}

function toggleOpen(): void {
  if (props.collapsible) open.value = !open.value
}
</script>

<template>
  <section class="filter-group" :class="{ 'filter-group--open': open, 'filter-group--static': !collapsible }">
    <h3 :id="headingId" class="filter-group__heading">
      <button
        v-if="collapsible"
        type="button"
        class="filter-group__toggle"
        :aria-expanded="open ? 'true' : 'false'"
        :aria-controls="panelId"
        @click="toggleOpen"
      >
        <span class="filter-group__title">{{ facet.label }}</span>
        <span v-if="selectedCount > 0" class="filter-group__count">
          {{ selectedCount }}<span class="visually-hidden"> seçili</span>
        </span>
        <BaseIcon name="chevron-down" :size="20" :stroke-width="2" class="filter-group__chevron" />
      </button>
      <span v-else class="filter-group__toggle filter-group__toggle--static">
        <span class="filter-group__title">{{ facet.label }}</span>
        <span v-if="selectedCount > 0" class="filter-group__count">
          {{ selectedCount }}<span class="visually-hidden"> seçili</span>
        </span>
      </span>
    </h3>

    <div :id="panelId" class="filter-group__panel" role="group" :aria-labelledby="headingId" :inert="!open">
      <div class="filter-group__inner">
        <ul class="filter-group__list">
          <li v-for="(option, index) in visibleOptions" :key="option.value" class="filter-group__item">
            <BaseCheckbox
              :id="optionId(index)"
              :model-value="isSelected(option.value)"
              :name="facet.key"
              :value="option.value"
              :disabled="option.count === 0 && !isSelected(option.value)"
              class="filter-group__checkbox"
              @update:model-value="toggleOption(option.value, $event)"
            >
              <span class="filter-group__option-label">{{ option.label }}</span>
              <span class="filter-group__option-count">({{ option.count }})</span>
            </BaseCheckbox>
          </li>
        </ul>

        <button
          v-if="hasMore"
          type="button"
          class="filter-group__more"
          :aria-expanded="showAll ? 'true' : 'false'"
          @click="showAll = !showAll"
        >
          {{ showAll ? 'Daha az göster' : `Daha fazla göster (${hiddenCount})` }}
          <BaseIcon :name="showAll ? 'chevron-up' : 'chevron-down'" :size="16" :stroke-width="2" />
        </button>
      </div>
    </div>
  </section>
</template>

<style scoped>
.filter-group {
  border-bottom: 1px solid var(--color-border);
}

.filter-group__heading {
  margin: 0;
  font-size: var(--fs-md);
  font-weight: var(--fw-semibold);
}

.filter-group__toggle {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  width: 100%;
  min-height: 3.25rem;
  padding: var(--space-3) 0;
  color: var(--color-text);
  font: inherit;
  text-align: left;
}

.filter-group__toggle--static {
  min-height: 2.75rem;
  padding-bottom: var(--space-1);
}

.filter-group__title {
  flex: 0 1 auto;
  min-width: 0;
}

.filter-group__count {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 1.25rem;
  height: 1.25rem;
  padding: 0 0.375rem;
  border-radius: var(--radius-pill);
  background: var(--color-brand);
  color: var(--color-text-inverse);
  font-size: var(--fs-2xs);
  font-weight: var(--fw-bold);
  line-height: 1;
}

.filter-group__chevron {
  margin-left: auto;
  color: var(--color-primary);
  transition: transform var(--transition);
}

.filter-group--open .filter-group__chevron {
  transform: rotate(180deg);
}

@media (hover: hover) {
  button.filter-group__toggle:hover .filter-group__title {
    color: var(--color-brand);
  }
}

/* ---- Yumuşak aç/kapa (grid satır yüksekliği geçişi) ---- */
.filter-group__panel {
  display: grid;
  grid-template-rows: 0fr;
  visibility: hidden;
  transition:
    grid-template-rows var(--transition),
    visibility 0s linear 250ms;
}

.filter-group--open .filter-group__panel {
  grid-template-rows: 1fr;
  visibility: visible;
  transition:
    grid-template-rows var(--transition),
    visibility 0s;
}

/* Taşma kırpması onay kutularının odak halkasını kesmesin diye kenarlarda küçük pay */
.filter-group__inner {
  min-height: 0;
  margin-inline: -0.25rem;
  padding-inline: 0.25rem;
  overflow: hidden;
}

.filter-group__list {
  display: flex;
  flex-direction: column;
  padding-bottom: var(--space-2);
}

.filter-group__item {
  display: flex;
}

.filter-group__item .filter-group__checkbox {
  width: 100%;
  min-height: 2.75rem;
  align-items: center;
}

.filter-group__option-label {
  color: var(--color-text);
}

.filter-group__option-count {
  margin-left: var(--space-1);
  color: var(--color-text-muted);
}

.filter-group__more {
  display: inline-flex;
  align-items: center;
  gap: var(--space-1);
  min-height: 2.75rem;
  margin-bottom: var(--space-2);
  color: var(--color-brand);
  font-size: var(--fs-sm);
  font-weight: var(--fw-semibold);
}

@media (hover: hover) {
  .filter-group__more:hover {
    color: var(--color-brand-dark);
    text-decoration: underline;
  }
}

@media (min-width: 1200px) {
  .filter-group__item .filter-group__checkbox {
    min-height: 2.25rem;
  }

  .filter-group__toggle {
    min-height: 3rem;
  }
}
</style>
