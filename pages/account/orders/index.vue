<script setup lang="ts">
/**
 * /account/orders — Siparişlerim (CSR). useOrders().load() → OrderCard listesi (en yeni önce).
 * Durumlar: yükleniyor (iskelet kartlar), hata (ErrorState + yeniden dene), boş (EmptyState → /products).
 * Durum filtresi: Tümü / Devam eden (alındı, hazırlanıyor, kargoda) / Tamamlanan (teslim edildi) / İptal.
 */
import type { Order, OrderStatus } from '~/types'

type OrderFilter = 'all' | 'active' | 'completed' | 'cancelled'

const FILTERS: readonly OrderFilter[] = ['all', 'active', 'completed', 'cancelled']

const FILTER_STATUSES: Record<Exclude<OrderFilter, 'all'>, readonly OrderStatus[]> = {
  active: ['received', 'preparing', 'shipped'],
  completed: ['delivered'],
  cancelled: ['cancelled'],
}

const FILTER_LABELS: Record<OrderFilter, string> = {
  all: 'Tümü',
  active: 'Devam eden',
  completed: 'Tamamlanan',
  cancelled: 'İptal',
}

const FILTER_EMPTY_TEXT: Record<Exclude<OrderFilter, 'all'>, string> = {
  active: 'Devam eden siparişiniz bulunmuyor.',
  completed: 'Teslim edilmiş siparişiniz bulunmuyor.',
  cancelled: 'İptal edilmiş siparişiniz bulunmuyor.',
}

const { orders, loading, error, load } = useOrders()

const loaded = ref(false)
const filter = ref<OrderFilter>('all')

function isOrderFilter(value: string): value is OrderFilter {
  return FILTERS.some((key) => key === value)
}

function matches(order: Order, key: OrderFilter): boolean {
  return key === 'all' || FILTER_STATUSES[key].includes(order.status)
}

const tabs = computed(() =>
  FILTERS.map((key) => ({
    id: key,
    label: `${FILTER_LABELS[key]} (${orders.value.filter((order) => matches(order, key)).length})`,
  })),
)

const filteredOrders = computed(() => orders.value.filter((order) => matches(order, filter.value)))
const showSkeleton = computed(() => !loaded.value || (loading.value && orders.value.length === 0))
const filterEmptyText = computed(() => (filter.value === 'all' ? '' : FILTER_EMPTY_TEXT[filter.value]))

function onSelectFilter(id: string): void {
  if (isOrderFilter(id)) filter.value = id
}

async function fetchOrders(): Promise<void> {
  await load()
  loaded.value = true
}

onMounted(fetchOrders)

useSeo({
  title: 'Siparişlerim',
  description: 'Profilo siparişlerinizin durumunu ve ayrıntılarını görüntüleyin.',
  noindex: true,
})
</script>

<template>
  <div class="account-orders">
    <header class="account-orders__header">
      <h1 class="account-orders__title">Siparişlerim</h1>
      <p class="account-orders__lead">Siparişlerinizin durumunu takip edin, ayrıntılarına ve teslimat bilgilerine ulaşın.</p>
    </header>

    <div v-if="showSkeleton" class="account-orders__list" aria-busy="true">
      <span class="visually-hidden" role="status">Siparişleriniz yükleniyor</span>
      <div v-for="n in 2" :key="n" class="order-skeleton" aria-hidden="true">
        <div class="order-skeleton__row">
          <BaseSkeleton width="11rem" height="1.125rem" />
          <BaseSkeleton width="6rem" height="1.5rem" radius="2px" />
        </div>
        <BaseSkeleton width="8rem" height="0.875rem" />
        <div class="order-skeleton__thumbs">
          <BaseSkeleton v-for="t in 3" :key="t" variant="rect" width="4rem" height="4rem" />
        </div>
        <div class="order-skeleton__row">
          <BaseSkeleton width="9rem" height="1rem" />
          <BaseSkeleton variant="rect" width="8rem" height="3rem" />
        </div>
      </div>
    </div>

    <div v-else-if="error" class="account-orders__panel">
      <ErrorState title="Siparişleriniz yüklenemedi" :message="error" @retry="fetchOrders" />
    </div>

    <div v-else-if="orders.length === 0" class="account-orders__panel">
      <EmptyState
        icon="package"
        title="Henüz siparişiniz yok"
        description="Beğendiğiniz ürünleri sepetinize ekleyerek ilk siparişinizi kolayca oluşturabilirsiniz."
        action-label="Alışverişe başla"
        action-to="/products"
      />
    </div>

    <template v-else>
      <!-- Başlık hiyerarşisi: h1 → (görünmez) h2 → OrderCard h3 -->
      <h2 class="visually-hidden">Siparişleriniz</h2>
      <TabNav
        :tabs="tabs"
        :active="filter"
        variant="pill"
        aria-label="Sipariş durumu filtresi"
        class="account-orders__filters"
        @select="onSelectFilter"
      />

      <p class="visually-hidden" role="status">{{ filteredOrders.length }} sipariş listeleniyor</p>

      <ul v-if="filteredOrders.length > 0" class="account-orders__list">
        <li v-for="order in filteredOrders" :key="order.id">
          <OrderCard :order="order" />
        </li>
      </ul>

      <div v-else class="account-orders__filter-empty">
        <p>{{ filterEmptyText }}</p>
        <BaseButton variant="link" @click="filter = 'all'">Tüm siparişleri göster</BaseButton>
      </div>
    </template>
  </div>
</template>

<style scoped>
.account-orders {
  display: flex;
  flex-direction: column;
  gap: var(--space-5);
  min-width: 0;
}

.account-orders__header {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
}

.account-orders__title {
  font-size: var(--fs-2xl);
  font-weight: var(--fw-semibold);
  line-height: var(--lh-tight);
}

.account-orders__lead {
  color: var(--color-text-secondary);
  font-size: var(--fs-md);
}

.account-orders__list {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
}

.account-orders__panel {
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  background: var(--color-surface);
}

.account-orders__filter-empty {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: var(--space-2);
  padding: var(--space-6) var(--space-5);
  border: 1px dashed var(--color-border-strong);
  border-radius: var(--radius-md);
  background: var(--color-surface);
  color: var(--color-text-secondary);
}

.account-orders__filter-empty :deep(.base-button) {
  min-height: 2.75rem;
}

.order-skeleton {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
  padding: var(--space-5);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-sm);
  background: var(--color-surface);
}

.order-skeleton__row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-3);
}

.order-skeleton__thumbs {
  display: flex;
  gap: var(--space-2);
}

@media (min-width: 720px) {
  .account-orders {
    gap: var(--space-6);
  }

  .account-orders__title {
    font-size: var(--fs-3xl);
    line-height: 2.5rem;
  }
}
</style>
