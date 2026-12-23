<script setup lang="ts">
/**
 * CheckoutSummary — sepet ve ödeme sayfalarının sağ sütunundaki "Sipariş Özeti" kutusu.
 *
 * - `PriceSummary` (ürünler toplamı, indirimler, kargo, KDV dahil toplam) + `cta` slot'u (ör. "Alışverişi Tamamla").
 * - `showCoupon` → indirim kodu formu (`cart.applyCoupon` / `cart.removeCoupon`; hata mesajı formun altında) ve
 *   demo kupon ipuçları (koda tıklamak kodu uygular).
 * - `showItems` → sepetteki ürünlerin küçük listesi (ödeme adımları).
 * - Masaüstünde (≥1200px) kutu kaydırmada yapışkandır (sticky).
 * Toplamlar dışarıdan gelir: sepette `cart.totals` (standart kargo), ödemede `checkout.totals` (seçili kargo).
 */
import { computed, ref, useId } from 'vue'
import type { CartTotals, CouponType } from '~/types'
import { roundMoney } from '~/utils/cart'
import { formatPrice } from '~/utils/format'

withDefaults(
  defineProps<{
    totals: CartTotals
    showCoupon?: boolean
    showItems?: boolean
  }>(),
  { showCoupon: false, showItems: false },
)

defineSlots<{
  cta?: () => unknown
}>()

/**
 * Demo kupon ipuçları — server-api/data/coupons.json ile aynı kodlar (API'de liste ucu yok; doğrulama yine
 * GET /api/coupons/:code ile yapılır).
 */
const DEMO_COUPONS: { code: string; type: CouponType; value: number; minAmount: number }[] = [
  { code: 'PROFILO10', type: 'percent', value: 10, minAmount: 5000 },
  { code: 'HOSGELDIN500', type: 'fixed', value: 500, minAmount: 3000 },
  { code: 'KAHVE15', type: 'percent', value: 15, minAmount: 1000 },
]

const cart = useCartStore()

const itemsTitleId = useId()
const hintsId = useId()

const couponLoading = ref(false)
const couponError = ref<string | undefined>(undefined)
const appliedCode = computed(() => cart.coupon?.code ?? null)
const items = computed(() => cart.items)

function couponBenefit(coupon: { type: CouponType; value: number }): string {
  return coupon.type === 'percent' ? `%${coupon.value} indirim` : `${formatPrice(coupon.value)} indirim`
}

/** Kupon ara toplamı karşılıyor mu (ipucu listesinde soluk gösterim için) */
function meetsMinimum(minAmount: number): boolean {
  return cart.subtotal >= minAmount
}

async function applyCoupon(code: string): Promise<void> {
  if (couponLoading.value) return
  couponLoading.value = true
  couponError.value = undefined
  try {
    await cart.applyCoupon(code)
  } catch (cause) {
    couponError.value = cause instanceof Error ? cause.message : 'İndirim kodu uygulanamadı. Lütfen tekrar deneyin.'
  } finally {
    couponLoading.value = false
  }
}

function removeCoupon(): void {
  cart.removeCoupon()
  couponError.value = undefined
}

function lineMeta(quantity: number, price: number): string {
  return `${quantity} adet · ${formatPrice(roundMoney(price * quantity))}`
}
</script>

<template>
  <aside class="checkout-summary" aria-label="Sipariş özeti">
    <div class="checkout-summary__box">
      <PriceSummary :totals="totals" :coupon-code="appliedCode">
        <template v-if="showCoupon || $slots.cta" #footer>
          <div v-if="$slots.cta" class="checkout-summary__cta">
            <slot name="cta" />
          </div>

          <div v-if="showCoupon" class="checkout-summary__coupon">
            <CouponForm
              :applied-code="appliedCode"
              :loading="couponLoading"
              :error="couponError"
              @apply="applyCoupon"
              @remove="removeCoupon"
            />

            <div v-if="!appliedCode" class="checkout-summary__hints">
              <p :id="hintsId" class="checkout-summary__hints-title">
                <BaseIcon name="tag" :size="16" />
                Demo indirim kodları
              </p>
              <ul class="checkout-summary__hint-list" :aria-labelledby="hintsId">
                <li v-for="coupon in DEMO_COUPONS" :key="coupon.code" class="checkout-summary__hint">
                  <button
                    type="button"
                    class="checkout-summary__hint-code"
                    :class="{ 'checkout-summary__hint-code--inactive': !meetsMinimum(coupon.minAmount) }"
                    :disabled="couponLoading"
                    :aria-label="`${coupon.code} kodunu uygula: ${couponBenefit(coupon)}, en az ${formatPrice(coupon.minAmount)} alışverişte`"
                    @click="applyCoupon(coupon.code)"
                  >
                    {{ coupon.code }}
                  </button>
                  <span class="checkout-summary__hint-text">
                    {{ couponBenefit(coupon) }} · en az {{ formatPrice(coupon.minAmount) }}
                  </span>
                </li>
              </ul>
            </div>
          </div>
        </template>
      </PriceSummary>
    </div>

    <section v-if="showItems && items.length > 0" class="checkout-summary__items" :aria-labelledby="itemsTitleId">
      <h2 :id="itemsTitleId" class="checkout-summary__items-title">
        Sepetinizdeki ürünler <span class="checkout-summary__count">({{ totals.itemCount }})</span>
      </h2>
      <ul class="checkout-summary__item-list">
        <li v-for="item in items" :key="item.productId">
          <ProductMiniCard
            :product="{ id: item.productId, name: item.name, image: item.image, price: item.price }"
            :to="`/product/${encodeURIComponent(item.productId)}`"
            :meta="lineMeta(item.quantity, item.price)"
          />
        </li>
      </ul>
      <NuxtLink to="/cart" class="checkout-summary__edit">
        <BaseIcon name="edit" :size="16" />
        Sepeti düzenle
      </NuxtLink>
    </section>
  </aside>
</template>

<style scoped>
.checkout-summary {
  --checkout-summary-top: calc(var(--header-height-compact) + var(--space-4));

  display: flex;
  flex-direction: column;
  gap: var(--space-4);
  min-width: 0;
}

.checkout-summary__box {
  overflow: hidden;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-sm);
  background: var(--color-surface);
}

.checkout-summary__cta {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
}

.checkout-summary__coupon {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
  padding-top: var(--space-4);
  border-top: 1px solid var(--color-border);
}

.checkout-summary__hints {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
  padding: var(--space-3);
  border-radius: var(--radius-sm);
  background: var(--color-surface-alt);
}

.checkout-summary__hints-title {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  color: var(--color-text);
  font-size: var(--fs-xs);
  font-weight: var(--fw-semibold);
  letter-spacing: 0.02em;
  text-transform: uppercase;
}

.checkout-summary__hint-list {
  display: flex;
  flex-direction: column;
  gap: var(--space-1);
}

.checkout-summary__hint {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0 var(--space-2);
  font-size: var(--fs-xs);
  line-height: var(--lh-tight);
}

.checkout-summary__hint-code {
  display: inline-flex;
  align-items: center;
  min-height: 2.75rem;
  padding: 0 var(--space-1);
  color: var(--color-brand);
  font-size: var(--fs-sm);
  font-weight: var(--fw-bold);
  letter-spacing: 0.03em;
  text-decoration: underline dashed;
  text-underline-offset: 0.2em;
}

.checkout-summary__hint-code--inactive {
  color: var(--color-text-secondary);
}

.checkout-summary__hint-code:disabled {
  cursor: progress;
  opacity: 0.6;
}

@media (hover: hover) {
  .checkout-summary__hint-code:not(:disabled):hover {
    color: var(--color-primary-strong);
  }
}

.checkout-summary__hint-text {
  color: var(--color-text-secondary);
}

/* ---- Ürün listesi (ödeme adımları) ---- */
.checkout-summary__items {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
  padding: var(--space-4);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-sm);
  background: var(--color-surface);
}

.checkout-summary__items-title {
  font-size: var(--fs-md);
  font-weight: var(--fw-semibold);
}

.checkout-summary__count {
  color: var(--color-text-secondary);
  font-weight: var(--fw-regular);
}

.checkout-summary__item-list {
  display: flex;
  flex-direction: column;
  margin-inline: calc(var(--space-2) * -1);
}

.checkout-summary__item-list > li + li {
  border-top: 1px solid var(--color-border);
}

.checkout-summary__edit {
  display: inline-flex;
  align-items: center;
  align-self: flex-start;
  gap: var(--space-2);
  min-height: 2.75rem;
  color: var(--color-brand);
  font-size: var(--fs-sm);
  font-weight: var(--fw-semibold);
}

@media (hover: hover) {
  .checkout-summary__edit:hover {
    text-decoration: underline;
    text-underline-offset: 0.15em;
  }
}

@media (min-width: 1200px) {
  .checkout-summary {
    position: sticky;
    top: var(--checkout-summary-top);
  }

  .checkout-summary__items {
    padding: var(--space-5);
  }
}
</style>
