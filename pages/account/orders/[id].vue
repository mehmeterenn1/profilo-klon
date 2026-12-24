<script setup lang="ts">
/**
 * /account/orders/:id — Sipariş detayı (CSR). useOrders().getById(id) → OrderDetail organizması.
 * Bulunamayan ya da başka kullanıcıya ait sipariş (kurallar okumayı reddeder → null) → EmptyState "Sipariş bulunamadı".
 * Okuma hatası → ErrorState + yeniden dene.
 */
import type { Order } from '~/types'

const route = useRoute()
const { error, getById } = useOrders()

const orderId = computed(() => {
  const value = route.params.id
  return (Array.isArray(value) ? value[0] : value) ?? ''
})

const order = shallowRef<Order | null>(null)
const loading = ref(true)

async function fetchOrder(): Promise<void> {
  const id = orderId.value
  loading.value = true
  order.value = null
  const result = id ? await getById(id) : null
  if (id !== orderId.value) return
  order.value = result
  loading.value = false
}

onMounted(fetchOrder)
watch(orderId, fetchOrder)

useSeo(() => ({
  title: order.value ? `Sipariş ${order.value.orderNumber}` : 'Sipariş detayı',
  description: 'Profilo siparişinizin durumu, ürünleri, teslimat ve ödeme bilgileri.',
  noindex: true,
}))
</script>

<template>
  <div class="order-page">
    <NuxtLink to="/account/orders" class="order-page__back">
      <BaseIcon name="arrow-left" :size="18" />
      Siparişlerime dön
    </NuxtLink>

    <header class="order-page__header">
      <h1 class="order-page__title">Sipariş detayı</h1>
      <p class="order-page__lead">Siparişinizin durumunu, ürünlerini, teslimat ve ödeme bilgilerini buradan izleyebilirsiniz.</p>
    </header>

    <div v-if="loading" class="order-page__panel order-page__skeleton" aria-busy="true">
      <span class="visually-hidden" role="status">Sipariş bilgileri yükleniyor</span>
      <BaseSkeleton width="40%" height="1.25rem" />
      <BaseSkeleton :lines="3" height="0.875rem" />
      <div class="order-page__skeleton-items">
        <BaseSkeleton v-for="n in 2" :key="n" variant="rect" height="5rem" />
      </div>
    </div>

    <div v-else-if="error" class="order-page__panel">
      <ErrorState title="Sipariş bilgileri yüklenemedi" :message="error" @retry="fetchOrder" />
    </div>

    <div v-else-if="!order" class="order-page__panel">
      <EmptyState
        icon="search"
        title="Sipariş bulunamadı"
        description="Aradığınız sipariş hesabınızda bulunmuyor ya da bağlantı hatalı olabilir."
        action-label="Siparişlerime dön"
        action-to="/account/orders"
      />
    </div>

    <div v-else class="order-page__card">
      <OrderDetail :order="order" />
    </div>
  </div>
</template>

<style scoped>
.order-page {
  display: flex;
  flex-direction: column;
  gap: var(--space-5);
  min-width: 0;
}

.order-page__back {
  display: inline-flex;
  align-items: center;
  align-self: flex-start;
  gap: var(--space-2);
  min-height: 2.75rem;
  color: var(--color-brand);
  font-weight: var(--fw-semibold);
}

.order-page__back:hover {
  color: var(--color-brand-dark);
  text-decoration: underline;
  text-underline-offset: 0.2em;
}

.order-page__header {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
}

.order-page__title {
  font-size: var(--fs-2xl);
  font-weight: var(--fw-semibold);
  line-height: var(--lh-tight);
}

.order-page__lead {
  color: var(--color-text-secondary);
  font-size: var(--fs-md);
}

.order-page__panel {
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  background: var(--color-surface);
}

.order-page__card {
  padding: var(--space-5) var(--space-4);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  background: var(--color-surface);
}

.order-page__skeleton {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
  /* Sipariş ayrıntısı her ekranda bundan uzundur → yüklenirken alt bilgi ekran dışında kalır, içerik gelince kaymaz (CLS) */
  min-height: 100vh;
  min-height: 100dvh;
  padding: var(--space-5);
}

.order-page__skeleton-items {
  display: grid;
  gap: var(--space-3);
}

@media (min-width: 720px) {
  .order-page {
    gap: var(--space-6);
  }

  .order-page__title {
    font-size: var(--fs-3xl);
    line-height: 2.5rem;
  }

  .order-page__card,
  .order-page__skeleton {
    padding: var(--space-6) var(--space-8);
  }
}
</style>
