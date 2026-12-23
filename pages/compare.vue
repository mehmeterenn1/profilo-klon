<script setup lang="ts">
/**
 * /compare — ürün karşılaştırma (CSR; liste yalnız localStorage'da → routeRules ssr: false).
 *
 * Veri: compare store'daki id'ler (en fazla 3) için '/products/:id' istekleri paralel (Promise.all) — tam Product modeli.
 * Bulunamayan (404) ürünler listeden çıkarılır. Listeden ürün çıkarılınca yeniden istek atılmaz; yeni id eklenirse
 * eksikler için yenilenir. Durumlar: yükleniyor (iskelet), hata (ErrorState + tekrar dene), boş (EmptyState).
 */
import type { ApiResponse, BreadcrumbItem, Product } from '~/types'
import { getApiErrorMessage, getApiErrorStatus } from '~/utils/errors'
import { MAX_COMPARE_ITEMS } from '~/utils/constants'

definePageMeta({ layout: 'default' })

const compare = useCompareStore()
const api = useApi()
const toast = useToast()

const breadcrumb: BreadcrumbItem[] = [{ label: 'Ana Sayfa', to: '/' }, { label: 'Ürün karşılaştırma' }]

async function fetchProduct(id: string): Promise<Product | null> {
  try {
    const response = await api<ApiResponse<Product>>(`/products/${encodeURIComponent(id)}`)
    return response.data
  } catch (cause) {
    if (getApiErrorStatus(cause) === 404) return null
    throw cause
  }
}

const { data, status, error, refresh } = useAsyncData(
  'compare-products',
  async () => {
    const ids = [...compare.ids]
    const results = await Promise.all(ids.map((id) => fetchProduct(id)))
    const missing = ids.filter((_, index) => results[index] === null)
    if (missing.length > 0) {
      for (const id of missing) compare.remove(id)
      toast.info(`${missing.join(', ')} artık satışta olmadığı için karşılaştırma listesinden çıkarıldı.`)
    }
    return results.filter((product): product is Product => product !== null)
  },
  { server: false, default: () => [], immediate: compare.hydrated },
)

// Liste localStorage'dan sonra yüklenirse (ör. ilk açılış) ve listeye yeni ürün eklenirse eksikler çekilir
watch(
  () => compare.hydrated,
  (hydrated) => {
    if (hydrated) void refresh()
  },
)
watch(
  () => compare.ids.join(','),
  () => {
    if (!compare.hydrated) return
    const loaded = new Set(data.value.map((product) => product.id))
    if (compare.ids.some((id) => !loaded.has(id))) void refresh()
  },
)

/** Store sırasıyla (eklenme sırası) yüklü ürünler */
const products = computed(() =>
  compare.ids.flatMap((id) => {
    const product = data.value.find((entry) => entry.id === id)
    return product ? [product] : []
  }),
)

const isEmpty = computed(() => compare.hydrated && compare.ids.length === 0)
const loading = computed(
  () => !compare.hydrated || ((status.value === 'pending' || status.value === 'idle') && products.value.length === 0),
)
const errorMessage = computed(() =>
  error.value ? getApiErrorMessage(error.value, 'Karşılaştırılan ürünler yüklenemedi.') : '',
)

function clearList(): void {
  compare.clear()
  toast.info('Karşılaştırma listesi temizlendi.')
}

const titleEl = ref<HTMLElement | null>(null)

// Liste boşalınca ("Listeyi temizle" ya da son ürünün kaldırılması) DOM'dan çıkan düğmenin odağı sayfa başlığına taşınır
watch(
  () => compare.ids.length,
  async (count, previous) => {
    if (!compare.hydrated || count > 0 || previous === 0) return
    await nextTick()
    const active = document.activeElement
    if (!active || active === document.body) titleEl.value?.focus()
  },
)

useSeo({
  title: 'Ürün karşılaştırma',
  description: `En fazla ${MAX_COMPARE_ITEMS} Profilo ürününü fiyat, enerji sınıfı ve teknik özelliklerine göre yan yana karşılaştırın.`,
  path: '/compare',
  noindex: true,
})
</script>

<template>
  <div class="compare-page container-wide">
    <Breadcrumb :items="breadcrumb" />

    <header class="compare-page__header">
      <div class="compare-page__heading">
        <h1 ref="titleEl" class="compare-page__title" tabindex="-1">Ürün karşılaştırma</h1>
        <p class="compare-page__lead">
          En fazla {{ MAX_COMPARE_ITEMS }} ürünü teknik özellikleriyle yan yana inceleyin.
        </p>
      </div>
      <div v-if="!isEmpty && !loading" class="compare-page__header-actions">
        <BaseButton variant="outline" size="sm" icon-left="plus" to="/products">Ürün ekle</BaseButton>
        <BaseButton variant="ghost" size="sm" icon-left="trash" @click="clearList">Listeyi temizle</BaseButton>
      </div>
    </header>

    <EmptyState
      v-if="isEmpty"
      icon="compare"
      title="Karşılaştırma listeniz boş"
      description="Ürün kartlarındaki veya ürün sayfasındaki “Karşılaştırın” seçeneğiyle en fazla 3 ürün ekleyebilirsiniz."
      action-label="Ürünleri keşfet"
      action-to="/products"
    />

    <div v-else-if="loading" class="compare-page__loading" aria-busy="true">
      <p class="visually-hidden" role="status">Karşılaştırılan ürünler yükleniyor…</p>
      <div class="compare-page__skeleton-row">
        <BaseSkeleton v-for="index in Math.max(compare.ids.length, 2)" :key="index" variant="rect" height="18rem" />
      </div>
      <BaseSkeleton :lines="6" />
    </div>

    <ErrorState v-else-if="errorMessage && !products.length" title="Ürünler yüklenemedi" :message="errorMessage" @retry="refresh()" />

    <template v-else>
      <AlertBox v-if="products.length === 1" variant="info" title="Bir ürün daha ekleyin">
        Farkları görebilmek için listeye en az bir ürün daha ekleyin.
        <NuxtLink to="/products" class="compare-page__inline-link">Ürünlere göz atın</NuxtLink>.
      </AlertBox>
      <CompareTable :products="products" />
    </template>
  </div>
</template>

<style scoped>
.compare-page {
  display: flex;
  flex-direction: column;
  gap: var(--space-6);
  padding-top: var(--space-4);
  padding-bottom: var(--space-16);
}

.compare-page__header {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
}

.compare-page__heading {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
}

.compare-page__title {
  color: var(--color-text);
  font-size: var(--fs-2xl);
  font-weight: var(--fw-semibold);
  line-height: var(--lh-tight);
}

.compare-page__lead {
  color: var(--color-text-secondary);
  font-size: var(--fs-sm);
}

.compare-page__header-actions {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-2);
}

.compare-page__loading {
  display: flex;
  flex-direction: column;
  gap: var(--space-6);
}

.compare-page__skeleton-row {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(10rem, 1fr));
  gap: var(--space-4);
}

.compare-page__inline-link {
  color: var(--color-accent-text);
  font-weight: var(--fw-semibold);
  text-decoration: underline;
  text-underline-offset: 0.2em;
}

@media (min-width: 720px) {
  .compare-page {
    padding-top: var(--space-6);
  }

  .compare-page__header {
    flex-direction: row;
    align-items: flex-end;
    justify-content: space-between;
  }

  .compare-page__title {
    font-size: var(--fs-3xl);
  }
}
</style>
