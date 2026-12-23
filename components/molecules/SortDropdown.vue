<script lang="ts">
import type { ProductSort, SortOption } from '~/types'

/** Sıralama seçeneği tipi merkezi `types/ui.ts`'tedir; eski içe aktarmalar için yeniden dışa aktarılır */
export type { SortOption }

/** Profilo listeleme sıralama seçenekleri (API `sort` parametresi ile birebir) */
export const DEFAULT_SORT_OPTIONS: readonly SortOption[] = [
  { value: 'recommended', label: 'Önerilen' },
  { value: 'price-asc', label: 'Fiyat (artan)' },
  { value: 'price-desc', label: 'Fiyat (azalan)' },
  { value: 'rating', label: 'En yüksek puan' },
  { value: 'newest', label: 'En yeniler' },
  { value: 'discount', label: 'İndirim oranı' },
  { value: 'name-asc', label: 'İsim (A-Z)' },
]
</script>

<script setup lang="ts">
/**
 * SortDropdown — filtre çubuğundaki "Sıralama" düğmesi + açılır seçenek listesi.
 *
 * - Erişilebilirlik: düğme `aria-haspopup="listbox"` + `aria-expanded`; liste `role="listbox"`,
 *   seçenekler `role="option"` + `aria-selected`; etkin seçenek `aria-activedescendant` ile bildirilir.
 * - Klavye: düğmede ↓/↑ listeyi açar; listede ↑/↓/Home/End gezinir, Enter/Boşluk seçer, Esc kapatır
 *   (odak düğmeye döner), Tab kapatır; harf yazınca o harfle başlayan seçeneğe atlar.
 * - Dışarı tıklama (`useClickOutside`) veya odağın bileşenden çıkması listeyi kapatır.
 * - Mobilde düğmede yalnız "Sıralama" görünür; seçili değer ekran okuyucuya yine okunur. Erişilebilir ad her
 *   genişlikte aria-label ile "Sıralama: <değer>" (gizli değer kutusu blok sayıldığından içerikten türetilen ad
 *   mobilde "Sıralama : …" biçiminde boşluklu çıkıyordu).
 * - Görünüm (Profilo): beyaz, kenarlıksız düğme — "Sıralama[: değer]" + sağda yukarı/aşağı chevron; değer metin
 *   rengini devralır. Etkin seçenek zemin + 3px mavi sol çizgiyle (klavye odağında ayrıca mavi çerçeve) belirtilir.
 */
import { computed, nextTick, onBeforeUnmount, ref, useId } from 'vue'
import { useClickOutside } from '~/composables/useClickOutside'

const props = withDefaults(
  defineProps<{
    modelValue: ProductSort
    options?: SortOption[]
  }>(),
  { options: () => DEFAULT_SORT_OPTIONS.map((option) => ({ ...option })) },
)

const emit = defineEmits<{ 'update:modelValue': [value: ProductSort] }>()

const baseId = useId()
const buttonId = `${baseId}-button`
const listboxId = `${baseId}-listbox`

function optionId(index: number): string {
  return `${baseId}-option-${index}`
}

const root = ref<HTMLElement | null>(null)
const button = ref<HTMLButtonElement | null>(null)
const listbox = ref<HTMLUListElement | null>(null)
const open = ref(false)
const activeIndex = ref(-1)

const selectedIndex = computed(() => props.options.findIndex((option) => option.value === props.modelValue))
const selectedLabel = computed(() => props.options[selectedIndex.value]?.label ?? props.options[0]?.label ?? '')
const activeDescendant = computed(() =>
  open.value && activeIndex.value >= 0 && activeIndex.value < props.options.length
    ? optionId(activeIndex.value)
    : undefined,
)

function scrollActiveIntoView(): void {
  const list = listbox.value
  const option = list?.children[activeIndex.value]
  if (!list || !(option instanceof HTMLElement)) return
  const top = option.offsetTop
  const bottom = top + option.offsetHeight
  if (top < list.scrollTop) list.scrollTop = top
  else if (bottom > list.scrollTop + list.clientHeight) list.scrollTop = bottom - list.clientHeight
}

function moveActive(index: number): void {
  const count = props.options.length
  if (count === 0) return
  activeIndex.value = Math.min(Math.max(index, 0), count - 1)
  scrollActiveIntoView()
}

async function openList(startIndex?: number): Promise<void> {
  if (props.options.length === 0) return
  activeIndex.value = startIndex ?? Math.max(0, selectedIndex.value)
  open.value = true
  await nextTick()
  listbox.value?.focus({ preventScroll: true })
  scrollActiveIntoView()
}

function closeList(returnFocus: boolean): void {
  if (!open.value) return
  open.value = false
  if (returnFocus) button.value?.focus()
}

function selectIndex(index: number): void {
  const option = props.options[index]
  if (option && option.value !== props.modelValue) emit('update:modelValue', option.value)
  closeList(true)
}

function toggle(): void {
  if (open.value) closeList(true)
  else void openList()
}

function onButtonKeydown(event: KeyboardEvent): void {
  if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return
  event.preventDefault()
  if (open.value) return
  const fromEnd = event.key === 'ArrowUp' && selectedIndex.value < 0
  void openList(fromEnd ? props.options.length - 1 : undefined)
}

// ---- Yazarak arama (typeahead) ----
let typeahead = ''
let typeaheadTimer: ReturnType<typeof setTimeout> | undefined

function typeAhead(character: string): void {
  if (typeaheadTimer !== undefined) clearTimeout(typeaheadTimer)
  typeahead += character.toLocaleLowerCase('tr-TR')
  typeaheadTimer = setTimeout(() => {
    typeahead = ''
    typeaheadTimer = undefined
  }, 600)

  const count = props.options.length
  const start = typeahead.length === 1 ? activeIndex.value + 1 : activeIndex.value
  for (let offset = 0; offset < count; offset++) {
    const index = (((start + offset) % count) + count) % count
    if (props.options[index]?.label.toLocaleLowerCase('tr-TR').startsWith(typeahead)) {
      moveActive(index)
      return
    }
  }
}

function onListKeydown(event: KeyboardEvent): void {
  switch (event.key) {
    case 'ArrowDown':
      event.preventDefault()
      moveActive(activeIndex.value + 1)
      break
    case 'ArrowUp':
      event.preventDefault()
      moveActive(activeIndex.value - 1)
      break
    case 'Home':
    case 'PageUp':
      event.preventDefault()
      moveActive(0)
      break
    case 'End':
    case 'PageDown':
      event.preventDefault()
      moveActive(props.options.length - 1)
      break
    case 'Enter':
    case ' ':
      event.preventDefault()
      selectIndex(activeIndex.value)
      break
    case 'Escape':
      // Üst katmandaki modal/çekmece de kapanmasın
      event.preventDefault()
      event.stopPropagation()
      closeList(true)
      break
    case 'Tab':
      closeList(false)
      break
    default:
      if (event.key.length === 1 && !event.ctrlKey && !event.metaKey && !event.altKey) typeAhead(event.key)
  }
}

/** Klavyeyle bileşenden çıkılınca kapat; işaretçi etkileşimlerini useClickOutside yönetir */
function onFocusOut(event: FocusEvent): void {
  const nextTarget = event.relatedTarget
  if (!open.value || !(nextTarget instanceof Node)) return
  if (!root.value?.contains(nextTarget)) closeList(false)
}

useClickOutside(root, () => closeList(false))

onBeforeUnmount(() => {
  if (typeaheadTimer !== undefined) clearTimeout(typeaheadTimer)
})
</script>

<template>
  <div ref="root" class="sort-dropdown" :class="{ 'sort-dropdown--open': open }" @focusout="onFocusOut">
    <button
      :id="buttonId"
      ref="button"
      type="button"
      class="sort-dropdown__button"
      aria-haspopup="listbox"
      :aria-label="`Sıralama: ${selectedLabel}`"
      :aria-expanded="open ? 'true' : 'false'"
      :aria-controls="open ? listboxId : undefined"
      @click="toggle"
      @keydown="onButtonKeydown"
    >
      <span class="sort-dropdown__text">
        <span class="sort-dropdown__caption">Sıralama</span><span class="sort-dropdown__value">
          <span class="sort-dropdown__colon">: </span><span class="sort-dropdown__selected">{{ selectedLabel }}</span>
        </span>
      </span>
      <BaseIcon name="chevron-up-down" :size="20" :stroke-width="1.5" class="sort-dropdown__icon" />
    </button>

    <Transition name="sort-dropdown">
      <ul
        v-if="open"
        :id="listboxId"
        ref="listbox"
        class="sort-dropdown__list"
        role="listbox"
        tabindex="-1"
        aria-label="Sıralama seçenekleri"
        :aria-activedescendant="activeDescendant"
        @keydown="onListKeydown"
      >
        <li
          v-for="(option, index) in options"
          :id="optionId(index)"
          :key="option.value"
          class="sort-dropdown__option"
          :class="{
            'sort-dropdown__option--active': index === activeIndex,
            'sort-dropdown__option--selected': option.value === modelValue,
          }"
          role="option"
          :aria-selected="option.value === modelValue ? 'true' : 'false'"
          @click="selectIndex(index)"
          @mousemove="activeIndex = index"
        >
          <span class="sort-dropdown__option-label">{{ option.label }}</span>
          <BaseIcon
            v-if="option.value === modelValue"
            name="check"
            :size="18"
            :stroke-width="2.25"
            class="sort-dropdown__check"
          />
        </li>
      </ul>
    </Transition>
  </div>
</template>

<style scoped>
.sort-dropdown {
  position: relative;
  display: inline-block;
  max-width: 100%;
}

/* Profilo: beyaz, kenarlıksız düğme; "Sıralama" + sağda yukarı/aşağı chevron. Mobilde 32px (görünmez genişletme
   ile 44px dokunma alanı), ≥720px'te 48px */
.sort-dropdown__button {
  position: relative;
  display: inline-flex;
  align-items: center;
  gap: var(--space-3);
  max-width: 100%;
  min-height: 2rem;
  padding: 0 var(--space-3);
  border: 1px solid transparent;
  border-radius: var(--radius-sm);
  background: var(--color-surface);
  color: var(--color-text);
  font-size: var(--fs-xs);
  font-weight: var(--fw-semibold);
  line-height: var(--lh-tight);
  white-space: nowrap;
  transition:
    border-color var(--transition-fast),
    color var(--transition-fast);
}

.sort-dropdown__button::after {
  position: absolute;
  inset: -0.375rem 0;
  content: '';
}

.sort-dropdown__icon {
  margin-left: auto;
  color: var(--color-text);
}

/* Mobilde seçili değer görsel olarak gizli, ekran okuyucuya okunur */
.sort-dropdown__value {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip: rect(0 0 0 0);
  white-space: nowrap;
}

.sort-dropdown__selected {
  color: inherit;
  font-weight: var(--fw-regular);
}

.sort-dropdown--open .sort-dropdown__button {
  border-color: var(--color-accent);
}

@media (hover: hover) {
  .sort-dropdown__button:hover {
    border-color: var(--color-border-blue);
  }
}

/* ---- Açılır liste ---- */
.sort-dropdown__list {
  position: absolute;
  top: calc(100% + var(--space-1));
  left: 0;
  z-index: var(--z-sticky);
  width: max-content;
  min-width: max(100%, 14rem);
  max-width: calc(100vw - 2 * var(--gutter));
  max-height: 20rem;
  padding-block: var(--space-1);
  overflow-y: auto;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-sm);
  background: var(--color-surface);
  box-shadow: var(--shadow-md);
  overscroll-behavior: contain;
}

.sort-dropdown__option {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-4);
  min-height: 2.75rem;
  padding: var(--space-2) var(--space-4);
  color: var(--color-text);
  font-size: var(--fs-sm);
  cursor: pointer;
  user-select: none;
}

/* Etkin (klavye/fare ile üzerinde) seçenek: zemin + 3px mavi sol çizgi (zemin tek başına 1.1:1 idi);
   klavye odağında ayrıca 2px mavi çerçeve */
.sort-dropdown__option--active {
  background: var(--color-surface-alt);
  box-shadow: inset 3px 0 0 var(--color-brand);
}

.sort-dropdown__list:focus-visible .sort-dropdown__option--active {
  outline: 2px solid var(--color-brand);
  outline-offset: -2px;
}

.sort-dropdown__option--selected {
  color: var(--color-brand);
  font-weight: var(--fw-semibold);
}

.sort-dropdown__check {
  color: var(--color-brand);
}

/* ---- Geçiş ---- */
.sort-dropdown-enter-active,
.sort-dropdown-leave-active {
  transition:
    opacity var(--transition-fast),
    transform var(--transition-fast);
}

.sort-dropdown-enter-from,
.sort-dropdown-leave-to {
  opacity: 0;
  transform: translateY(-0.25rem);
}

@media (min-width: 720px) {
  .sort-dropdown__button {
    min-height: 3rem;
    padding: 0 var(--space-5);
    font-size: var(--fs-sm);
  }

  .sort-dropdown__button::after {
    content: none;
  }

  .sort-dropdown__value {
    position: static;
    width: auto;
    height: auto;
    overflow: visible;
    clip: auto;
  }
}

@media (min-width: 1200px) {
  .sort-dropdown__option {
    min-height: 2.5rem;
  }
}
</style>
