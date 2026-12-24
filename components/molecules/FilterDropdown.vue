<script setup lang="ts">
/**
 * FilterDropdown — kategori sayfasındaki yatay filtre çubuğunun açılır filtre düğmesi.
 *
 * - Düğme: `facet.label` + chevron (`aria-expanded`, `aria-controls`); Profilo görünümü: beyaz, kenarlıksız 48px,
 *   14px yarı kalın etiket + 12px aralıkla 24px chevron. Seçim varken 1px turuncu kenarlık (etiket koyu kalır, rozet
 *   yok); seçili sayısı yalnız ekran okuyucuya okunur.
 * - Panel (Profilo): düğmenin 24px altında 400px beyaz kutu, katmanlı gölge. Üstte 64px arama satırı (açık mavi-gri
 *   48px kutu, 16px büyüteç, "Aramak istediğiniz kelimeyi yazın ..."): seçenekleri adına göre süzer. Altında 48px
 *   satırlar — solda 24px turuncu onay kutusu + yarı kalın etiket, sağda soluk adet.
 * - Profilo'daki gibi "Temizle/Uygula" yoktur: bir kutu işaretlenince (ya da kaldırılınca) seçim HEMEN uygulanır
 *   (`update:selected` tam listeyle, facet sırasıyla) ve panel kapanır; odak düğmeye döner.
 * - Dışarı tıklama (`useClickOutside`), Esc ve klavyeyle bileşenden çıkma paneli kapatır (Esc'de odak düğmeye döner).
 *   Açılınca odak ilk seçeneğe taşınır (arama kutusuna Shift+Tab ile dönülür).
 * - Panel ekranın sağından taşacaksa düğmenin sağ kenarına hizalanır. Alttaki boşluğa sığmıyorsa (ve üstte daha çok
 *   yer varsa) Profilo gibi düğmenin üstünde açılır; alt kenarı düğmenin üst kenarından 8px aşağıda kalır (≥720).
 */
import { computed, nextTick, ref, useId } from 'vue'
import type { FacetOption, ProductFacet } from '~/types'
import { useClickOutside } from '~/composables/useClickOutside'

const props = defineProps<{
  facet: ProductFacet
  selected: string[]
}>()

const emit = defineEmits<{ 'update:selected': [values: string[]] }>()

const baseId = useId()
const triggerId = `${baseId}-trigger`
const panelId = `${baseId}-panel`
const searchId = `${baseId}-search`

const root = ref<HTMLElement | null>(null)
const trigger = ref<HTMLButtonElement | null>(null)
const panel = ref<HTMLElement | null>(null)
const options = ref<HTMLElement | null>(null)
const open = ref(false)
const alignEnd = ref(false)
const openAbove = ref(false)
const search = ref('')

const selectedSet = computed(() => new Set(props.selected))
const selectedCount = computed(() => props.facet.options.filter((option) => selectedSet.value.has(option.value)).length)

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

async function openPanel(): Promise<void> {
  search.value = ''
  alignEnd.value = false
  openAbove.value = false
  open.value = true
  await nextTick()

  const element = panel.value
  if (!element) return
  const rect = element.getBoundingClientRect()
  const viewportWidth = document.documentElement.clientWidth
  if (rect.right > viewportWidth) alignEnd.value = true
  // Dikey yer: offsetTop/offsetHeight giriş geçişinin dönüşümünden etkilenmez
  const anchorTop = root.value?.getBoundingClientRect().top
  if (anchorTop !== undefined) {
    const spaceBelow = window.innerHeight - (anchorTop + element.offsetTop)
    openAbove.value = element.offsetHeight > spaceBelow && anchorTop > spaceBelow
  }
  options.value?.querySelector<HTMLInputElement>('input:not(:disabled)')?.focus({ preventScroll: true })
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

/** Profilo: işaretleme anında uygulanır ve panel kapanır */
function onOptionChange(value: string, checked: boolean): void {
  const next = new Set(props.selected)
  if (checked) next.add(value)
  else next.delete(value)
  emit('update:selected', orderValues(next))
  closePanel(true)
}

function onKeydown(event: KeyboardEvent): void {
  if (event.key !== 'Escape' || !open.value) return
  // Üst katmandaki modal/çekmece de kapanmasın
  event.preventDefault()
  event.stopPropagation()
  closePanel(true)
}

/** Arama kutusunda Enter formu göndermesin / sayfayı yenilemesin */
function onSearchKeydown(event: KeyboardEvent): void {
  if (event.key === 'Enter') event.preventDefault()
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
      <span v-if="selectedCount > 0" class="visually-hidden">, {{ selectedCount }} seçili</span>
      <BaseIcon name="chevron-down" :size="24" :stroke-width="1.5" class="filter-dropdown__chevron" />
    </button>

    <Transition name="filter-dropdown">
      <div
        v-if="open"
        :id="panelId"
        ref="panel"
        class="filter-dropdown__panel"
        :class="{ 'filter-dropdown__panel--end': alignEnd, 'filter-dropdown__panel--above': openAbove }"
        role="group"
        :aria-labelledby="triggerId"
      >
        <div v-if="facet.options.length > 0" class="filter-dropdown__search">
          <label :for="searchId" class="filter-dropdown__search-box">
            <BaseIcon name="search" :size="16" class="filter-dropdown__search-icon" />
            <span class="visually-hidden">{{ facet.label }} seçeneklerinde ara</span>
            <input
              :id="searchId"
              v-model="search"
              type="search"
              class="filter-dropdown__search-input"
              placeholder="Aramak istediğiniz kelimeyi yazın ..."
              autocomplete="off"
              enterkeyhint="search"
              @keydown="onSearchKeydown"
            />
          </label>
        </div>

        <ul v-if="visibleOptions.length > 0" ref="options" class="filter-dropdown__options">
          <li v-for="option in visibleOptions" :key="option.value" class="filter-dropdown__item">
            <BaseCheckbox
              :id="optionId(option)"
              :model-value="selectedSet.has(option.value)"
              :value="option.value"
              :disabled="option.count === 0 && !selectedSet.has(option.value)"
              tone="primary"
              class="filter-dropdown__checkbox"
              @update:model-value="onOptionChange(option.value, $event)"
            >
              <span class="filter-dropdown__option-label">{{ option.label }}</span>
              <span class="filter-dropdown__option-count">{{ option.count }}<span class="visually-hidden"> ürün</span></span>
            </BaseCheckbox>
          </li>
        </ul>
        <p v-else class="filter-dropdown__empty" role="status">
          {{ facet.options.length > 0 ? 'Aramanıza uygun seçenek bulunamadı.' : 'Bu filtre için seçenek bulunmuyor.' }}
        </p>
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

/* Profilo: beyaz, kenarlıksız 48px düğme, 14px yarı kalın etiket + 12px aralıkla 24px chevron ("Renk" 108px) */
.filter-dropdown__trigger {
  display: inline-flex;
  align-items: center;
  gap: var(--space-3);
  min-height: 3rem;
  padding: 0 var(--space-5);
  border: 1px solid transparent;
  border-radius: var(--radius-sm);
  background: var(--color-surface);
  color: var(--color-text);
  font-size: var(--fs-sm);
  font-weight: var(--fw-semibold);
  line-height: 1.25rem;
  white-space: nowrap;
  transition:
    background-color var(--transition-profilo),
    border-color var(--transition-fast);
}

/* Seçim varken (Profilo): 1px turuncu kenarlık, etiket rengi değişmez */
.filter-dropdown--active .filter-dropdown__trigger {
  border-color: var(--color-primary);
}

.filter-dropdown__chevron {
  color: currentColor;
  transition: transform var(--transition);
}

/* Açıkken chevron yukarı döner (Profilo: düğmenin kenarlığı değişmez) */
.filter-dropdown--open .filter-dropdown__chevron {
  transform: rotate(180deg);
}

@media (hover: hover) {
  .filter-dropdown__trigger:hover {
    border-color: var(--color-border-blue);
  }

  .filter-dropdown--active .filter-dropdown__trigger:hover {
    border-color: var(--color-primary-dark);
  }
}

/* ---- Panel: düğmenin 24px altında 400px beyaz kutu, kenarlıksız, Profilo'nun katmanlı gölgesi ---- */
.filter-dropdown__panel {
  position: absolute;
  top: calc(100% + var(--space-6));
  left: 0;
  z-index: var(--z-sticky);
  display: flex;
  flex-direction: column;
  width: 25rem;
  min-width: 100%;
  max-width: calc(100vw - 2 * var(--gutter));
  overflow: hidden;
  border-radius: var(--radius-sm);
  background: var(--color-surface);
  box-shadow: var(--shadow-float-hover);
}

.filter-dropdown__panel--end {
  right: 0;
  left: auto;
}

/* Altta yer yoksa üstte: alt kenar düğmenin üst kenarından 8px aşağıda (Profilo 1440×900 ölçümü) */
@media (min-width: 720px) {
  .filter-dropdown__panel--above {
    top: auto;
    bottom: calc(100% - var(--space-2));
  }
}

/* Arama satırı (Profilo): 64px, 8px iç boşluk; içinde 48px açık mavi-gri kutu, 16px büyüteç + 16/24 metin */
.filter-dropdown__search {
  flex-shrink: 0;
  padding: var(--space-2);
}

.filter-dropdown__search-box {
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

.filter-dropdown__search-box:focus-within {
  border-color: var(--color-accent-light);
}

.filter-dropdown__search-icon {
  flex-shrink: 0;
  color: var(--color-text);
}

.filter-dropdown__search-input {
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

.filter-dropdown__search-input::placeholder {
  color: color-mix(in srgb, var(--color-text) 65%, transparent);
}

.filter-dropdown__options {
  max-height: 24rem;
  overflow-y: auto;
  overscroll-behavior: contain;
}

.filter-dropdown__item {
  display: flex;
}

/* 48px satır: 12px/16px iç boşluk; solda 24px kutu + etiket, sağda adet */
.filter-dropdown__item .filter-dropdown__checkbox {
  width: 100%;
  min-height: 3rem;
  padding: var(--space-3) var(--space-4);
  align-items: center;
}

.filter-dropdown__checkbox :deep(.base-checkbox__label) {
  display: flex;
  flex: 1;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-4);
}

@media (hover: hover) {
  .filter-dropdown__item .filter-dropdown__checkbox:not(.base-checkbox--disabled):hover {
    background: var(--color-surface-muted);
  }
}

.filter-dropdown__option-label {
  color: var(--color-text);
  font-size: var(--fs-sm);
  font-weight: var(--fw-semibold);
  line-height: 1.25rem;
}

/* Profilo: adet sağda, 12px, %65 opak */
.filter-dropdown__option-count {
  flex-shrink: 0;
  color: color-mix(in srgb, var(--color-text) 65%, transparent);
  font-size: var(--fs-xs);
  font-weight: var(--fw-regular);
  line-height: 1rem;
}

.filter-dropdown__empty {
  padding: var(--space-3) var(--space-4) var(--space-4);
  color: var(--color-text-secondary);
  font-size: var(--fs-sm);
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
</style>
