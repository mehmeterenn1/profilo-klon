<script setup lang="ts">
/**
 * ProductPrice — ürün fiyat bloğu (satın alma kutusu, sticky ürün çubuğu, karşılaştırma tablosu; ürün kartı aynı kuralı
 * atomlarla kendisi çizer).
 * - İndirim varsa: üstte üstü çizili eski fiyat + mor "%N" rozeti, altında mor indirimli fiyat.
 * - İndirim yoksa: normal fiyat (koyu metin, yarı kalın).
 * - `discountRate` verilmezse oran eski/yeni fiyattan hesaplanır; eski fiyat yeni fiyattan büyük değilse indirim yok sayılır.
 * - `showVatNote` → fiyatın yanında gri "KDV dahil" notu (Profilo kartlarındaki gibi; `lg`'de fiyatın altındaki satırda).
 * - Boyutlar: sm (sepet/özet satırı), md (ürün kartı), lg (ürün detayı — Profilo satın alma kutusu gibi sakin: 20px yarı kalın
 *   fiyat, altında 12px "KDV dahil"; tüm kırılımlarda aynı).
 * - İndirim kararı `utils/price.ts` → resolvePriceDisplay (ProductCard da aynı fonksiyonu kullanır).
 */
import { computed } from 'vue'
import { resolvePriceDisplay } from '~/utils/price'

const props = withDefaults(
  defineProps<{
    price: number
    oldPrice?: number | null
    discountRate?: number | null
    size?: 'sm' | 'md' | 'lg'
    showVatNote?: boolean
  }>(),
  { oldPrice: null, discountRate: null, size: 'md', showVatNote: false },
)

const display = computed(() => resolvePriceDisplay(props.price, props.oldPrice, props.discountRate))
const currentPrice = computed(() => display.value.current)
/** Gösterilecek eski fiyat; geçerli bir indirim yoksa null */
const previousPrice = computed(() => display.value.previous)
/** Tam sayı indirim yüzdesi ("%10"); hesaplanamıyorsa null */
const rate = computed(() => display.value.rate)
</script>

<template>
  <div
    class="product-price"
    :class="[`product-price--${size}`, { 'product-price--discounted': previousPrice !== null }]"
  >
    <div v-if="previousPrice !== null" class="product-price__previous">
      <BasePrice :amount="previousPrice" variant="old" />
      <BaseBadge v-if="rate !== null" class="product-price__rate" variant="purple" size="sm">
        %{{ rate }}<span class="visually-hidden"> indirim</span>
      </BaseBadge>
    </div>
    <p class="product-price__current">
      <BasePrice
        class="product-price__amount"
        :amount="currentPrice"
        :variant="previousPrice !== null ? 'discount' : 'default'"
      />
      <span v-if="showVatNote" class="product-price__vat">KDV dahil</span>
    </p>
  </div>
</template>

<style scoped>
.product-price {
  display: flex;
  flex-direction: column;
  gap: 0.125rem;
  min-width: 0;
}

.product-price__previous {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-2);
  min-height: 1.25rem;
}

.product-price__current {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  column-gap: var(--space-2);
  row-gap: 0.125rem;
  margin: 0;
}

/* md (ürün kartı): mobilde 2 sütunlu ızgarada taşmasın diye bir kademe küçük başlar */
.product-price__amount {
  font-size: var(--fs-lg);
}

.product-price--sm .product-price__amount {
  font-size: var(--fs-md);
}

/* lg (ürün detayı): tüm kırılımlarda 20px; "KDV dahil" alt satırda */
.product-price--lg .product-price__amount {
  font-size: var(--fs-lg);
}

.product-price--lg .product-price__current {
  row-gap: var(--space-1);
}

.product-price__vat {
  color: var(--color-text-secondary);
  font-size: var(--fs-xs);
  line-height: var(--lh-tight);
  white-space: nowrap;
}

.product-price--lg .product-price__vat {
  flex-basis: 100%;
}

@media (min-width: 720px) {
  .product-price__amount {
    font-size: var(--fs-xl);
  }

  .product-price--sm .product-price__amount {
    font-size: var(--fs-md);
  }
}
</style>
