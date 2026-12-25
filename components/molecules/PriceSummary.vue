<script setup lang="ts">
/**
 * PriceSummary — sepet/ödeme "Sipariş Özeti" kutusu.
 * Satırlar: Ürünler toplamı (indirim öncesi: ara toplam + ürün indirimi), yeşil "Ürün indirimi −₺X",
 * kupon indirimi (kod ile; tutar sağlanmıyorsa "Uygulanmadı"), kargo ("Ücretsiz" yeşil veya tutar), ayırıcı ve
 * büyük "Toplam (KDV dahil)". Hesap: (ara toplam + ürün indirimi) − ürün indirimi − kupon + kargo = toplam.
 * `footer` slot'u CTA'lar ("Alışverişi Tamamla") ve notlar içindir.
 */
import { computed, useId } from 'vue'
import type { CartTotals } from '~/types'
import { roundMoney } from '~/utils/cart'
import { formatPrice } from '~/utils/format'

const props = withDefaults(
  defineProps<{
    totals: CartTotals
    couponCode?: string | null
    title?: string
  }>(),
  { couponCode: null, title: 'Sipariş Özeti' },
)

const titleId = useId()

const productDiscount = computed(() => Math.max(0, props.totals.productDiscount))
const couponDiscount = computed(() => Math.max(0, props.totals.couponDiscount))
/** İndirim öncesi ürün toplamı */
const grossSubtotal = computed(() => roundMoney(props.totals.subtotal + productDiscount.value))
const couponLabel = computed(() => (props.couponCode ? `Kupon indirimi (${props.couponCode})` : 'Kupon indirimi'))
const showCoupon = computed(() => Boolean(props.couponCode) || couponDiscount.value > 0)
const freeShipping = computed(() => props.totals.itemCount > 0 && props.totals.shipping <= 0)

function negative(amount: number): string {
  return `−${formatPrice(amount)}`
}
</script>

<template>
  <section class="price-summary" :aria-labelledby="titleId">
    <h2 :id="titleId" class="price-summary__title">{{ title }}</h2>

    <dl class="price-summary__rows">
      <div class="price-summary__row">
        <dt>Ürünler toplamı ({{ totals.itemCount }} ürün)</dt>
        <dd><BasePrice :amount="grossSubtotal" /></dd>
      </div>
      <div v-if="productDiscount > 0" class="price-summary__row price-summary__row--saving">
        <dt>Ürün indirimi</dt>
        <dd>{{ negative(productDiscount) }}</dd>
      </div>
      <div
        v-if="showCoupon"
        class="price-summary__row"
        :class="{ 'price-summary__row--saving': couponDiscount > 0 }"
      >
        <dt>{{ couponLabel }}</dt>
        <dd>
          <template v-if="couponDiscount > 0">{{ negative(couponDiscount) }}</template>
          <span v-else class="price-summary__muted">Uygulanmadı</span>
        </dd>
      </div>
      <div class="price-summary__row" :class="{ 'price-summary__row--saving': freeShipping }">
        <dt>Kargo</dt>
        <dd>
          <template v-if="freeShipping">Ücretsiz</template>
          <BasePrice v-else :amount="totals.shipping" />
        </dd>
      </div>
      <div class="price-summary__row price-summary__row--total">
        <dt>Toplam <span class="price-summary__vat">(KDV dahil)</span></dt>
        <dd><BasePrice :amount="totals.total" /></dd>
      </div>
    </dl>

    <div v-if="$slots.footer" class="price-summary__footer">
      <slot name="footer" />
    </div>
  </section>
</template>

<style scoped>
.price-summary {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
  min-width: 0;
  padding: var(--space-5);
  border-radius: var(--radius-sm);
  background: var(--color-surface);
  color: var(--color-text);
}

.price-summary__title {
  font-size: var(--fs-lg);
  font-weight: var(--fw-semibold);
  line-height: var(--lh-tight);
}

.price-summary__rows {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
  margin: 0;
}

.price-summary__row {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: var(--space-4);
  font-size: var(--fs-sm);
  line-height: var(--lh-tight);
}

.price-summary__row dt {
  min-width: 0;
  color: var(--color-text-secondary);
}

.price-summary__row dd {
  flex-shrink: 0;
  margin: 0;
  font-weight: var(--fw-semibold);
  text-align: right;
  white-space: nowrap;
  font-variant-numeric: tabular-nums;
}

.price-summary__row--saving dd {
  color: var(--color-success-text);
}

.price-summary__muted {
  color: var(--color-text-secondary);
  font-weight: var(--fw-regular);
}

/* Ayırıcı + büyük toplam satırı */
.price-summary__row--total {
  align-items: center;
  margin-top: var(--space-1);
  padding-top: var(--space-4);
  border-top: 1px solid var(--color-border);
}

.price-summary__row--total dt {
  color: var(--color-text);
  font-size: var(--fs-md);
  font-weight: var(--fw-semibold);
}

.price-summary__row--total dd {
  font-size: var(--fs-xl);
}

.price-summary__vat {
  color: var(--color-text-secondary);
  font-size: var(--fs-xs);
  font-weight: var(--fw-regular);
}

.price-summary__footer {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
}

@media (min-width: 1200px) {
  .price-summary {
    padding: var(--space-6);
  }

  .price-summary__row--total dd {
    font-size: var(--fs-2xl);
  }
}
</style>
