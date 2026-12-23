<script setup lang="ts">
/**
 * BasePrice — ₺ biçimli fiyat (formatPrice → "₺54.900,00").
 * - default / discount: yazı boyutunu kapsayıcıdan devralır (kart, detay, sepet satırı kendi boyutunu verir).
 * - old: üstü çizili gri, ekran okuyucu için "Önceki fiyat" öneki.
 * - discount: mor (--color-purple) yarı kalın, "İndirimli fiyat" öneki.
 * - large: ürün detayı ana fiyatı (--fs-2xl); small: sepet/özet satırları (--fs-sm).
 */
import { computed } from 'vue'
import { formatPrice } from '~/utils/format'

const props = withDefaults(
  defineProps<{
    amount: number
    variant?: 'default' | 'discount' | 'old' | 'large' | 'small'
  }>(),
  { variant: 'default' },
)

const formatted = computed(() => formatPrice(Number.isFinite(props.amount) ? props.amount : 0))
</script>

<template>
  <span class="base-price" :class="`base-price--${variant}`">
    <template v-if="variant === 'old'">
      <span class="visually-hidden">Önceki fiyat: </span>
      <del class="base-price__old">{{ formatted }}</del>
    </template>
    <template v-else-if="variant === 'discount'">
      <span class="visually-hidden">İndirimli fiyat: </span>{{ formatted }}
    </template>
    <template v-else>{{ formatted }}</template>
  </span>
</template>

<style scoped>
.base-price {
  display: inline-block;
  color: var(--color-text);
  font-weight: var(--fw-semibold);
  line-height: var(--lh-tight);
  white-space: nowrap;
  font-variant-numeric: tabular-nums;
}

.base-price--discount {
  color: var(--color-purple);
}

.base-price--old {
  color: var(--color-text-muted);
  font-size: var(--fs-sm);
  font-weight: var(--fw-regular);
}

.base-price__old {
  text-decoration: line-through;
  text-decoration-thickness: 1px;
}

.base-price--large {
  font-size: var(--fs-2xl);
}

.base-price--small {
  font-size: var(--fs-sm);
}
</style>
