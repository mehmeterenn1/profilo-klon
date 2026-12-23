<script setup lang="ts">
/**
 * FilterDropdown — kategori sayfasındaki yatay filtre çubuğunun açılır filtre düğmesi.
 *
 * - Düğme: `facet.label` + seçili sayısı rozeti + chevron (`aria-expanded`, `aria-controls`); Profilo görünümü:
 *   beyaz, kenarlıksız 48px, 14px yarı kalın (seçim varken mavi kenarlık + metin).
 * - Panel: onay kutusu listesi (etiket + "(adet)") + "Temizle" / "Uygula". Seçimler panel içinde
 *   **taslak** olarak tutulur; yalnızca "Uygula"da `update:selected` yayılır (değişiklik varsa).
 * - Dışarı tıklama (`useClickOutside`), Esc ve klavyeyle bileşenden çıkma paneli taslağı atarak kapatır.
 *   Esc ve "Uygula" sonrası odak düğmeye döner. Açılınca odak ilk seçeneğe taşınır.
 * - Panel ekranın sağından taşacaksa düğmenin sağ kenarına hizalanır.
 */
import { computed, nextTick, ref, useId } from 'vue'
import type { ProductFacet } from '~/types'
import { useClickOutside } from '~/composables/useClickOutside'

const props = defineProps<{
  facet: ProductFacet
  selected: string[]
}>()

const emit = defineEmits<{ 'update:selected': [values: string[]] }>()

const baseId = useId()
const triggerId = `${baseId}-trigger`
const panelId = `${baseId}-panel`

const root = ref<HTMLElement | null>(null)
const trigger = ref<HTMLButtonElement | null>(null)
const panel = ref<HTMLElement | null>(null)
const open = ref(false)
const alignEnd = ref(false)
const draft = ref<string[]>([])

const selectedCount = computed(() => props.selected.length)
const draftSet = computed(() => new Set(draft.value))

function optionId(index: number): string {
  return `${baseId}-option-${index}`
}

function sameValues(first: readonly string[], second: readonly string[]): boolean {
  if (first.length !== second.length) return false
  const lookup = new Set(first)
  return second.every((value) => lookup.has(value))
}

/** Facet sırasını korur; facet'te olmayan (eski) değerler sona eklenir */
function orderValues(values: ReadonlySet<string>): string[] {
  const known = props.facet.options.map((option) => option.value).filter((value) => values.has(value))
  const unknown = [...values].filter((value) => !props.facet.options.some((option) => option.value === value))
  return [...known, ...unknown]
}

async function openPanel(): Promise<void> {
  draft.value = [...props.selected]
  alignEnd.value = false
  open.value = true
  await nextTick()

  const element = panel.value
  if (!element) return
  const rect = element.getBoundingClientRect()
  const viewportWidth = document.documentElement.clientWidth
  if (rect.right > viewportWidth) alignEnd.value = true
  element.querySelector<HTMLInputElement>('input:not(:disabled)')?.focus({ preventScroll: true })
}

function closePanel(returnFocus: boolean): void {
  if (!open.value) return
  open.value = false
  if (returnFocus) trigger.value?.focus()
}

function toggle(): void {
  if (open.value) closePanel(true)
  else void openPanel()
}

function setDraft(value: string, checked: boolean): void {
  const next = new Set(draft.value)
  if (checked) next.add(value)
  else next.delete(value)
  draft.value = orderValues(next)
}

function clearDraft(): void {
  draft.value = []
}

function apply(): void {
  const next = orderValues(new Set(draft.value))
  if (!sameValues(next, props.selected)) emit('update:selected', next)
  closePanel(true)
}

function onKeydown(event: KeyboardEvent): void {
  if (event.key !== 'Escape' || !open.value) return
  // Üst katmandaki modal/çekmece de kapanmasın
  event.preventDefault()
  event.stopPropagation()
  closePanel(true)
}

/** Klavyeyle (Tab) bileşenden çıkılınca kapat; işaretçi etkileşimlerini useClickOutside yönetir */
function onFocusOut(event: FocusEvent): void {
  const nextTarget = event.relatedTarget
  if (!open.value || !(nextTarget instanceof Node)) return
  // Paneldeki odaklanamayan bir öğeye (seçenek etiketi) fareyle basınca odak, tabindex="-1" taşıyan bir üst
  // kapsayıcıya (ör. layout'taki <main>) geçer: bu bileşenden çıkış değildir — Tab ile bu kapsayıcılara gidilemez.
  if (root.value && nextTarget.contains(root.value)) return
  if (!root.value?.contains(nextTarget)) closePanel(false)
}

useClickOutside(root, () => closePanel(false))
</script>

<template>
  <div
    ref="root"
    class="filter-dropdown"
    :class="{ 'filter-dropdown--open': open, 'filter-dropdown--active': selectedCount > 0 }"
    @focusout="onFocusOut"
    @keydown="onKeydown"
  >
    <button
      :id="triggerId"
      ref="trigger"
      type="button"
      class="filter-dropdown__trigger"
      :aria-expanded="open ? 'true' : 'false'"
      :aria-controls="open ? panelId : undefined"
      @click="toggle"
    >
      <span class="filter-dropdown__label">{{ facet.label }}</span>
      <span v-if="selectedCount > 0" class="filter-dropdown__count">
        {{ selectedCount }}<span class="visually-hidden"> seçili</span>
      </span>
      <BaseIcon name="chevron-down" :size="20" :stroke-width="1.75" class="filter-dropdown__chevron" />
    </button>

    <Transition name="filter-dropdown">
      <div
        v-if="open"
        :id="panelId"
        ref="panel"
        class="filter-dropdown__panel"
        :class="{ 'filter-dropdown__panel--end': alignEnd }"
        role="group"
        :aria-labelledby="triggerId"
      >
        <ul v-if="facet.options.length > 0" class="filter-dropdown__options">
          <li v-for="(option, index) in facet.options" :key="option.value" class="filter-dropdown__item">
            <BaseCheckbox
              :id="optionId(index)"
              :model-value="draftSet.has(option.value)"
              :value="option.value"
              :disabled="option.count === 0 && !draftSet.has(option.value)"
              class="filter-dropdown__checkbox"
              @update:model-value="setDraft(option.value, $event)"
            >
              <span class="filter-dropdown__option-label">{{ option.label }}</span>
              <span class="filter-dropdown__option-count">({{ option.count }})</span>
            </BaseCheckbox>
          </li>
        </ul>
        <p v-else class="filter-dropdown__empty">Bu filtre için seçenek bulunmuyor.</p>

        <div class="filter-dropdown__footer">
          <BaseButton variant="ghost" size="sm" class="filter-dropdown__clear" @click="clearDraft">Temizle</BaseButton>
          <BaseButton size="sm" class="filter-dropdown__apply" @click="apply">Uygula</BaseButton>
        </div>
      </div>
    </Transition>
  </div>
</template>

<style scoped>
.filter-dropdown {
  position: relative;
  display: inline-block;
  flex-shrink: 0;
}

/* Profilo: beyaz, kenarlıksız 48px düğme, 14px yarı kalın etiket + 20px chevron */
.filter-dropdown__trigger {
  display: inline-flex;
  align-items: center;
  gap: var(--space-3);
  min-height: 3rem;
  padding: 0 var(--space-4);
  border: 1px solid transparent;
  border-radius: var(--radius-sm);
  background: var(--color-surface);
  color: var(--color-text);
  font-size: var(--fs-sm);
  font-weight: var(--fw-semibold);
  line-height: var(--lh-tight);
  white-space: nowrap;
  transition:
    border-color var(--transition-fast),
    color var(--transition-fast);
}

.filter-dropdown--active .filter-dropdown__trigger {
  border-color: var(--color-brand);
  color: var(--color-brand);
}

.filter-dropdown--open .filter-dropdown__trigger {
  border-color: var(--color-accent);
}

.filter-dropdown__count {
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

.filter-dropdown__chevron {
  color: currentColor;
  transition: transform var(--transition);
}

.filter-dropdown--open .filter-dropdown__chevron {
  transform: rotate(180deg);
}

@media (hover: hover) {
  .filter-dropdown__trigger:hover {
    border-color: var(--color-border-blue);
  }

  .filter-dropdown--active .filter-dropdown__trigger:hover {
    border-color: var(--color-brand);
  }
}

/* ---- Panel ---- */
.filter-dropdown__panel {
  position: absolute;
  top: calc(100% + var(--space-1));
  left: 0;
  z-index: var(--z-sticky);
  display: flex;
  flex-direction: column;
  width: max-content;
  min-width: max(100%, 16rem);
  max-width: calc(100vw - 2 * var(--gutter));
  border: 1px solid var(--color-border);
  border-radius: var(--radius-sm);
  background: var(--color-surface);
  box-shadow: var(--shadow-md);
}

.filter-dropdown__panel--end {
  right: 0;
  left: auto;
}

.filter-dropdown__options {
  max-height: 18rem;
  padding: var(--space-2) var(--space-4);
  overflow-y: auto;
  overscroll-behavior: contain;
}

.filter-dropdown__item {
  display: flex;
}

.filter-dropdown__item .filter-dropdown__checkbox {
  width: 100%;
  min-height: 2.75rem;
  align-items: center;
}

.filter-dropdown__option-count {
  margin-left: var(--space-1);
  color: var(--color-text-muted);
}

.filter-dropdown__empty {
  padding: var(--space-4);
  color: var(--color-text-secondary);
  font-size: var(--fs-sm);
}

.filter-dropdown__footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-3);
  padding: var(--space-3) var(--space-4);
  border-top: 1px solid var(--color-border);
}

/* ---- Geçiş ---- */
.filter-dropdown-enter-active,
.filter-dropdown-leave-active {
  transition:
    opacity var(--transition-fast),
    transform var(--transition-fast);
}

.filter-dropdown-enter-from,
.filter-dropdown-leave-to {
  opacity: 0;
  transform: translateY(-0.25rem);
}

@media (min-width: 720px) {
  .filter-dropdown__trigger {
    padding: 0 var(--space-5);
  }
}

@media (min-width: 1200px) {
  .filter-dropdown__item .filter-dropdown__checkbox {
    min-height: 2.25rem;
  }

  .filter-dropdown__options {
    max-height: 22rem;
  }
}
</style>
