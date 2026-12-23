<script setup lang="ts">
/**
 * QuickViewModal — ürün kartlarındaki "Hızlı Bak" modalı (app.vue'da global).
 *
 * `ui.activeModal === 'quickView'` olduğunda payload'daki `productId` ile '/products/:id' istemcide çekilir
 * (yükleniyor iskeleti / hata durumu + tekrar dene). ModalShell (lg): solda görsel; sağda kod, puan, ad, fiyat, stok,
 * ana özellik, adet + "Sepete Ekle" ve "Ürün detayına git".
 * Sepete eklerken modal kapanır (useCart başarıda mini sepet çekmecesini açar — üst üste iki katman olmaz).
 */
import type { ApiResponse, Product } from '~/types'
import { getMaxCartQuantity } from '~/utils/cart'
import { getApiErrorMessage, getApiErrorStatus } from '~/utils/errors'
import { toProductSummary } from '~/utils/product-detail'

const ui = useUiStore()
const api = useApi()
const { add } = useCart()

const open = computed(() => ui.activeModal === 'quickView')
const productId = computed(() => ui.getModalPayload('quickView')?.productId ?? null)

const product = ref<Product | null>(null)
const loading = ref(false)
const errorMessage = ref<string | null>(null)
const quantity = ref(1)
let requestSeq = 0

const maxQuantity = computed(() => (product.value ? getMaxCartQuantity(product.value) : 0))
const canBuy = computed(() => maxQuantity.value > 0)
const reviewCount = computed(() => Math.max(0, Math.floor(product.value?.reviewCount ?? 0)))
const detailPath = computed(() => (product.value ? `/product/${encodeURIComponent(product.value.id)}` : '/'))

async function fetchProduct(id: string): Promise<void> {
  const seq = ++requestSeq
  quantity.value = 1
  if (product.value?.id === id) {
    errorMessage.value = null
    return
  }
  loading.value = true
  errorMessage.value = null
  product.value = null
  try {
    const response = await api<ApiResponse<Product>>(`/products/${encodeURIComponent(id)}`)
    if (seq === requestSeq) product.value = response.data
  } catch (cause) {
    if (seq !== requestSeq) return
    errorMessage.value =
      getApiErrorStatus(cause) === 404
        ? 'Bu ürün artık satışta değil ya da bulunamadı.'
        : getApiErrorMessage(cause, 'Ürün bilgileri yüklenemedi. Lütfen tekrar deneyin.')
  } finally {
    if (seq === requestSeq) loading.value = false
  }
}

function retry(): void {
  if (productId.value) void fetchProduct(productId.value)
}

watch(
  productId,
  (id) => {
    if (id && import.meta.client) void fetchProduct(id)
  },
  { immediate: true },
)

function close(): void {
  ui.closeModal()
}

function addToCart(): void {
  if (!product.value || !canBuy.value) return
  const summary = toProductSummary(product.value)
  const count = Math.min(Math.max(1, quantity.value), maxQuantity.value)
  // Önce modal kapanır; useCart başarıda mini sepeti açar
  close()
  add(summary, count)
}
</script>

<template>
  <ModalShell :open="open" title="Hızlı bakış" size="lg" @close="close">
    <div v-if="loading" class="quick-view" aria-busy="true">
      <p class="visually-hidden" role="status">Ürün bilgileri yükleniyor…</p>
      <BaseSkeleton class="quick-view__media" variant="rect" width="100%" height="18rem" />
      <div class="quick-view__info">
        <BaseSkeleton width="6rem" />
        <BaseSkeleton width="80%" height="1.5rem" />
        <BaseSkeleton width="40%" height="2rem" />
        <BaseSkeleton :lines="2" />
        <BaseSkeleton variant="rect" width="100%" height="3rem" />
      </div>
    </div>

    <ErrorState
      v-else-if="errorMessage"
      title="Ürün gösterilemiyor"
      :message="errorMessage"
      @retry="retry"
    />

    <div v-else-if="product" class="quick-view">
      <div class="quick-view__media">
        <BaseImage :src="product.image" :alt="product.images[0]?.alt || product.name" ratio="1/1" fit="contain" loading="eager" />
        <ul v-if="product.badges.length" class="quick-view__badges" aria-label="Ürün etiketleri">
          <li v-for="badge in product.badges" :key="badge.label">
            <BaseBadge :variant="badge.variant" size="sm">{{ badge.label }}</BaseBadge>
          </li>
        </ul>
      </div>

      <div class="quick-view__info">
        <p class="quick-view__code"><span class="visually-hidden">Ürün kodu: </span>{{ product.id }}</p>
        <div class="quick-view__rating">
          <BaseRating :value="reviewCount > 0 ? product.rating : 0" size="sm" />
          <span class="quick-view__rating-text">({{ reviewCount }} Değerlendirme)</span>
        </div>
        <h3 class="quick-view__name">{{ product.name }}</h3>

        <ProductPrice
          :price="product.price"
          :old-price="product.oldPrice"
          :discount-rate="product.discountRate"
          size="md"
          show-vat-note
        />
        <BaseStockStatus
          :status="product.stockStatus"
          :quantity="product.stockStatus === 'low_stock' ? product.stock : undefined"
        />
        <p v-if="product.keySpec" class="quick-view__key-spec">
          {{ product.keySpec.label }}: <strong>{{ product.keySpec.value }}</strong>
        </p>
        <BaseEnergyLabel v-if="product.energyClass" :energy-class="product.energyClass" size="md" />

        <div class="quick-view__buy">
          <QuantitySelector
            v-model="quantity"
            :min="1"
            :max="Math.max(1, maxQuantity)"
            :disabled="!canBuy"
            :item-label="product.name"
          />
          <BaseButton class="quick-view__add" icon-left="cart" :disabled="!canBuy" @click="addToCart">
            {{ canBuy ? 'Sepete Ekle' : 'Stokta yok' }}
          </BaseButton>
        </div>

        <BaseButton class="quick-view__detail" variant="outline" icon-right="arrow-right" :to="detailPath" @click="close">
          Ürün detayına git
        </BaseButton>
      </div>
    </div>
  </ModalShell>
</template>

<style scoped>
.quick-view {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: var(--space-6);
}

.quick-view__media {
  position: relative;
  align-self: start;
  padding: var(--space-4);
  border-radius: var(--radius-sm);
  background: var(--color-surface);
}

.quick-view__badges {
  position: absolute;
  top: 0;
  left: 0;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: var(--space-1);
}

.quick-view__info {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: var(--space-3);
  min-width: 0;
}

/* Ürün kodu metni: --color-accent beyazda 4.28:1 → metin token'ı 5.5:1 */
.quick-view__code {
  color: var(--color-accent-text);
  font-size: var(--fs-sm);
}

.quick-view__rating {
  display: flex;
  align-items: center;
  gap: var(--space-2);
}

.quick-view__rating-text {
  color: var(--color-text-secondary);
  font-size: var(--fs-xs);
}

.quick-view__name {
  color: var(--color-brand);
  font-size: var(--fs-lg);
  font-weight: var(--fw-semibold);
  line-height: 1.3;
  overflow-wrap: anywhere;
}

.quick-view__key-spec {
  padding: var(--space-1) var(--space-3);
  border-radius: var(--radius-sm);
  background: var(--color-surface-alt);
  font-size: var(--fs-sm);
}

.quick-view__key-spec strong {
  font-weight: var(--fw-semibold);
}

.quick-view__buy {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-3);
  width: 100%;
  margin-top: var(--space-2);
}

.quick-view__add {
  flex: 1 1 10rem;
}

.quick-view__detail {
  width: 100%;
}

@media (min-width: 720px) {
  .quick-view {
    grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
    gap: var(--space-8);
  }
}
</style>
