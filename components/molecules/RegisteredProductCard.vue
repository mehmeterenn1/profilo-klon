<script setup lang="ts">
/**
 * RegisteredProductCard — hesaba kaydedilmiş ürün (/account/products): ürün sayfasına giden başlık satırı (görsel, ad,
 * model numarası), satın alma tarihi, garanti bitişi + durum etiketi ve eylemler (kılavuz, servis talebi, kaldır).
 * Garanti teslim tarihinde başlar; kayıtta yalnız satın alma tarihi olduğu için bitiş "yaklaşık" diye gösterilir.
 * `today`: garanti durumunun hesaplandığı gün (YYYY-MM-DD).
 */
import { computed } from 'vue'
import type { RegisteredProduct } from '~/types'
import { formatLongDate } from '~/utils/format'
import { isUnderWarranty, warrantyEndDate } from '~/utils/registered-product'

const props = defineProps<{ product: RegisteredProduct; today: string }>()

const emit = defineEmits<{ remove: [product: RegisteredProduct] }>()

/** Yerel öğle saati: takvim günü hiçbir saat diliminde kaymaz */
function formatDay(day: string): string {
  return formatLongDate(`${day}T12:00:00`)
}

const code = computed(() => encodeURIComponent(props.product.productId))
const warrantyEnd = computed(() => warrantyEndDate(props.product.purchaseDate))
const underWarranty = computed(() => isUnderWarranty(props.product.purchaseDate, props.today))
</script>

<template>
  <article class="registered-product">
    <NuxtLink :to="`/product/${code}`" class="registered-product__header">
      <BaseImage :src="product.image" alt="" ratio="1/1" fit="contain" class="registered-product__image" />
      <div class="registered-product__heading">
        <h3 class="registered-product__name">{{ product.name }}</h3>
        <p class="registered-product__code">Model numarası: {{ product.productId }}</p>
      </div>
      <BaseIcon name="chevron-right" :size="18" class="registered-product__chevron" />
    </NuxtLink>

    <dl class="registered-product__details">
      <div class="registered-product__detail">
        <dt class="registered-product__term">Satın alma tarihi</dt>
        <dd class="registered-product__value">
          <time :datetime="product.purchaseDate">{{ formatDay(product.purchaseDate) }}</time>
        </dd>
      </div>
      <div class="registered-product__detail">
        <dt class="registered-product__term">Garanti bitişi (yaklaşık)</dt>
        <dd class="registered-product__value">
          <time :datetime="warrantyEnd">{{ formatDay(warrantyEnd) }}</time>
          <BaseBadge :variant="underWarranty ? 'green' : 'grey'">
            {{ underWarranty ? 'Garantisi sürüyor' : 'Garantisi bitti' }}
          </BaseBadge>
        </dd>
      </div>
    </dl>

    <div class="registered-product__actions">
      <BaseButton
        :to="`/manuals?model=${code}`"
        variant="link"
        size="sm"
        icon-left="file-text"
        class="registered-product__action"
      >
        Kılavuz<span class="visually-hidden">: {{ product.name }}</span>
      </BaseButton>
      <BaseButton
        :to="`/services?model=${code}#servis-talebi`"
        variant="link"
        size="sm"
        icon-left="wrench"
        class="registered-product__action"
      >
        Servis talebi oluştur<span class="visually-hidden">: {{ product.name }}</span>
      </BaseButton>
      <BaseButton
        variant="link"
        size="sm"
        icon-left="trash"
        class="registered-product__action registered-product__action--danger"
        @click="emit('remove', product)"
      >
        Kaldır<span class="visually-hidden">: {{ product.name }}</span>
      </BaseButton>
    </div>
  </article>
</template>

<style scoped>
.registered-product {
  display: flex;
  flex-direction: column;
  min-width: 0;
  padding: var(--space-4) var(--space-5) var(--space-1);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  background: var(--color-surface);
}

/* ---- Başlık satırı ---- */
.registered-product__header {
  display: flex;
  align-items: center;
  gap: var(--space-4);
  min-width: 0;
  margin-bottom: var(--space-4);
}

.registered-product__image {
  flex-shrink: 0;
  width: 4.5rem;
}

.registered-product__heading {
  display: flex;
  flex: 1 1 auto;
  flex-direction: column;
  gap: var(--space-1);
  min-width: 0;
}

.registered-product__name {
  color: var(--color-brand);
  font-size: var(--fs-md);
  font-weight: var(--fw-semibold);
  line-height: 1.375rem;
  overflow-wrap: anywhere;
}

.registered-product__code {
  color: var(--color-text-secondary);
  font-size: var(--fs-sm);
  font-variant-numeric: tabular-nums;
  line-height: 1.25rem;
}

.registered-product__chevron {
  flex-shrink: 0;
  color: var(--color-text-muted);
}

@media (hover: hover) {
  .registered-product__header:hover .registered-product__name {
    text-decoration: underline;
    text-underline-offset: 0.2em;
  }
}

/* ---- Tarihler ---- */
.registered-product__details {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: var(--space-3) var(--space-8);
  margin: 0;
  padding-block: var(--space-4);
  border-top: 1px solid var(--color-border);
}

.registered-product__detail {
  display: flex;
  flex-direction: column;
  gap: var(--space-1);
  min-width: 0;
}

.registered-product__term {
  color: var(--color-text-secondary);
  font-size: var(--fs-sm);
  line-height: 1.25rem;
}

.registered-product__value {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-1) var(--space-3);
  margin: 0;
  font-weight: var(--fw-semibold);
  line-height: 1.5rem;
}

/* ---- Eylemler ---- */
.registered-product__actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0 var(--space-6);
  border-top: 1px solid var(--color-border);
}

.registered-product .registered-product__action {
  min-height: 2.75rem;
}

.registered-product .registered-product__action--danger {
  --btn-fg: var(--color-danger);
  --btn-fg-hover: var(--color-danger);
}

@media (min-width: 720px) {
  .registered-product {
    padding: var(--space-5) var(--space-8) var(--space-2);
  }

  .registered-product__header {
    margin-bottom: var(--space-5);
  }

  .registered-product__image {
    width: 5.5rem;
  }

  .registered-product__details {
    grid-template-columns: repeat(2, minmax(0, auto));
    justify-content: start;
    gap: var(--space-3) var(--space-16);
  }
}
</style>
