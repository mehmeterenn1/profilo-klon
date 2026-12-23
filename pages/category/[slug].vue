<script setup lang="ts">
/**
 * /category/:slug — kategori listeleme sayfası (SSR).
 *
 * Veri: GET /api/categories/:slug (CategoryDetail; yoksa 404 hata sayfası) + GET /api/products?category=…
 * (useProducts; filtre/sıralama/sayfa URL'den — useProductFilters). Sorgu değişince ürünler yeniden çekilir
 * (useProducts anahtarı sorguya bağlı); istemci gezinmesinde ürünler beklenmeden sayfa açılır (lazy → iskelet).
 * Ana kategori (ör. beyaz-esya) alt kategorilerin ürünlerini de listeler (API kapsamı).
 *
 * Yapı: CategoryHeader (breadcrumb, H1, açıklama, alt kategoriler, toplam) → FilterBar (sticky) → ProductGrid →
 * aralık bilgisi + Pagination → bilgi kartları. FilterPanel ("Tüm filtreler" çekmecesi) teleport ile açılır.
 */
import type { ApiResponse, Category, CategoryDetail, ProductQuery } from '~/types'

definePageMeta({ layout: 'default' })

const route = useRoute()
const api = useApi()
const catalog = useCatalogStore()
const config = useRuntimeConfig()
const pageSize = DEFAULT_PAGE_SIZE

const slug = computed(() => {
  const value = route.params.slug
  return (Array.isArray(value) ? value[0] : value) ?? ''
})

// ---- Ürünler (filtre/sıralama/sayfa URL'den) ----
const { query: filterQuery, hasActiveFilters, setPage, clearAll } = useProductFilters()

const productQuery = computed<ProductQuery>(() => ({
  ...filterQuery.value,
  category: slug.value,
  limit: pageSize,
}))

const {
  products,
  meta,
  pending: productsPending,
  status: productsStatus,
  error: productsError,
  refresh: refreshProducts,
} = useProducts(productQuery, { key: 'category-products', lazy: true })

// ---- Kategori ----
const {
  data: categoryResponse,
  error: categoryError,
  refresh: refreshCategory,
} = await useAsyncData(
  () => `category-${slug.value}`,
  () => api<ApiResponse<CategoryDetail>>(`/categories/${encodeURIComponent(slug.value)}`),
)

if (categoryError.value && getApiErrorStatus(categoryError.value) === 404) {
  throw createError({ statusCode: 404, statusMessage: 'Not Found', message: 'Kategori bulunamadı', fatal: true })
}

const category = computed<CategoryDetail | null>(() => categoryResponse.value?.data ?? null)
const categoryErrorMessage = computed(() =>
  categoryError.value ? getApiErrorMessage(categoryError.value, 'Kategori bilgileri yüklenemedi.') : '',
)

/** Yaprak kategoride "İlgili kategoriler": aynı üst kategorinin diğer çocukları (kök yaprakta diğer ana kategoriler) */
const related = computed<Category[]>(() => {
  const current = category.value
  if (!current || current.children.length > 0) return []
  const siblings = current.parentSlug ? catalog.childrenOf(current.parentSlug) : catalog.rootCategories
  return siblings.filter((entry) => entry.slug !== current.slug)
})

// ---- Liste durumu ----
const loading = computed(() => productsPending.value || productsStatus.value === 'idle')
const facets = computed(() => meta.value?.facets ?? [])
const priceRange = computed(() => meta.value?.priceRange ?? { min: 0, max: 0 })
const total = computed(() => meta.value?.total ?? 0)
/** Başlıktaki "Toplam N Ürün": liste gelene kadar (filtre yoksa) kategorinin ürün sayısı */
const headerTotal = computed<number | undefined>(() => {
  if (meta.value) return meta.value.total
  return hasActiveFilters.value ? undefined : category.value?.productCount
})
const currentPage = computed(() => meta.value?.page ?? filterQuery.value.page ?? 1)
const totalPages = computed(() => meta.value?.totalPages ?? 0)
const outOfRange = computed(() => !loading.value && totalPages.value > 0 && currentPage.value > totalPages.value)
const productsErrorMessage = computed(() =>
  productsError.value ? getApiErrorMessage(productsError.value, 'Ürünler yüklenemedi.') : '',
)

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

async function retryAll(): Promise<void> {
  await Promise.all([refreshCategory(), refreshProducts()])
}

// ---- SEO ----
useSeo(() => ({
  title: category.value?.seoTitle || category.value?.name || 'Kategori',
  description: category.value?.seoDescription || category.value?.description || SITE_DESCRIPTION,
  image: category.value?.image,
  path: `/category/${slug.value}`,
}))

useHead(() => {
  const current = category.value
  if (!current) return {}
  const siteUrl = String(config.public.siteUrl || '').replace(/\/+$/, '')
  const itemListElement = current.breadcrumb.map((item, index) => ({
    '@type': 'ListItem',
    position: index + 1,
    name: item.label,
    item: `${siteUrl}${item.to ?? `/category/${current.slug}`}`,
  }))
  return {
    script: [
      {
        key: 'category-breadcrumb-jsonld',
        type: 'application/ld+json',
        innerHTML: JSON.stringify({ '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement }),
      },
    ],
  }
})
</script>

<template>
  <div class="category-page">
    <div class="category-page__band">
      <div class="category-page__container container-wide">
        <ErrorState
          v-if="!category"
          title="Kategori yüklenemedi"
          :message="categoryErrorMessage"
          @retry="retryAll"
        />

        <template v-else>
          <CategoryHeader :category="category" :total="headerTotal" :related="related" />

          <section
            id="urunler"
            ref="listing"
            class="category-page__listing"
            :aria-label="`${category.name} ürünleri`"
          >
            <FilterBar :facets="facets" :total="total" :loading="loading" />

            <ErrorState
              v-if="productsError && products.length === 0"
              title="Ürünler yüklenemedi"
              :message="productsErrorMessage"
              @retry="refreshProducts"
            />

            <ProductGrid
              v-else
              :products="products"
              :loading="loading"
              :skeleton-count="pageSize"
              :aria-label="`${category.name} ürün listesi`"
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
                <EmptyState
                  v-else
                  title="Bu kategoride henüz ürün yok"
                  description="Yeni ürünler eklendiğinde burada listelenecek. Bu arada diğer ürünlerimize göz atabilirsiniz."
                  action-label="Tüm ürünleri incele"
                  action-to="/products"
                />
              </template>
            </ProductGrid>

            <div v-if="products.length > 0 && total > 0" class="category-page__pager">
              <p class="category-page__range">{{ rangeText }}</p>
              <BaseProgressBar
                class="category-page__progress"
                :value="rangeEnd"
                :max="total"
                variant="orange"
                size="xs"
                :label="rangeText"
              />
              <Pagination :page="currentPage" :total-pages="totalPages" @update:page="onPageChange" />
            </div>
          </section>
        </template>
      </div>
    </div>

    <div class="category-page__info">
      <div class="category-page__container container-wide">
        <InfoCardsSection />
      </div>
    </div>

    <FilterPanel v-if="category" :facets="facets" :price-range="priceRange" :total="total" :loading="loading" />
  </div>
</template>

<style scoped>
.category-page__band {
  padding-block: var(--space-6) var(--space-12);
  background: var(--color-surface-alt);
}

.category-page__listing {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
  margin-top: var(--space-2);
}

.category-page__listing:focus {
  outline: none;
}

.category-page__pager {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--space-3);
  margin-top: var(--space-6);
  text-align: center;
}

.category-page__range {
  color: var(--color-text-secondary);
  font-size: var(--fs-sm);
}

.category-page__progress {
  width: min(100%, 11rem);
  margin-bottom: var(--space-3);
}

.category-page__info {
  padding-block: var(--space-12);
  background: var(--color-surface);
}

@media (min-width: 720px) {
  .category-page__band {
    padding-block: var(--space-8) var(--space-16);
  }

  .category-page__listing {
    margin-top: var(--space-3);
  }
}

@media (min-width: 1200px) {
  .category-page__band {
    padding-block: var(--space-10) var(--space-20);
  }

  /* İçerik sütunu .container-wide'dan gelir (1440'ta x=68–1372; tüm sayfalarla tek kaynak) */
  .category-page__info {
    padding-block: var(--space-16);
  }
}
</style>
