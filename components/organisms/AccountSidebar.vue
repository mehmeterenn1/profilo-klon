<script setup lang="ts">
/**
 * AccountSidebar — "Hesabım" menüsü (layouts/account.vue yerleştirir).
 *
 * - Üstte kullanıcı (baş harf avatarı, ad, e-posta — auth store).
 * - Menü: Profilim, Siparişlerim, Ürünlerim, Adreslerim, Favorilerim (+ favori sayısı), Değerlendirmelerim ve
 *   "Çıkış yap" (useLogout — UserMenu ile aynı akış: onaysız → ana sayfa → auth.logout → başarı toast'ı).
 * - Etkin öğe `aria-current="page"` + vurgu: /account yalnız tam eşleşmede, diğerleri alt yollarda da etkin
 *   (/account/orders/<id> → Siparişlerim).
 * - ≥1200px dikey kart (layout sticky yapar); daha dar ekranlarda yatay kaydırmalı sekme şeridi
 *   (etkin sekme görünür alana kaydırılır).
 */
import { scrollBehavior } from '~/utils/dom'
import type { IconName } from '~/utils/icons'

interface AccountNavItem {
  to: string
  label: string
  icon: IconName
  exact?: boolean
  count?: number
}

const auth = useAuthStore()
const favorites = useFavoritesStore()
const route = useRoute()
/** Ortak çıkış akışı (UserMenu ile aynı): onaysız → ana sayfa → auth.logout → toast */
const { loggingOut, logout: onLogout } = useLogout()

const listRef = ref<HTMLUListElement | null>(null)

const items = computed<AccountNavItem[]>(() => [
  { to: '/account', label: 'Profilim', icon: 'user', exact: true },
  { to: '/account/orders', label: 'Siparişlerim', icon: 'package' },
  { to: '/account/products', label: 'Ürünlerim', icon: 'shield' },
  { to: '/account/addresses', label: 'Adreslerim', icon: 'map-pin' },
  { to: '/account/favorites', label: 'Favorilerim', icon: 'heart', count: favorites.count },
  { to: '/account/reviews', label: 'Değerlendirmelerim', icon: 'star' },
])

const currentPath = computed(() => route.path.replace(/\/+$/, '') || '/')

function isActive(item: AccountNavItem): boolean {
  if (item.exact) return currentPath.value === item.to
  return currentPath.value === item.to || currentPath.value.startsWith(`${item.to}/`)
}

const fullName = computed(() => auth.displayName || 'Profilo üyesi')
const email = computed(() => auth.user?.email ?? '')
const initials = computed(() => auth.initials || fullName.value.charAt(0).toLocaleUpperCase('tr-TR'))

/** Dar ekranda etkin sekmeyi şeridin görünür alanına getirir (sayfayı dikeyde kaydırmadan) */
function revealActive(smooth: boolean): void {
  const list = listRef.value
  if (!list || list.scrollWidth <= list.clientWidth) return
  const active = list.querySelector<HTMLElement>('[aria-current="page"]')
  if (!active) return
  const item = active.closest('li') ?? active
  const left = item.offsetLeft - (list.clientWidth - item.offsetWidth) / 2
  list.scrollTo({ left: Math.max(0, left), behavior: smooth ? scrollBehavior() : 'auto' })
}

onMounted(() => revealActive(false))
watch(currentPath, () => {
  void nextTick(() => revealActive(true))
})
</script>

<template>
  <aside class="account-sidebar" aria-label="Hesabım">
    <div class="account-sidebar__user">
      <span class="account-sidebar__avatar" aria-hidden="true">{{ initials }}</span>
      <div class="account-sidebar__identity">
        <p class="account-sidebar__greeting">Merhaba,</p>
        <p class="account-sidebar__name">{{ fullName }}</p>
        <p v-if="email" class="account-sidebar__email">{{ email }}</p>
      </div>
    </div>

    <nav class="account-sidebar__nav" aria-label="Hesap menüsü">
      <ul ref="listRef" class="account-sidebar__list">
        <li v-for="item in items" :key="item.to" class="account-sidebar__item">
          <NuxtLink
            :to="item.to"
            class="account-sidebar__link"
            :class="{ 'account-sidebar__link--active': isActive(item) }"
            :aria-current="isActive(item) ? 'page' : undefined"
          >
            <BaseIcon :name="item.icon" :size="20" class="account-sidebar__icon" />
            <span class="account-sidebar__label">{{ item.label }}</span>
            <span v-if="item.count" class="account-sidebar__count">
              {{ item.count }}<span class="visually-hidden"> ürün</span>
            </span>
            <BaseIcon name="chevron-right" :size="18" class="account-sidebar__chevron" />
          </NuxtLink>
        </li>
        <li class="account-sidebar__item account-sidebar__item--logout">
          <button
            type="button"
            class="account-sidebar__link account-sidebar__logout"
            :disabled="loggingOut"
            :aria-busy="loggingOut ? 'true' : undefined"
            @click="onLogout"
          >
            <BaseIcon name="logout" :size="20" class="account-sidebar__icon" />
            <span class="account-sidebar__label">Çıkış yap</span>
          </button>
        </li>
      </ul>
    </nav>
  </aside>
</template>

<style scoped>
.account-sidebar {
  display: flex;
  flex-direction: column;
  min-width: 0;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  background: var(--color-surface);
  overflow: hidden;
}

/* ── Kullanıcı ─────────────────────────────────────────────── */
.account-sidebar__user {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  min-width: 0;
  padding: var(--space-3) var(--space-4);
}

.account-sidebar__avatar {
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

.account-sidebar__identity {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 0 var(--space-2);
  min-width: 0;
}

.account-sidebar__greeting {
  display: none;
  color: var(--color-text-secondary);
  font-size: var(--fs-sm);
}

.account-sidebar__name {
  max-width: 100%;
  overflow: hidden;
  color: var(--color-text);
  font-size: var(--fs-md);
  font-weight: var(--fw-semibold);
  line-height: var(--lh-tight);
  text-overflow: ellipsis;
  white-space: nowrap;
}

.account-sidebar__email {
  max-width: 100%;
  overflow: hidden;
  color: var(--color-text-secondary);
  font-size: var(--fs-sm);
  text-overflow: ellipsis;
  white-space: nowrap;
}

/* ── Menü: dar ekranda yatay kaydırmalı şerit ───────────────── */
.account-sidebar__nav {
  border-top: 1px solid var(--color-border);
}

.account-sidebar__list {
  display: flex;
  gap: var(--space-1);
  padding: 0 var(--space-2);
  overflow-x: auto;
  overscroll-behavior-x: contain;
  scrollbar-width: none;
}

.account-sidebar__list::-webkit-scrollbar {
  display: none;
}

.account-sidebar__item {
  flex-shrink: 0;
}

.account-sidebar__link {
  position: relative;
  display: flex;
  align-items: center;
  gap: var(--space-2);
  width: 100%;
  min-height: 3rem;
  padding: var(--space-2) var(--space-3);
  border-radius: var(--radius-sm);
  color: var(--color-text);
  font-size: var(--fs-sm);
  font-weight: var(--fw-semibold);
  line-height: var(--lh-tight);
  text-align: left;
  white-space: nowrap;
  transition:
    background-color var(--transition-fast),
    color var(--transition-fast);
}

/* Etkin sekme: altta turuncu çizgi (şerit görünümü) */
.account-sidebar__link::after {
  content: '';
  position: absolute;
  right: var(--space-3);
  bottom: 0;
  left: var(--space-3);
  height: 3px;
  border-radius: 3px 3px 0 0;
  background: transparent;
  transition: background-color var(--transition-fast);
}

.account-sidebar__link--active {
  color: var(--color-brand);
}

.account-sidebar__link--active::after {
  background: var(--color-primary);
}

.account-sidebar__icon {
  flex-shrink: 0;
  color: var(--color-accent);
}

.account-sidebar__link--active .account-sidebar__icon {
  color: var(--color-brand);
}

.account-sidebar__label {
  min-width: 0;
}

.account-sidebar__count {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 1.375rem;
  height: 1.375rem;
  padding: 0 var(--space-1);
  border-radius: var(--radius-pill);
  background: var(--color-surface-alt);
  color: var(--color-brand);
  font-size: var(--fs-xs);
  font-weight: var(--fw-bold);
}

.account-sidebar__chevron {
  display: none;
  flex-shrink: 0;
  margin-left: auto;
  color: var(--color-text-muted);
}

.account-sidebar__logout {
  color: var(--color-text-secondary);
}

.account-sidebar__logout .account-sidebar__icon {
  color: var(--color-text-secondary);
}

.account-sidebar__logout:disabled {
  opacity: 0.6;
  cursor: progress;
}

@media (hover: hover) {
  .account-sidebar__link:hover {
    background: var(--color-surface-alt);
    color: var(--color-brand);
  }

  .account-sidebar__logout:hover {
    color: var(--color-danger);
  }

  .account-sidebar__logout:hover .account-sidebar__icon {
    color: var(--color-danger);
  }
}

.account-sidebar__link:focus-visible {
  box-shadow: inset 0 0 0 3px var(--color-accent-light);
}

@media (min-width: 720px) {
  .account-sidebar__user {
    padding: var(--space-4) var(--space-5);
  }

  .account-sidebar__list {
    padding: 0 var(--space-3);
  }

  .account-sidebar__link {
    font-size: var(--fs-md);
  }
}

/* ── Masaüstü: dikey kart ───────────────────────────────────── */
@media (min-width: 1200px) {
  .account-sidebar__user {
    flex-direction: column;
    align-items: flex-start;
    gap: var(--space-3);
    padding: var(--space-6) var(--space-5) var(--space-5);
  }

  .account-sidebar__avatar {
    width: 3.5rem;
    height: 3.5rem;
    font-size: var(--fs-lg);
  }

  .account-sidebar__identity {
    flex-direction: column;
    align-items: flex-start;
    gap: var(--space-1);
    width: 100%;
  }

  .account-sidebar__greeting {
    display: block;
  }

  .account-sidebar__name {
    font-size: var(--fs-lg);
  }

  .account-sidebar__list {
    flex-direction: column;
    gap: 0;
    padding: var(--space-2) 0;
    overflow: visible;
  }

  .account-sidebar__item--logout {
    margin-top: var(--space-2);
    padding-top: var(--space-2);
    border-top: 1px solid var(--color-border);
  }

  .account-sidebar__link {
    min-height: 3.25rem;
    padding: var(--space-3) var(--space-5);
    border-radius: 0;
    white-space: normal;
  }

  /* Etkin öğe: solda turuncu şerit + açık mavi zemin */
  .account-sidebar__link::after {
    top: var(--space-2);
    right: auto;
    bottom: var(--space-2);
    left: 0;
    width: 3px;
    height: auto;
    border-radius: 0 3px 3px 0;
  }

  .account-sidebar__link--active {
    background: var(--color-surface-alt);
  }

  .account-sidebar__chevron {
    display: block;
  }

  .account-sidebar__count + .account-sidebar__chevron {
    margin-left: 0;
  }

  .account-sidebar__count {
    margin-left: auto;
  }
}
</style>
