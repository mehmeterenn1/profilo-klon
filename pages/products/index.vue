<script setup lang="ts">
/**
 * /products — "Tüm Ürünler" listesi (SSR).
 *
 * Kategori sayfasıyla aynı yerleşim: CategoryHeader (breadcrumb, H1, açıklama, ana kategori kutucukları, toplam) →
 * FilterBar → ProductGrid → Pagination → bilgi kartları. Ürünler GET /api/products (kategori yok; filtre/sıralama/
 * sayfa URL'den — useProductFilters + useProducts). Başlık alanı için katalog verisinden sanal bir CategoryDetail kurulur.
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

const { query: filterQuery, hasActiveFilters, setPage, clearAll } = useProductFilters()

const productQuery = computed<ProductQuery>(() => ({ ...filterQuery.value, limit: pageSize }))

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
const currentPage = computed(() => meta.value?.page ?? filterQuery.value.page ?? 1)
const totalPages = computed(() => meta.value?.totalPages ?? 0)
const outOfRange = computed(() => !loading.value && totalPages.value > 0 && currentPage.value > totalPages.value)
const errorMessage = computed(() => (error.value ? getApiErrorMessage(error.value, 'Ürünler yüklenemedi.') : ''))

const rangeStart = computed(() => (products.value.length > 0 ? (currentPage.value - 1) * pageSize + 1 : 0))
const rangeEnd = computed(() => (products.value.length > 0 ? rangeStart.value + products.value.length - 1 : 0))
const rangeText = computed(
  () =>
    `${total.value.toLocaleString('tr-TR')} üründen ${rangeStart.value.toLocaleString('tr-TR')}–${rangeEnd.value.toLocaleString('tr-TR')} arası görüntüleniyor`,
)

const listing = ref<HTMLElement | null>(null)

/**
 * Sayfa değişince odak listenin başına alınır (klavye/ekran okuyucu kullanıcıları için). tabindex yalnız odak
 * süresince eklenir: kalıcı tabindex, fareyle liste içine basıldığında odağı bölüme çekip açılır menüleri kapatırdı.
 */
function focusListing(): void {
  const element = listing.value
  if (!element) return
  element.setAttribute('tabindex', '-1')
  element.focus({ preventScroll: true })
  element.addEventListener('blur', () => element.removeAttribute('tabindex'), { once: true })
}

async function onPageChange(page: number): Promise<void> {
  await setPage(page)
  // Kaydırmayı FilterBar yapar (liste başı görünür değilse)
  focusListing()
}

function goToFirstPage(): void {
  void onPageChange(1)
}

function clearFilters(): void {
  void clearAll()
}

useSeo({
  title: PAGE_TITLE,
  description: PAGE_DESCRIPTION,
  image: '/images/features/ana-sayfa-toplu.webp',
  path: '/products',
})
</script>

<template>
  <div class="products-page">
    <div class="products-page__band">
      <div class="products-page__container container-wide">
        <CategoryHeader :category="header" :total="headerTotal" />

        <section id="urunler" ref="listing" class="products-page__listing" aria-label="Tüm ürünler">
          <FilterBar :facets="facets" :total="total" :loading="loading" />

          <ErrorState
            v-if="error && products.length === 0"
            title="Ürünler yüklenemedi"
            :message="errorMessage"
            @retry="refresh"
          />

          <ProductGrid
            v-else
            :products="products"
            :loading="loading"
            :skeleton-count="pageSize"
            aria-label="Tüm ürünler listesi"
          >
            <template #empty>
              <EmptyState
                v-if="outOfRange"
                icon="file-text"
                title="Bu sayfada ürün bulunmuyor"
                :description="`Bu liste ${totalPages} sayfadan oluşuyor.`"
              >
                <BaseButton @click="goToFirstPage">İlk sayfaya dön</BaseButton>
              </EmptyState>
              <EmptyState
                v-else-if="hasActiveFilters"
                icon="filter"
                title="Seçtiğiniz filtrelere uygun ürün bulunamadı"
                description="Filtrelerin bir kısmını kaldırarak yeniden deneyebilirsiniz."
              >
                <BaseButton icon-left="refresh" @click="clearFilters">Filtreleri temizle</BaseButton>
              </EmptyState>
              <EmptyState v-else title="Henüz ürün yok" description="Ürünler eklendiğinde burada listelenecek." />
            </template>
          </ProductGrid>

          <div v-if="products.length > 0 && total > 0" class="products-page__pager">
            <p class="products-page__range">{{ rangeText }}</p>
            <BaseProgressBar
              class="products-page__progress"
              :value="rangeEnd"
              :max="total"
              variant="orange"
              size="xs"
              :label="rangeText"
            />
            <Pagination :page="currentPage" :total-pages="totalPages" @update:page="onPageChange" />
          </div>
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
.products-page__band {
  padding-block: var(--space-6) var(--space-12);
  background: var(--color-surface-alt);
}

.products-page__listing {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
  margin-top: var(--space-2);
}

.products-page__listing:focus {
  outline: none;
}

.products-page__pager {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--space-3);
  margin-top: var(--space-6);
  text-align: center;
}

.products-page__range {
  color: var(--color-text-secondary);
  font-size: var(--fs-sm);
}

.products-page__progress {
  width: min(100%, 11rem);
  margin-bottom: var(--space-3);
}

.products-page__info {
  padding-block: var(--space-12);
  background: var(--color-surface);
}

@media (min-width: 720px) {
  .products-page__band {
    padding-block: var(--space-8) var(--space-16);
  }

  .products-page__listing {
    margin-top: var(--space-3);
  }
}

@media (min-width: 1200px) {
  .products-page__band {
    padding-block: var(--space-10) var(--space-20);
  }

  .products-page__info {
    padding-block: var(--space-16);
  }
}
</style>
