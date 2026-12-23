<script setup lang="ts">
/**
 * UserMenu — header'daki kullanıcı ikonu ve açılır hesap menüsü (docs/ARCHITECTURE.md §13.3).
 *
 * - Misafir: "Giriş yap" (/login?redirect=<mevcut yol>) ve "Üye ol" (/register) seçenekli mini panel.
 * - Oturum açık: "Merhaba, <ad>" + Profilim, Siparişlerim, Adreslerim, Favorilerim, Değerlendirmelerim, Çıkış yap.
 * - auth.status 'unavailable' (Firebase yapılandırılmamış) → kısa bilgi notu; 'idle'/'loading' → yükleniyor satırı.
 * - Menü düğmesi kalıbı (WAI-ARIA): aria-haspopup="menu", role="menu"/"menuitem"; ↑/↓/Home/End ile gezinme,
 *   Esc kapatır ve odağı düğmeye döndürür, Tab ile çıkınca ve dışarı tıklanınca (useClickOutside) kapanır.
 * - Yalnız istemcide çizilir (AppHeader <ClientOnly> içinde kullanır); panel dar ekranda görünür alana sığacak
 *   şekilde konumlanır.
 */
import { nextTick, useId } from 'vue'
import type { IconName } from '~/utils/icons'

interface AccountLink {
  label: string
  to: string
  icon: IconName
}

const ACCOUNT_LINKS: readonly AccountLink[] = [
  { label: 'Profilim', to: '/account', icon: 'user' },
  { label: 'Siparişlerim', to: '/account/orders', icon: 'package' },
  { label: 'Adreslerim', to: '/account/addresses', icon: 'map-pin' },
  { label: 'Favorilerim', to: '/account/favorites', icon: 'heart' },
  { label: 'Değerlendirmelerim', to: '/account/reviews', icon: 'star' },
]

/** Giriş sonrası geri dönülmeyecek yollar (guest middleware zaten reddeder) */
const AUTH_PATHS = ['/login', '/register', '/forgot-password']
/** Panelin görünür alan kenarına en az uzaklığı (px) */
const VIEWPORT_MARGIN = 16

const auth = useAuthStore()
const route = useRoute()
const { loggingOut, logout: leaveAndLogout } = useLogout()

const open = ref(false)
const root = ref<HTMLElement | null>(null)
const trigger = ref<HTMLButtonElement | null>(null)
const panel = ref<HTMLElement | null>(null)
const panelOffset = ref(0)

const panelId = useId()
const headingId = useId()

const isPending = computed(() => auth.status === 'idle' || auth.status === 'loading')
const isUnavailable = computed(() => auth.status === 'unavailable')

const firstName = computed(() => {
  const user = auth.user
  const name = user?.firstName.trim() || auth.displayName.split(/\s+/)[0] || ''
  return name
})

const triggerLabel = computed(() => {
  if (auth.isLoggedIn) return `Hesabım: ${auth.displayName}`
  if (isPending.value) return 'Hesabım'
  return 'Giriş yap veya üye ol'
})

const loginTarget = computed(() => {
  const path = route.path
  if (path === '/' || AUTH_PATHS.some((authPath) => path === authPath || path.startsWith(`${authPath}/`))) {
    return '/login'
  }
  return { path: '/login', query: { redirect: route.fullPath } }
})

const panelStyle = computed(() => ({ right: `${panelOffset.value}px` }))

function menuItems(): HTMLElement[] {
  const element = panel.value
  if (!element) return []
  return Array.from(element.querySelectorAll<HTMLElement>('[role="menuitem"]')).filter(
    (item) => !item.hasAttribute('disabled') && item.getAttribute('aria-disabled') !== 'true',
  )
}

function focusItem(position: 'first' | 'last' | number): void {
  const items = menuItems()
  if (items.length === 0) {
    panel.value?.focus()
    return
  }
  let index = 0
  if (position === 'last') index = items.length - 1
  else if (typeof position === 'number') index = (position + items.length) % items.length
  items[index]?.focus()
}

/** Paneli tetikleyicinin sağına yaslar; dar ekranda görünür alanın içinde kalacak kadar kaydırır */
function positionPanel(): void {
  const element = root.value
  if (!element) return
  const rect = element.getBoundingClientRect()
  const viewport = document.documentElement.clientWidth
  const panelWidth = Math.min(panel.value?.offsetWidth ?? 280, viewport - VIEWPORT_MARGIN * 2)
  let right = Math.min(rect.right, viewport - VIEWPORT_MARGIN)
  if (right - panelWidth < VIEWPORT_MARGIN) right = VIEWPORT_MARGIN + panelWidth
  panelOffset.value = Math.round(rect.right - right)
}

async function openMenu(focus: 'first' | 'last' = 'first'): Promise<void> {
  open.value = true
  await nextTick()
  positionPanel()
  focusItem(focus)
}

function closeMenu(restoreFocus = true): void {
  if (!open.value) return
  open.value = false
  if (restoreFocus) trigger.value?.focus()
}

function toggleMenu(): void {
  if (open.value) closeMenu()
  else void openMenu('first')
}

function onTriggerKeydown(event: KeyboardEvent): void {
  if (event.key === 'ArrowDown') {
    event.preventDefault()
    void openMenu('first')
  } else if (event.key === 'ArrowUp') {
    event.preventDefault()
    void openMenu('last')
  }
}

function onPanelKeydown(event: KeyboardEvent): void {
  const items = menuItems()
  const current = items.findIndex((item) => item === document.activeElement)
  switch (event.key) {
    case 'ArrowDown':
      event.preventDefault()
      focusItem(current + 1)
      break
    case 'ArrowUp':
      event.preventDefault()
      focusItem(current === -1 ? -1 : current - 1)
      break
    case 'Home':
      event.preventDefault()
      focusItem('first')
      break
    case 'End':
      event.preventDefault()
      focusItem('last')
      break
    default:
      break
  }
}

function onRootKeydown(event: KeyboardEvent): void {
  if (event.key === 'Escape' && open.value) {
    event.preventDefault()
    closeMenu()
  }
}

function onFocusOut(event: FocusEvent): void {
  const next = event.relatedTarget
  if (!open.value || !(next instanceof Node)) return
  if (root.value && !root.value.contains(next)) closeMenu(false)
}

function onItemSelect(): void {
  closeMenu(false)
}

/** Ortak çıkış akışı (AccountSidebar ile aynı — useLogout): onaysız → ana sayfa → auth.logout → toast */
async function logout(): Promise<void> {
  if (await leaveAndLogout()) closeMenu()
}

useClickOutside(root, () => closeMenu(false))

watch(
  () => route.fullPath,
  () => closeMenu(false),
)

watch(
  () => auth.status,
  async () => {
    if (!open.value) return
    await nextTick()
    positionPanel()
  },
)

function onResize(): void {
  if (open.value) positionPanel()
}

onMounted(() => window.addEventListener('resize', onResize, { passive: true }))
onBeforeUnmount(() => window.removeEventListener('resize', onResize))
</script>

<template>
  <div ref="root" class="user-menu" :class="{ 'user-menu--open': open }" @keydown="onRootKeydown" @focusout="onFocusOut">
    <button
      ref="trigger"
      type="button"
      class="user-menu__trigger"
      :class="{ 'user-menu__trigger--signed-in': auth.isLoggedIn }"
      :aria-label="triggerLabel"
      aria-haspopup="menu"
      :aria-expanded="open ? 'true' : 'false'"
      :aria-controls="open ? panelId : undefined"
      @click="toggleMenu"
      @keydown="onTriggerKeydown"
    >
      <!-- Boyut AppHeader'ın --app-header-icon değişkeninden (mobil/tablet 20px, masaüstü 22px) -->
      <BaseIcon name="user" size="var(--app-header-icon, 1.375rem)" />
      <span v-if="auth.isLoggedIn" class="user-menu__status" aria-hidden="true" />
    </button>

    <Transition name="user-menu">
      <div
        v-if="open"
        :id="panelId"
        ref="panel"
        class="user-menu__panel"
        :style="panelStyle"
        tabindex="-1"
        @keydown="onPanelKeydown"
      >
        <!-- Oturum açık -->
        <template v-if="auth.isLoggedIn">
          <div class="user-menu__header">
            <span class="user-menu__avatar" aria-hidden="true">{{ auth.initials || '?' }}</span>
            <div class="user-menu__identity">
              <p :id="headingId" class="user-menu__greeting">Merhaba, {{ firstName }}</p>
              <p v-if="auth.user?.email" class="user-menu__email">{{ auth.user.email }}</p>
            </div>
          </div>
          <ul class="user-menu__list" role="menu" :aria-labelledby="headingId">
            <li v-for="link in ACCOUNT_LINKS" :key="link.to" role="none">
              <NuxtLink
                :to="link.to"
                role="menuitem"
                tabindex="-1"
                class="user-menu__item"
                :class="{ 'user-menu__item--current': route.path === link.to }"
                @click="onItemSelect"
              >
                <BaseIcon :name="link.icon" :size="18" class="user-menu__item-icon" />
                <span>{{ link.label }}</span>
              </NuxtLink>
            </li>
            <li role="separator" class="user-menu__separator" />
            <li role="none">
              <button
                type="button"
                role="menuitem"
                tabindex="-1"
                class="user-menu__item user-menu__item--logout"
                :aria-disabled="loggingOut ? 'true' : undefined"
                @click="logout"
              >
                <BaseSpinner v-if="loggingOut" size="sm" label="Çıkış yapılıyor" class="user-menu__item-icon" />
                <BaseIcon v-else name="logout" :size="18" class="user-menu__item-icon" />
                <span>Çıkış yap</span>
              </button>
            </li>
          </ul>
        </template>

        <!-- Oturum durumu belirleniyor -->
        <div v-else-if="isPending" class="user-menu__pending">
          <BaseSpinner size="sm" label="Hesap bilgileri yükleniyor" />
          <span aria-hidden="true">Hesap bilgileri yükleniyor…</span>
        </div>

        <!-- Misafir -->
        <template v-else>
          <p :id="headingId" class="user-menu__title">Profilo hesabınız</p>
          <p class="user-menu__text">Siparişlerinizi takip etmek ve favorilerinizi saklamak için giriş yapın.</p>
          <p v-if="isUnavailable" class="user-menu__note" role="note">
            <BaseIcon name="info" :size="16" />
            <span>Üyelik servisi şu anda yapılandırılmamış; giriş ve kayıt geçici olarak kullanılamayabilir.</span>
          </p>
          <ul class="user-menu__actions" role="menu" :aria-labelledby="headingId">
            <li role="none">
              <NuxtLink
                :to="loginTarget"
                role="menuitem"
                tabindex="-1"
                class="user-menu__cta user-menu__cta--primary"
                @click="onItemSelect"
              >
                Giriş yap
              </NuxtLink>
            </li>
            <li role="none">
              <NuxtLink
                to="/register"
                role="menuitem"
                tabindex="-1"
                class="user-menu__cta user-menu__cta--outline"
                @click="onItemSelect"
              >
                Üye ol
              </NuxtLink>
            </li>
          </ul>
        </template>
      </div>
    </Transition>
  </div>
</template>

<style scoped>
.user-menu {
  position: relative;
  display: inline-flex;
}

/* ---- Tetikleyici (BaseIconButton ghost ile aynı görünüm) ---- */
.user-menu__trigger {
  position: relative;
  display: inline-flex;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
  width: 2.75rem;
  height: 2.75rem;
  border-radius: var(--radius-pill);
  color: inherit;
  line-height: 0;
  -webkit-tap-highlight-color: transparent;
  transition:
    background-color var(--transition-fast),
    color var(--transition-fast);
}

@media (hover: hover) {
  .user-menu__trigger:hover {
    background: var(--color-surface-alt);
    color: var(--color-brand);
  }
}

.user-menu__trigger:focus-visible {
  outline: none;
  box-shadow: var(--focus-ring);
  border-radius: var(--radius-pill);
}

.user-menu--open .user-menu__trigger {
  background: var(--color-surface-alt);
  color: var(--color-brand);
}

/* Oturum açık göstergesi */
.user-menu__status {
  position: absolute;
  top: 0.5rem;
  right: 0.5rem;
  width: 0.5rem;
  height: 0.5rem;
  border: 2px solid var(--color-surface);
  border-radius: 50%;
  background: var(--color-success);
  box-sizing: content-box;
}

/* ---- Panel ---- */
.user-menu__panel {
  position: absolute;
  top: calc(100% + var(--space-2));
  z-index: 1;
  width: 17.5rem;
  max-width: calc(100vw - 2rem);
  padding: var(--space-4);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  background: var(--color-surface);
  box-shadow: var(--shadow-lg);
  color: var(--color-text);
  text-align: left;
  outline: none;
}

.user-menu-enter-active,
.user-menu-leave-active {
  transition:
    opacity var(--transition-fast),
    transform var(--transition-fast);
}

.user-menu-enter-from,
.user-menu-leave-to {
  opacity: 0;
  transform: translateY(-0.375rem);
}

/* ---- Oturum açık ---- */
.user-menu__header {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  padding-bottom: var(--space-3);
  margin-bottom: var(--space-2);
  border-bottom: 1px solid var(--color-border);
}

.user-menu__avatar {
  display: inline-flex;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
  width: 2.5rem;
  height: 2.5rem;
  border-radius: 50%;
  background: var(--color-brand);
  color: var(--color-text-inverse);
  font-size: var(--fs-sm);
  font-weight: var(--fw-bold);
  letter-spacing: 0.02em;
}

.user-menu__identity {
  min-width: 0;
}

.user-menu__greeting {
  font-size: var(--fs-md);
  font-weight: var(--fw-semibold);
  line-height: var(--lh-tight);
  overflow-wrap: anywhere;
}

.user-menu__email {
  margin-top: 0.125rem;
  overflow: hidden;
  color: var(--color-text-secondary);
  font-size: var(--fs-xs);
  white-space: nowrap;
  text-overflow: ellipsis;
}

.user-menu__list {
  display: flex;
  flex-direction: column;
}

.user-menu__item {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  width: 100%;
  min-height: 2.75rem;
  padding: var(--space-2) var(--space-2);
  border-radius: var(--radius-sm);
  color: var(--color-text);
  font-size: var(--fs-md);
  text-align: left;
  transition:
    background-color var(--transition-fast),
    color var(--transition-fast);
}

.user-menu__item-icon {
  flex-shrink: 0;
  color: var(--color-text-secondary);
}

.user-menu__item:hover,
.user-menu__item:focus-visible {
  background: var(--color-surface-alt);
  color: var(--color-brand);
}

.user-menu__item:hover .user-menu__item-icon,
.user-menu__item:focus-visible .user-menu__item-icon {
  color: var(--color-brand);
}

.user-menu__item--current {
  color: var(--color-brand);
  font-weight: var(--fw-semibold);
}

.user-menu__item--logout {
  color: var(--color-primary-strong);
}

.user-menu__item[aria-disabled='true'] {
  cursor: progress;
  opacity: 0.6;
}

.user-menu__separator {
  height: 1px;
  margin: var(--space-2) 0;
  background: var(--color-border);
}

/* ---- Yükleniyor ---- */
.user-menu__pending {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  min-height: 2.75rem;
  color: var(--color-text-secondary);
  font-size: var(--fs-sm);
}

/* ---- Misafir ---- */
.user-menu__title {
  font-size: var(--fs-lg);
  font-weight: var(--fw-semibold);
  line-height: var(--lh-tight);
}

.user-menu__text {
  margin-top: var(--space-2);
  color: var(--color-text-secondary);
  font-size: var(--fs-sm);
}

.user-menu__note {
  display: flex;
  gap: var(--space-2);
  margin-top: var(--space-3);
  padding: var(--space-2) var(--space-3);
  border-radius: var(--radius-sm);
  background: var(--color-primary-soft);
  color: var(--color-text);
  font-size: var(--fs-xs);
}

.user-menu__note > :first-child {
  flex-shrink: 0;
  margin-top: 0.125rem;
  color: var(--color-primary-strong);
}

.user-menu__actions {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
  margin-top: var(--space-4);
}

.user-menu__cta {
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 2.75rem;
  padding: var(--space-2) var(--space-4);
  border: 1px solid transparent;
  border-radius: var(--radius-sm);
  font-weight: var(--fw-semibold);
  transition:
    background-color var(--transition-fast),
    border-color var(--transition-fast),
    color var(--transition-fast);
}

.user-menu__cta--primary {
  border-color: var(--color-primary-fill);
  background: var(--color-primary-fill);
  color: var(--color-text-inverse);
}

.user-menu__cta--primary:hover,
.user-menu__cta--primary:focus-visible {
  border-color: var(--color-primary-dark);
  background: var(--color-primary-dark);
}

.user-menu__cta--outline {
  border-color: var(--color-primary-strong);
  color: var(--color-primary-strong);
}

.user-menu__cta--outline:hover,
.user-menu__cta--outline:focus-visible {
  border-color: var(--color-primary-dark);
  background: var(--color-primary-soft);
  color: var(--color-primary-dark);
}
</style>
