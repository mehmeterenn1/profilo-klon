<script setup lang="ts">
/**
 * CartItemList — sepet sayfasındaki ürün listesi.
 *
 * - Her satır `CartLineItem` (görsel, ürün sayfasına bağlantılı ad, birim fiyat, −/+ adet, satır toplamı, kaldır).
 * - Adet değişikliği `useCart().updateQuantity`; kaldırma ve "Sepeti temizle" önce `ui.confirm()` ile onay ister
 *   (kaldırınca `useCart().remove` bilgi bildirimi gösterir).
 * - Stok uyarıları: stoğu sepet sınırından (5) az olan üründe "Stokta yalnızca N adet" notu; sınıra ulaşılan satırda
 *   neden artırılamadığı açıklanır.
 */
import { computed, nextTick, ref, useId, useTemplateRef } from 'vue'
import type { CartItem } from '~/types'
import { MAX_QUANTITY_PER_ITEM } from '~/utils/constants'

const { store: cart, remove, updateQuantity } = useCart()
const ui = useUiStore()
const toast = useToast()

const titleId = useId()
const rootRef = useTemplateRef<HTMLElement>('root')
/** Onay beklenen satır (onay penceresi açıkken satır kilitlenir) */
const pendingId = ref<string | null>(null)
const clearing = ref(false)

const items = computed(() => cart.items)
const itemCount = computed(() => cart.itemCount)

/** Stok, sepet sınırından düşükse kalan stok uyarısı */
function stockNote(item: CartItem): string | null {
  if (item.maxQuantity >= MAX_QUANTITY_PER_ITEM) {
    return item.quantity >= item.maxQuantity
      ? `Bir siparişte bu üründen en fazla ${item.maxQuantity} adet alabilirsiniz.`
      : null
  }
  return item.quantity >= item.maxQuantity
    ? `Stokta yalnızca ${item.maxQuantity} adet bulunduğu için adet artırılamıyor.`
    : `Sınırlı stok: bu üründen en fazla ${item.maxQuantity} adet ekleyebilirsiniz.`
}

function onQuantity(item: CartItem, quantity: number): void {
  updateQuantity(item.productId, quantity)
}

async function onRemove(item: CartItem): Promise<void> {
  if (pendingId.value) return
  pendingId.value = item.productId
  try {
    const confirmed = await ui.confirm({
      title: 'Ürünü sepetten kaldır',
      message: `"${item.name}" sepetinizden kaldırılsın mı?`,
      confirmLabel: 'Kaldır',
    })
    if (confirmed) {
      const index = items.value.findIndex((entry) => entry.productId === item.productId)
      remove(item.productId)
      void focusRowAfterRemoval(index)
    }
  } finally {
    pendingId.value = null
  }
}

/**
 * Kaldırılan satırın yerine gelen (yoksa bir önceki) satırın ürün bağlantısına odaklanır.
 * ConfirmDialog'un odak güvenlik ağı (setTimeout 0 → #main) çalıştıktan SONRA çalışır; liste boşaldıysa #main'de kalır.
 */
async function focusRowAfterRemoval(index: number): Promise<void> {
  await nextTick()
  await new Promise<void>((resolve) => window.setTimeout(resolve, 0))
  const next = items.value[Math.min(Math.max(index, 0), items.value.length - 1)]
  if (!next) return
  const row = rootRef.value?.querySelector<HTMLElement>(`[data-product-id="${CSS.escape(next.productId)}"]`)
  row?.querySelector<HTMLElement>('a[href]:not([tabindex="-1"])')?.focus()
}

async function onClear(): Promise<void> {
  if (clearing.value || items.value.length === 0) return
  clearing.value = true
  try {
    const confirmed = await ui.confirm({
      title: 'Sepeti temizle',
      message: 'Sepetinizdeki tüm ürünler (ve uygulanan indirim kodu) kaldırılacak. Devam etmek istiyor musunuz?',
      confirmLabel: 'Sepeti temizle',
    })
    if (confirmed) {
      cart.clear()
      toast.info('Sepetiniz temizlendi.')
    }
  } finally {
    clearing.value = false
  }
}
</script>

<template>
  <section ref="root" class="cart-item-list" :aria-labelledby="titleId">
    <header class="cart-item-list__header">
      <h2 :id="titleId" class="cart-item-list__title">
        Ürünler <span class="cart-item-list__count">({{ itemCount }} adet)</span>
      </h2>
      <BaseButton
        variant="link"
        size="sm"
        icon-left="trash"
        class="cart-item-list__clear"
        :disabled="clearing || items.length === 0"
        @click="onClear"
      >
        Sepeti temizle
      </BaseButton>
    </header>

    <TransitionGroup tag="ul" name="cart-item-list" class="cart-item-list__items">
      <li v-for="item in items" :key="item.productId" class="cart-item-list__item" :data-product-id="item.productId">
        <CartLineItem
          :item="item"
          :disabled="pendingId === item.productId || clearing"
          @update-quantity="(quantity: number) => onQuantity(item, quantity)"
          @remove="onRemove(item)"
        />
        <p v-if="stockNote(item)" class="cart-item-list__note" role="note">
          <BaseIcon name="info" :size="16" class="cart-item-list__note-icon" />
          <span>{{ stockNote(item) }}</span>
        </p>
      </li>
    </TransitionGroup>
  </section>
</template>

<style scoped>
.cart-item-list {
  display: flex;
  flex-direction: column;
  min-width: 0;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-sm);
  background: var(--color-surface);
}

.cart-item-list__header {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-2) var(--space-4);
  padding: var(--space-2) var(--space-4);
  border-bottom: 1px solid var(--color-border);
}

.cart-item-list__title {
  font-size: var(--fs-lg);
  font-weight: var(--fw-semibold);
}

.cart-item-list__count {
  color: var(--color-text-secondary);
  font-size: var(--fs-md);
  font-weight: var(--fw-regular);
}

.cart-item-list .cart-item-list__clear {
  min-height: 2.75rem;
  --btn-fg: var(--color-text-secondary);
  --btn-fg-hover: var(--color-danger);
}

.cart-item-list__items {
  position: relative;
  display: flex;
  flex-direction: column;
  padding-inline: var(--space-4);
}

.cart-item-list__item + .cart-item-list__item {
  border-top: 1px solid var(--color-border);
}

.cart-item-list__note {
  display: flex;
  align-items: flex-start;
  gap: var(--space-2);
  margin: calc(var(--space-2) * -1) 0 var(--space-4);
  padding: var(--space-2) var(--space-3);
  border-radius: var(--radius-sm);
  background: var(--color-primary-soft);
  color: var(--color-text);
  font-size: var(--fs-xs);
  line-height: var(--lh-normal);
}

.cart-item-list__note-icon {
  flex-shrink: 0;
  margin-top: 0.125rem;
  color: var(--color-primary-strong);
}

/* Satır kaldırma / ekleme geçişi */
.cart-item-list-leave-active {
  transition:
    opacity var(--transition),
    transform var(--transition);
}

.cart-item-list-leave-to {
  opacity: 0;
  transform: translateX(1.5rem);
}

.cart-item-list-move {
  transition: transform var(--transition);
}

@media (min-width: 720px) {
  .cart-item-list__header {
    padding: var(--space-3) var(--space-6);
  }

  .cart-item-list__items {
    padding-inline: var(--space-6);
  }

  .cart-item-list__note {
    margin-left: calc(6rem + var(--space-5));
    font-size: var(--fs-sm);
  }
}

@media (prefers-reduced-motion: reduce) {
  .cart-item-list-leave-active,
  .cart-item-list-move {
    transition: none;
  }
}
</style>
