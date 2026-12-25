<script setup lang="ts">
/**
 * /products — "Tüm Ürünler" listesi (SSR).
 *
 * Kategori sayfasıyla aynı yerleşim: CategoryHeader (H1, açıklama, ana kategori kutucukları, toplam) → FilterBar →
 * ProductGrid → "N / M ürün görüntülüyorsunuz." + "Daha fazla görüntüle" (ListingLoadMore) → bilgi kartları.
 * Ürünler GET /api/products (kategori yok; filtre/sıralama/yüklenen sayfa URL'den — useProductFilters + useProducts).
 * Başlık alanı için katalog verisinden sanal bir CategoryDetail kurulur. Üstte breadcrumb yoktur; yol footer'da
 * çizilir (useFooterBreadcrumb: Ana Sayfa / Tüm Ürünler).
 */
import type { CategoryDetail, ProductQuery } from '~/types'

definePageMeta({ layout: 'default' })

const PAGE_TITLE = 'Tüm Ürünler'
const PAGE_DESCRIPTION =
  'Beyaz eşyadan ankastre setlere, klimalardan küçük ev aletlerine kadar tüm Profilo ürünlerini tek listede inceleyin. ' +
  'Kategori, enerji sınıfı, renk ve fiyat filtreleriyle aradığınız modeli hızla bulun; ürünleri karşılaştırarak ' +
  'ihtiyacınıza en uygun olanı seçin.'

const catalog = useCatalogStore()
const pageSize = DEFAULT_PAGE_SIZE

const { hasActiveFilters, listingQuery, loadMore, clearAll } = useProductFilters()

const productQuery = computed<ProductQuery>(() => listingQuery(pageSize))

const {
  products,
  meta,
  pending,
  status,
  error,
  refresh,
} = useProducts(productQuery, { key: 'all-products', lazy: true })

/** Başlık alanı (CategoryHeader) için sanal kategori: alt kutucuklar ana kategorilerdir */
const header = computed<CategoryDetail>(() => ({
  slug: 'products',
  name: PAGE_TITLE,
  parentSlug: null,
  description: PAGE_DESCRIPTION,
  seoTitle: PAGE_TITLE,
  seoDescription: PAGE_DESCRIPTION,
  image: '/images/features/ana-sayfa-toplu.webp',
  order: 0,
  showOnHome: false,
  productCount: catalog.rootCategories.reduce((sum, category) => sum + category.productCount, 0),
  facetKeys: [],
  children: catalog.rootCategories,
  breadcrumb: [{ label: 'Ana Sayfa', to: '/' }, { label: PAGE_TITLE }],
  links: [],
  features: [],
}))

const loading = computed(() => pending.value || status.value === 'idle')
const facets = computed(() => meta.value?.facets ?? [])
const priceRange = computed(() => meta.value?.priceRange ?? { min: 0, max: 0 })
const total = computed(() => meta.value?.total ?? 0)
const headerTotal = computed<number | undefined>(() => {
  if (meta.value) return meta.value.total
  if (hasActiveFilters.value) return undefined
  return header.value.productCount > 0 ? header.value.productCount : undefined
})
const errorMessage = computed(() => (error.value ? getApiErrorMessage(error.value, 'Ürünler yüklenemedi.') : ''))

const listing = ref<HTMLElement | null>(null)
const productCount = computed(() => products.value.length)
const { loadingMore, onLoadMore } = useListingLoadMore({ pending, count: productCount, loadMore, container: listing })
/** "Daha fazla görüntüle" sırasında mevcut kartlar soluklaşmaz; yalnız düğme bekler */
const gridLoading = computed(() => loading.value && !loadingMore.value)

function clearFilters(): void {
  void clearAll()
}

useFooterBreadcrumb(() => header.value.breadcrumb)

useSeo({
  title: PAGE_TITLE,
  description: PAGE_DESCRIPTION,
  image: '/images/features/ana-sayfa-toplu.webp',
  path: '/products',
})
</script>

<template>
  <div class="products-page listing-page">
    <div class="products-page__band">
      <div class="products-page__container container-wide">
        <CategoryHeader :category="header" :total="headerTotal" />

        <section id="urunler" ref="listing" class="products-page__listing" aria-label="Tüm ürünler">
          <FilterBar :facets="facets" :total="total" :loading="loading" />

          <ErrorState
            v-if="error && products.length === 0"
            title="Ürünler yüklenemedi"
            :message="errorMessage"
            :loading="loading"
            @retry="refresh"
          />

          <ProductGrid
            v-else
            :products="products"
            :loading="gridLoading"
            :skeleton-count="pageSize"
            aria-label="Tüm ürünler listesi"
          >
            <template #empty>
              <EmptyState
                v-if="hasActiveFilters"
                icon="filter"
                title="Seçtiğiniz filtrelere uygun ürün bulunamadı"
                description="Filtrelerin bir kısmını kaldırarak yeniden deneyebilirsiniz."
              >
                <BaseButton icon-left="refresh" @click="clearFilters">Filtreleri temizle</BaseButton>
              </EmptyState>
              <EmptyState v-else title="Henüz ürün yok" description="Ürünler eklendiğinde burada listelenecek." />
            </template>
          </ProductGrid>

          <ListingLoadMore
            v-if="products.length > 0 && total > 0"
            class="products-page__more"
            :shown="products.length"
            :total="total"
            :loading="loadingMore"
            @load-more="onLoadMore"
          />
        </section>
      </div>
    </div>

    <div class="products-page__info">
      <div class="products-page__container container-wide">
        <InfoCardsSection />
      </div>
    </div>

    <FilterPanel :facets="facets" :price-range="priceRange" :total="total" :loading="loading" />
  </div>
</template>

<style scoped>
/* Kategori sayfasıyla aynı düzen (bkz. pages/category/[slug].vue) */
.products-page__band {
  padding-block: var(--space-12);
  background: var(--color-surface-alt);
}

.products-page__listing {
  display: flex;
  flex-direction: column;
  gap: var(--space-6);
  margin-top: var(--space-6);
}

.products-page .products-page__more {
  margin-top: var(--space-10);
}

.products-page__info {
  padding-block: var(--space-12);
  background: var(--color-surface);
}

@media (min-width: 720px) {
  .products-page__band {
    padding-block: var(--space-16);
  }

  .products-page__listing {
    gap: var(--space-8);
    margin-top: var(--space-8);
  }

  .products-page .products-page__more {
    margin-top: var(--space-8);
  }

  .products-page__info {
    padding-block: var(--space-16);
  }
}

@media (min-width: 1200px) {
  .products-page__band {
    padding-block: var(--space-20) var(--space-12);
  }

  .products-page__listing {
    gap: var(--space-12);
    margin-top: var(--space-12);
  }

  .products-page .products-page__more {
    margin-top: var(--space-4);
  }

  .products-page__info {
    padding-block: var(--space-20);
  }
}

@media (min-width: 1600px) {
  .products-page__band {
    padding-bottom: var(--space-20);
  }
}
</style>
