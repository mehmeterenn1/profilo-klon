<script setup lang="ts">
/**
 * MiniCartDrawer — sağdan açılan mini sepet çekmecesi (docs/ARCHITECTURE.md §13.3).
 *
 * - `ui.drawers.miniCart` ile açılır (`useCart().add` ürün ekleyince açar, header'daki sepet ikonu da açar);
 *   Esc / karartma / × → `ui.closeDrawer('miniCart')`.
 * - Başlık "Sepetim (N ürün)"; ücretsiz kargo ilerlemesi (FREE_SHIPPING_THRESHOLD, `cart.freeShippingRemaining`);
 *   `CartLineItem compact` listesi (adet → `useCart().updateQuantity`, kaldır → `useCart().remove`);
 *   boş sepette EmptyState ("Alışverişe başla" → /products); altta ara toplam + "Sepete Git" (/cart) +
 *   "Alışverişi Tamamla" (/checkout).
 * - Sepet localStorage'dan yüklenene kadar (`cart.hydrated` false) boş durum yerine yükleniyor gösterilir.
 * - İçerideki herhangi bir bağlantıya tıklanınca çekmece kapanır (aynı sayfaya giden bağlantıda da).
 * - Ürün kaldırılınca odak boşa düşmez: sıradaki ürüne (yoksa boş durumdaki düğmeye) taşınır.
 */
import { FREE_SHIPPING_THRESHOLD } from '~/utils/constants'
import { formatPrice } from '~/utils/format'

const ui = useUiStore()
const { store: cart, remove, updateQuantity } = useCart()

const contentRef = ref<HTMLElement | null>(null)

const isOpen = computed(() => ui.drawers.miniCart)
const title = computed(() => (cart.hydrated ? `Sepetim (${cart.itemCount} ürün)` : 'Sepetim'))
const showItems = computed(() => cart.hydrated && !cart.isEmpty)

const isFreeShipping = computed(() => cart.freeShippingRemaining <= 0)
const shippingProgress = computed(() => Math.min(cart.subtotal, FREE_SHIPPING_THRESHOLD))

function close(): void {
  ui.closeDrawer('miniCart')
}

/** Ürün adı/görseli, boş durum düğmesi vb. bağlantıya tıklanınca çekmeceyi kapat */
function onContentClick(event: MouseEvent): void {
  const target = event.target
  if (target instanceof Element && target.closest('a[href]')) close()
}

async function onRemove(productId: string): Promise<void> {
  const index = cart.items.findIndex((item) => item.productId === productId)
  remove(productId)
  await nextTick()

  const root = contentRef.value
  if (!root) return
  const active = document.activeElement
  if (active && active !== document.body && root.contains(active)) return

  const rows = root.querySelectorAll<HTMLElement>('.mini-cart__item')
  const row = rows.length > 0 ? rows[Math.min(Math.max(index, 0), rows.length - 1)] : undefined
  const target = row?.querySelector<HTMLElement>('a[href]:not([tabindex="-1"])') ?? root.querySelector<HTMLElement>('a[href], button:not([disabled])')
  target?.focus()
}
</script>

<template>
  <DrawerShell :open="isOpen" :title="title" side="right" @close="close">
    <div ref="contentRef" class="mini-cart" @click="onContentClick">
      <div v-if="!cart.hydrated" class="mini-cart__loading">
        <BaseSpinner size="lg" label="Sepetiniz yükleniyor" />
      </div>

      <EmptyState
        v-else-if="cart.isEmpty"
        icon="cart"
        title="Sepetiniz boş"
        description="Beğendiğiniz ürünleri sepete ekleyerek alışverişinize başlayabilirsiniz."
        action-label="Alışverişe başla"
        action-to="/products"
        class="mini-cart__empty"
      />

      <template v-else>
        <div class="mini-cart__shipping" :class="{ 'mini-cart__shipping--free': isFreeShipping }">
          <p class="mini-cart__shipping-text">
            <BaseIcon :name="isFreeShipping ? 'check-circle' : 'truck'" :size="20" class="mini-cart__shipping-icon" />
            <span v-if="isFreeShipping">Kargonuz ücretsiz!</span>
            <span v-else>
              Ücretsiz kargo için <strong class="mini-cart__shipping-amount">{{ formatPrice(cart.freeShippingRemaining) }}</strong>
              daha ekleyin
            </span>
          </p>
          <BaseProgressBar
            :value="shippingProgress"
            :max="FREE_SHIPPING_THRESHOLD"
            :variant="isFreeShipping ? 'green' : 'orange'"
            size="sm"
            label="Ücretsiz kargo eşiğine ilerleme"
          />
        </div>

        <ul class="mini-cart__list" aria-label="Sepetteki ürünler">
          <li v-for="item in cart.items" :key="item.productId" class="mini-cart__item">
            <CartLineItem
              :item="item"
              compact
              @update-quantity="(quantity) => updateQuantity(item.productId, quantity)"
              @remove="onRemove"
            />
          </li>
        </ul>
      </template>
    </div>

    <template v-if="showItems" #footer>
      <div class="mini-cart__footer">
        <p class="mini-cart__subtotal">
          <span class="mini-cart__subtotal-label">Ara toplam</span>
          <span class="mini-cart__subtotal-value">{{ formatPrice(cart.subtotal) }}</span>
        </p>
        <p class="mini-cart__note">KDV dahil. Kupon ve kargo ücreti sepette hesaplanır.</p>
        <div class="mini-cart__actions">
          <BaseButton variant="outline" to="/cart" class="mini-cart__action" @click="close">Sepete Git</BaseButton>
          <BaseButton to="/checkout" class="mini-cart__action" @click="close">Alışverişi Tamamla</BaseButton>
        </div>
      </div>
    </template>
  </DrawerShell>
</template>

<style scoped>
.mini-cart {
  display: flex;
  flex-direction: column;
  min-height: 100%;
}

.mini-cart__loading {
  display: flex;
  flex: 1 1 auto;
  align-items: center;
  justify-content: center;
  min-height: 12rem;
}

.mini-cart__empty {
  margin-block: auto;
}

/* ---- Ücretsiz kargo ilerlemesi ---- */
.mini-cart__shipping {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
  padding: var(--space-3) var(--space-4);
  border-radius: var(--radius-sm);
  background: var(--color-primary-soft);
}

.mini-cart__shipping--free {
  background: var(--color-surface-alt);
}

.mini-cart__shipping-text {
  display: flex;
  align-items: flex-start;
  gap: var(--space-2);
  color: var(--color-text);
  font-size: var(--fs-sm);
  line-height: var(--lh-normal);
}

.mini-cart__shipping-icon {
  flex-shrink: 0;
  color: var(--color-primary-strong);
}

.mini-cart__shipping--free .mini-cart__shipping-icon {
  color: var(--color-success-text);
}

.mini-cart__shipping--free .mini-cart__shipping-text {
  color: var(--color-success-text);
  font-weight: var(--fw-semibold);
}

.mini-cart__shipping-amount {
  font-weight: var(--fw-bold);
  white-space: nowrap;
}

/* ---- Ürün listesi ---- */
.mini-cart__list {
  margin: var(--space-2) 0 0;
  padding: 0;
  list-style: none;
}

.mini-cart__item + .mini-cart__item {
  border-top: 1px solid var(--color-border);
}

/* ---- Alt bölüm ---- */
.mini-cart__footer {
  display: flex;
  flex-direction: column;
  gap: var(--space-1);
  container-type: inline-size;
}

.mini-cart__subtotal {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: var(--space-3);
}

.mini-cart__subtotal-label {
  font-size: var(--fs-md);
  font-weight: var(--fw-semibold);
}

.mini-cart__subtotal-value {
  font-size: var(--fs-lg);
  font-weight: var(--fw-bold);
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}

.mini-cart__note {
  color: var(--color-text-secondary);
  font-size: var(--fs-xs);
  line-height: var(--lh-normal);
}

.mini-cart__actions {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: var(--space-2);
  margin-top: var(--space-3);
}

/* Profilo M düğmesi (BaseButton md: 48px, 1.5rem yatay boşluk) — iki sütunda da etiket tek satıra sığar */
.mini-cart__actions .mini-cart__action {
  width: 100%;
}

/* Yeterince geniş alt bölümde iki düğme yan yana */
@container (min-width: 21rem) {
  .mini-cart__actions {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: var(--space-3);
  }
}
</style>
