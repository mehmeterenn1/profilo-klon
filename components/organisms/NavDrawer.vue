<script setup lang="ts">
/**
 * NavDrawer — soldan açılan 3 seviyeli menü çekmecesi (docs/ARCHITECTURE.md §6.1, §13.3).
 *
 * - DrawerShell (side="left", ui.drawers.nav) içinde L1 → L2 → L3 kayan paneller; alt panellerde "Geri" düğmesi,
 *   bölüm başlığı ve "Tümünü gör" bağlantısı. Turuncu × ve Esc kapatır (DrawerShell).
 * - ui.navSection doluysa (header'da bir menü öğesine tıklanmışsa) ilgili L1 paneli doğrudan açık gelir.
 * - Bağlantıya tıklanınca çekmece kapanır (aynı sayfaya gidilse bile); rota değişince ui-reset.global zaten kapatır.
 * - Klavye: alt panele geçince odak "Geri" düğmesine, geri dönünce açan öğeye taşınır; odak tuzağı DrawerShell'dedir.
 * - Altta oturum durumuna göre "Giriş yap / Üye ol" ya da "Hesabım" ve müşteri hizmetleri telefonu.
 */
import { nextTick } from 'vue'
import type { NavItem } from '~/types'
import { isIconName, type IconName } from '~/utils/icons'

/** Katalog API'sine ulaşılamazsa gösterilecek asgari menü */
const FALLBACK_NAV: NavItem[] = [
  { label: 'Tüm Ürünler', to: '/products', icon: 'grid' },
  { label: 'Kampanyalar', to: '/campaigns', icon: 'percent' },
  { label: 'Müşteri Hizmetleri', to: '/customer-service', icon: 'headset' },
  { label: 'Sıkça Sorulan Sorular', to: '/faq', icon: 'help-circle' },
  { label: 'Hakkımızda', to: '/about', icon: 'info' },
]

const catalog = useCatalogStore()
const ui = useUiStore()
const auth = useAuthStore()

const phone = CUSTOMER_SERVICE_PHONE
const phoneHref = `tel:${phone.replace(/\s+/g, '')}`

const isOpen = computed(() => ui.drawers.nav)
const rootItems = computed<NavItem[]>(() => (catalog.navigation.length > 0 ? catalog.navigation : FALLBACK_NAV))

/** Açık panellerin etiket yığını (ör. ['Ürünler', 'Beyaz Eşya']) */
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

const current = computed<NavItem | null>(() => trail.value[trail.value.length - 1] ?? null)
const currentItems = computed<NavItem[]>(() => current.value?.children ?? rootItems.value)
const parent = computed<NavItem | null>(() => trail.value[trail.value.length - 2] ?? null)
const panelKey = computed(() => (trail.value.length > 0 ? trail.value.map((item) => item.label).join(' › ') : '__root'))
const transitionName = computed(() => (direction.value === 'forward' ? 'nav-forward' : 'nav-back'))
const backLabel = computed(() => (parent.value ? `Geri: ${parent.value.label} menüsüne dön` : 'Geri: ana menüye dön'))

function itemIcon(item: NavItem): IconName | null {
  return isIconName(item.icon) ? item.icon : null
}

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

function panelElement(): HTMLElement | null {
  return viewport.value?.querySelector<HTMLElement>('.nav-drawer__panel:not(.nav-forward-leave-active):not(.nav-back-leave-active)') ?? null
}

async function enter(item: NavItem): Promise<void> {
  if (!hasChildren(item)) return
  direction.value = 'forward'
  path.value = [...trail.value.map((node) => node.label), item.label]
  await nextTick()
  panelElement()?.querySelector<HTMLElement>('[data-nav-back]')?.focus({ preventScroll: true })
  viewport.value?.closest<HTMLElement>('.drawer-shell__body')?.scrollTo({ top: 0 })
}

async function back(): Promise<void> {
  const leaving = current.value
  if (!leaving) return
  direction.value = 'back'
  path.value = trail.value.slice(0, -1).map((node) => node.label)
  await nextTick()
  const panel = panelElement()
  const opener = Array.from(panel?.querySelectorAll<HTMLElement>('[data-nav-label]') ?? []).find(
    (element) => element.dataset.navLabel === leaving.label,
  )
  ;(opener ?? panel?.querySelector<HTMLElement>('button, a'))?.focus({ preventScroll: true })
}

function close(): void {
  ui.closeDrawer('nav')
}

function onPanelKeydown(event: KeyboardEvent): void {
  // Sol ok / Geri tuşu: bir üst panele dön (Esc çekmeceyi kapatır)
  if ((event.key === 'ArrowLeft' || event.key === 'Backspace') && trail.value.length > 0) {
    const target = event.target
    if (target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement) return
    event.preventDefault()
    void back()
  }
}
</script>

<template>
  <DrawerShell :open="isOpen" title="Menü" side="left" width="26.25rem" @close="close">
    <template #header="{ close: closeDrawer }">
      <div class="nav-drawer__header">
        <BaseLogo size="sm" class="nav-drawer__logo" />
        <BaseIconButton icon="close" label="Menüyü kapat" class="nav-drawer__close" @click="closeDrawer" />
      </div>
    </template>

    <nav class="nav-drawer" aria-label="Site menüsü">
      <div ref="viewport" class="nav-drawer__viewport" @keydown="onPanelKeydown">
        <Transition :name="transitionName">
          <div :key="panelKey" class="nav-drawer__panel">
            <template v-if="current">
              <button type="button" class="nav-drawer__back" data-nav-back data-autofocus :aria-label="backLabel" @click="back">
                <BaseIcon name="chevron-left" :size="20" />
                <span>Geri</span>
              </button>
              <div class="nav-drawer__section">
                <h2 class="nav-drawer__title">{{ current.label }}</h2>
                <NuxtLink v-if="current.to" :to="current.to" class="nav-drawer__all" @click="close">
                  Tümünü gör
                  <BaseIcon name="arrow-right" :size="16" />
                </NuxtLink>
              </div>
            </template>
            <h2 v-else class="visually-hidden">Ana menü</h2>

            <ul class="nav-drawer__list" :class="{ 'nav-drawer__list--root': !current }">
              <li v-for="(item, index) in currentItems" :key="item.label" class="nav-drawer__entry">
                <button
                  v-if="hasChildren(item)"
                  type="button"
                  class="nav-drawer__item"
                  :data-nav-label="item.label"
                  :data-autofocus="!current && index === 0 ? '' : undefined"
                  @click="enter(item)"
                >
                  <BaseIcon v-if="itemIcon(item)" :name="itemIcon(item) ?? 'menu'" :size="20" class="nav-drawer__icon" />
                  <span class="nav-drawer__label">{{ item.label }}</span>
                  <span class="visually-hidden">, alt menü</span>
                  <BaseIcon name="chevron-right" :size="20" class="nav-drawer__chevron" />
                </button>
                <NuxtLink
                  v-else
                  :to="item.to ?? '/'"
                  class="nav-drawer__item"
                  :data-autofocus="!current && index === 0 ? '' : undefined"
                  @click="close"
                >
                  <BaseIcon v-if="itemIcon(item)" :name="itemIcon(item) ?? 'menu'" :size="20" class="nav-drawer__icon" />
                  <span class="nav-drawer__label">{{ item.label }}</span>
                </NuxtLink>
              </li>
            </ul>
          </div>
        </Transition>
      </div>
    </nav>

    <template #footer>
      <div class="nav-drawer__footer">
        <div class="nav-drawer__account">
          <template v-if="auth.isLoggedIn">
            <NuxtLink to="/account" class="nav-drawer__account-link nav-drawer__account-link--primary" @click="close">
              <BaseIcon name="user" :size="20" />
              <span>Hesabım<span v-if="auth.displayName" class="nav-drawer__account-name"> · {{ auth.displayName }}</span></span>
            </NuxtLink>
          </template>
          <template v-else>
            <NuxtLink to="/login" class="nav-drawer__account-link nav-drawer__account-link--primary" @click="close">
              <BaseIcon name="user" :size="20" />
              <span>Giriş yap</span>
            </NuxtLink>
            <NuxtLink to="/register" class="nav-drawer__account-link" @click="close">Üye ol</NuxtLink>
          </template>
        </div>
        <a :href="phoneHref" class="nav-drawer__phone">
          <BaseIcon name="headset" :size="20" />
          <span class="nav-drawer__phone-text">
            <span class="nav-drawer__phone-label">Müşteri Hizmetleri</span>
            <span class="nav-drawer__phone-number">{{ phone }}</span>
          </span>
        </a>
      </div>
    </template>
  </DrawerShell>
</template>

<style scoped>
/* ---- Başlık: logo + turuncu × ---- */
.nav-drawer__header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-3);
  width: 100%;
}

.nav-drawer__header .nav-drawer__close {
  margin-right: calc(var(--space-2) * -1);
  color: var(--color-primary);
}

/* ---- Kayan paneller ---- */
.nav-drawer__viewport {
  position: relative;
  overflow: hidden;
  margin-inline: calc(var(--drawer-padding, var(--space-4)) * -1);
  padding-inline: var(--drawer-padding, var(--space-4));
}

.nav-drawer__panel {
  width: 100%;
}

.nav-drawer__back {
  display: inline-flex;
  align-items: center;
  gap: var(--space-1);
  min-height: 2.75rem;
  margin-left: calc(var(--space-2) * -1);
  padding: 0 var(--space-3) 0 var(--space-1);
  border-radius: var(--radius-sm);
  color: var(--color-brand);
  font-weight: var(--fw-semibold);
}

@media (hover: hover) {
  .nav-drawer__back:hover {
    background: var(--color-surface-alt);
  }
}

.nav-drawer__section {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  justify-content: space-between;
  gap: var(--space-2) var(--space-4);
  padding: var(--space-3) 0 var(--space-4);
  border-bottom: 2px solid var(--color-text);
}

.nav-drawer__title {
  font-size: var(--fs-xl);
  font-weight: var(--fw-semibold);
}

.nav-drawer__all {
  display: inline-flex;
  align-items: center;
  gap: var(--space-1);
  min-height: 2.75rem;
  color: var(--color-primary-strong);
  font-size: var(--fs-sm);
  font-weight: var(--fw-semibold);
}

@media (hover: hover) {
  .nav-drawer__all:hover {
    color: var(--color-primary-dark);
    text-decoration: underline;
  }
}

.nav-drawer__list {
  display: flex;
  flex-direction: column;
}

.nav-drawer__entry {
  border-bottom: 1px solid var(--color-border);
}

.nav-drawer__item {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  width: 100%;
  min-height: 3.5rem;
  padding: var(--space-3) var(--space-1);
  color: var(--color-text);
  font-size: var(--fs-md);
  font-weight: var(--fw-semibold);
  line-height: var(--lh-tight);
  text-align: left;
  transition:
    color var(--transition-fast),
    background-color var(--transition-fast);
}

.nav-drawer__list--root .nav-drawer__item {
  font-size: var(--fs-lg);
}

.nav-drawer__icon {
  flex-shrink: 0;
  color: var(--color-text-secondary);
}

.nav-drawer__label {
  flex: 1 1 auto;
  min-width: 0;
  overflow-wrap: anywhere;
}

.nav-drawer__chevron {
  flex-shrink: 0;
  color: var(--color-primary);
}

@media (hover: hover) {
  .nav-drawer__item:hover {
    color: var(--color-brand);
  }

  .nav-drawer__item:hover .nav-drawer__icon {
    color: var(--color-brand);
  }
}

.nav-drawer__item.router-link-exact-active {
  color: var(--color-brand);
}

/* Paneller arası kayma (ileri: sağdan gelir, geri: soldan) */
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

/* ---- Alt kısım: hesap + müşteri hizmetleri ---- */
.nav-drawer__footer {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
}

.nav-drawer__account {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-1) var(--space-5);
}

.nav-drawer__account-link {
  display: inline-flex;
  align-items: center;
  gap: var(--space-2);
  min-height: 2.75rem;
  color: var(--color-primary-strong);
  font-weight: var(--fw-semibold);
}

.nav-drawer__account-link--primary {
  color: var(--color-text);
}

.nav-drawer__account-name {
  color: var(--color-text-secondary);
  font-weight: var(--fw-regular);
}

@media (hover: hover) {
  .nav-drawer__account-link:hover {
    text-decoration: underline;
  }
}

.nav-drawer__phone {
  display: inline-flex;
  align-items: center;
  gap: var(--space-3);
  min-height: 2.75rem;
  color: var(--color-brand);
}

.nav-drawer__phone-text {
  display: flex;
  flex-direction: column;
  line-height: var(--lh-tight);
}

.nav-drawer__phone-label {
  color: var(--color-text-secondary);
  font-size: var(--fs-xs);
}

.nav-drawer__phone-number {
  font-weight: var(--fw-semibold);
}
</style>
