<script setup lang="ts">
/**
 * PaymentCardPreview — ödeme formunun yanındaki kredi kartı önizlemesi.
 * Mavi gradyan (--color-brand → --color-brand-dark) kart: çip, temassız simgesi, marka logosu
 * (Visa/Mastercard görseli; Troy/Amex metin), maskeli numara ("•••• •••• •••• 1234", boş haneler "#"),
 * kart sahibi ve son kullanma tarihi. Alanlar boşken yer tutucu metinler gösterilir ("AD SOYAD", "AA/YY").
 * Güvenlik: numaranın yalnızca son 4 hanesi görünür; bileşen hiçbir şey saklamaz.
 * Erişilebilirlik: görsel role="img" + özet etiket (marka, son dört hane) taşır; form alanları zaten okunur.
 */
import { computed } from 'vue'
import type { CardBrand } from '~/types'

const props = defineProps<{
  number: string
  holder: string
  expiry: string
  brand: CardBrand
}>()

const CARD_LENGTH = 16
const VISIBLE_FROM = 12

const BRAND_NAMES: Record<CardBrand, string> = {
  visa: 'Visa',
  mastercard: 'Mastercard',
  troy: 'Troy',
  amex: 'American Express',
  unknown: 'Kredi kartı',
}

const BRAND_LOGOS: Partial<Record<CardBrand, string>> = {
  visa: '/images/payment/visa.webp',
  mastercard: '/images/payment/mastercard.webp',
}

const digits = computed(() => props.number.replace(/\D/g, '').slice(0, CARD_LENGTH))

/** Girilen haneler "•" ile maskelenir (son 4 hane hariç), girilmeyenler "#" */
const maskedNumber = computed(() => {
  const chars = Array.from({ length: CARD_LENGTH }, (_, index) => {
    const digit = digits.value.charAt(index)
    if (!digit) return '#'
    return index >= VISIBLE_FROM ? digit : '•'
  })
  return [0, 4, 8, 12].map((start) => chars.slice(start, start + 4).join('')).join(' ')
})

const lastFour = computed(() => (digits.value.length > VISIBLE_FROM ? digits.value.slice(VISIBLE_FROM) : ''))
const holderText = computed(() => props.holder.trim().toLocaleUpperCase('tr-TR'))
const expiryText = computed(() => props.expiry.trim())
const brandName = computed(() => BRAND_NAMES[props.brand])
const brandLogo = computed(() => BRAND_LOGOS[props.brand] ?? null)
const brandText = computed(() => {
  if (props.brand === 'troy') return 'TROY'
  if (props.brand === 'amex') return 'AMEX'
  return ''
})

const summary = computed(() => {
  const parts = [`Kart önizlemesi: ${brandName.value}`]
  parts.push(lastFour.value.length === 4 ? `son dört hane ${lastFour.value}` : 'kart numarası tamamlanmadı')
  if (expiryText.value) parts.push(`son kullanma tarihi ${expiryText.value}`)
  return parts.join(', ')
})
</script>

<template>
  <div class="payment-card-preview" :class="`payment-card-preview--${brand}`" role="img" :aria-label="summary">
    <div class="payment-card-preview__top">
      <span class="payment-card-preview__chip" />
      <BaseIcon class="payment-card-preview__contactless" name="wifi" :size="22" :stroke-width="2" />
      <span class="payment-card-preview__brand">
        <span v-if="brandLogo" class="payment-card-preview__logo">
          <BaseImage :src="brandLogo" alt="" width="46" height="30" fit="contain" loading="eager" />
        </span>
        <span v-else-if="brandText" class="payment-card-preview__brand-text">{{ brandText }}</span>
        <BaseIcon v-else name="credit-card" :size="28" :stroke-width="1.5" />
      </span>
    </div>

    <p class="payment-card-preview__number" :class="{ 'payment-card-preview__number--empty': !digits }">
      {{ maskedNumber }}
    </p>

    <div class="payment-card-preview__bottom">
      <div class="payment-card-preview__field payment-card-preview__field--holder">
        <span class="payment-card-preview__caption">Kart sahibi</span>
        <span class="payment-card-preview__value" :class="{ 'payment-card-preview__value--placeholder': !holderText }">
          {{ holderText || 'AD SOYAD' }}
        </span>
      </div>
      <div class="payment-card-preview__field">
        <span class="payment-card-preview__caption">SKT</span>
        <span class="payment-card-preview__value" :class="{ 'payment-card-preview__value--placeholder': !expiryText }">
          {{ expiryText || 'AA/YY' }}
        </span>
      </div>
    </div>
  </div>
</template>

<style scoped>
.payment-card-preview {
  position: relative;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  gap: var(--space-4);
  width: 100%;
  max-width: 22rem;
  aspect-ratio: 1.586;
  overflow: hidden;
  padding: var(--space-5);
  border-radius: calc(var(--radius-md) * 1.5);
  background: linear-gradient(135deg, var(--color-brand) 0%, var(--color-brand-dark) 100%);
  box-shadow: var(--shadow-lg);
  color: var(--color-text-inverse);
  isolation: isolate;
  user-select: none;
}

/* Dekoratif ışık halkaları */
.payment-card-preview::before,
.payment-card-preview::after {
  content: '';
  position: absolute;
  z-index: -1;
  border-radius: 50%;
  background: color-mix(in srgb, var(--color-accent-light) 22%, transparent);
}

.payment-card-preview::before {
  top: -45%;
  right: -20%;
  width: 75%;
  aspect-ratio: 1;
}

.payment-card-preview::after {
  bottom: -55%;
  left: -15%;
  width: 70%;
  aspect-ratio: 1;
  background: color-mix(in srgb, var(--color-accent) 30%, transparent);
}

/* ---- Üst sıra: çip, temassız, marka ---- */
.payment-card-preview__top {
  display: flex;
  align-items: center;
  gap: var(--space-3);
}

.payment-card-preview__chip {
  position: relative;
  flex-shrink: 0;
  width: 2.75rem;
  height: 2rem;
  overflow: hidden;
  border-radius: calc(var(--radius-sm) * 1.5);
  background: linear-gradient(135deg, var(--color-primary-soft-2) 0%, var(--color-warning) 100%);
}

.payment-card-preview__chip::before,
.payment-card-preview__chip::after {
  content: '';
  position: absolute;
  border: 1px solid color-mix(in srgb, var(--color-primary-dark) 45%, transparent);
}

.payment-card-preview__chip::before {
  inset: 30% -1px;
  border-inline: 0;
}

.payment-card-preview__chip::after {
  inset: -1px 34%;
  border-block: 0;
}

.payment-card-preview__contactless {
  opacity: 0.85;
  transform: rotate(90deg);
}

.payment-card-preview__brand {
  display: inline-flex;
  align-items: center;
  margin-left: auto;
}

.payment-card-preview__logo {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 3.5rem;
  height: 2.25rem;
  padding: 0.1875rem var(--space-1);
  border-radius: var(--radius-sm);
  background: var(--color-surface);
}

.payment-card-preview__brand-text {
  font-size: var(--fs-lg);
  font-weight: var(--fw-bold);
  font-style: italic;
  letter-spacing: 0.04em;
}

/* ---- Numara ---- */
.payment-card-preview__number {
  margin: 0;
  font-size: var(--fs-lg);
  font-weight: var(--fw-semibold);
  line-height: 1;
  letter-spacing: 0.12em;
  white-space: nowrap;
  font-variant-numeric: tabular-nums;
}

.payment-card-preview__number--empty {
  opacity: 0.7;
}

/* ---- Alt sıra: sahip, SKT ---- */
.payment-card-preview__bottom {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: var(--space-4);
}

.payment-card-preview__field {
  display: flex;
  flex-direction: column;
  gap: 0.125rem;
  min-width: 0;
}

.payment-card-preview__field--holder {
  flex: 1;
}

.payment-card-preview__caption {
  font-size: var(--fs-2xs);
  line-height: var(--lh-tight);
  letter-spacing: 0.06em;
  text-transform: uppercase;
  opacity: 0.75;
}

.payment-card-preview__value {
  overflow: hidden;
  font-size: var(--fs-sm);
  font-weight: var(--fw-semibold);
  line-height: var(--lh-tight);
  letter-spacing: 0.04em;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.payment-card-preview__value--placeholder {
  opacity: 0.7;
}

@media (min-width: 720px) {
  .payment-card-preview {
    padding: var(--space-6);
  }

  .payment-card-preview__number {
    font-size: var(--fs-xl);
  }

  .payment-card-preview__value {
    font-size: var(--fs-md);
  }
}
</style>
