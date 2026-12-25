<script setup lang="ts">
/**
 * AppHeader — Profilo üst bilgi alanı (docs/ARCHITECTURE.md §6.1, §13.3).
 *
 * Yerleşim (yalnız CSS ile; hidrasyon farkı yok) — Profilo gibi her genişlikte 2 satır, akışkan genişlik:
 * - 1. satır: logo + "Profilo Dayanıklı Ev Aletleri" (sağa yaslı).
 * - 2. satır: ≥720 solda hamburger + yatay menü (720–1199 yalnız ilk 2 öğe), sağda kullanıcı · arama · sepet;
 *   <720 yalnız sağa yaslı ikonlar ve en sonda hamburger.
 * - Yükseklik / iç boşluk (Profilo): mobil 104px (16px üst-alt, satırlar 36 + 8 + 32), ≥720 148px (32/16px, 44 + 12 + 48),
 *   ≥1200 168px (40/24px, 44 + 16 + 48); satırlar dikeyde ortalanır. İkon düğmeleri mobil 32px (16px ikon, dokunma
 *   alanı 44px), ≥720 48px (20px ikon); 4px köşe, hover #fef4e1, basılı #f9e3bf (BaseIconButton `variant="action"`).
 * - 200px kaydırınca kompakt tek satıra (mobil 64px: logo + ikonlar; ≥720 96px: hamburger · logo · ayraç · menü ·
 *   ikonlar) küçülür ve sayfa en üste dönene dek kompakt kalır (histerezis) → küçülmenin belge akışını kısaltması
 *   eşik çevresinde titreşim yaratmaz (tarayıcının kaydırma sabitlemesi konumu korur). Sayfa ortasında açılınca
 *   (çapalı bağlantı, yenileme) montajdaki küçülmede sabitleme birkaç kare kapatılır: konum tam boy header'a göre
 *   ayarlanmıştır, içerik küçülme kadar yukarı kayar (utils/scroll-anchoring.ts; anlık geçişleri app/router.options.ts
 *   aynı yolla yapar).
 * - Kompakt moddayken bir sayfa çubuğu `ui.hideHeader(key)` ile isterse (listeleme filtre çubuğu sabitlenince, ürün
 *   sayfasının yapışkan çubuğu görününce) header Profilo gibi 0.3s'de yukarı kayarak gizlenir; içine klavye odağı
 *   gelirse yeniden görünür.
 *
 * Menü öğeleri catalog.navigation'dan gelir: alt öğesi olan öğe NavDrawer'ı o bölümle açar (ui.openNav(label)),
 * olmayan doğrudan bağlantıdır; yalnız çekmecede yer alan bağlantılar (Satın Alma Rehberleri) yatay menüde çizilmez.
 * Kullanıcı menüsü ve sepet sayacı yalnız istemcide çizilir (<ClientOnly>).
 */
import type { NavItem } from '~/types'
import { holdDocumentScrollAnchoring } from '~/utils/scroll-anchoring'

/** Katalog API'sine ulaşılamazsa gösterilecek asgari menü */
const FALLBACK_NAV: NavItem[] = [
  { label: 'Ürünler', to: '/products' },
  { label: 'Kampanyalar', to: '/campaigns' },
  { label: 'Müşteri Hizmetleri', to: '/customer-service' },
  { label: 'Profilo Dünyası', to: '/about' },
]

/** Profilo yatay menüsünde olmayan, yalnız çekmecede listelenen kök bağlantılar */
const DRAWER_ONLY_PATHS: readonly string[] = ['/buying-guides']

const tagline = SITE_TAGLINE

const catalog = useCatalogStore()
const cart = useCartStore()
const ui = useUiStore()
const route = useRoute()
const hydrated = useHydrated()

/** Profilo: 200px'i geçince kompakt moda girer, sayfa en üste (scrollY 0) dönünce tam başlığa döner */
const COMPACT_ENTER_PX = 200
// Sayfa ortasında açılış (ilk montajda scrollY > eşik): montajdaki küçülme kaydırma sabitlemesiyle telafi edilmez
onMounted(() => {
  if (window.scrollY > COMPACT_ENTER_PX) holdDocumentScrollAnchoring()
})
const { isCompact: pastEnterOffset } = useStickyHeader(COMPACT_ENTER_PX)
const { isCompact: scrolledAway } = useStickyHeader(0)
const isCompact = ref(false)
/** Sayfa çubuğu istediğinde kompakt header yukarı kayar (tam boy header hiç gizlenmez) */
const isHidden = computed(() => isCompact.value && ui.isHeaderHidden)

watch([pastEnterOffset, scrolledAway], ([past, away]) => {
  if (past) isCompact.value = true
  else if (!away) isCompact.value = false
})

const navItems = computed<NavItem[]>(() => {
  const source = catalog.navigation.length > 0 ? catalog.navigation : FALLBACK_NAV
  return source.filter((item) => !(item.to && !hasChildren(item) && DRAWER_ONLY_PATHS.includes(item.to)))
})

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
/** Profilo: "0 ürün alışveriş sepetinde" */
const cartLabel = computed(() => `${cartCount.value} ürün alışveriş sepetinde`)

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
  <div class="app-header-shell" :class="{ 'app-header-shell--compact': isCompact, 'app-header-shell--hidden': isHidden }">
    <header class="app-header" :class="{ 'app-header--compact': isCompact }">
      <div class="app-header__inner">
        <!-- 1. satır: logo + slogan -->
        <div class="app-header__brand">
          <BaseLogo class="app-header__logo" size="lg" />
          <p class="app-header__tagline">{{ tagline }}</p>
        </div>

        <!-- 2. satır: hamburger + yatay menü (≥720) · kullanıcı, arama, sepet (+ mobilde en sonda hamburger) -->
        <div class="app-header__bar">
          <div class="app-header__start">
            <BaseIconButton
              icon="menu-start"
              label="Ana başlıkları göster"
              variant="action"
              class="app-header__action app-header__toggle app-header__toggle--start"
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
          </div>

          <div class="app-header__actions">
            <ClientOnly>
              <UserMenu class="app-header__user" />
              <template #fallback>
                <BaseIconButton icon="user" label="BenimProfilom" to="/account" variant="action" class="app-header__action" />
              </template>
            </ClientOnly>

            <BaseIconButton
              icon="search"
              label="Ara"
              variant="action"
              class="app-header__action"
              aria-haspopup="dialog"
              :aria-expanded="ui.drawers.search ? 'true' : 'false'"
              @click="openSearch"
            />

            <button
              type="button"
              class="app-header__cart"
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
              label="Ana başlıkları göster"
              variant="action"
              class="app-header__action app-header__toggle app-header__toggle--end"
              aria-haspopup="dialog"
              :aria-expanded="ui.drawers.nav ? 'true' : 'false'"
              @click="openMenu"
            />
          </div>
        </div>
      </div>
    </header>
  </div>
</template>

<style scoped>
/* ---- Yapışkan sarmalayıcı (Profilo: header `position: sticky; top: 0`, her genişlikte) ----
   Tam yükseklik main.css --header-height (mobil 6.5rem · tablet 9.25rem · masaüstü 10.5rem); kompakt modda
   --header-height-compact (mobil 4rem · ≥720 6rem). Kaydırma kilidinde body'ye eklenen sağ boşluk akıştaki bu
   sarmalayıcıyı da daralttığı için ayrıca --scroll-lock-gap gerekmez. */
.app-header-shell {
  --app-header-height: var(--header-height);
  --app-header-compact: var(--header-height-compact);

  position: sticky;
  top: 0;
  z-index: var(--z-header);
  height: var(--app-header-height);
  /* Profilo: görünürken transform 0.3s cubic-bezier(0.25, 0.1, 0, 1), gizlenirken 0.3s ease-out */
  transition: transform 0.3s var(--ease-profilo);
}

.app-header-shell--compact {
  height: var(--app-header-compact);
}

/* Header sayfanın üst kaydırma payının (main.css `scroll-padding-top`) içindedir: tarayıcı orada odaklanan düğmeyi
   örtülü sayar ve her Tab'da sayfayı yarım ekran yukarı kaydırırdı. Düğmelerin kaydırma alanı payın altına taşınır;
   aşağı açılan hesap menüsü header'ın altında başladığı için daha az taşınır. */
.app-header-shell :deep(:is(a, button)) {
  --app-header-scroll-shift: calc(var(--scroll-line) + var(--header-height) - var(--header-height-compact));

  scroll-margin-block: calc(-1 * var(--app-header-scroll-shift)) var(--app-header-scroll-shift);
}

.app-header-shell :deep(.user-menu__panel :is(a, button)) {
  --app-header-scroll-shift: calc(var(--scroll-line) - var(--header-height-compact));
}

.app-header-shell--hidden {
  transition-timing-function: ease-out;
}

/* Sayfa çubuğu header'ın yerini aldığında (Profilo: translateY(-96px)); klavye odağı içerideyse görünür kalır */
.app-header-shell--hidden:not(:focus-within) {
  transform: translateY(-100%);
}

/* Kâğıtta yapışkan header metnin üstüne basılmasın */
@media print {
  .app-header-shell {
    position: static;
  }
}

.app-header {
  /* Eylem düğmesi ve ikon boyutu (Profilo): mobil 32px / 16px, ≥720 48px / 20px — UserMenu tetikleyicisi de okur */
  --app-header-action: 2rem;
  --app-header-icon: 1rem;

  position: relative;
  height: 100%;
  background: var(--color-surface);
  /* Profilo: %70 opak #95b0d3 alt çizgi — tam ve kompakt modda aynı, gölge yok */
  border-bottom: 1px solid var(--color-border-header);
}

/* İki satır dikeyde ortalanır; satırlar iç boşluğa taşarsa (Profilo'da 5px) taşma iki yana eşit dağılır */
.app-header__inner {
  display: flex;
  flex-direction: column;
  justify-content: center;
  gap: var(--space-2);
  height: 100%;
  padding-block: var(--space-4);
}

/* ---- 1. satır: logo + slogan ---- */
.app-header__brand {
  display: grid;
  flex-shrink: 0;
  grid-template-columns: auto minmax(0, 1fr);
  align-items: center;
  justify-items: end;
  column-gap: var(--space-4);
  height: 2.25rem;
  padding-inline: var(--space-4);
}

.app-header .app-header__logo {
  --logo-width: 8.75rem;

  height: 2.25rem;
}

.app-header__tagline {
  min-width: 0;
  max-width: 100%;
  overflow: hidden;
  color: var(--color-text);
  font-size: var(--fs-sm);
  line-height: 1rem;
  white-space: nowrap;
  text-overflow: ellipsis;
}

/* ---- 2. satır ---- */
.app-header__bar {
  display: flex;
  flex-shrink: 0;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-4);
  height: var(--app-header-action);
  padding-inline: var(--space-2);
}

/* Hamburger + yatay menü: yalnız ≥720 */
.app-header__start {
  display: none;
  align-items: center;
  gap: var(--space-2);
  min-width: 0;
}

/* Profilo hamburgeri: ≥720 solda 24px'lik sola yaslı (menu-start), mobilde ikonların sonunda menu-end; ince çizgi */
.app-header .app-header__toggle :deep(.base-icon-button__icon) {
  stroke-width: 1.5;
}

.app-header__nav {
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

/* Profilo menü öğesi: 16px/24px 600, %80 opak koyu metin — hover %65, basılıyken %40 (600ms Profilo eğrisi);
   aktif rota / açık bölüm referansta ayrıca vurgulanmaz (sınıflar durum bilgisi için korunur) */
.app-header__menu-link {
  position: relative;
  display: inline-flex;
  align-items: center;
  min-height: 2.75rem;
  padding: 0;
  color: var(--color-text);
  font-size: var(--fs-md);
  font-weight: var(--fw-semibold);
  line-height: 1.5rem;
  white-space: nowrap;
  opacity: 0.8;
  transition: opacity var(--transition-profilo);
}

@media (hover: hover) {
  .app-header__menu-link:hover {
    opacity: 0.65;
  }
}

.app-header__menu-link:active {
  opacity: 0.4;
}

/* ---- Sağdaki ikonlar (Profilo: 16px aralık) ---- */
.app-header__actions {
  display: flex;
  align-items: center;
  gap: var(--space-4);
  margin-left: auto;
  color: var(--color-text);
}

.app-header .app-header__action {
  --ib-size: var(--app-header-action);
  --ib-icon: var(--app-header-icon);
}

/* Sepet: BaseIconButton action görünümü + sayaç rozeti */
.app-header__cart {
  position: relative;
  display: inline-flex;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
  width: var(--app-header-action);
  height: var(--app-header-action);
  border: 1px solid transparent;
  border-radius: var(--radius-sm);
  color: inherit;
  line-height: 0;
  -webkit-tap-highlight-color: transparent;
  transition:
    background-color var(--transition-profilo),
    transform var(--transition-profilo),
    box-shadow var(--transition-fast);
}

/* Görsel 32px iken dokunma alanı 44px */
.app-header__cart::after {
  content: '';
  position: absolute;
  inset: min(0px, calc((var(--app-header-action) - 2.75rem) / 2));
}

@media (hover: hover) {
  .app-header__cart:hover {
    background: var(--color-primary-soft);
  }
}

.app-header__cart:active {
  background: var(--color-primary-soft-2);
  transform: scale(0.98);
}

.app-header__cart:focus-visible {
  outline: none;
  box-shadow: var(--focus-ring);
}

/* Rozet 44px'lik dokunma alanının sağ üst köşesine yakın (48px düğmede içte, 32px düğmede hafif dışta) */
.app-header .app-header__cart-badge {
  position: absolute;
  top: calc((var(--app-header-action) - 2.75rem) / 2 + 0.25rem);
  right: calc((var(--app-header-action) - 2.75rem) / 2 + 0.125rem);
}

/* ---- Kompakt mod: tek satır (mobil: logo + ikonlar) ---- */
.app-header--compact .app-header__inner {
  flex-direction: row;
  align-items: center;
  justify-content: flex-start;
  gap: 0;
  padding: var(--space-4) var(--space-2) var(--space-4) var(--space-4);
}

.app-header--compact .app-header__brand,
.app-header--compact .app-header__bar {
  display: contents;
}

.app-header--compact .app-header__tagline {
  display: none;
}

/* ==========================================================================
   Tablet (≥720px): 148px — logo + slogan / hamburger + 2 menü öğesi + ikonlar
   ========================================================================== */
@media (min-width: 720px) {
  .app-header {
    --app-header-action: 3rem;
    --app-header-icon: 1.25rem;
  }

  .app-header__inner {
    gap: var(--space-3);
    padding-block: var(--space-8) var(--space-4);
  }

  .app-header__brand {
    height: 2.75rem;
    padding-inline: var(--space-8);
  }

  .app-header .app-header__logo {
    --logo-width: 11.25rem;

    height: 2.75rem;
  }

  .app-header__tagline {
    font-size: var(--fs-md);
  }

  .app-header__bar {
    gap: var(--space-6);
    padding-inline: 1.125rem;
  }

  .app-header__start {
    display: flex;
  }

  .app-header .app-header__toggle--start {
    --ib-icon: 1.5rem;
  }

  .app-header .app-header__toggle--end {
    display: none;
  }

  /* Profilo: 720–1199px'te yatay menüde yalnız ilk iki öğe */
  .app-header__menu-item:nth-child(n + 3) {
    display: none;
  }

  .app-header__cart {
    border-width: 0.09375rem;
  }

  /* Kompakt (96px): hamburger · 8px · 180px logo · 24px · 1×16px ayraç · 24px · menü · ikonlar */
  .app-header--compact .app-header__inner {
    padding: var(--space-6) 1.125rem;
  }

  .app-header--compact .app-header__start {
    display: contents;
  }

  .app-header--compact .app-header__toggle--start {
    order: -1;
  }

  .app-header.app-header--compact .app-header__logo {
    margin-left: var(--space-2);
  }

  .app-header--compact .app-header__nav {
    position: relative;
    margin-left: var(--space-6);
    padding-left: calc(var(--space-6) + 1px);
  }

  .app-header--compact .app-header__nav::before {
    content: '';
    position: absolute;
    top: 50%;
    left: 0;
    width: 1px;
    height: 1rem;
    background: var(--color-divider);
    transform: translateY(-50%);
  }
}

/* ==========================================================================
   Masaüstü (≥1200px): 168px — tüm menü öğeleri; logo x=48, hamburger x=34 (1440)
   ========================================================================== */
@media (min-width: 1200px) {
  .app-header__inner {
    gap: var(--space-4);
    padding-block: var(--space-10) var(--space-6);
  }

  .app-header__brand {
    padding-inline: var(--space-12);
  }

  .app-header__bar {
    padding-inline: 2.125rem;
  }

  .app-header__menu-item:nth-child(n + 3) {
    display: flex;
  }

  .app-header--compact .app-header__inner {
    padding-inline: 2.125rem;
  }
}
</style>
