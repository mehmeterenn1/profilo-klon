<script setup lang="ts">
/**
 * UserMenu — header'daki kullanıcı ikonu ve "Benim Profilom" penceresi (docs/ARCHITECTURE.md §13.3).
 *
 * - Profilo gibi ≥1200'de tetikleyicinin 16px altında, sağ kenarına hizalı açılır pencere (266px, 4px köşe, katmanlı
 *   gölge, karartma yok); <1200'de sağdan açılan çekmece (Profilo: mobil 21.5rem, tablet 26rem; %20 karartma + 2px
 *   bulanıklık, başlıkta turuncu ×). İkisi de `role="dialog"`; çekmecede odak tuzağı ve sayfa kaydırma kilidi vardır.
 * - Misafir: "Benim Profilom" başlığı, "Ürününüzü kaydedin" satırı (/account/products) ve turuncu
 *   "Oturum aç/Hesap oluştur" düğmesi (/login?redirect=<mevcut yol>; kayıt bağlantısı giriş sayfasındadır).
 * - Oturum açık: "Merhaba, <ad>" + Profilim, Siparişlerim, Ürünlerim, Adreslerim, Favorilerim, Değerlendirmelerim,
 *   Çıkış yap.
 * - auth.status 'unavailable' (Firebase yapılandırılmamış) → kısa bilgi notu; 'idle'/'loading' → yükleniyor satırı.
 * - Açılınca odak ilk satıra gider; ↑/↓ satırlar arasında gezdirir. Esc kapatır ve odağı düğmeye döndürür; açılır
 *   pencere dışarı tıklanınca / odak dışarı çıkınca, çekmece karartmaya tıklanınca kapanır.
 * - Yalnız istemcide çizilir (AppHeader <ClientOnly> içinde kullanır); açılır pencere dar ekranda görünür alana
 *   sığacak şekilde kaydırılır.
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
  { label: 'Ürünlerim', to: '/account/products', icon: 'shield' },
  { label: 'Adreslerim', to: '/account/addresses', icon: 'map-pin' },
  { label: 'Favorilerim', to: '/account/favorites', icon: 'heart' },
  { label: 'Değerlendirmelerim', to: '/account/reviews', icon: 'star' },
]

/** Misafir önce girişe yönlenir, giriş yapınca bu sayfaya döner (auth middleware) */
const PRODUCT_REGISTRATION_PATH = '/account/products'
/** Giriş sonrası geri dönülmeyecek yollar (guest middleware zaten reddeder) */
const AUTH_PATHS = ['/login', '/register', '/forgot-password']
/** Açılır pencerenin görünür alan kenarına en az uzaklığı (px) */
const VIEWPORT_MARGIN = 16

const auth = useAuthStore()
const route = useRoute()
const { loggingOut, logout: leaveAndLogout } = useLogout()
const { isDesktop } = useBreakpoint()

const open = ref(false)
const root = ref<HTMLElement | null>(null)
const trigger = ref<HTMLButtonElement | null>(null)
const panel = ref<HTMLElement | null>(null)
const panelOffset = ref(0)

const panelId = useId()
const headingId = useId()

/** <1200: sağdan açılan çekmece; ≥1200: tetikleyicinin altında açılır pencere */
const asDrawer = computed(() => !isDesktop.value)
const drawerOpen = computed(() => open.value && asDrawer.value)

useFocusTrap(panel, drawerOpen)
useScrollLock(drawerOpen)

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
  return 'BenimProfilom'
})

const loginHref = computed(() => {
  const path = route.path
  if (path === '/' || AUTH_PATHS.some((authPath) => path === authPath || path.startsWith(`${authPath}/`))) {
    return '/login'
  }
  return `/login?redirect=${encodeURIComponent(route.fullPath)}`
})

const panelStyle = computed(() => ({ right: `${panelOffset.value}px` }))

/** Paneldeki gezilebilir satırlar (bağlantı ve düğmeler) */
function focusables(): HTMLElement[] {
  const element = panel.value?.querySelector<HTMLElement>('.user-menu__body')
  if (!element) return []
  return Array.from(element.querySelectorAll<HTMLElement>('a[href], button:not([disabled])')).filter(
    (item) => item.getAttribute('aria-disabled') !== 'true',
  )
}

function focusItem(position: 'first' | 'last' | number): void {
  const items = focusables()
  if (items.length === 0) {
    panel.value?.focus()
    return
  }
  let index = 0
  if (position === 'last') index = items.length - 1
  else if (typeof position === 'number') index = (position + items.length) % items.length
  items[index]?.focus()
}

/** Açılır pencereyi tetikleyicinin sağına yaslar; dar pencerede görünür alanın içinde kalacak kadar kaydırır */
function positionPanel(): void {
  const element = root.value
  if (!element || asDrawer.value) return
  const rect = element.getBoundingClientRect()
  const viewport = document.documentElement.clientWidth
  const panelWidth = Math.min(panel.value?.offsetWidth ?? 266, viewport - VIEWPORT_MARGIN * 2)
  let right = Math.min(rect.right, viewport - VIEWPORT_MARGIN)
  if (right - panelWidth < VIEWPORT_MARGIN) right = VIEWPORT_MARGIN + panelWidth
  panelOffset.value = Math.round(rect.right - right)
}

async function openMenu(focus: 'first' | 'last' = 'first'): Promise<void> {
  open.value = true
  await nextTick()
  if (asDrawer.value) return // çekmecede odağı useFocusTrap verir ([data-autofocus] satırı)
  positionPanel()
  focusItem(focus)
}

function closeMenu(restoreFocus = true): void {
  if (!open.value) return
  const wasDrawer = asDrawer.value
  open.value = false
  // Çekmecede odak tuzağı kapanınca odağı kendisi tetikleyiciye döndürür
  if (restoreFocus && !wasDrawer) trigger.value?.focus()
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
  const items = focusables()
  const current = items.findIndex((item) => item === document.activeElement)
  switch (event.key) {
    case 'Escape':
      event.preventDefault()
      event.stopPropagation()
      closeMenu()
      break
    case 'ArrowDown':
      event.preventDefault()
      focusItem(current + 1)
      break
    case 'ArrowUp':
      event.preventDefault()
      focusItem(current === -1 ? -1 : current - 1)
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
  if (!open.value || asDrawer.value || !(next instanceof Node)) return
  if (root.value && !root.value.contains(next)) closeMenu(false)
}

function onItemSelect(): void {
  closeMenu(false)
}

/** Ortak çıkış akışı (AccountSidebar ile aynı — useLogout): onaysız → ana sayfa → auth.logout → toast */
async function logout(): Promise<void> {
  if (await leaveAndLogout()) closeMenu()
}

// Açılır pencere dışına basılınca kapanır (çekmecede karartma kapatır; çekmece #teleports'tadır)
useClickOutside(root, () => {
  if (!asDrawer.value) closeMenu(false)
})

watch(
  () => route.fullPath,
  () => closeMenu(false),
)

// Kırılım değişirse (pencere boyutu) açık görünüm kapanır
watch(asDrawer, () => closeMenu(false))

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
      aria-haspopup="dialog"
      :aria-expanded="open ? 'true' : 'false'"
      :aria-controls="open ? panelId : undefined"
      @click="toggleMenu"
      @keydown="onTriggerKeydown"
    >
      <!-- Boyut AppHeader'ın --app-header-action / --app-header-icon değişkenlerinden (mobil 32/16px, ≥720 48/20px) -->
      <BaseIcon name="user" size="var(--app-header-icon, 1.25rem)" />
      <span v-if="auth.isLoggedIn" class="user-menu__status" aria-hidden="true" />
    </button>

    <Teleport to="#teleports" :disabled="!asDrawer">
      <Transition name="fade">
        <div v-if="drawerOpen" class="user-menu__overlay" aria-hidden="true" @click="closeMenu()" />
      </Transition>

      <Transition :name="asDrawer ? 'slide-right' : 'user-menu'">
        <div
          v-if="open"
          :id="panelId"
          ref="panel"
          class="user-menu__panel"
          :class="{ 'user-menu__panel--drawer': asDrawer }"
          role="dialog"
          :aria-modal="asDrawer ? 'true' : undefined"
          aria-label="BenimProfilom"
          :style="asDrawer ? undefined : panelStyle"
          tabindex="-1"
          @keydown="onPanelKeydown"
        >
          <div v-if="asDrawer" class="user-menu__drawer-head">
            <BaseIconButton
              icon="close"
              label="Menüyü kapat"
              size="lg"
              variant="action"
              class="user-menu__close"
              @click="closeMenu()"
            />
          </div>

          <div class="user-menu__body">
            <!-- Oturum açık -->
            <template v-if="auth.isLoggedIn">
              <div class="user-menu__header">
                <span class="user-menu__avatar" aria-hidden="true">{{ auth.initials || '?' }}</span>
                <div class="user-menu__identity">
                  <p :id="headingId" class="user-menu__greeting">Merhaba, {{ firstName }}</p>
                  <p v-if="auth.user?.email" class="user-menu__email">{{ auth.user.email }}</p>
                </div>
              </div>
              <ul class="user-menu__list" :aria-labelledby="headingId">
                <li v-for="(link, index) in ACCOUNT_LINKS" :key="link.to">
                  <NuxtLink
                    :to="link.to"
                    class="user-menu__row"
                    :class="{ 'user-menu__row--current': route.path === link.to }"
                    :data-autofocus="index === 0 ? '' : undefined"
                    @click="onItemSelect"
                  >
                    <BaseIcon :name="link.icon" :size="16" class="user-menu__row-icon" />
                    <span>{{ link.label }}</span>
                  </NuxtLink>
                </li>
                <li>
                  <button
                    type="button"
                    class="user-menu__row user-menu__row--logout"
                    :aria-disabled="loggingOut ? 'true' : undefined"
                    @click="logout"
                  >
                    <BaseSpinner v-if="loggingOut" size="sm" label="Çıkış yapılıyor" class="user-menu__row-icon" />
                    <BaseIcon v-else name="logout" :size="16" class="user-menu__row-icon" />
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

            <!-- Misafir (Profilo) -->
            <template v-else>
              <p :id="headingId" class="user-menu__title">Benim Profilom</p>
              <NuxtLink :to="PRODUCT_REGISTRATION_PATH" class="user-menu__row" data-autofocus @click="onItemSelect">
                Ürününüzü kaydedin
              </NuxtLink>
              <p v-if="isUnavailable" class="user-menu__note" role="note">
                <BaseIcon name="info" :size="16" />
                <span>Üyelik servisi şu anda yapılandırılmamış; giriş ve kayıt geçici olarak kullanılamayabilir.</span>
              </p>
              <div class="user-menu__cta">
                <BaseButton :to="loginHref" block @click="onItemSelect">Oturum aç/Hesap oluştur</BaseButton>
              </div>
            </template>
          </div>
        </div>
      </Transition>
    </Teleport>
  </div>
</template>

<style scoped>
.user-menu {
  position: relative;
  display: inline-flex;
}

/* ---- Tetikleyici: BaseIconButton `variant="action"` görünümü (4px köşe, hover #fef4e1, basılı #f9e3bf) ---- */
.user-menu__trigger {
  position: relative;
  display: inline-flex;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
  width: var(--app-header-action, 2.75rem);
  height: var(--app-header-action, 2.75rem);
  border: 1px solid transparent;
  border-radius: var(--radius-sm);
  color: var(--color-text);
  line-height: 0;
  -webkit-tap-highlight-color: transparent;
  transition:
    background-color var(--transition-profilo),
    transform var(--transition-profilo),
    box-shadow var(--transition-fast);
}

/* Görsel 32px iken dokunma alanı 44px */
.user-menu__trigger::after {
  content: '';
  position: absolute;
  inset: min(0px, calc((var(--app-header-action, 2.75rem) - 2.75rem) / 2));
}

@media (hover: hover) {
  .user-menu__trigger:hover {
    background: var(--color-primary-soft);
  }
}

.user-menu__trigger:active {
  background: var(--color-primary-soft-2);
  transform: scale(0.98);
}

.user-menu__trigger:focus-visible {
  outline: none;
  box-shadow: var(--focus-ring);
}

.user-menu--open .user-menu__trigger {
  background: var(--color-primary-soft);
}

/* Oturum açık göstergesi */
.user-menu__status {
  position: absolute;
  top: 0.125rem;
  right: 0.125rem;
  width: 0.5rem;
  height: 0.5rem;
  border: 2px solid var(--color-surface);
  border-radius: 50%;
  background: var(--color-success);
  box-sizing: content-box;
}

/* ---- Açılır pencere (≥1200, Profilo: 266px, 24/16/32px iç boşluk, öğeler arası 24px) ---- */
.user-menu__panel {
  position: absolute;
  top: calc(100% + var(--space-4));
  z-index: 1;
  width: 16.625rem;
  max-width: calc(100vw - 2rem);
  padding: var(--space-6) var(--space-4) var(--space-8);
  border-radius: var(--radius-sm);
  background: var(--color-surface);
  box-shadow: var(--shadow-float-hover);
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

/* ---- Çekmece (<1200): sağdan, --drawer-width-nav genişliğinde; başlıkta 48px turuncu × ---- */
.user-menu__overlay {
  position: fixed;
  inset: 0;
  z-index: var(--z-overlay);
  background: var(--color-overlay-soft);
  backdrop-filter: blur(2px);
}

.user-menu__panel--drawer {
  position: fixed;
  top: 0;
  right: 0;
  bottom: 0;
  z-index: var(--z-drawer);
  display: flex;
  flex-direction: column;
  width: min(100%, var(--drawer-width-nav));
  max-width: none;
  padding: 0;
  border-radius: 0;
  box-shadow: none;
  overflow-y: auto;
  overscroll-behavior: contain;
}

.user-menu__drawer-head {
  display: flex;
  flex-shrink: 0;
  align-items: flex-start;
  justify-content: flex-end;
  min-height: 4.5rem;
  padding: var(--space-6) var(--space-3) 0 var(--space-4);
}

.user-menu__drawer-head .user-menu__close {
  --ib-icon: 1.25rem;

  color: var(--color-primary);
}

.user-menu__panel--drawer .user-menu__body {
  padding: var(--space-6) var(--space-4) max(var(--space-6), env(safe-area-inset-bottom));
}

/* ---- İçerik ---- */
.user-menu__body {
  display: flex;
  flex-direction: column;
  gap: var(--space-6);
}

.user-menu__title {
  padding-inline: var(--space-4);
  font-size: var(--fs-lg);
  font-weight: var(--fw-semibold);
  line-height: 1.75rem;
}

/* Profilo satırı: 44px, 12px/16px iç boşluk, 14px/20px 600; hover/odak/basılı #eff3f9 */
.user-menu__row {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  width: 100%;
  min-height: 2.75rem;
  padding: var(--space-3) var(--space-4);
  border-radius: var(--radius-sm);
  color: var(--color-text);
  font-size: var(--fs-sm);
  font-weight: var(--fw-semibold);
  line-height: 1.25rem;
  text-align: left;
  transition: background-color var(--transition-profilo);
}

.user-menu__row:focus-visible,
.user-menu__row:active {
  background: var(--color-surface-alt);
}

@media (hover: hover) {
  .user-menu__row:hover {
    background: var(--color-surface-alt);
  }
}

.user-menu__row-icon {
  flex-shrink: 0;
}

.user-menu__row--current {
  color: var(--color-brand);
}

.user-menu__row--logout {
  color: var(--color-primary-strong);
}

.user-menu__row[aria-disabled='true'] {
  cursor: progress;
  opacity: 0.6;
}

.user-menu__cta {
  padding-inline: var(--space-4);
}

/* Profilo M düğmesi (48px) tek satır: BaseButton boyutlarından hiçbiri uymuyor — md'nin 1.5rem yatay boşluğuyla etiket
   (klon yazı tipinde ≈152px) 266px menüde iki satıra kayıyor (58px), sm ise 32px. Bu yüzden md + yatay boşluk 1rem. */
.user-menu__cta :deep(.base-button) {
  --btn-padding-x: var(--space-4);
}

/* ---- Oturum açık ---- */
.user-menu__header {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  padding-inline: var(--space-4);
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
  font-size: var(--fs-lg);
  font-weight: var(--fw-semibold);
  line-height: 1.75rem;
  overflow-wrap: anywhere;
}

.user-menu__email {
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

/* ---- Yükleniyor ---- */
.user-menu__pending {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  min-height: 2.75rem;
  padding-inline: var(--space-4);
  color: var(--color-text-secondary);
  font-size: var(--fs-sm);
}

/* ---- Yapılandırma notu ---- */
.user-menu__note {
  display: flex;
  gap: var(--space-2);
  margin-inline: var(--space-4);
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

@media (min-width: 720px) {
  .user-menu__trigger {
    border-width: 0.09375rem;
  }

  .user-menu__status {
    top: 0.375rem;
    right: 0.375rem;
  }
}
</style>
