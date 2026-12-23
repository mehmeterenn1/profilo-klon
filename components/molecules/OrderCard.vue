<script setup lang="ts">
/**
 * OrderCard — "Siparişlerim" listesindeki sipariş özeti.
 * Sipariş no + tarih + durum rozeti, ürün görselleri (ilk 4, fazlası "+N"), ürün adedi, toplam tutar ve
 * "Detayı Gör" bağlantısı (/account/orders/<id>).
 * Durum rozeti BaseBadge ile çizilir (moleküller birbirini kullanmaz); etiket/renk/ikon OrderStatusBadge ile aynı
 * kaynaktan gelir: utils/order-status.ts → getOrderStatusMeta.
 */
import { computed, useId } from 'vue'
import type { Order } from '~/types'
import { formatDate } from '~/utils/format'
import { getOrderStatusMeta } from '~/utils/order-status'

const props = defineProps<{
  order: Order
}>()

const MAX_THUMBNAILS = 4

const titleId = useId()

const detailUrl = computed(() => `/account/orders/${encodeURIComponent(props.order.id)}`)
const visibleItems = computed(() => props.order.items.slice(0, MAX_THUMBNAILS))
const hiddenCount = computed(() => Math.max(0, props.order.items.length - MAX_THUMBNAILS))
const itemCount = computed(() =>
  props.order.items.reduce((sum, item) => sum + (Number.isFinite(item.quantity) ? Math.max(0, item.quantity) : 0), 0),
)
const dateText = computed(() => formatDate(props.order.createdAt, true))
const statusMeta = computed(() => getOrderStatusMeta(props.order.status))
</script>

<template>
  <article class="order-card" :aria-labelledby="titleId">
    <header class="order-card__header">
      <div class="order-card__heading">
        <h3 :id="titleId" class="order-card__number">
          <span class="order-card__number-label">Sipariş No:</span> {{ order.orderNumber }}
        </h3>
        <p v-if="dateText" class="order-card__date">
          <BaseIcon name="calendar" :size="16" />
          <time :datetime="order.createdAt">{{ dateText }}</time>
        </p>
      </div>
      <BaseBadge
        class="order-card__status"
        :class="`order-card__status--${order.status}`"
        :variant="statusMeta.variant"
        :icon="statusMeta.icon"
      >
        <span class="visually-hidden">Sipariş durumu: </span>{{ statusMeta.label }}
      </BaseBadge>
    </header>

    <ul class="order-card__items" aria-label="Siparişteki ürünler">
      <li v-for="item in visibleItems" :key="item.productId" class="order-card__thumb">
        <BaseImage :src="item.image" :alt="item.quantity > 1 ? `${item.name} (${item.quantity} adet)` : item.name" ratio="1/1" fit="contain" />
      </li>
      <li v-if="hiddenCount > 0" class="order-card__thumb order-card__thumb--more">
        +{{ hiddenCount }}<span class="visually-hidden"> ürün daha</span>
      </li>
    </ul>

    <footer class="order-card__footer">
      <p class="order-card__summary">
        <span class="order-card__count">{{ itemCount }} ürün</span>
        <span class="order-card__total">
          <span class="order-card__total-label">Toplam:</span>
          <BasePrice :amount="order.totals.total" />
        </span>
      </p>
      <BaseButton class="order-card__cta" :to="detailUrl" variant="outline" icon-right="chevron-right">
        Detayı Gör<span class="visually-hidden">: {{ order.orderNumber }}</span>
      </BaseButton>
    </footer>
  </article>
</template>

<style scoped>
.order-card {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
  min-width: 0;
  padding: var(--space-5);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-sm);
  background: var(--color-surface);
  color: var(--color-text);
  transition: box-shadow var(--transition);
}

@media (hover: hover) {
  .order-card:hover {
    box-shadow: var(--shadow-sm);
  }
}

.order-card__header {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-start;
  justify-content: space-between;
  gap: var(--space-2) var(--space-4);
}

.order-card__heading {
  display: flex;
  flex-direction: column;
  gap: var(--space-1);
  min-width: 0;
}

.order-card__number {
  font-size: var(--fs-md);
  font-weight: var(--fw-semibold);
  line-height: var(--lh-tight);
  overflow-wrap: anywhere;
}

.order-card__number-label {
  color: var(--color-text-secondary);
  font-weight: var(--fw-regular);
}

/* Durum rozeti: esnek başlık satırında daralmaz; gri (iptal) rozet açık zeminde de seçilebilsin */
.order-card__status {
  flex-shrink: 0;
}

.order-card__status--cancelled {
  box-shadow: inset 0 0 0 1px var(--color-border-strong);
}

.order-card__date {
  display: inline-flex;
  align-items: center;
  gap: var(--space-1);
  color: var(--color-text-secondary);
  font-size: var(--fs-xs);
  line-height: var(--lh-tight);
}

/* ---- Ürün görselleri ---- */
.order-card__items {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-2);
}

/* Mobilde 48px: 4 görsel + "+N" kutusu dar ekranda tek satıra sığar */
.order-card__thumb {
  width: 3rem;
  height: 3rem;
  overflow: hidden;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-sm);
  background: var(--color-surface);
}

.order-card__thumb--more {
  display: flex;
  align-items: center;
  justify-content: center;
  background: var(--color-surface-alt);
  color: var(--color-brand);
  font-size: var(--fs-sm);
  font-weight: var(--fw-semibold);
}

/* ---- Toplam + detay ---- */
.order-card__footer {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
  padding-top: var(--space-4);
  border-top: 1px solid var(--color-border);
}

.order-card__summary {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  justify-content: space-between;
  gap: var(--space-1) var(--space-4);
  margin: 0;
}

.order-card__count {
  color: var(--color-text-secondary);
  font-size: var(--fs-sm);
}

.order-card__total {
  display: inline-flex;
  align-items: baseline;
  gap: var(--space-2);
  font-size: var(--fs-lg);
}

.order-card__total-label {
  color: var(--color-text-secondary);
  font-size: var(--fs-sm);
}

@media (min-width: 720px) {
  .order-card__footer {
    flex-direction: row;
    align-items: center;
    justify-content: space-between;
  }

  .order-card__summary {
    justify-content: flex-start;
    gap: var(--space-1) var(--space-6);
  }

  .order-card__thumb {
    width: 4rem;
    height: 4rem;
  }
}
</style>
