<script setup lang="ts">
/**
 * OrderDetail — tek siparişin ayrıntısı (sipariş onayı /order-confirmation/:id ve Hesabım > Siparişlerim > detay).
 *
 * Sipariş no + tarih + durum rozeti, durum zaman çizelgesi (statusHistory; etiket/ikon utils/order-status.ts →
 * ORDER_STATUS_META), ürünler (görsel, ürün sayfasına bağlantılı ad, adet × birim fiyat, satır toplamı), teslimat ve
 * fatura adresi, teslimat yöntemi, ödeme özeti (kart markası + son 4 hane + taksit), tutar özeti (PriceSummary),
 * "Faturayı indir" (demo bildirimi) ve "Yardım" (/customer-service).
 * Başlık düzeyi: sipariş no h2, bölümler h3 (sayfanın kendi h1'i olur).
 */
import { computed, useId } from 'vue'
import type { Address, AddressSnapshot, CardBrand, Order, OrderStatus } from '~/types'
import { formatDate, formatLongDate, formatPrice } from '~/utils/format'
import { getOrderStatusMeta } from '~/utils/order-status'

const props = defineProps<{
  order: Order
}>()

type StepState = 'done' | 'current' | 'upcoming'

/** Zaman çizelgesi adımı (yalnız bu bileşenin iç tipi): henüz ulaşılmamış adımın tarihi null */
interface TimelineStep {
  status: OrderStatus
  date: string | null
  state: StepState
}

/** Normal sipariş akışı; iptal edilen siparişte ulaşılan adımlar + "İptal edildi" gösterilir */
const FLOW: readonly OrderStatus[] = ['received', 'preparing', 'shipped', 'delivered']

const CARD_BRANDS: Record<CardBrand, { name: string; logo: string | null }> = {
  visa: { name: 'Visa', logo: '/images/payment/visa.webp' },
  mastercard: { name: 'Mastercard', logo: '/images/payment/mastercard.webp' },
  troy: { name: 'Troy', logo: null },
  amex: { name: 'American Express', logo: null },
  unknown: { name: 'Kredi kartı', logo: null },
}

const toast = useToast()
const titleId = useId()
const sectionIds = {
  status: `${titleId}-status`,
  items: `${titleId}-items`,
  shipping: `${titleId}-shipping`,
  billing: `${titleId}-billing`,
  delivery: `${titleId}-delivery`,
  payment: `${titleId}-payment`,
}

const orderDate = computed(() => formatLongDate(props.order.createdAt))
const orderTime = computed(() => formatDate(props.order.createdAt, true).split(' ').slice(1).join(' '))
const itemCount = computed(() => props.order.items.reduce((sum, item) => sum + item.quantity, 0))

const timeline = computed<TimelineStep[]>(() => {
  const dates = new Map<OrderStatus, string>()
  for (const event of props.order.statusHistory) dates.set(event.status, event.date)
  if (!dates.has('received')) dates.set('received', props.order.createdAt)

  const status = props.order.status
  if (status === 'cancelled') {
    const reached = FLOW.filter((step) => dates.has(step))
    return [
      ...reached.map((step): TimelineStep => ({ status: step, date: dates.get(step) ?? null, state: 'done' })),
      { status: 'cancelled', date: dates.get('cancelled') ?? null, state: 'current' },
    ]
  }

  const currentIndex = Math.max(0, FLOW.indexOf(status))
  return FLOW.map((step, index): TimelineStep => ({
    status: step,
    date: index <= currentIndex ? (dates.get(step) ?? null) : null,
    state: index < currentIndex ? 'done' : index === currentIndex ? 'current' : 'upcoming',
  }))
})

/** Sipariş anındaki adres kopyası → AddressCard'ın beklediği biçim (varsayılan rozeti gösterilmez) */
function toCardAddress(snapshot: AddressSnapshot): Address {
  return { ...snapshot, userId: props.order.userId, isDefault: false, createdAt: props.order.createdAt }
}

const shippingAddress = computed(() => toCardAddress(props.order.shippingAddress))
const billingAddress = computed(() => toCardAddress(props.order.billingAddress))
const billingSameAsShipping = computed(() => {
  const shipping = props.order.shippingAddress
  const billing = props.order.billingAddress
  return billing.id === shipping.id && billing.addressLine === shipping.addressLine && billing.type === shipping.type
})

const shippingFeeText = computed(() =>
  props.order.totals.shipping > 0 ? formatPrice(props.order.totals.shipping) : 'Ücretsiz',
)

const cardBrand = computed(() => CARD_BRANDS[props.order.payment.cardBrand ?? 'unknown'] ?? CARD_BRANDS.unknown)
const installmentText = computed(() => {
  const months = props.order.payment.installments
  return months > 1 ? `${months} taksit` : 'Tek çekim (peşin)'
})
const paymentMethodText = computed(() =>
  props.order.payment.method === 'bank-transfer' ? 'Havale / EFT' : 'Kredi / banka kartı',
)

function productUrl(productId: string): string {
  return `/product/${encodeURIComponent(productId)}`
}

function downloadInvoice(): void {
  toast.info(
    'Bu bir demo mağazadır; fatura dosyası oluşturulmaz. Gerçek bir siparişte e-faturanız e-posta adresinize gönderilir.',
    'Fatura',
  )
}
</script>

<template>
  <article class="order-detail" :aria-labelledby="titleId">
    <header class="order-detail__header">
      <div class="order-detail__heading">
        <h2 :id="titleId" class="order-detail__number">
          <span class="order-detail__number-label">Sipariş No:</span> {{ order.orderNumber }}
        </h2>
        <p v-if="orderDate" class="order-detail__date">
          <BaseIcon name="calendar" :size="16" />
          <time :datetime="order.createdAt">{{ orderDate }}<template v-if="orderTime">, {{ orderTime }}</template></time>
        </p>
      </div>
      <OrderStatusBadge :status="order.status" />
    </header>

    <section class="order-detail__section" :aria-labelledby="sectionIds.status">
      <h3 :id="sectionIds.status" class="order-detail__title">Sipariş durumu</h3>
      <ol class="order-detail__timeline">
        <li
          v-for="step in timeline"
          :key="step.status"
          class="order-detail__step"
          :class="[`order-detail__step--${step.state}`, `order-detail__step--${step.status}`]"
          :aria-current="step.state === 'current' ? 'step' : undefined"
        >
          <span class="order-detail__marker" aria-hidden="true">
            <BaseIcon :name="getOrderStatusMeta(step.status).icon" :size="18" :stroke-width="2" />
          </span>
          <span class="order-detail__step-text">
            <span class="order-detail__step-label">{{ getOrderStatusMeta(step.status).label }}</span>
            <time v-if="step.date" class="order-detail__step-date" :datetime="step.date">
              {{ formatDate(step.date, true) }}
            </time>
            <span v-else class="order-detail__step-date">Bekleniyor</span>
          </span>
        </li>
      </ol>
    </section>

    <section class="order-detail__section" :aria-labelledby="sectionIds.items">
      <h3 :id="sectionIds.items" class="order-detail__title">
        Ürünler <span class="order-detail__muted">({{ itemCount }} adet)</span>
      </h3>
      <ul class="order-detail__items">
        <li v-for="item in order.items" :key="item.productId" class="order-detail__item">
          <NuxtLink :to="productUrl(item.productId)" class="order-detail__media" tabindex="-1" aria-hidden="true">
            <BaseImage :src="item.image" alt="" ratio="1/1" fit="contain" />
          </NuxtLink>
          <div class="order-detail__item-info">
            <NuxtLink :to="productUrl(item.productId)" class="order-detail__item-name">{{ item.name }}</NuxtLink>
            <p class="order-detail__item-code">Ürün kodu: {{ item.productId }}</p>
            <p class="order-detail__item-qty">{{ item.quantity }} adet × {{ formatPrice(item.price) }}</p>
          </div>
          <p class="order-detail__item-total">
            <span class="visually-hidden">Satır toplamı: </span>
            <BasePrice :amount="item.lineTotal" />
          </p>
        </li>
      </ul>
    </section>

    <div class="order-detail__info">
      <section class="order-detail__section order-detail__block" :aria-labelledby="sectionIds.shipping">
        <h3 :id="sectionIds.shipping" class="order-detail__title">
          <BaseIcon name="map-pin" :size="20" class="order-detail__title-icon" />
          Teslimat adresi
        </h3>
        <AddressCard :address="shippingAddress" />
      </section>

      <section class="order-detail__section order-detail__block" :aria-labelledby="sectionIds.billing">
        <h3 :id="sectionIds.billing" class="order-detail__title">
          <BaseIcon name="file-text" :size="20" class="order-detail__title-icon" />
          Fatura adresi
        </h3>
        <p v-if="billingSameAsShipping" class="order-detail__plain">
          <BaseIcon name="check" :size="16" />
          Teslimat adresiyle aynı
        </p>
        <AddressCard v-else :address="billingAddress" />
      </section>

      <section class="order-detail__section order-detail__block" :aria-labelledby="sectionIds.delivery">
        <h3 :id="sectionIds.delivery" class="order-detail__title">
          <BaseIcon name="truck" :size="20" class="order-detail__title-icon" />
          Teslimat yöntemi
        </h3>
        <dl class="order-detail__facts">
          <div class="order-detail__fact">
            <dt>Yöntem</dt>
            <dd>{{ order.shippingMethod.label }}</dd>
          </div>
          <div class="order-detail__fact">
            <dt>Tahmini süre</dt>
            <dd>{{ order.shippingMethod.estimatedDays }}</dd>
          </div>
          <div class="order-detail__fact">
            <dt>Ücret</dt>
            <dd :class="{ 'order-detail__free': order.totals.shipping <= 0 }">{{ shippingFeeText }}</dd>
          </div>
        </dl>
      </section>

      <section class="order-detail__section order-detail__block" :aria-labelledby="sectionIds.payment">
        <h3 :id="sectionIds.payment" class="order-detail__title">
          <BaseIcon name="credit-card" :size="20" class="order-detail__title-icon" />
          Ödeme
        </h3>
        <dl class="order-detail__facts">
          <div class="order-detail__fact">
            <dt>Yöntem</dt>
            <dd>{{ paymentMethodText }}</dd>
          </div>
          <div v-if="order.payment.cardLast4" class="order-detail__fact">
            <dt>Kart</dt>
            <dd class="order-detail__card">
              <span v-if="cardBrand.logo" class="order-detail__card-logo">
                <BaseImage :src="cardBrand.logo" :alt="cardBrand.name" width="40" height="26" fit="contain" />
              </span>
              <span v-else>{{ cardBrand.name }}</span>
              <span class="order-detail__card-number">
                <span aria-hidden="true">•••• </span><span class="visually-hidden">son dört hane </span>{{ order.payment.cardLast4 }}
              </span>
            </dd>
          </div>
          <div class="order-detail__fact">
            <dt>Taksit</dt>
            <dd>{{ installmentText }}</dd>
          </div>
        </dl>
      </section>
    </div>

    <div class="order-detail__footer">
      <div class="order-detail__summary">
        <PriceSummary :totals="order.totals" :coupon-code="order.couponCode" title="Ödeme özeti" />
      </div>
      <div class="order-detail__actions">
        <BaseButton variant="outline" icon-left="download" @click="downloadInvoice">Faturayı indir</BaseButton>
        <BaseButton variant="secondary" icon-left="help-circle" to="/customer-service">Yardım</BaseButton>
      </div>
    </div>
  </article>
</template>

<style scoped>
.order-detail {
  display: flex;
  flex-direction: column;
  gap: var(--space-6);
  min-width: 0;
  color: var(--color-text);
}

/* ---- Başlık ---- */
.order-detail__header {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-start;
  justify-content: space-between;
  gap: var(--space-3) var(--space-4);
  padding-bottom: var(--space-4);
  border-bottom: 1px solid var(--color-border);
}

.order-detail__heading {
  display: flex;
  flex-direction: column;
  gap: var(--space-1);
  min-width: 0;
}

.order-detail__number {
  font-size: var(--fs-lg);
  font-weight: var(--fw-semibold);
  overflow-wrap: anywhere;
}

.order-detail__number-label {
  color: var(--color-text-secondary);
  font-weight: var(--fw-regular);
}

.order-detail__date {
  display: inline-flex;
  align-items: center;
  gap: var(--space-2);
  color: var(--color-text-secondary);
  font-size: var(--fs-sm);
}

/* ---- Bölümler ---- */
.order-detail__section {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
  min-width: 0;
}

.order-detail__title {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  font-size: var(--fs-md);
  font-weight: var(--fw-semibold);
}

.order-detail__title-icon {
  color: var(--color-brand);
}

.order-detail__muted {
  color: var(--color-text-secondary);
  font-weight: var(--fw-regular);
}

/* ---- Zaman çizelgesi (mobil: dikey, ≥720px: yatay) ---- */
.order-detail__timeline {
  display: flex;
  flex-direction: column;
  padding: var(--space-4);
  border-radius: var(--radius-sm);
  background: var(--color-surface-alt);
}

.order-detail__step {
  position: relative;
  display: flex;
  align-items: flex-start;
  gap: var(--space-3);
  min-width: 0;
  padding-bottom: var(--space-4);
}

.order-detail__step:last-child {
  padding-bottom: 0;
}

/* Adımları birleştiren çizgi */
.order-detail__step:not(:last-child)::after {
  content: '';
  position: absolute;
  top: 2.25rem;
  bottom: 0.25rem;
  left: calc(1rem - 1px);
  width: 2px;
  border-radius: 2px;
  background: var(--color-border-strong);
}

.order-detail__step--done:not(:last-child)::after {
  background: var(--color-brand);
}

.order-detail__marker {
  display: inline-flex;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
  width: 2rem;
  height: 2rem;
  border: 2px solid var(--color-border-strong);
  border-radius: 50%;
  background: var(--color-surface);
  color: var(--color-text-muted);
}

.order-detail__step--done .order-detail__marker {
  border-color: var(--color-brand);
  background: var(--color-brand);
  color: var(--color-text-inverse);
}

.order-detail__step--current .order-detail__marker {
  border-color: var(--color-primary);
  background: var(--color-primary);
  color: var(--color-text-inverse);
  box-shadow: 0 0 0 4px var(--color-primary-soft-2);
}

.order-detail__step--cancelled.order-detail__step--current .order-detail__marker {
  border-color: var(--color-text-secondary);
  background: var(--color-text-secondary);
  box-shadow: none;
}

.order-detail__step-text {
  display: flex;
  flex-direction: column;
  gap: 0.125rem;
  min-width: 0;
  padding-top: 0.3125rem;
}

.order-detail__step-label {
  font-size: var(--fs-sm);
  font-weight: var(--fw-semibold);
  line-height: var(--lh-tight);
}

.order-detail__step--upcoming .order-detail__step-label {
  color: var(--color-text-secondary);
}

.order-detail__step-date {
  color: var(--color-text-secondary);
  font-size: var(--fs-xs);
  font-variant-numeric: tabular-nums;
}

/* ---- Ürünler ---- */
.order-detail__items {
  display: flex;
  flex-direction: column;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-sm);
}

.order-detail__item {
  display: grid;
  grid-template-columns: 4.5rem minmax(0, 1fr);
  grid-template-areas:
    'media info'
    'media total';
  align-items: center;
  gap: var(--space-2) var(--space-4);
  padding: var(--space-4);
}

.order-detail__item + .order-detail__item {
  border-top: 1px solid var(--color-border);
}

.order-detail__media {
  grid-area: media;
  align-self: start;
  display: block;
  overflow: hidden;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-sm);
  background: var(--color-surface);
}

.order-detail__item-info {
  grid-area: info;
  display: flex;
  flex-direction: column;
  gap: 0.125rem;
  min-width: 0;
}

.order-detail__item-name {
  color: var(--color-brand);
  font-size: var(--fs-md);
  font-weight: var(--fw-semibold);
  line-height: 1.3;
  overflow-wrap: anywhere;
}

@media (hover: hover) {
  .order-detail__item-name:hover {
    color: var(--color-brand-dark);
    text-decoration: underline;
    text-underline-offset: 0.15em;
  }
}

.order-detail__item-code,
.order-detail__item-qty {
  color: var(--color-text-secondary);
  font-size: var(--fs-xs);
}

.order-detail__item-qty {
  font-size: var(--fs-sm);
}

.order-detail__item-total {
  grid-area: total;
  font-size: var(--fs-md);
  font-weight: var(--fw-semibold);
  white-space: nowrap;
}

/* ---- Adres / teslimat / ödeme blokları ---- */
.order-detail__info {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: var(--space-6);
}

.order-detail__plain {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  min-height: 2.75rem;
  padding: var(--space-3) var(--space-4);
  border: 1px dashed var(--color-border-strong);
  border-radius: var(--radius-sm);
  color: var(--color-text-secondary);
  font-size: var(--fs-sm);
}

.order-detail__facts {
  display: flex;
  flex-direction: column;
  margin: 0;
  padding: var(--space-4);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-sm);
}

.order-detail__fact {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-4);
  min-height: 2.25rem;
  font-size: var(--fs-sm);
}

.order-detail__fact + .order-detail__fact {
  border-top: 1px solid var(--color-border);
}

.order-detail__fact dt {
  color: var(--color-text-secondary);
}

.order-detail__fact dd {
  margin: 0;
  font-weight: var(--fw-semibold);
  text-align: right;
}

.order-detail__free {
  color: var(--color-success-text);
}

.order-detail__card {
  display: inline-flex;
  align-items: center;
  gap: var(--space-2);
}

.order-detail__card-logo {
  display: inline-flex;
  width: 2.5rem;
  padding: 0.125rem;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-sm);
  background: var(--color-surface);
}

.order-detail__card-number {
  font-variant-numeric: tabular-nums;
  letter-spacing: 0.04em;
  white-space: nowrap;
}

/* ---- Alt: tutar özeti + eylemler ---- */
.order-detail__footer {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
}

.order-detail__summary {
  overflow: hidden;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-sm);
}

.order-detail__actions {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
}

@media (min-width: 720px) {
  .order-detail__number {
    font-size: var(--fs-xl);
  }

  .order-detail__timeline {
    flex-direction: row;
    padding: var(--space-5) var(--space-4);
  }

  .order-detail__step {
    flex: 1 1 0;
    flex-direction: column;
    align-items: center;
    gap: var(--space-2);
    padding-bottom: 0;
    text-align: center;
  }

  .order-detail__step:not(:last-child)::after {
    top: calc(1rem - 1px);
    right: calc(-50% + 1.5rem);
    bottom: auto;
    left: calc(50% + 1.5rem);
    width: auto;
    height: 2px;
  }

  .order-detail__step-text {
    align-items: center;
    padding-top: 0;
  }

  .order-detail__item {
    grid-template-columns: 5.5rem minmax(0, 1fr) auto;
    grid-template-areas: 'media info total';
    gap: var(--space-5);
    padding: var(--space-4) var(--space-5);
  }

  .order-detail__item-total {
    justify-self: end;
    font-size: var(--fs-lg);
  }

  .order-detail__info {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .order-detail__actions {
    flex-direction: row;
    flex-wrap: wrap;
  }
}

@media (min-width: 1200px) {
  .order-detail {
    gap: var(--space-8);
  }

  .order-detail__footer {
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
    align-items: start;
    gap: var(--space-6);
  }

  /* Masaüstünde eylemler solda (üstte, yan yana), tutar özeti sağda (fiş düzeni) */
  .order-detail__actions {
    order: -1;
  }
}
</style>
