<script setup lang="ts">
/**
 * FilterDropdown — kategori sayfasındaki yatay filtre çubuğunun açılır filtre düğmesi.
 *
 * - Düğme: `facet.label` + chevron (`aria-expanded`, `aria-controls`); Profilo görünümü: beyaz, kenarlıksız 48px,
 *   14px yarı kalın etiket + 12px aralıkla 24px chevron. Seçim varken 1px turuncu kenarlık (etiket koyu kalır, rozet
 *   yok); seçili sayısı yalnız ekran okuyucuya okunur.
 * - Panel (Profilo): düğmenin 24px altında 400px beyaz kutu, katmanlı gölge; içeriği FilterGroup (`panel`): arama
 *   kutusu + onay kutusu satırları.
 * - Profilo'daki gibi "Temizle/Uygula" yoktur: bir kutu işaretlenince (ya da kaldırılınca) seçim HEMEN uygulanır
 *   (`update:selected` tam listeyle, facet sırasıyla) ve panel kapanır; odak düğmeye döner.
 * - Dışarı tıklama (`useClickOutside`), Esc ve klavyeyle bileşenden çıkma paneli kapatır (Esc'de odak düğmeye döner).
 *   Açılınca odak ilk seçeneğe taşınır (arama kutusuna Shift+Tab ile dönülür).
 * - Panel ekranın sağından taşacaksa düğmenin sağ kenarına hizalanır. Alttaki boşluğa sığmıyorsa (ve üstte daha çok
 *   yer varsa) Profilo gibi düğmenin üstünde açılır; alt kenarı düğmenin üst kenarından 8px aşağıda kalır (≥720).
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
const openAbove = ref(false)

const selectedCount = computed(() => props.facet.options.filter((option) => props.selected.includes(option.value)).length)

async function openPanel(): Promise<void> {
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
  element.querySelector<HTMLInputElement>('li input:not(:disabled)')?.focus({ preventScroll: true })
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
function onSelect(values: string[]): void {
  emit('update:selected', values)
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
        <FilterGroup :facet="facet" :selected="selected" variant="panel" @update:selected="onSelect" />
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
