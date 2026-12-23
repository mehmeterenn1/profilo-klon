<script setup lang="ts">
/**
 * AppHeader — Profilo üst bilgi alanı (docs/ARCHITECTURE.md §6.1, §13.3).
 *
 * Yerleşim (yalnız CSS ile; hidrasyon farkı yok):
 * - Masaüstü (≥1200px): 2 satır — logo + "Profilo Dayanıklı Ev Aletleri"; hamburger + yatay menü + ikonlar.
 * - Tablet (720–1199px): tek satır — logo, slogan, ikonlar + sağda hamburger (menü çekmecede).
 * - Mobil (<720px): referanstaki gibi 2 satır — logo + slogan; sağa yaslı ikonlar (kullanıcı, arama, sepet, menü).
 * - 120px kaydırınca (useStickyHeader) 56px'lik sabit kompakt tek satır (+ gölge). Dış sarmalayıcının yüksekliği
 *   sabit kaldığı için belge akışı kaymaz (eşik çevresinde titreşim olmaz).
 *
 * Menü öğeleri catalog.navigation'dan gelir: alt öğesi olan öğe NavDrawer'ı o bölümle açar (ui.openNav(label)),
 * olmayan doğrudan bağlantıdır. Kullanıcı menüsü ve sepet sayacı yalnız istemcide çizilir (<ClientOnly>).
 */
import type { NavItem } from '~/types'

/** Katalog API'sine ulaşılamazsa gösterilecek asgari menü */
const FALLBACK_NAV: NavItem[] = [
  { label: 'Ürünler', to: '/products' },
  { label: 'Kampanyalar', to: '/campaigns' },
  { label: 'Müşteri Hizmetleri', to: '/customer-service' },
  { label: 'Profilo Dünyası', to: '/about' },
]

const tagline = SITE_TAGLINE

const catalog = useCatalogStore()
const cart = useCartStore()
const ui = useUiStore()
const route = useRoute()
const hydrated = useHydrated()
const { isCompact } = useStickyHeader(120)

const navItems = computed<NavItem[]>(() => (catalog.navigation.length > 0 ? catalog.navigation : FALLBACK_NAV))

function normalizePath(value: string): string {
  const path = value.split(/[?#]/)[0] ?? ''
  return path.length > 1 ? path.replace(/\/+$/, '') : path
}

/** Öğenin (ve alt ağacının) mevcut yola en uzun eşleşen bağlantısının uzunluğu */
function matchScore(item: NavItem, path: string): number {
  let best = 0
  if (item.to) {
    const target = normalizePath(item.to)
    if (target.length > 1 && (path === target || path.startsWith(`${target}/`))) best = target.length
  }
  for (const child of item.children ?? []) best = Math.max(best, matchScore(child, path))
  return best
}

/** Aktif rota vurgusu: alt ağacında mevcut yola en iyi eşleşen ana menü öğesi */
const activeLabel = computed<string | null>(() => {
  const path = normalizePath(route.path)
  let winner: string | null = null
  let bestScore = 0
  for (const item of navItems.value) {
    let score = matchScore(item, path)
    if (score > 0 && item.to && normalizePath(item.to) === path) score += 0.5
    if (score > bestScore) {
      bestScore = score
      winner = item.label
    }
  }
  return winner
})

function hasChildren(item: NavItem): boolean {
  return (item.children?.length ?? 0) > 0
}

function isSectionOpen(item: NavItem): boolean {
  return ui.drawers.nav && ui.navSection === item.label
}

/** Sepet sayısı hidrasyondan sonra okunur (SSR çıktısıyla aynı ilk çizim) */
const cartCount = computed(() => (hydrated.value ? cart.itemCount : 0))
const cartLabel = computed(() => (cartCount.value > 0 ? `Sepetim, ${cartCount.value} ürün` : 'Sepetim'))

function openMenu(): void {
  ui.openNav()
}

function openSection(item: NavItem): void {
  ui.openNav(item.label)
}

function openSearch(): void {
  ui.openDrawer('search')
}

function openCart(): void {
  ui.openDrawer('miniCart')
}
</script>

<template>
  <div class="app-header-shell">
    <header class="app-header" :class="{ 'app-header--compact': isCompact }">
      <div class="app-header__inner">
        <BaseLogo class="app-header__logo" size="lg" />
        <p class="app-header__tagline">{{ tagline }}</p>

        <BaseIconButton
          icon="menu-start"
          label="Menüyü aç"
          class="app-header__toggle app-header__toggle--start"
          aria-haspopup="dialog"
          :aria-expanded="ui.drawers.nav ? 'true' : 'false'"
          @click="openMenu"
        />

        <nav class="app-header__nav" aria-label="Ana menü">
          <ul class="app-header__menu">
            <li v-for="item in navItems" :key="item.label" class="app-header__menu-item">
              <button
                v-if="hasChildren(item)"
                type="button"
                class="app-header__menu-link"
                :class="{
                  'app-header__menu-link--active': activeLabel === item.label,
                  'app-header__menu-link--open': isSectionOpen(item),
                }"
                aria-haspopup="dialog"
                :aria-expanded="isSectionOpen(item) ? 'true' : 'false'"
                @click="openSection(item)"
              >
                {{ item.label }}
              </button>
              <NuxtLink
                v-else
                :to="item.to ?? '/'"
                class="app-header__menu-link"
                :class="{ 'app-header__menu-link--active': activeLabel === item.label }"
              >
                {{ item.label }}
              </NuxtLink>
            </li>
          </ul>
        </nav>

        <div class="app-header__actions">
          <ClientOnly>
            <UserMenu class="app-header__action" />
            <template #fallback>
              <BaseIconButton icon="user" label="Hesabım" to="/account" class="app-header__action" />
            </template>
          </ClientOnly>

          <BaseIconButton
            icon="search"
            label="Ara"
            class="app-header__action"
            aria-haspopup="dialog"
            :aria-expanded="ui.drawers.search ? 'true' : 'false'"
            @click="openSearch"
          />

          <button
            type="button"
            class="app-header__action app-header__cart"
            :aria-label="cartLabel"
            aria-haspopup="dialog"
            :aria-expanded="ui.drawers.miniCart ? 'true' : 'false'"
            @click="openCart"
          >
            <BaseIcon name="cart" size="var(--app-header-icon)" />
            <ClientOnly>
              <BaseCounterBadge :count="cart.itemCount" class="app-header__cart-badge" />
            </ClientOnly>
          </button>

          <BaseIconButton
            icon="menu-end"
            label="Menüyü aç"
            class="app-header__action app-header__toggle app-header__toggle--end"
            aria-haspopup="dialog"
            :aria-expanded="ui.drawers.nav ? 'true' : 'false'"
            @click="openMenu"
          />
        </div>
      </div>
    </header>
  </div>
</template>

<style scoped>
/* ---- Sabit yükseklikli sarmalayıcı: kompakt moda geçişte belge akışı değişmez ---- */
.app-header-shell {
  /* Yükseklik main.css --header-height token'ından gelir: mobil 6.5rem · tablet 4.5rem · masaüstü 10.5rem (referans ölçüsü) */
  --app-header-height: var(--header-height);
  --app-header-compact: var(--header-height-compact);

  position: relative;
  z-index: var(--z-header);
  height: var(--app-header-height);
}

.app-header {
  /* İkon boyutu (Profilo ölçüsü): mobil/tablet 20px, masaüstü 22px — dokunma alanları her durumda 44px.
     UserMenu tetikleyicisi de bu değişkeni kullanır. */
  --app-header-icon: 1.25rem;

  position: relative;
  height: 100%;
  background: var(--color-surface);
  border-bottom: 1px solid var(--color-border-blue);
}

/* Kompakt (sticky) mod: görünür alanın üstüne sabitlenir, yukarıdan kayarak gelir */
.app-header--compact {
  position: fixed;
  top: 0;
  right: 0;
  left: 0;
  height: var(--app-header-compact);
  padding-right: var(--scroll-lock-gap, 0px);
  border-bottom-color: var(--color-border);
  box-shadow: var(--shadow-md);
  animation: app-header-slide-in 220ms cubic-bezier(0.22, 1, 0.36, 1);
}

@keyframes app-header-slide-in {
  from {
    transform: translateY(-100%);
  }

  to {
    transform: none;
  }
}

.app-header__inner {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  grid-template-rows: 3.5rem minmax(0, 1fr);
  grid-template-areas:
    'logo tagline'
    'actions actions';
  align-items: center;
  column-gap: var(--space-4);
  height: 100%;
  max-width: calc(var(--container-max) + 2 * var(--gutter));
  margin-inline: auto;
  /* Referans (390px): ikon satırının merkezi ~73px, alt kenarlık 103px */
  padding: 0 var(--gutter) var(--space-3);
}

/* ---- Logo + slogan ---- */
.app-header .app-header__logo {
  --logo-width: 8.75rem;

  grid-area: logo;
  justify-self: start;
}

.app-header__tagline {
  grid-area: tagline;
  justify-self: end;
  min-width: 0;
  overflow: hidden;
  color: var(--color-text);
  font-size: var(--fs-sm);
  line-height: var(--lh-tight);
  white-space: nowrap;
  text-overflow: ellipsis;
}

/* ---- Hamburger: masaüstünde solda (menünün önünde), daha darda ikonların sonunda ---- */
.app-header .app-header__toggle--start {
  display: none;
  grid-area: toggle;
}

/* Profilo hamburgeri: masaüstünde 24px'lik sola yaslı (menu-start), mobil/tablette 20px'lik sağa yaslı (menu-end)
   kademeli çizgiler, ince (1.5) çizgi */
.app-header .app-header__toggle :deep(.base-icon-button__icon) {
  stroke-width: 1.5;
}

/* ---- Yatay menü (yalnız masaüstü) ---- */
.app-header__nav {
  display: none;
  grid-area: nav;
  min-width: 0;
}

.app-header__menu {
  display: flex;
  align-items: center;
  gap: var(--space-8);
}

.app-header__menu-item {
  display: flex;
}

.app-header__menu-link {
  position: relative;
  display: inline-flex;
  align-items: center;
  min-height: 2.75rem;
  padding: 0;
  color: var(--color-text-secondary);
  font-size: var(--fs-md);
  font-weight: var(--fw-semibold);
  line-height: var(--lh-tight);
  white-space: nowrap;
  transition: color var(--transition-fast);
}

/* Turuncu alt çizgi (hover, aktif rota, açık bölüm) */
.app-header__menu-link::after {
  content: '';
  position: absolute;
  right: 0;
  bottom: 0.375rem;
  left: 0;
  height: 2px;
  border-radius: 1px;
  background: var(--color-primary);
  transform: scaleX(0);
  transform-origin: left center;
  transition: transform var(--transition-fast);
}

.app-header__menu-link--active,
.app-header__menu-link--open {
  color: var(--color-text);
}

.app-header__menu-link--active::after,
.app-header__menu-link--open::after {
  transform: scaleX(1);
}

@media (hover: hover) {
  .app-header__menu-link:hover {
    color: var(--color-text);
  }

  .app-header__menu-link:hover::after {
    transform: scaleX(1);
  }
}

.app-header__menu-link:focus-visible::after {
  transform: scaleX(1);
}

/* ---- Sağdaki ikonlar ---- */
.app-header__actions {
  display: flex;
  grid-area: actions;
  align-items: center;
  justify-self: end;
  gap: var(--space-1);
  margin-right: calc(var(--space-3) * -1);
  color: var(--color-text);
}

.app-header .app-header__action {
  --ib-icon: var(--app-header-icon);
}

.app-header .app-header__toggle--start {
  --ib-icon: 1.5rem;
}

.app-header .app-header__toggle--end {
  --ib-icon: 1.25rem;
}

.app-header__cart {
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
  .app-header__cart:hover {
    background: var(--color-surface-alt);
    color: var(--color-brand);
  }
}

.app-header__cart:focus-visible {
  outline: none;
  box-shadow: var(--focus-ring);
  border-radius: var(--radius-pill);
}

.app-header .app-header__cart-badge {
  position: absolute;
  top: 0.25rem;
  right: 0.125rem;
}

/* ---- Kompakt mod (mobil/tablet): tek satır — logo + ikonlar ---- */
.app-header--compact .app-header__inner {
  grid-template-rows: minmax(0, 1fr);
  grid-template-areas: 'logo actions';
  padding-bottom: 0;
}

.app-header--compact .app-header__tagline {
  display: none;
}

.app-header.app-header--compact .app-header__logo {
  --logo-width: 7.5rem;
}

/* ==========================================================================
   Tablet (≥720px): tek satır — logo, slogan, ikonlar + hamburger
   ========================================================================== */
@media (min-width: 720px) {
  .app-header__inner {
    grid-template-columns: auto minmax(0, 1fr) auto;
    grid-template-rows: minmax(0, 1fr);
    grid-template-areas: 'logo tagline actions';
    column-gap: var(--space-6);
    padding-bottom: 0;
  }

  .app-header .app-header__logo {
    --logo-width: 10rem;
  }

  .app-header__tagline {
    color: var(--color-text-secondary);
  }

  .app-header__actions {
    gap: var(--space-2);
  }

  .app-header--compact .app-header__inner {
    grid-template-columns: auto minmax(0, 1fr) auto;
    grid-template-areas: 'logo . actions';
  }
}

/* ==========================================================================
   Masaüstü (≥1200px): 2 satır — logo + slogan / hamburger + menü + ikonlar
   ========================================================================== */
@media (min-width: 1200px) {
  /* Referans ölçüleri (1440px): logo merkezi ~57px, menü/ikon satırı merkezi ~122px, alt kenarlık 167px */
  .app-header__inner {
    grid-template-columns: auto minmax(0, 1fr) auto;
    grid-template-rows: 2.25rem minmax(0, 1fr);
    grid-template-areas:
      'logo logo tagline'
      'toggle nav actions';
    column-gap: 0.625rem;
    padding: var(--space-10) var(--space-12) 0;
  }

  .app-header {
    --app-header-icon: 1.375rem;
  }

  .app-header .app-header__logo {
    --logo-width: 11.25rem;
  }

  .app-header__tagline {
    color: var(--color-text);
    font-size: var(--fs-md);
  }

  .app-header .app-header__toggle--start {
    display: inline-flex;
    margin-left: calc(var(--space-3) * -1);
  }

  .app-header .app-header__toggle--end {
    display: none;
  }

  .app-header__nav {
    display: block;
    padding-bottom: 0.125rem;
  }

  .app-header__actions {
    gap: var(--space-5);
    margin-right: calc(var(--space-3) * -1);
  }

  /* Kompakt masaüstü: hamburger, logo, menü, ikonlar tek satırda */
  .app-header--compact .app-header__inner {
    grid-template-columns: auto auto minmax(0, 1fr) auto;
    grid-template-rows: minmax(0, 1fr);
    grid-template-areas: 'toggle logo nav actions';
    column-gap: var(--space-5);
    padding-top: 0;
  }

  .app-header--compact .app-header__nav {
    padding-bottom: 0;
  }

  .app-header--compact .app-header__menu {
    gap: var(--space-6);
  }

  .app-header--compact .app-header__menu-link {
    font-size: var(--fs-sm);
  }

  .app-header--compact .app-header__menu-link::after {
    bottom: 0.25rem;
  }

  .app-header--compact .app-header__actions {
    gap: var(--space-2);
  }
}
</style>
