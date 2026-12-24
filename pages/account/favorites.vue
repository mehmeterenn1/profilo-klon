<script setup lang="ts">
/**
 * /account/favorites — Favorilerim (CSR). favorites.ids → GET /api/products?ids=…&limit=48 → ProductGrid.
 * - useAsyncData anahtarı favori kimliklerine bağlıdır: liste değişince (başka sekme, hesap senkronu) yeniden çekilir.
 * - Kartta favoriden çıkarılan ürün yanıt beklenmeden listeden düşer (gösterim güncel kimliklerle süzülür,
 *   sıra favorilere eklenme sırasıdır — en yeni önce).
 * - Durumlar: yükleniyor (ProductGrid iskeleti), hata (ErrorState + yeniden dene), boş (EmptyState → /products).
 */
import type { PaginatedResponse, ProductListMeta, ProductSummary } from '~/types'

/** API'nin ids + limit üst sınırı */
const MAX_FAVORITES_SHOWN = 48

const favorites = useFavoritesStore()
const api = useApi()

interface FavoritesResult {
  /** İstenen ürün kodları */
  requested: string[]
  products: ProductSummary[]
}

const ids = computed(() => favorites.ids.slice(0, MAX_FAVORITES_SHOWN))
const idsKey = computed(() => ids.value.join(','))

const { data, status, error, refresh } = useAsyncData(
  () => `account-favorites-${idsKey.value}`,
  async (_nuxtApp, { signal }): Promise<FavoritesResult> => {
    const requested = [...ids.value]
    if (requested.length === 0) return { requested, products: [] }
    const response = await api<PaginatedResponse<ProductSummary, ProductListMeta>>('/products', {
      query: { ids: requested.join(','), limit: MAX_FAVORITES_SHOWN },
      signal,
    })
    return { requested, products: response.data }
  },
  { server: false },
)

/** Yanıtlardan bilinen ürünler (anahtar değişip yeni yanıt beklenirken önceki kartlar görünür kalır) */
const known = shallowRef<ReadonlyMap<string, ProductSummary>>(new Map())
/** İstenip katalogda bulunamayan ürün kodları (satıştan kalkmış ürünler) */
const unavailable = shallowRef<ReadonlySet<string>>(new Set())

watch(
  data,
  (result) => {
    if (!result) return
    const merged = new Map(known.value)
    for (const product of result.products) merged.set(product.id, product)
    known.value = merged
    const returned = new Set(result.products.map((product) => product.id))
    unavailable.value = new Set(result.requested.filter((id) => !returned.has(id)))
  },
  { immediate: true },
)

const products = computed<ProductSummary[]>(() =>
  ids.value.flatMap((id) => {
    const product = known.value.get(id)
    return product ? [product] : []
  }),
)

const isLoading = computed(() => status.value === 'pending' || status.value === 'idle')
const showSkeleton = computed(
  () => !favorites.hydrated || (isLoading.value && products.value.length === 0 && ids.value.length > 0),
)
const showError = computed(() => Boolean(error.value) && products.value.length === 0)
const errorMessage = computed(() => getApiErrorMessage(error.value, 'Favori ürünleriniz yüklenemedi.'))
const missingCount = computed(() => ids.value.filter((id) => unavailable.value.has(id)).length)

useSeo({
  title: 'Favorilerim',
  description: 'Profilo hesabınızda favorilerinize eklediğiniz ürünler.',
  noindex: true,
})
</script>

<template>
  <div class="account-favorites">
    <header class="account-favorites__header">
      <h1 class="account-favorites__title">Favorilerim</h1>
      <p class="account-favorites__lead">
        <template v-if="favorites.hydrated && favorites.count > 0">
          Favori listenizde <strong>{{ favorites.count }}</strong> ürün var.
        </template>
        <template v-else>Beğendiğiniz ürünleri kalp simgesiyle kaydedin, buradan kolayca ulaşın.</template>
      </p>
    </header>

    <ProductGrid
      v-if="showSkeleton"
      :products="[]"
      loading
      :skeleton-count="3"
      :columns="3"
      aria-label="Favori ürünleriniz"
    />

    <div v-else-if="showError" class="account-favorites__panel">
      <ErrorState title="Favorileriniz yüklenemedi" :message="errorMessage" @retry="refresh()" />
    </div>

    <div v-else-if="ids.length === 0" class="account-favorites__panel">
      <EmptyState
        icon="heart"
        title="Favori listeniz boş"
        description="Ürün kartlarındaki kalp simgesine dokunarak beğendiğiniz ürünleri favorilerinize ekleyebilirsiniz."
        action-label="Ürünleri keşfet"
        action-to="/products"
      />
    </div>

    <template v-else>
      <ProductGrid
        :products="products"
        :loading="isLoading && products.length === 0"
        :columns="3"
        :heading-level="2"
        aria-label="Favori ürünleriniz"
        empty-icon="heart"
        empty-title="Favori ürünleriniz şu anda listelenemiyor"
        empty-description="Favorilerinizdeki ürünler artık satışta değil."
      />
      <p v-if="missingCount > 0" class="account-favorites__note">
        {{ missingCount }} favori ürün artık satışta olmadığı için listelenmiyor.
      </p>
    </template>
  </div>
</template>

<style scoped>
.account-favorites {
  display: flex;
  flex-direction: column;
  gap: var(--space-5);
  min-width: 0;
}

.account-favorites__header {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
}

.account-favorites__title {
  font-size: var(--fs-2xl);
  font-weight: var(--fw-semibold);
  line-height: var(--lh-tight);
}

.account-favorites__lead {
  color: var(--color-text-secondary);
  font-size: var(--fs-md);
}

.account-favorites__lead strong {
  color: var(--color-text);
}

.account-favorites__panel {
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  background: var(--color-surface);
}

.account-favorites__note {
  color: var(--color-text-secondary);
  font-size: var(--fs-sm);
}

@media (min-width: 720px) {
  .account-favorites {
    gap: var(--space-6);
  }

  .account-favorites__title {
    font-size: var(--fs-3xl);
    line-height: 2.5rem;
  }
}
</style>
