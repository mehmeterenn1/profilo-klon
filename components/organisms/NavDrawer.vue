<script setup lang="ts">
/**
 * NavDrawer — Profilo menü çekmecesi, 3 seviye (docs/ARCHITECTURE.md §6.1, §13.3).
 *
 * - DrawerShell (`variant="menu"`, ui.drawers.nav). Profilo gibi mobilde (<720) SAĞDAN, ≥720 SOLDAN açılır;
 *   genişlik `--drawer-width-nav` (mobil 21.5rem, ≥720 26rem, ≥1200 28rem; görünür alanı aşmaz).
 * - <1200: tek panel kayar (L1 → L2 → L3). Ana panelin başlığında yalnız turuncu × vardır; alt panelde × yerine tam
 *   genişlikte "Önceki menüye geri dön" düğmesi (sol ok) gelir. Alt panel, bölüm adını taşıyan başlık bağlantısıyla
 *   (h2 içinde) başlar, ardından alt öğeler listelenir.
 * - ≥1200: paneller yan yana açılır (L1 + L2 + L3; çekmece 28rem'lik sütun sayısı kadar genişler), açık bölümün satırı
 *   #eff3f9 zeminde kalır; × yalnız ilk sütunun başlığındadır.
 * - Ana panelin altında ikonlu yardımcı bağlantılar (Yetkili Satıcılar, Yetkili Servisler, Bize Ulaşın).
 * - ui.navSection doluysa (header'da bir menü öğesine tıklanmışsa) ilgili bölüm doğrudan açık gelir.
 * - Bağlantıya tıklanınca çekmece kapanır; rota değişince ui-reset.global zaten kapatır.
 * - Klavye: alt panel açılınca odak (<1200) geri düğmesine, (≥1200) yeni sütunun ilk öğesine taşınır; Sol ok /
 *   Backspace bir üst seviyeye döner ve odağı açan öğeye verir. Esc ve odak tuzağı DrawerShell'dedir.
 * - Satır ölçüleri (Profilo): ana satırlar 20px/28px (≥720 24px/32px), 4px köşe, hover/odak/basılı #eff3f9 zemin ve
 *   %80 / %65 opak etiket; alt satırlar 14px/20px (≥720 16px/24px); öğe ikonları referanstaki gibi çizilmez.
 */
import { nextTick } from 'vue'
import type { NavItem } from '~/types'
import type { IconName } from '~/utils/icons'

/** Katalog API'sine ulaşılamazsa gösterilecek asgari menü */
const FALLBACK_NAV: NavItem[] = [
  { label: 'Tüm Ürünler', to: '/products', icon: 'grid' },
  { label: 'Kampanyalar', to: '/campaigns', icon: 'percent' },
  { label: 'Müşteri Hizmetleri', to: '/customer-service', icon: 'headset' },
  { label: 'Sıkça Sorulan Sorular', to: '/faq', icon: 'help-circle' },
  { label: 'Hakkımızda', to: '/about', icon: 'info' },
]

interface UtilityLink {
  label: string
  to: string
  icon: IconName
}

/** Profilo ana panelinin altındaki yardımcı bağlantılar (gerçek sitede Yetkili Servisler dış bağlantıdır) */
const UTILITY_LINKS: readonly UtilityLink[] = [
  { label: 'Yetkili Satıcılar', to: '/stores', icon: 'map-pin' },
  { label: 'Yetkili Servisler', to: '/services', icon: 'arrow-right' },
  { label: 'Bize Ulaşın', to: '/contact', icon: 'arrow-right' },
]

interface NavColumn {
  key: string
  /** Sütunun ait olduğu bölüm (ana panelde null) */
  parent: NavItem | null
  items: NavItem[]
}

const catalog = useCatalogStore()
const ui = useUiStore()
const { isMobile, isDesktop } = useBreakpoint()

const isOpen = computed(() => ui.drawers.nav)
const rootItems = computed<NavItem[]>(() => (catalog.navigation.length > 0 ? catalog.navigation : FALLBACK_NAV))

/** Açık bölümlerin etiket yığını (ör. ['Ürünler', 'Beyaz Eşya']) */
const path = ref<string[]>([])
const direction = ref<'forward' | 'back'>('forward')
const viewport = ref<HTMLElement | null>(null)

function hasChildren(item: NavItem): boolean {
  return (item.children?.length ?? 0) > 0
}

/** Yığındaki etiketlerden gerçek düğüm zinciri (geçersiz etiketler atlanır) */
const trail = computed<NavItem[]>(() => {
  const result: NavItem[] = []
  let level = rootItems.value
  for (const label of path.value) {
    const found = level.find((item) => item.label === label && hasChildren(item))
    if (!found) break
    result.push(found)
    level = found.children ?? []
  }
  return result
})

const columns = computed<NavColumn[]>(() => [
  { key: '__root', parent: null, items: rootItems.value },
  ...trail.value.map((node, index) => ({
    key: trail.value
      .slice(0, index + 1)
      .map((entry) => entry.label)
      .join(' › '),
    parent: node,
    items: node.children ?? [],
  })),
])

/** <1200 yalnız en derindeki panel, ≥1200 tüm sütunlar görünür */
const visibleColumns = computed<NavColumn[]>(() => (isDesktop.value ? columns.value : columns.value.slice(-1)))
const columnOffset = computed(() => columns.value.length - visibleColumns.value.length)

const side = computed<'left' | 'right'>(() => (isMobile.value ? 'right' : 'left'))
const drawerWidth = computed(() =>
  isDesktop.value && columns.value.length > 1
    ? `calc(var(--drawer-width-nav) * ${columns.value.length})`
    : 'var(--drawer-width-nav)',
)
const showBack = computed(() => !isDesktop.value && trail.value.length > 0)
const transitionName = computed(() => {
  if (isDesktop.value) return 'nav-column'
  return direction.value === 'forward' ? 'nav-forward' : 'nav-back'
})

function initialPath(): string[] {
  const section = ui.navSection
  if (!section) return []
  return rootItems.value.some((item) => item.label === section && hasChildren(item)) ? [section] : []
}

// Çekmece her açılışta ana menüden (ya da istenen bölümden) başlar.
watch(
  [isOpen, () => ui.navSection],
  ([open, section], previous) => {
    if (!open) return
    const wasOpen = previous?.[0] ?? false
    if (!wasOpen || section) {
      direction.value = 'forward'
      path.value = initialPath()
    }
  },
  { immediate: true },
)

function isSelected(depth: number, item: NavItem): boolean {
  return isDesktop.value && path.value[depth] === item.label && hasChildren(item)
}

function columnElement(depth: number): HTMLElement | null {
  const panels = viewport.value?.querySelectorAll<HTMLElement>(
    '.nav-drawer__panel:not(.nav-forward-leave-active):not(.nav-back-leave-active)',
  )
  return Array.from(panels ?? []).find((panel) => panel.dataset.depth === String(depth)) ?? null
}

function focusFirstItem(depth: number): void {
  columnElement(depth)?.querySelector<HTMLElement>('a[href], button')?.focus({ preventScroll: true })
}

async function enter(item: NavItem, depth: number): Promise<void> {
  if (!hasChildren(item)) return
  direction.value = 'forward'
  path.value = [...path.value.slice(0, depth), item.label]
  await nextTick()
  if (isDesktop.value) {
    focusFirstItem(depth + 1)
    return
  }
  const shell = viewport.value?.closest<HTMLElement>('.drawer-shell')
  shell?.querySelector<HTMLElement>('[data-nav-back]')?.focus({ preventScroll: true })
  viewport.value?.closest<HTMLElement>('.drawer-shell__body')?.scrollTo({ top: 0 })
}

/** `depth` seviyesine döner (o seviyedeki açan öğe odak alır) */
async function collapseTo(depth: number): Promise<void> {
  const leaving = path.value[depth]
  if (leaving === undefined) return
  direction.value = 'back'
  path.value = path.value.slice(0, depth)
  await nextTick()
  const panel = columnElement(depth)
  const opener = Array.from(panel?.querySelectorAll<HTMLElement>('[data-nav-label]') ?? []).find(
    (element) => element.dataset.navLabel === leaving,
  )
  ;(opener ?? panel?.querySelector<HTMLElement>('a[href], button'))?.focus({ preventScroll: true })
}

function back(): void {
  if (trail.value.length === 0) return
  void collapseTo(trail.value.length - 1)
}

function close(): void {
  ui.closeDrawer('nav')
}

function onPanelKeydown(event: KeyboardEvent): void {
  // Sol ok / Geri tuşu: bir üst seviyeye dön (Esc çekmeceyi kapatır)
  if (event.key !== 'ArrowLeft' && event.key !== 'Backspace') return
  const target = event.target
  if (target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement) return
  if (!(target instanceof HTMLElement)) return
  const depth = Number(target.closest<HTMLElement>('[data-depth]')?.dataset.depth ?? '0')
  if (depth < 1) return
  event.preventDefault()
  void collapseTo(depth - 1)
}
</script>

<template>
  <DrawerShell :open="isOpen" title="Menü" :side="side" :width="drawerWidth" variant="menu" @close="close">
    <template #header="{ close: closeDrawer }">
      <div class="nav-drawer__header">
        <button
          v-if="showBack"
          type="button"
          class="nav-drawer__back"
          data-nav-back
          aria-label="Önceki menüye geri dön"
          @click="back"
        >
          <BaseIcon name="arrow-left" :size="16" />
        </button>
        <BaseIconButton
          v-else
          icon="close"
          label="Ana başlıkları kapat"
          size="lg"
          variant="action"
          class="nav-drawer__close"
          @click="closeDrawer"
        />
      </div>
    </template>

    <nav class="nav-drawer" aria-label="Site menüsü">
      <div
        ref="viewport"
        class="nav-drawer__viewport"
        :class="{ 'nav-drawer__viewport--columns': isDesktop }"
        @keydown="onPanelKeydown"
      >
        <TransitionGroup :name="transitionName">
          <div
            v-for="(column, index) in visibleColumns"
            :key="column.key"
            class="nav-drawer__panel"
            :class="{ 'nav-drawer__panel--sub': column.parent }"
            :data-depth="index + columnOffset"
          >
            <h2 v-if="column.parent" class="nav-drawer__title">
              <NuxtLink v-if="column.parent.to" :to="column.parent.to" class="nav-drawer__heading" @click="close">
                {{ column.parent.label }}
              </NuxtLink>
              <span v-else class="nav-drawer__heading">{{ column.parent.label }}</span>
            </h2>
            <h2 v-else class="visually-hidden">Ana menü</h2>

            <ul class="nav-drawer__list" :class="{ 'nav-drawer__list--root': !column.parent }">
              <li v-for="(item, itemIndex) in column.items" :key="item.label" class="nav-drawer__entry">
                <button
                  v-if="hasChildren(item)"
                  type="button"
                  class="nav-drawer__item"
                  :class="{ 'nav-drawer__item--selected': isSelected(index + columnOffset, item) }"
                  :data-nav-label="item.label"
                  :data-autofocus="index === visibleColumns.length - 1 && itemIndex === 0 && !showBack ? '' : undefined"
                  :aria-expanded="isDesktop ? (isSelected(index + columnOffset, item) ? 'true' : 'false') : undefined"
                  @click="enter(item, index + columnOffset)"
                >
                  <span class="nav-drawer__label">{{ item.label }}</span>
                  <span class="visually-hidden">, alt menü</span>
                  <BaseIcon name="chevron-right" size="var(--nav-drawer-chevron)" class="nav-drawer__chevron" />
                </button>
                <NuxtLink
                  v-else
                  :to="item.to ?? '/'"
                  class="nav-drawer__item"
                  :data-autofocus="index === visibleColumns.length - 1 && itemIndex === 0 && !showBack ? '' : undefined"
                  @click="close"
                >
                  <span class="nav-drawer__label">{{ item.label }}</span>
                </NuxtLink>
              </li>
            </ul>

            <ul v-if="!column.parent" class="nav-drawer__utility" aria-label="Yardımcı bağlantılar">
              <li v-for="link in UTILITY_LINKS" :key="link.label">
                <NuxtLink :to="link.to" class="nav-drawer__utility-link" @click="close">
                  <BaseIcon :name="link.icon" :size="16" class="nav-drawer__utility-icon" />
                  <span>{{ link.label }}</span>
                </NuxtLink>
              </li>
            </ul>
          </div>
        </TransitionGroup>
      </div>
    </nav>
  </DrawerShell>
</template>

<style scoped>
/* ---- Başlık: ana panelde turuncu × (Profilo: 48px, 20px ikon), alt panelde tam genişlikte geri düğmesi ---- */
.nav-drawer__header {
  display: flex;
  align-items: flex-start;
  justify-content: flex-end;
  width: 100%;
}

.nav-drawer__header .nav-drawer__close {
  --ib-icon: 1.25rem;

  color: var(--color-primary);
}

/* Profilo geri düğmesi: 40px, sol ok 16px, 12px/16px iç boşluk, hover #eff3f9 */
.nav-drawer__back {
  display: flex;
  flex: 1 1 auto;
  align-items: center;
  min-height: 2.5rem;
  padding: var(--space-3) var(--space-4);
  border-radius: var(--radius-sm);
  color: var(--color-text);
  transition: background-color var(--transition-profilo);
}

@media (hover: hover) {
  .nav-drawer__back:hover {
    background: var(--color-surface-alt);
  }
}

.nav-drawer__back:active {
  background: var(--color-surface-alt);
}

/* ---- Paneller ---- */
.nav-drawer {
  --nav-drawer-chevron: 1.25rem;
  --nav-drawer-gap: var(--space-4);
}

.nav-drawer__viewport {
  position: relative;
  overflow: hidden;
  margin-inline: calc(var(--drawer-padding, var(--space-4)) * -1);
  padding-inline: var(--drawer-padding, var(--space-4));
}

.nav-drawer__panel {
  display: flex;
  flex-direction: column;
  gap: var(--nav-drawer-gap);
  width: 100%;
}

/* Alt panel: başlık bağlantısı ile liste arası 12px (≥720 20px) */
.nav-drawer__panel--sub {
  gap: var(--space-3);
}

/* Bölüm başlığı (Profilo): ana satırla aynı tipografi, ok yok; bölüm sayfasına bağlanır */
.nav-drawer__heading {
  display: flex;
  align-items: center;
  min-height: 2.75rem;
  padding: var(--space-3) var(--space-4);
  border-radius: var(--radius-sm);
  color: var(--color-text);
  font-size: var(--fs-lg);
  font-weight: var(--fw-semibold);
  line-height: 1.75rem;
  transition:
    background-color var(--transition-profilo),
    opacity var(--transition-profilo);
}

a.nav-drawer__heading:focus-visible,
a.nav-drawer__heading:active {
  background: var(--color-surface-alt);
}

@media (hover: hover) {
  a.nav-drawer__heading:hover {
    background: var(--color-surface-alt);
  }
}

/* ---- Menü satırları (Profilo): çizgisiz, 4px köşeli; hover/odak/basılı #eff3f9 zemin ---- */
.nav-drawer__list {
  display: flex;
  flex-direction: column;
  gap: var(--space-1);
}

.nav-drawer__item {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  width: 100%;
  min-height: 2.75rem;
  padding: var(--space-3) var(--space-4);
  border-radius: var(--radius-sm);
  background: var(--color-surface);
  color: var(--color-text);
  font-size: var(--fs-sm);
  font-weight: var(--fw-semibold);
  line-height: 1.25rem;
  text-align: left;
  transition: background-color var(--transition-profilo);
}

.nav-drawer__list--root .nav-drawer__item {
  font-size: var(--fs-lg);
  line-height: 1.75rem;
}

.nav-drawer__item:focus-visible,
.nav-drawer__item:active,
.nav-drawer__item--selected {
  background: var(--color-surface-alt);
}

.nav-drawer__label {
  display: -webkit-box;
  flex: 1 1 auto;
  min-width: 0;
  overflow: hidden;
  overflow-wrap: anywhere;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
  line-clamp: 2;
  transition: opacity var(--transition-profilo);
}

.nav-drawer__item:active .nav-drawer__label {
  opacity: 0.65;
}

.nav-drawer__chevron {
  flex-shrink: 0;
  color: var(--color-text);
}

@media (hover: hover) {
  .nav-drawer__item:hover {
    background: var(--color-surface-alt);
  }

  .nav-drawer__item:hover .nav-drawer__label {
    opacity: 0.8;
  }

  .nav-drawer__item:active .nav-drawer__label {
    opacity: 0.65;
  }
}

/* Alt panel ok ikonu 16px */
.nav-drawer__list:not(.nav-drawer__list--root) {
  --nav-drawer-chevron: 1rem;
}

/* ---- Yardımcı bağlantılar: ikon 16px, 14px/20px 600 (≥720 16px/24px) ---- */
.nav-drawer__utility {
  display: flex;
  flex-direction: column;
  gap: var(--space-1);
}

.nav-drawer__utility-link {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  min-height: 2.75rem;
  padding: var(--space-3) var(--space-4);
  border-radius: var(--radius-sm);
  color: var(--color-text);
  font-size: var(--fs-sm);
  font-weight: var(--fw-semibold);
  line-height: 1.25rem;
  transition: background-color var(--transition-profilo);
}

.nav-drawer__utility-icon {
  flex-shrink: 0;
}

.nav-drawer__utility-link:focus-visible,
.nav-drawer__utility-link:active {
  background: var(--color-surface-alt);
}

@media (hover: hover) {
  .nav-drawer__utility-link:hover {
    background: var(--color-surface-alt);
  }
}

@media (min-width: 720px) {
  .nav-drawer {
    --nav-drawer-gap: var(--space-6);
  }

  .nav-drawer__panel--sub {
    gap: var(--space-5);
  }

  .nav-drawer__list,
  .nav-drawer__utility {
    gap: var(--space-2);
  }

  .nav-drawer__item {
    gap: var(--space-3);
    padding: var(--space-3) var(--space-6);
    font-size: var(--fs-md);
    line-height: 1.5rem;
  }

  .nav-drawer__list--root {
    --nav-drawer-chevron: 1.5rem;
  }

  .nav-drawer__list--root .nav-drawer__item,
  .nav-drawer__heading {
    padding: var(--space-4) var(--space-6);
    font-size: var(--fs-xl);
    line-height: 2rem;
  }

  .nav-drawer__utility-link {
    padding: var(--space-3) var(--space-6);
    font-size: var(--fs-md);
    line-height: 1.5rem;
  }
}

/* ---- ≥1200: sütunlar yan yana (her biri --drawer-width-nav); başlıktaki × ilk sütunun sağında ---- */
@media (min-width: 1200px) {
  .nav-drawer__header {
    width: calc(var(--drawer-width-nav) - 2 * var(--drawer-padding, var(--space-6)));
  }

  .nav-drawer__viewport--columns {
    display: flex;
    align-items: flex-start;
    padding-inline: 0;
    overflow-x: auto;
  }

  .nav-drawer__viewport--columns .nav-drawer__panel {
    flex: 0 0 var(--drawer-width-nav);
    width: var(--drawer-width-nav);
    padding-inline: var(--drawer-padding, var(--space-6));
  }

  .nav-drawer__list:not(.nav-drawer__list--root) {
    --nav-drawer-chevron: 1.25rem;
  }
}

/* Paneller arası kayma (<1200; ileri: sağdan gelir, geri: soldan) */
.nav-forward-enter-active,
.nav-forward-leave-active,
.nav-back-enter-active,
.nav-back-leave-active {
  transition:
    transform 280ms cubic-bezier(0.22, 1, 0.36, 1),
    opacity 280ms ease;
}

.nav-forward-leave-active,
.nav-back-leave-active {
  position: absolute;
  top: 0;
  right: var(--drawer-padding, var(--space-4));
  left: var(--drawer-padding, var(--space-4));
  width: auto;
  pointer-events: none;
}

.nav-forward-enter-from {
  transform: translateX(100%);
}

.nav-forward-leave-to {
  opacity: 0;
  transform: translateX(-30%);
}

.nav-back-enter-from {
  opacity: 0;
  transform: translateX(-30%);
}

.nav-back-leave-to {
  transform: translateX(100%);
}

/* ≥1200 yeni sütun hafifçe belirir; kapanan sütun hemen kalkar */
.nav-column-enter-active {
  transition: opacity 200ms ease;
}

.nav-column-enter-from {
  opacity: 0;
}
</style>
