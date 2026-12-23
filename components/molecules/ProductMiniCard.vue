<script setup lang="ts">
/**
 * ProductMiniCard — küçük yatay ürün satırı (arama önerileri, son bakılanlar, karşılaştırma çubuğu, yorum/sipariş listeleri).
 * 56px kare görsel + ad (en fazla 2 satır) + fiyat + isteğe bağlı `meta` metni + sağda `actions` slot'u.
 * `to` verilirse ad bir NuxtLink olur ve "genişletilmiş bağlantı" ile kartın tamamı tıklanabilir;
 * `actions` slot'undaki düğmeler bağlantının üstünde kalır (iç içe etkileşimli öğe oluşmaz).
 */
import type { ProductSummary } from '~/types'

withDefaults(
  defineProps<{
    product: Pick<ProductSummary, 'id' | 'name' | 'image' | 'price'>
    to?: string
    meta?: string
  }>(),
  { to: undefined, meta: undefined },
)
</script>

<template>
  <div class="product-mini-card" :class="{ 'product-mini-card--linked': Boolean(to) }">
    <span class="product-mini-card__media">
      <BaseImage :src="product.image" alt="" ratio="1/1" fit="contain" />
    </span>

    <div class="product-mini-card__body">
      <NuxtLink v-if="to" :to="to" class="product-mini-card__name product-mini-card__link">{{ product.name }}</NuxtLink>
      <p v-else class="product-mini-card__name">{{ product.name }}</p>
      <div class="product-mini-card__info">
        <BasePrice class="product-mini-card__price" :amount="product.price" />
        <span v-if="meta" class="product-mini-card__meta">{{ meta }}</span>
      </div>
    </div>

    <div v-if="$slots.actions" class="product-mini-card__actions">
      <slot name="actions" />
    </div>
  </div>
</template>

<style scoped>
.product-mini-card {
  position: relative;
  display: flex;
  align-items: center;
  gap: var(--space-3);
  min-width: 0;
  padding: var(--space-2);
  border-radius: var(--radius-sm);
  color: var(--color-text);
  transition: background-color var(--transition-fast);
}

.product-mini-card__media {
  flex-shrink: 0;
  width: 3.5rem;
  height: 3.5rem;
  overflow: hidden;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-sm);
  background: var(--color-surface);
}

.product-mini-card__body {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: var(--space-1);
  min-width: 0;
}

.product-mini-card__name {
  display: -webkit-box;
  overflow: hidden;
  margin: 0;
  color: var(--color-text);
  font-size: var(--fs-sm);
  font-weight: var(--fw-semibold);
  line-height: 1.3;
  overflow-wrap: anywhere;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
  line-clamp: 2;
}

.product-mini-card__link {
  color: var(--color-brand);
}

/* Genişletilmiş bağlantı: kartın tamamı tıklanabilir, odak halkası kartı çevreler */
.product-mini-card__link::after {
  content: '';
  position: absolute;
  inset: 0;
  border-radius: var(--radius-sm);
}

.product-mini-card__link:focus-visible {
  box-shadow: none;
}

.product-mini-card__link:focus-visible::after {
  box-shadow: var(--focus-ring);
}

.product-mini-card__info {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: var(--space-1) var(--space-3);
}

.product-mini-card__price {
  font-size: var(--fs-sm);
}

.product-mini-card__meta {
  color: var(--color-text-secondary);
  font-size: var(--fs-xs);
  line-height: var(--lh-tight);
}

.product-mini-card__actions {
  position: relative;
  z-index: 1;
  display: flex;
  flex-shrink: 0;
  align-items: center;
  gap: var(--space-1);
}

@media (hover: hover) {
  .product-mini-card--linked:hover {
    background: var(--color-surface-alt);
  }

  .product-mini-card--linked:hover .product-mini-card__link {
    text-decoration: underline;
    text-underline-offset: 0.15em;
  }
}
</style>
