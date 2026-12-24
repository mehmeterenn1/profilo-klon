<script setup lang="ts">
/**
 * CartLineItem — sepet satırı (sepet sayfası; `compact` → mini sepet çekmecesi).
 * Görsel + ürün adı (ürün sayfasına bağlantı) + ürün kodu + birim fiyat (indirimde eski fiyat üstü çizili)
 * + kendi −/+ adet düğmeleri (üst sınır `item.maxQuantity`; adları ürün adını içerir: "Adedi artır: <ad>")
 * + satır toplamı + kaldır (çöp kutusu) düğmesi.
 * QuantitySelector molekülü bilinçli olarak kullanılmaz (moleküller birbirine bağımlı olmasın): adet kontrolü atomlarla kurulur.
 * Olaylar: `update-quantity(qty)` yeni adedi, `remove(productId)` ürün kodunu taşır. `disabled` → tüm kontroller kilitli
 * (yerel `disabled`). Sınırdaki −/+ (adet 1 / `maxQuantity`) ise yerel `disabled` yerine `aria-disabled="true"` alır: odakta
 * kalır (odak <body>'ye düşmez), görünüm aynıdır ve tıklama hiçbir şey yaymaz.
 */
import { computed, useId } from 'vue'
import type { CartItem } from '~/types'
import { roundMoney } from '~/utils/cart'

const props = withDefaults(
  defineProps<{
    item: CartItem
    compact?: boolean
    disabled?: boolean
  }>(),
  { compact: false, disabled: false },
)

const emit = defineEmits<{
  'update-quantity': [qty: number]
  remove: [productId: string]
}>()

const nameId = useId()

const productUrl = computed(() => `/product/${encodeURIComponent(props.item.productId)}`)
const maxQuantity = computed(() =>
  Number.isFinite(props.item.maxQuantity) ? Math.max(1, Math.floor(props.item.maxQuantity)) : 1,
)
const quantity = computed(() =>
  Number.isFinite(props.item.quantity) ? Math.max(1, Math.floor(props.item.quantity)) : 1,
)
const atMin = computed(() => quantity.value <= 1)
const atMax = computed(() => quantity.value >= maxQuantity.value)
const hasDiscount = computed(() => props.item.oldPrice !== null && props.item.oldPrice > props.item.price)
const oldPrice = computed(() => props.item.oldPrice ?? 0)
const lineTotal = computed(() => roundMoney(props.item.price * quantity.value))
const iconSize = computed(() => (props.compact ? 'sm' : 'md'))

function change(delta: number): void {
  if (props.disabled) return
  // Sınırdaki (aria-disabled) düğme etkisizdir: adet sınırı aşıyorsa (ör. stok düştü) "+" kırpılıp azaltmaz
  if ((delta < 0 && atMin.value) || (delta > 0 && atMax.value)) return
  const next = Math.min(Math.max(quantity.value + delta, 1), maxQuantity.value)
  if (next !== quantity.value) emit('update-quantity', next)
}
</script>

<template>
  <article
    class="cart-line-item"
    :class="{ 'cart-line-item--compact': compact, 'cart-line-item--disabled': disabled }"
    :aria-labelledby="nameId"
  >
    <div class="cart-line-item__grid">
      <NuxtLink :to="productUrl" class="cart-line-item__media" tabindex="-1" aria-hidden="true">
        <BaseImage :src="item.image" alt="" ratio="1/1" fit="contain" />
      </NuxtLink>

      <div class="cart-line-item__info">
        <NuxtLink :id="nameId" :to="productUrl" class="cart-line-item__name">{{ item.name }}</NuxtLink>
        <p class="cart-line-item__code">Ürün kodu: {{ item.productId }}</p>
        <p class="cart-line-item__unit">
          <BasePrice v-if="hasDiscount" :amount="oldPrice" variant="old" />
          <BasePrice
            class="cart-line-item__unit-price"
            :amount="item.price"
            :variant="hasDiscount ? 'discount' : 'default'"
          />
          <span class="cart-line-item__unit-label">/ adet</span>
        </p>
      </div>

      <!-- Mobilde adet + satır toplamı tek esnek satırdır; geniş düzende (display: contents) ayrı ızgara sütunlarına yayılır -->
      <div class="cart-line-item__controls">
        <div class="cart-line-item__quantity">
          <div class="cart-line-item__stepper" role="group" :aria-label="`Adet: ${item.name}`">
            <BaseIconButton
              icon="minus"
              :label="`Adedi azalt: ${item.name}`"
              :size="iconSize"
              :disabled="disabled"
              :aria-disabled="!disabled && atMin ? 'true' : undefined"
              @click="change(-1)"
            />
            <span class="cart-line-item__qty" aria-live="polite" aria-atomic="true">
              <span class="visually-hidden">Adet: </span>{{ quantity }}
            </span>
            <BaseIconButton
              icon="plus"
              :label="`Adedi artır: ${item.name}`"
              :size="iconSize"
              :disabled="disabled"
              :aria-disabled="!disabled && atMax ? 'true' : undefined"
              @click="change(1)"
            />
          </div>
          <p v-if="!compact && atMax" class="cart-line-item__limit">En fazla {{ maxQuantity }} adet</p>
        </div>

        <p class="cart-line-item__total">
          <span class="visually-hidden">Satır toplamı: </span>
          <BasePrice class="cart-line-item__total-price" :amount="lineTotal" />
        </p>
      </div>

      <BaseIconButton
        class="cart-line-item__remove"
        icon="trash"
        :label="`Sepetten kaldır: ${item.name}`"
        size="sm"
        :disabled="disabled"
        @click="emit('remove', item.productId)"
      />
    </div>
  </article>
</template>

<style scoped>
/*
 * Kök, satırın kendi genişliğini ölçen bir kapsayıcıdır (container query): tek satır düzeni yalnızca
 * tablet/masaüstünde (≥720px) VE satır yeterince genişse (≥40rem) uygulanır — dar bir sütuna (ör. kenar çubuklu
 * sepet, modal) konduğunda iki satırlı düzende kalır.
 */
.cart-line-item {
  container-type: inline-size;
  width: 100%;
  min-width: 0;
  color: var(--color-text);
  transition: opacity var(--transition-fast);
}

.cart-line-item--disabled {
  opacity: 0.6;
}

/* ---- Varsayılan (mobil): görsel | bilgi | kaldır  /  adet ··· toplam (tam genişlik) ---- */
.cart-line-item__grid {
  display: grid;
  grid-template-areas:
    'media info remove'
    'controls controls controls';
  grid-template-columns: 5rem minmax(0, 1fr) auto;
  align-items: center;
  gap: var(--space-3) var(--space-4);
  padding-block: var(--space-4);
}

.cart-line-item__media {
  grid-area: media;
  align-self: start;
  display: block;
  overflow: hidden;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-sm);
  background: var(--color-surface);
}

.cart-line-item__info {
  grid-area: info;
  align-self: start;
  display: flex;
  flex-direction: column;
  gap: var(--space-1);
  min-width: 0;
}

.cart-line-item__name {
  display: -webkit-box;
  overflow: hidden;
  color: var(--color-brand);
  font-size: var(--fs-md);
  font-weight: var(--fw-semibold);
  line-height: 1.3;
  overflow-wrap: anywhere;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
  line-clamp: 2;
}

@media (hover: hover) {
  .cart-line-item__name:hover {
    color: var(--color-brand-dark);
    text-decoration: underline;
    text-underline-offset: 0.15em;
  }
}

.cart-line-item__code {
  color: var(--color-text-secondary);
  font-size: var(--fs-xs);
  line-height: var(--lh-tight);
}

.cart-line-item__unit {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 0 var(--space-2);
  font-size: var(--fs-sm);
}

.cart-line-item__unit-label {
  color: var(--color-text-secondary);
  font-size: var(--fs-xs);
}

/* ---- Adet + satır toplamı ---- */
.cart-line-item__controls {
  grid-area: controls;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-2) var(--space-4);
  min-width: 0;
}

.cart-line-item__quantity {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: var(--space-1);
}

.cart-line-item__stepper {
  display: inline-flex;
  align-items: center;
  border: 1px solid var(--color-border-strong);
  border-radius: var(--radius-sm);
  background: var(--color-surface);
}

.cart-line-item__qty {
  min-width: 2rem;
  font-size: var(--fs-md);
  font-weight: var(--fw-semibold);
  line-height: 1;
  text-align: center;
  font-variant-numeric: tabular-nums;
}

.cart-line-item__limit {
  color: var(--color-text-secondary);
  font-size: var(--fs-xs);
  line-height: var(--lh-tight);
  white-space: nowrap;
}

.cart-line-item__total {
  margin: 0 0 0 auto;
  text-align: right;
  white-space: nowrap;
}

.cart-line-item__total-price {
  font-size: var(--fs-lg);
}

/* ---- Kaldır ---- */
.cart-line-item .cart-line-item__remove {
  grid-area: remove;
  align-self: start;
  justify-self: end;
  margin: calc(var(--space-2) * -1) calc(var(--space-2) * -1) 0 0;
  color: var(--color-text-secondary);
}

/* ---- Kompakt (mini sepet): adet + toplam görselin yanında ---- */
.cart-line-item--compact .cart-line-item__grid {
  grid-template-areas:
    'media info remove'
    'media controls controls';
  grid-template-columns: 4rem minmax(0, 1fr) auto;
  gap: var(--space-2) var(--space-3);
  padding-block: var(--space-3);
}

.cart-line-item--compact .cart-line-item__name {
  font-size: var(--fs-sm);
}

.cart-line-item--compact .cart-line-item__code,
.cart-line-item--compact .cart-line-item__unit-label {
  display: none;
}

.cart-line-item--compact .cart-line-item__qty {
  min-width: 1.75rem;
  font-size: var(--fs-sm);
}

.cart-line-item--compact .cart-line-item__total-price {
  font-size: var(--fs-md);
}

/* ---- Tablet / masaüstü (sepet sayfası): tek satır ---- */
@media (min-width: 720px) {
  .cart-line-item:not(.cart-line-item--compact) .cart-line-item__grid {
    grid-template-columns: 6rem minmax(0, 1fr) auto;
    column-gap: var(--space-5);
    padding-block: var(--space-5);
  }

  @container (min-width: 40rem) {
    .cart-line-item:not(.cart-line-item--compact) .cart-line-item__grid {
      grid-template-areas: 'media info quantity total remove';
      grid-template-columns: 6rem minmax(0, 1fr) auto minmax(7.5rem, auto) auto;
      gap: var(--space-5);
    }

    .cart-line-item:not(.cart-line-item--compact) .cart-line-item__controls {
      display: contents;
    }

    .cart-line-item:not(.cart-line-item--compact) .cart-line-item__quantity {
      grid-area: quantity;
      align-items: center;
    }

    .cart-line-item:not(.cart-line-item--compact) .cart-line-item__total {
      grid-area: total;
      justify-self: end;
      margin: 0;
    }

    .cart-line-item:not(.cart-line-item--compact) .cart-line-item__remove {
      align-self: center;
      margin: 0;
    }
  }
}
</style>
