<script setup lang="ts">
/**
 * ShippingOptionCard — ödeme adımındaki kargo seçeneği kartı (radyo kart).
 * Kartın tamamı BaseRadio'nun <label>'ıdır (tıklanınca seçilir); sayfadaki kartlar "shipping-method" adlı yerel radyo
 * grubunu paylaşır → ok tuşlarıyla gezinilir. İçerik: ad, açıklama, tahmini teslimat süresi, fiyat
 * (ara toplam `freeOver` eşiğini geçiyorsa yeşil "Ücretsiz" + üstü çizili ücret) ve varsa "₺X üzeri ücretsiz" notu.
 * Seçili kart turuncu kenarlıklıdır. Seçim `select(method)` ile bildirilir; seçili durumu üst bileşen yönetir.
 */
import { computed } from 'vue'
import type { ShippingMethod } from '~/types'
import { getShippingFee } from '~/utils/cart'
import { formatPrice } from '~/utils/format'

const props = defineProps<{
  method: ShippingMethod
  selected: boolean
  subtotal: number
}>()

const emit = defineEmits<{
  select: [method: ShippingMethod]
}>()

const fee = computed(() => getShippingFee(props.method, props.subtotal))
const isFree = computed(() => fee.value === 0)
const radioModel = computed(() => (props.selected ? props.method.id : ''))

function onSelect(): void {
  emit('select', props.method)
}
</script>

<template>
  <div class="shipping-option-card" :class="{ 'shipping-option-card--selected': selected }">
    <BaseRadio
      class="shipping-option-card__radio"
      :model-value="radioModel"
      :value="method.id"
      name="shipping-method"
      @update:model-value="onSelect"
    >
      <span class="shipping-option-card__content">
        <span class="shipping-option-card__header">
          <span class="shipping-option-card__label">{{ method.label }}</span>
          <span class="shipping-option-card__price">
            <template v-if="isFree">
              <del v-if="method.price > 0" class="shipping-option-card__old-price">
                <span class="visually-hidden">Normal ücret: </span>{{ formatPrice(method.price) }}
              </del>
              <span class="shipping-option-card__free">Ücretsiz</span>
            </template>
            <template v-else>{{ formatPrice(fee) }}</template>
          </span>
        </span>
        <span class="shipping-option-card__description">{{ method.description }}</span>
        <span class="shipping-option-card__meta">
          <span class="shipping-option-card__days">
            <BaseIcon name="truck" :size="16" />
            Tahmini teslimat: {{ method.estimatedDays }}
          </span>
          <span v-if="method.freeOver !== null" class="shipping-option-card__note">
            {{ formatPrice(method.freeOver) }} üzeri ücretsiz
          </span>
        </span>
      </span>
    </BaseRadio>
  </div>
</template>

<style scoped>
.shipping-option-card {
  display: flex;
  min-width: 0;
}

/* BaseRadio'nun <label> kökü kartın kendisidir (tüm yüzey tıklanabilir) */
.shipping-option-card .shipping-option-card__radio {
  display: flex;
  flex: 1;
  min-width: 0;
  min-height: 0;
  padding: var(--space-4);
  border: 1px solid var(--color-border-strong);
  border-radius: var(--radius-sm);
  background: var(--color-surface);
  transition:
    border-color var(--transition-fast),
    box-shadow var(--transition-fast);
}

/* Radyo etiket kapsayıcısı kalan genişliği kaplasın → fiyat sağa yaslanır */
.shipping-option-card :deep(.base-radio__label) {
  flex: 1;
}

@media (hover: hover) {
  .shipping-option-card .shipping-option-card__radio:hover {
    border-color: var(--color-primary-strong);
  }
}

.shipping-option-card--selected .shipping-option-card__radio {
  border-color: var(--color-primary);
  box-shadow: inset 0 0 0 1px var(--color-primary);
}

.shipping-option-card .shipping-option-card__radio:has(:focus-visible) {
  box-shadow: var(--focus-ring);
}

.shipping-option-card--selected .shipping-option-card__radio:has(:focus-visible) {
  box-shadow:
    inset 0 0 0 1px var(--color-primary),
    var(--focus-ring);
}

.shipping-option-card__content {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
  min-width: 0;
}

.shipping-option-card__header {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  justify-content: space-between;
  gap: var(--space-1) var(--space-4);
}

.shipping-option-card__label {
  color: var(--color-text);
  font-size: var(--fs-md);
  font-weight: var(--fw-semibold);
  line-height: var(--lh-tight);
}

.shipping-option-card__price {
  display: inline-flex;
  align-items: baseline;
  gap: var(--space-2);
  color: var(--color-text);
  font-size: var(--fs-md);
  font-weight: var(--fw-semibold);
  line-height: var(--lh-tight);
  white-space: nowrap;
  font-variant-numeric: tabular-nums;
}

.shipping-option-card__old-price {
  color: var(--color-text-secondary);
  font-size: var(--fs-xs);
  font-weight: var(--fw-regular);
}

.shipping-option-card__free {
  color: var(--color-success-text);
}

.shipping-option-card__description {
  color: var(--color-text-secondary);
  font-size: var(--fs-sm);
  line-height: var(--lh-normal);
}

.shipping-option-card__meta {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-2) var(--space-4);
  font-size: var(--fs-xs);
  line-height: var(--lh-tight);
}

.shipping-option-card__days {
  display: inline-flex;
  align-items: center;
  gap: var(--space-1);
  color: var(--color-text);
}

.shipping-option-card__note {
  padding: 0.125rem var(--space-2);
  border-radius: var(--radius-sm);
  background: var(--color-primary-soft);
  color: var(--color-text);
  font-weight: var(--fw-semibold);
}

@media (min-width: 720px) {
  .shipping-option-card .shipping-option-card__radio {
    padding: var(--space-5);
  }
}
</style>
