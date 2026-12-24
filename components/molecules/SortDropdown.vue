<script lang="ts">
import type { ProductSort, SortOption } from '~/types'

/** Sıralama seçeneği tipi merkezi `types/ui.ts`'tedir; eski içe aktarmalar için yeniden dışa aktarılır */
export type { SortOption }

/**
 * Listeleme sıralama seçenekleri (değerler API `sort` parametresi ile birebir) — Profilo menüsündeki yedi seçenek,
 * aynı sırayla. Varsayılan (`recommended`) Profilo'daki gibi "Sıralama" etiketini taşır. "En çok satanlar" sentetik
 * popülerlik puanına, "En çok incelenenler" değerlendirme sayısına göre sıralar (bkz. server-api/lib/query.ts).
 */
export const DEFAULT_SORT_OPTIONS: readonly SortOption[] = [
  { value: 'recommended', label: 'Sıralama' },
  { value: 'price-asc', label: 'Fiyata göre artan' },
  { value: 'price-desc', label: 'Fiyata göre azalan' },
  { value: 'best-selling', label: 'En çok satanlar' },
  { value: 'most-reviewed', label: 'En çok incelenenler' },
  { value: 'rating', label: 'En yüksek puanlılar' },
  { value: 'newest', label: 'En yeni ürünler' },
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
 * - Profilo gibi düğmede her genişlikte yalnız "Sıralama" görünür; seçili değer ekran okuyucuya yine okunur.
 *   Erişilebilir ad aria-label ile "Sıralama: <değer>" (gizli değer kutusu blok sayıldığından içerikten türetilen ad
 *   "Sıralama : …" biçiminde boşluklu çıkıyordu); varsayılan seçenek ("Sıralama") seçiliyken "Sıralama seçin".
 * - Görünüm (Profilo): beyaz, kenarlıksız düğme — "Sıralama" + sağda yukarı/aşağı chevron (mobil 32px düğme, 10px
 *   etiket, 16px chevron; ≥720 48px, 14px, 24px). Liste düğmenin 24px altında 400px beyaz panel (8px dikey iç boşluk,
 *   katmanlı gölge); her seçenek 48px satır, solda 24px turuncu radyo dairesi (seçili: turuncu dolgu, ortada 12px
 *   beyaz nokta). Etkin seçenek açık gri zeminle, klavye odağında ayrıca mavi çerçeveyle belirtilir.
 * - Profilo ≥720: liste alttaki boşluğa sığmıyorsa (ve üstte daha çok yer varsa) düğmenin üstünde açılır; alt kenarı
 *   düğmenin üst kenarından 8px aşağıda kalır (Profilo 1440×900 ölçümü).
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
const openAbove = ref(false)
const activeIndex = ref(-1)

const selectedIndex = computed(() => props.options.findIndex((option) => option.value === props.modelValue))
const selectedLabel = computed(() => props.options[selectedIndex.value]?.label ?? props.options[0]?.label ?? '')
/** Varsayılan (ilk) seçenek seçiliyken düğmenin adı "Sıralama: Sıralama" olmasın */
const isDefaultSelected = computed(() => selectedIndex.value <= 0)
const buttonLabel = computed(() =>
  isDefaultSelected.value ? 'Sıralama seçin' : `Sıralama: ${selectedLabel.value}`,
)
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
  openAbove.value = false
  open.value = true
  await nextTick()
  const list = listbox.value
  const anchor = root.value
  if (list && anchor) {
    // offsetTop/offsetHeight dönüşümden (giriş geçişi) etkilenmez; sınıf yalnız ≥720'de konumu değiştirir
    const anchorTop = anchor.getBoundingClientRect().top
    const spaceBelow = window.innerHeight - (anchorTop + list.offsetTop)
    openAbove.value = list.offsetHeight > spaceBelow && anchorTop > spaceBelow
  }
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
      :aria-label="buttonLabel"
      :aria-expanded="open ? 'true' : 'false'"
      :aria-controls="open ? listboxId : undefined"
      @click="toggle"
      @keydown="onButtonKeydown"
    >
      <span class="sort-dropdown__text">
        <span class="sort-dropdown__caption">Sıralama</span><span v-if="!isDefaultSelected" class="sort-dropdown__value">
          <span class="sort-dropdown__colon">: </span><span class="sort-dropdown__selected">{{ selectedLabel }}</span>
        </span>
      </span>
      <BaseIcon name="chevron-up-down" size="var(--sort-dropdown-icon)" :stroke-width="1.5" class="sort-dropdown__icon" />
    </button>

    <Transition name="sort-dropdown">
      <ul
        v-if="open"
        :id="listboxId"
        ref="listbox"
        class="sort-dropdown__list"
        :class="{ 'sort-dropdown__list--above': openAbove }"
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
          <span class="sort-dropdown__radio" aria-hidden="true" />
          <span class="sort-dropdown__option-label">{{ option.label }}</span>
        </li>
      </ul>
    </Transition>
  </div>
</template>

<style scoped>
.sort-dropdown {
  /* Chevron boyutu (BaseIcon `size` değişkeni okur): mobil 16px, ≥720 24px (Profilo) */
  --sort-dropdown-icon: 1rem;

  position: relative;
  display: inline-block;
  max-width: 100%;
}

/* Profilo: beyaz, kenarlıksız düğme; "Sıralama" + sağda yukarı/aşağı chevron. Mobilde 86×32 (10/12 etiket, 6px aralık,
   görünmez genişletme ile 44px dokunma alanı), ≥720px'te 48px */
.sort-dropdown__button {
  position: relative;
  display: inline-flex;
  align-items: center;
  gap: 0.375rem;
  max-width: 100%;
  min-height: 2rem;
  padding: 0 var(--space-3);
  border: 1px solid transparent;
  border-radius: var(--radius-sm);
  background: var(--color-surface);
  color: var(--color-text);
  font-size: 0.625rem;
  font-weight: var(--fw-semibold);
  line-height: 0.75rem;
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

/* Seçili değer her genişlikte görsel olarak gizli (Profilo düğmesinde yalnız "Sıralama"), ekran okuyucuya okunur */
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

@media (hover: hover) {
  .sort-dropdown__button:hover {
    border-color: var(--color-border-blue);
  }
}

/* ---- Açılır liste: beyaz panel, kenarlıksız, Profilo'nun katmanlı yumuşak gölgesi ---- */
.sort-dropdown__list {
  position: absolute;
  top: calc(100% + var(--space-1));
  left: 0;
  z-index: var(--z-sticky);
  width: max-content;
  min-width: max(100%, 14rem);
  max-width: calc(100vw - 2 * var(--gutter));
  max-height: 25rem;
  padding-block: var(--space-2);
  overflow-y: auto;
  border-radius: var(--radius-sm);
  background: var(--color-surface);
  box-shadow: var(--shadow-float-hover);
  overscroll-behavior: contain;
}

/* 48px satır: solda 24px radyo dairesi + 14px yarı kalın etiket */
.sort-dropdown__option {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  min-height: 3rem;
  padding: var(--space-3) var(--space-4);
  color: var(--color-text);
  font-size: var(--fs-sm);
  font-weight: var(--fw-semibold);
  line-height: 1.25rem;
  cursor: pointer;
  user-select: none;
}

.sort-dropdown__radio {
  flex-shrink: 0;
  width: 1.5rem;
  height: 1.5rem;
  border: 1px solid var(--color-primary);
  border-radius: var(--radius-pill);
  background: var(--color-surface);
}

/* Seçili (Profilo): kenarlıksız turuncu dolu daire, ortasında 12px beyaz nokta */
.sort-dropdown__option--selected .sort-dropdown__radio {
  border-color: var(--color-primary);
  background: radial-gradient(circle, var(--color-surface) 0 0.375rem, var(--color-primary) 0.4375rem);
}

/* Etkin (klavye/fare ile üzerinde) seçenek: açık gri zemin; klavye odağında ayrıca 2px mavi çerçeve */
.sort-dropdown__option--active {
  background: var(--color-surface-muted);
}

.sort-dropdown__list:focus-visible .sort-dropdown__option--active {
  outline: 2px solid var(--color-brand);
  outline-offset: -2px;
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
  .sort-dropdown {
    --sort-dropdown-icon: 1.5rem;
  }

  .sort-dropdown__button {
    gap: var(--space-3);
    min-height: 3rem;
    padding: 0 var(--space-5);
    font-size: var(--fs-sm);
    line-height: 1.25rem;
  }

  .sort-dropdown__button::after {
    content: none;
  }

  /* Profilo: panel düğmenin 24px altında, 400px genişliğinde */
  .sort-dropdown__list {
    top: calc(100% + var(--space-6));
    width: 25rem;
  }

  /* Altta yer yoksa üstte: alt kenar düğmenin üst kenarından 8px aşağıda (Profilo) */
  .sort-dropdown__list--above {
    top: auto;
    bottom: calc(100% - var(--space-2));
  }
}
</style>
