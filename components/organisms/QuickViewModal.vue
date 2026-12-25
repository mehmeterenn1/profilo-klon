<script setup lang="ts">
/**
 * QuickViewModal — "Hızlı ürün önizleme" penceresi (app.vue'da global; ders gereksinimi, Profilo'da yok).
 *
 * - Ürün kartındaki "Hızlı Bak" düğmesi `ui.openModal('quickView', { productId })` ile açar; ürün '/products/:id'
 *   ucundan istemcide çekilir (yükleniyor iskeleti / hata durumu + "Tekrar dene"). Aynı ürün yeniden açılırsa istek atılmaz.
 * - ModalShell `lg`: solda ürün görseli + rozetler; sağda kod, puan, ad, fiyat, stok, enerji etiketi, özet teknik bilginin
 *   ilk satırları, adet seçici + "Sepete Ekle" ve "Ürün detayına git". <720 tek sütun (alttan açılan sayfa).
 * - Sepete eklerken önce pencere kapanır: useCart başarıda mini sepet çekmecesini açar, üst üste iki katman oluşmaz.
 * - Kapanınca odak, pencereyi açan "Hızlı Bak" düğmesine döner (useFocusTrap).
 */
import { computed, ref, watch } from 'vue'
import type { ApiResponse, Product } from '~/types'
import { getMaxCartQuantity } from '~/utils/cart'
import { getApiErrorMessage, getApiErrorStatus } from '~/utils/errors'
import { toProductSummary } from '~/utils/product-detail'

/** Önizlemede gösterilen özet teknik bilgi satırı sayısı (tamamı ürün sayfasındadır) */
const SPEC_COUNT = 4

const ui = useUiStore()
const api = useApi()
const { add } = useCart()

const open = computed(() => ui.activeModal === 'quickView')
const productId = computed(() => ui.getModalPayload('quickView')?.productId ?? null)

const product = ref<Product | null>(null)
const loading = ref(false)
const errorMessage = ref<string | null>(null)
const quantity = ref(1)
/** Son isteğin sırası: pencere hızla başka ürünle açılırsa geç gelen eski yanıt yok sayılır */
let requestSeq = 0

const maxQuantity = computed(() => (product.value ? getMaxCartQuantity(product.value) : 0))
const canBuy = computed(() => maxQuantity.value > 0)
const reviewCount = computed(() => Math.max(0, Math.floor(product.value?.reviewCount ?? 0)))
const specs = computed(() => product.value?.summarySpecs.slice(0, SPEC_COUNT) ?? [])
const detailPath = computed(() => (product.value ? `/product/${encodeURIComponent(product.value.id)}` : '/products'))

async function fetchProduct(id: string): Promise<void> {
  const seq = ++requestSeq
  quantity.value = 1
  errorMessage.value = null
  if (product.value?.id === id) {
    loading.value = false
    return
  }
  loading.value = true
  product.value = null
  try {
    const response = await api<ApiResponse<Product>>(`/products/${encodeURIComponent(id)}`)
    if (seq === requestSeq) product.value = response.data
  } catch (cause: unknown) {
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
  close()
  add(summary, count)
}
</script>

<template>
  <ModalShell :open="open" title="Hızlı ürün önizleme" size="lg" @close="close">
    <div v-if="loading" class="quick-view" aria-busy="true">
      <p class="visually-hidden" role="status">Ürün bilgileri yükleniyor…</p>
      <BaseSkeleton class="quick-view__media" variant="rect" width="100%" height="16rem" />
      <div class="quick-view__info">
        <BaseSkeleton width="8rem" />
        <BaseSkeleton width="85%" height="1.75rem" />
        <BaseSkeleton width="40%" height="1.75rem" />
        <BaseSkeleton :lines="4" />
        <BaseSkeleton variant="rect" width="100%" height="3rem" />
      </div>
    </div>

    <ErrorState v-else-if="errorMessage" title="Ürün gösterilemiyor" :message="errorMessage" @retry="retry" />

    <div v-else-if="product" class="quick-view">
      <div class="quick-view__media">
        <ul v-if="product.badges.length" class="quick-view__badges" aria-label="Ürün etiketleri">
          <li v-for="badge in product.badges" :key="badge.label">
            <BaseBadge :variant="badge.variant" size="sm">{{ badge.label }}</BaseBadge>
          </li>
        </ul>
        <BaseImage
          :src="product.image"
          :alt="product.images[0]?.alt || product.name"
          ratio="4/3"
          fit="contain"
          loading="eager"
        />
      </div>

      <div class="quick-view__info">
        <div class="quick-view__heading">
          <p class="quick-view__meta">
            <span><span class="visually-hidden">Ürün kodu: </span>{{ product.id }}</span>
            <span class="quick-view__rating">
              <BaseRating :value="reviewCount > 0 ? product.rating : 0" size="sm" />
              ({{ reviewCount }} değerlendirme)
            </span>
          </p>
          <h3 class="quick-view__name">{{ product.name }}</h3>
        </div>

        <div class="quick-view__price">
          <ProductPrice
            :price="product.price"
            :old-price="product.oldPrice"
            :discount-rate="product.discountRate"
            size="lg"
            show-vat-note
          />
          <BaseEnergyLabel v-if="product.energyClass" :energy-class="product.energyClass" size="md" />
        </div>
        <BaseStockStatus
          class="quick-view__stock"
          :status="product.stockStatus"
          :quantity="product.stockStatus === 'low_stock' ? product.stock : undefined"
          tone="muted"
        />

        <dl v-if="specs.length" class="quick-view__specs">
          <div v-for="spec in specs" :key="spec.label" class="quick-view__spec">
            <dt>{{ spec.label }}</dt>
            <dd>{{ spec.value }}</dd>
          </div>
        </dl>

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

        <BaseButton class="quick-view__detail" variant="outline" :to="detailPath" @click="close">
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
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
  align-self: start;
  min-width: 0;
}

.quick-view__badges {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-2);
}

.quick-view__info {
  display: flex;
  flex-direction: column;
  align-items: stretch;
  gap: var(--space-4);
  min-width: 0;
}

.quick-view__heading {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
}

.quick-view__meta {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-1) var(--space-3);
  color: var(--color-text-secondary);
  font-size: var(--fs-xs);
  line-height: 1rem;
}

.quick-view__rating {
  display: inline-flex;
  align-items: center;
  gap: var(--space-1);
}

/* Kart başlığıyla aynı dil: 600 Profilo mavisi, 20/28 */
.quick-view__name {
  color: var(--color-brand);
  font-size: var(--fs-lg);
  font-weight: var(--fw-semibold);
  line-height: 1.75rem;
  overflow-wrap: anywhere;
}

.quick-view__price {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: var(--space-4);
}

.quick-view__stock {
  font-size: var(--fs-xs);
  line-height: 1rem;
}

/* Özet teknik bilgi: etiket solda, değer sağda, satır arası ince çizgi */
.quick-view__specs {
  margin: 0;
  border-top: 1px solid var(--color-border-soft);
}

.quick-view__spec {
  display: flex;
  justify-content: space-between;
  gap: var(--space-4);
  padding-block: var(--space-2);
  border-bottom: 1px solid var(--color-border-soft);
  font-size: var(--fs-sm);
  line-height: 1.25rem;
}

.quick-view__spec dt {
  color: var(--color-text-secondary);
}

.quick-view__spec dd {
  margin: 0;
  font-weight: var(--fw-semibold);
  text-align: end;
}

.quick-view__buy {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-3);
}

.quick-view__add {
  flex: 1 1 10rem;
}

.quick-view__detail {
  width: 100%;
}

@media (min-width: 720px) {
  .quick-view {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: var(--space-8);
  }
}
</style>
