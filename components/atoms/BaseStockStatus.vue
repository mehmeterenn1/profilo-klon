<script setup lang="ts">
/**
 * BaseStockStatus — renkli nokta + stok metni.
 * in_stock → "Stokta mevcut" (yeşil), low_stock → "Sınırlı stok" veya adet biliniyorsa "Son N ürün" (turuncu),
 * out_of_stock → "Stokta yok" (gri).
 * `tone="muted"`: metin gri + normal ağırlık (renk yalnız noktada — ürün kartı); `dot="end"`: nokta metnin sağında.
 */
import { computed } from 'vue'
import type { StockStatus } from '~/types'

const props = withDefaults(
  defineProps<{
    status: StockStatus
    quantity?: number
    tone?: 'status' | 'muted'
    dot?: 'start' | 'end'
  }>(),
  { quantity: undefined, tone: 'status', dot: 'start' },
)

const text = computed(() => {
  switch (props.status) {
    case 'in_stock':
      return 'Stokta mevcut'
    case 'low_stock':
      return props.quantity !== undefined && Number.isFinite(props.quantity) && props.quantity > 0
        ? `Son ${Math.floor(props.quantity)} ürün`
        : 'Sınırlı stok'
    case 'out_of_stock':
      return 'Stokta yok'
    default:
      return ''
  }
})
</script>

<template>
  <span
    class="base-stock-status"
    :class="[
      `base-stock-status--${status}`,
      { 'base-stock-status--muted': tone === 'muted', 'base-stock-status--dot-end': dot === 'end' },
    ]"
  >
    <span class="base-stock-status__dot" aria-hidden="true" />
    <span class="base-stock-status__text">{{ text }}</span>
  </span>
</template>

<style scoped>
.base-stock-status {
  display: inline-flex;
  align-items: center;
  gap: var(--space-2);
  font-size: var(--fs-sm);
  font-weight: var(--fw-semibold);
  line-height: var(--lh-tight);
}

.base-stock-status__dot {
  flex-shrink: 0;
  width: 0.5rem;
  height: 0.5rem;
  border-radius: 50%;
}

.base-stock-status--in_stock {
  color: var(--color-success-text);
}

.base-stock-status--in_stock .base-stock-status__dot {
  background: var(--color-success);
}

.base-stock-status--low_stock {
  color: var(--color-primary-strong);
}

.base-stock-status--low_stock .base-stock-status__dot {
  background: var(--color-primary);
}

.base-stock-status--out_of_stock {
  color: var(--color-text-secondary);
}

.base-stock-status--out_of_stock .base-stock-status__dot {
  background: var(--color-text-muted);
}

/* Sessiz ton (ürün kartı): gri metin, durum rengi yalnız noktada */
.base-stock-status--muted {
  color: var(--color-text-secondary);
  font-size: 0.8125rem;
  font-weight: var(--fw-regular);
}

.base-stock-status--dot-end {
  flex-direction: row-reverse;
}

.base-stock-status--dot-end .base-stock-status__dot {
  width: 0.75rem;
  height: 0.75rem;
}
</style>
