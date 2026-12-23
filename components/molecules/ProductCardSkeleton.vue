<script setup lang="ts">
/**
 * ProductCardSkeleton — ürün kartı yüklenirken gösterilen iskelet.
 * ProductCard ile aynı iç boşlukları ve blok sıralamasını kullanır (rozet + kalp, kare görsel, ayırıcı, kod | puan,
 * iki satır başlık, özellik çipi, solda enerji etiketi + sağda fiyat sütunu, sağa yaslı buton + karşılaştır)
 * → içerik gelince yerleşim kaymaz.
 * Dekoratiftir (aria-hidden); "yükleniyor" duyurusunu ızgarayı çizen organizma yapar (aria-busy / canlı bölge).
 */
</script>

<template>
  <div class="product-card-skeleton" aria-hidden="true">
    <div class="product-card-skeleton__top">
      <BaseSkeleton class="product-card-skeleton__badge" width="5.5rem" height="1.5rem" radius="2px" />
      <BaseSkeleton class="product-card-skeleton__favorite" variant="circle" width="2.25rem" />
    </div>

    <div class="product-card-skeleton__media">
      <BaseSkeleton variant="rect" radius="var(--radius-sm)" />
    </div>

    <span class="product-card-skeleton__divider" />

    <div class="product-card-skeleton__meta">
      <BaseSkeleton width="30%" height="0.75rem" />
      <BaseSkeleton width="22%" height="1rem" />
    </div>

    <div class="product-card-skeleton__title">
      <BaseSkeleton width="90%" height="1.125rem" />
      <BaseSkeleton width="60%" height="1.125rem" />
    </div>

    <BaseSkeleton class="product-card-skeleton__spec" width="70%" height="1.5rem" />

    <div class="product-card-skeleton__info">
      <BaseSkeleton width="9rem" height="1.5rem" />
      <div class="product-card-skeleton__price">
        <BaseSkeleton width="6rem" height="1.125rem" />
        <BaseSkeleton width="3.5rem" height="0.75rem" />
        <BaseSkeleton width="6rem" height="0.875rem" />
      </div>
    </div>

    <div class="product-card-skeleton__actions">
      <BaseSkeleton class="product-card-skeleton__button" variant="rect" height="2rem" />
      <div class="product-card-skeleton__compare">
        <BaseSkeleton width="7.5rem" height="1.5rem" />
      </div>
    </div>
  </div>
</template>

<style scoped>
/* Ölçüler ProductCard ile birebir: aynı padding, satır aralıkları ve minimum yükseklikler */
.product-card-skeleton {
  display: flex;
  flex-direction: column;
  height: 100%;
  min-width: 0;
  padding: var(--space-4) var(--space-4) var(--space-2);
  border-radius: var(--radius-sm);
  background: var(--color-surface);
}

.product-card-skeleton__top {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: var(--space-2);
  min-height: 2.25rem;
}

.product-card-skeleton .product-card-skeleton__badge {
  margin-top: var(--space-1);
}

.product-card-skeleton .product-card-skeleton__favorite {
  margin: calc(var(--space-1) * -1) calc(var(--space-2) * -1) 0 0;
}

/* Izgara öğesi olarak iskelet kare alanı tamamen doldurur (yüzde yükseklik aspect-ratio'ya bağlı kalmaz) */
.product-card-skeleton__media {
  display: grid;
  aspect-ratio: 1 / 1;
  margin-top: var(--space-2);
}

.product-card-skeleton__divider {
  display: block;
  margin-top: var(--space-4);
  border-top: 1px solid var(--color-border);
}

.product-card-skeleton__meta {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  margin-top: var(--space-4);
}

.product-card-skeleton__title {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
  margin-top: var(--space-3);
}

.product-card-skeleton .product-card-skeleton__spec {
  margin-top: var(--space-4);
}

.product-card-skeleton__info {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: var(--space-3);
  margin-top: var(--space-5);
}

.product-card-skeleton__price {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: var(--space-2);
}

.product-card-skeleton__actions {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: var(--space-2);
  margin-top: auto;
  padding-top: var(--space-6);
}

.product-card-skeleton .product-card-skeleton__button {
  width: 100%;
  min-height: 2rem;
}

.product-card-skeleton__compare {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  min-height: 2.75rem;
}

@media (min-width: 720px) {
  .product-card-skeleton {
    padding: var(--space-6) var(--space-6) var(--space-3);
  }

  .product-card-skeleton .product-card-skeleton__button {
    width: min(100%, 11.0625rem);
  }
}
</style>
