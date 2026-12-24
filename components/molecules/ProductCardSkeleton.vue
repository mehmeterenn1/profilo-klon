<script setup lang="ts">
/**
 * ProductCardSkeleton — ürün kartı yüklenirken gösterilen iskelet.
 * ProductCard ile aynı kutu (kenarlık, köşe, iç boşluk), aynı 24px blok aralıkları ve aynı satır yükseklikleri:
 * 16:9 başlık alanı (rozet + kalp satırı, görsel) → ayırıcı → kod | puan + başlık → 40×40 ödül kutusu → fiyat sütunu /
 * enerji etiketi → sağa yaslı buton + karşılaştır → içerik gelince yerleşim kaymaz (renk satırı ürüne bağlı olduğundan
 * iskelette yoktur). `layout` ve `comparable` kartla aynıdır ('grid' | 'slider'; false → karşılaştır satırı yok).
 * Dekoratiftir (aria-hidden); "yükleniyor" duyurusunu ızgarayı çizen organizma yapar (aria-busy / canlı bölge).
 */
withDefaults(
  defineProps<{
    /** ProductCard `layout` ile aynı: 'grid' listeleme ızgarası, 'slider' ürün slider'ı (varsayılan) */
    layout?: 'grid' | 'slider'
    /** ProductCard `comparable` ile aynı: false → "Karşılaştırın" satırının yeri ayrılmaz */
    comparable?: boolean
  }>(),
  { layout: 'slider', comparable: true },
)
</script>

<template>
  <div class="product-card-skeleton" :class="`product-card-skeleton--${layout}`" aria-hidden="true">
    <div class="product-card-skeleton__header">
      <div class="product-card-skeleton__top">
        <BaseSkeleton class="product-card-skeleton__badge" width="2rem" height="100%" radius="var(--radius-sm)" />
        <BaseSkeleton class="product-card-skeleton__favorite" variant="circle" width="1.25rem" />
      </div>
      <div class="product-card-skeleton__media">
        <BaseSkeleton variant="rect" radius="var(--radius-sm)" />
      </div>
    </div>

    <span class="product-card-skeleton__divider" />

    <div class="product-card-skeleton__content">
      <div class="product-card-skeleton__heading">
        <div class="product-card-skeleton__meta">
          <BaseSkeleton width="4rem" height="0.75rem" />
          <BaseSkeleton width="3rem" height="0.75rem" />
        </div>
        <div class="product-card-skeleton__title">
          <BaseSkeleton width="90%" height="0.875rem" />
          <BaseSkeleton width="60%" height="0.875rem" />
        </div>
      </div>

      <BaseSkeleton class="product-card-skeleton__award" variant="rect" width="2.5rem" height="2.5rem" radius="var(--radius-md)" />

      <div class="product-card-skeleton__bottom">
        <div class="product-card-skeleton__price-row">
          <BaseSkeleton width="8.25rem" height="1.75rem" />
          <div class="product-card-skeleton__price">
            <BaseSkeleton width="5.5rem" height="1rem" />
            <BaseSkeleton width="3rem" height="0.75rem" />
            <BaseSkeleton width="5.75rem" height="0.75rem" />
          </div>
        </div>

        <div class="product-card-skeleton__footer">
          <BaseSkeleton class="product-card-skeleton__button" variant="rect" height="2rem" />
          <BaseSkeleton v-if="comparable" width="6.8125rem" height="1.5rem" />
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
/* Ölçüler ProductCard ile birebir: aynı kutu, iç boşluk, blok aralıkları ve satır yükseklikleri */
.product-card-skeleton {
  --product-card-top-height: 1.5rem;
  --product-card-meta-height: 1rem;

  display: flex;
  flex-direction: column;
  gap: var(--space-6);
  height: 100%;
  min-width: 0;
  padding: var(--space-4);
  border: 1px solid var(--color-border-soft);
  border-radius: var(--radius-md);
  background: var(--color-surface);
}

.product-card-skeleton--slider {
  --product-card-top-height: 1.25rem;
  --product-card-meta-height: 2rem;
}

.product-card-skeleton__header {
  display: flex;
  flex-direction: column;
  gap: var(--space-1);
  aspect-ratio: 1.778 / 1;
}

.product-card-skeleton__top {
  display: flex;
  flex-shrink: 0;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-3);
  height: var(--product-card-top-height);
}

.product-card-skeleton__media {
  display: grid;
  flex: 1 1 0;
  min-height: 0;
}

.product-card-skeleton__divider {
  display: block;
  flex-shrink: 0;
  border-top: 1px solid var(--color-border-soft);
}

.product-card-skeleton__content {
  display: flex;
  flex: 1 1 auto;
  flex-direction: column;
  gap: var(--space-6);
}

.product-card-skeleton__heading {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
}

.product-card-skeleton__meta {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  min-height: var(--product-card-meta-height);
}

/*
 * Başlık yeri iki satır: listeleme 2 × 20px, slider 2 × 24px (≥1200 ikisi de 2 × 28px). Slider kartları izdeki en uzun
 * karta eşitlendiğinden (Profilo başlıkları çoğunlukla iki satır) iskelet de iki satırlık yer ayırır.
 */
.product-card-skeleton__title {
  display: flex;
  flex-direction: column;
  justify-content: space-around;
  min-height: 2.5rem;
}

.product-card-skeleton--slider .product-card-skeleton__title {
  min-height: 3rem;
}

.product-card-skeleton__bottom {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
  margin-top: auto;
}

.product-card-skeleton--grid .product-card-skeleton__bottom {
  display: contents;
}

/* Slider kartı gibi fiyattan önce fazladan 24px (Profilo'nun boş ara öğesi) */
.product-card-skeleton--slider .product-card-skeleton__bottom {
  padding-top: var(--space-6);
}

.product-card-skeleton .product-card-skeleton__award {
  flex-shrink: 0;
}

.product-card-skeleton__price-row {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: var(--space-4);
}

/* Fiyat sütunu 72px: 24 + 4 + 16 + 12 + 16 */
.product-card-skeleton__price {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  justify-content: space-between;
  height: 4.5rem;
  padding-block: var(--space-1) 0.125rem;
}

.product-card-skeleton__footer {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: var(--space-4);
}

.product-card-skeleton--grid .product-card-skeleton__footer {
  margin-top: auto;
}

.product-card-skeleton .product-card-skeleton__button {
  width: 100%;
  min-height: 2rem;
}

@media (min-width: 720px) {
  .product-card-skeleton--grid .product-card-skeleton__button {
    width: calc(50% - var(--space-2));
  }

  .product-card-skeleton--slider {
    --product-card-meta-height: 3rem;
  }

  .product-card-skeleton--slider .product-card-skeleton__bottom {
    gap: var(--space-6);
  }
}

@media (min-width: 1200px) {
  .product-card-skeleton {
    padding: var(--space-6);
  }

  .product-card-skeleton--grid {
    --product-card-meta-height: 1.25rem;
  }

  .product-card-skeleton--grid .product-card-skeleton__title,
  .product-card-skeleton--slider .product-card-skeleton__title {
    min-height: 3.5rem;
  }
}
</style>
