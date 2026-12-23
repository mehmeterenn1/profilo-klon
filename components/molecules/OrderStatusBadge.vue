<script setup lang="ts">
/**
 * OrderStatusBadge — sipariş durumu rozeti (BaseBadge + ikon).
 * received "Sipariş alındı" (mavi) · preparing "Hazırlanıyor" (turuncu) · shipped "Kargoda" (mor)
 * · delivered "Teslim edildi" (yeşil) · cancelled "İptal edildi" (gri).
 * Eşleme `utils/order-status.ts` → ORDER_STATUS_META / getOrderStatusMeta (OrderCard da aynı veriyi kullanır).
 */
import { computed } from 'vue'
import type { OrderStatus } from '~/types'
import { getOrderStatusMeta } from '~/utils/order-status'

const props = defineProps<{
  status: OrderStatus
}>()

/** Bilinmeyen durum (bozuk veri) → "Sipariş alındı" */
const meta = computed(() => getOrderStatusMeta(props.status))
</script>

<template>
  <BaseBadge class="order-status-badge" :class="`order-status-badge--${status}`" :variant="meta.variant" :icon="meta.icon">
    <span class="visually-hidden">Sipariş durumu: </span>{{ meta.label }}
  </BaseBadge>
</template>

<style scoped>
/* Renk/boyut BaseBadge varyantından gelir; esnek satırlarda (kart başlığı) rozet daralmaz */
.order-status-badge {
  flex-shrink: 0;
}

/* Gri rozet açık zeminli (surface-alt) listelerde de seçilebilsin */
.order-status-badge--cancelled {
  box-shadow: inset 0 0 0 1px var(--color-border-strong);
}
</style>
