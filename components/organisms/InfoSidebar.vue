<script setup lang="ts">
/**
 * InfoSidebar — bilgi sayfaları menüsü: "Bu bölümde: <sayfa>" açılır listesi.
 *
 * - Üç grup: Online Satış, Müşteri Hizmetleri (servis, onarım takibi, satın alma rehberleri, satış sonrası koşullar),
 *   Kurumsal (üyelik avantajları, memnuniyet ve ürün güvenliği politikaları dahil). Etkin sayfa `aria-current="page"`
 *   alır; alt sayfalarda bölüm bağlantısı etkin sayılır ve `aria-current="true"` alır (şimdilik kullanılmıyor:
 *   /buying-guides/<slug> `infoHero` sayfası olduğundan info layout bu menüyü orada hiç çizmez).
 *   Etkin bağlantı turuncu sol çizgi + mavi kalın metinle vurgulanır.
 * - Düğme (`aria-expanded` / `aria-controls`) listeyi açar/kapatır; liste akışta açılır (içeriği aşağı iter).
 *   info layout'u bu menüyü yalnız 1200px altında, içeriğin üstünde gösterir (masaüstü Profilo gibi yan menüsüz tek sütun).
 * - Gezinmede ve Esc ile liste kapanır (Esc odağı düğmeye geri verir).
 * Statik veridir; store/API kullanmaz.
 */
import { computed, ref, useId, watch } from 'vue'

interface InfoLink {
  label: string
  to: string
}

interface InfoLinkGroup {
  key: string
  title: string
  links: InfoLink[]
}

const GROUPS: readonly InfoLinkGroup[] = [
  {
    key: 'online',
    title: 'Online Satış',
    links: [
      { label: 'Kargo ve Teslimat', to: '/shipping' },
      { label: 'Ödeme Seçenekleri', to: '/payment-options' },
      { label: 'İade Koşulları', to: '/returns' },
      { label: 'Garanti Koşulları', to: '/warranty' },
      { label: 'Sıkça Sorulan Sorular', to: '/faq' },
    ],
  },
  {
    key: 'support',
    title: 'Müşteri Hizmetleri',
    links: [
      { label: 'Müşteri Hizmetleri', to: '/customer-service' },
      { label: 'Bize Ulaşın', to: '/contact' },
      { label: 'Servis Hizmetlerimiz', to: '/services' },
      { label: 'Onarım Takibi', to: '/repair' },
      { label: 'Satın Alma Rehberleri', to: '/buying-guides' },
      { label: 'Satış Sonrası Hizmet Koşulları', to: '/after-sales-terms' },
      { label: 'Yetkili Satıcılar', to: '/stores' },
    ],
  },
  {
    key: 'corporate',
    title: 'Kurumsal',
    links: [
      { label: 'Profilo Dünyası', to: '/about' },
      { label: 'Üyelik Avantajları', to: '/member-benefits' },
      { label: 'Müşteri Memnuniyeti Politikası', to: '/customer-satisfaction' },
      { label: 'Ürün Güvenlik Açığı Bildirimi', to: '/product-security' },
      { label: 'Gizlilik ve KVKK', to: '/privacy' },
      { label: 'Kullanım Koşulları', to: '/terms' },
    ],
  },
]

const route = useRoute()
const baseId = useId()
const panelId = `${baseId}-panel`

const open = ref(false)
const toggleButton = ref<HTMLButtonElement | null>(null)

const currentPath = computed(() => route.path.replace(/\/+$/, '') || '/')

/** Bağlantı, sayfanın kendisi ya da alt sayfalarından birindeyken etkindir (/buying-guides → /buying-guides/<slug>) */
function isActive(link: InfoLink): boolean {
  return currentPath.value === link.to || currentPath.value.startsWith(`${link.to}/`)
}

/**
 * Tam eşleşmede "page", alt sayfada "true" (bölüm içindeki geçerli öğe). NuxtLink'e verilen öznitelik RouterLink'in
 * kendi değerini ezdiği için tam eşleşme de burada hesaplanır.
 */
function ariaCurrent(link: InfoLink): 'page' | 'true' | undefined {
  if (currentPath.value === link.to) return 'page'
  return isActive(link) ? 'true' : undefined
}

const currentLink = computed(() => GROUPS.flatMap((group) => group.links).find(isActive))

function groupTitleId(group: InfoLinkGroup): string {
  return `${baseId}-${group.key}`
}

function toggle(): void {
  open.value = !open.value
}

function onPanelKeydown(event: KeyboardEvent): void {
  if (event.key !== 'Escape' || !open.value) return
  open.value = false
  toggleButton.value?.focus()
}

watch(currentPath, () => {
  open.value = false
})
</script>

<template>
  <nav class="info-sidebar" aria-label="Bilgi sayfaları">
    <button
      ref="toggleButton"
      type="button"
      class="info-sidebar__toggle"
      :aria-expanded="open ? 'true' : 'false'"
      :aria-controls="panelId"
      @click="toggle"
    >
      <span class="info-sidebar__toggle-text">
        <span class="info-sidebar__toggle-label">Bu bölümde</span>
        <span class="info-sidebar__toggle-current">{{ currentLink?.label ?? 'Bilgi sayfaları' }}</span>
      </span>
      <BaseIcon name="chevron-down" :size="22" :stroke-width="2" class="info-sidebar__toggle-icon" />
    </button>

    <div
      :id="panelId"
      class="info-sidebar__panel"
      :class="{ 'info-sidebar__panel--open': open }"
      @keydown="onPanelKeydown"
    >
      <div v-for="group in GROUPS" :key="group.key" class="info-sidebar__group">
        <p :id="groupTitleId(group)" class="info-sidebar__group-title">{{ group.title }}</p>
        <ul class="info-sidebar__list" :aria-labelledby="groupTitleId(group)">
          <li v-for="link in group.links" :key="link.to" class="info-sidebar__item">
            <NuxtLink
              :to="link.to"
              class="info-sidebar__link"
              :class="{ 'info-sidebar__link--active': isActive(link) }"
              :aria-current="ariaCurrent(link)"
            >
              {{ link.label }}
            </NuxtLink>
          </li>
        </ul>
      </div>
    </div>
  </nav>
</template>

<style scoped>
.info-sidebar {
  min-width: 0;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-sm);
  background: var(--color-surface);
}

/* ---- Açılır liste düğmesi ---- */
.info-sidebar__toggle {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-3);
  width: 100%;
  min-height: 3.5rem;
  padding: var(--space-2) var(--space-4);
  border-radius: var(--radius-sm);
  color: var(--color-text);
  text-align: left;
}

.info-sidebar__toggle-text {
  display: flex;
  flex-direction: column;
  min-width: 0;
  line-height: var(--lh-tight);
}

.info-sidebar__toggle-label {
  color: var(--color-text-secondary);
  font-size: var(--fs-xs);
}

.info-sidebar__toggle-current {
  overflow: hidden;
  font-size: var(--fs-md);
  font-weight: var(--fw-semibold);
  text-overflow: ellipsis;
  white-space: nowrap;
}

.info-sidebar__toggle-icon {
  flex-shrink: 0;
  color: var(--color-primary);
  transition: transform var(--transition);
}

.info-sidebar__toggle[aria-expanded='true'] .info-sidebar__toggle-icon {
  transform: rotate(180deg);
}

.info-sidebar__panel {
  display: none;
  padding: 0 var(--space-4) var(--space-3);
  border-top: 1px solid var(--color-border);
}

.info-sidebar__panel--open {
  display: block;
  animation: info-sidebar-reveal 180ms ease-out;
}

@keyframes info-sidebar-reveal {
  from {
    opacity: 0;
    transform: translateY(-4px);
  }

  to {
    opacity: 1;
    transform: none;
  }
}

/* ---- Gruplar ve bağlantılar ---- */
.info-sidebar__group {
  padding-top: var(--space-4);
}

.info-sidebar__group + .info-sidebar__group {
  margin-top: var(--space-2);
  border-top: 1px solid var(--color-border);
}

.info-sidebar__group-title {
  margin: 0 0 var(--space-1);
  color: var(--color-text-muted);
  font-size: var(--fs-xs);
  font-weight: var(--fw-semibold);
  letter-spacing: 0.06em;
  line-height: var(--lh-tight);
  text-transform: uppercase;
}

.info-sidebar__list {
  margin: 0;
  padding: 0;
  list-style: none;
}

.info-sidebar__item {
  margin: 0;
}

.info-sidebar__link {
  position: relative;
  display: flex;
  align-items: center;
  min-height: 2.75rem;
  padding: var(--space-2) var(--space-3);
  border-radius: var(--radius-sm);
  color: var(--color-text-secondary);
  font-size: var(--fs-md);
  line-height: var(--lh-tight);
  text-decoration: none;
  transition:
    color var(--transition-fast),
    background-color var(--transition-fast);
}

.info-sidebar__link::before {
  content: '';
  position: absolute;
  top: var(--space-2);
  bottom: var(--space-2);
  left: 0;
  width: 3px;
  border-radius: var(--radius-pill);
  background: transparent;
  transition: background-color var(--transition-fast);
}

@media (hover: hover) {
  .info-sidebar__link:hover {
    background: var(--color-surface-alt);
    color: var(--color-brand);
  }
}

.info-sidebar__link--active {
  background: var(--color-surface-alt);
  color: var(--color-brand);
  font-weight: var(--fw-semibold);
}

.info-sidebar__link--active::before {
  background: var(--color-primary);
}
</style>
