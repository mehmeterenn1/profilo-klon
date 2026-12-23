<script setup lang="ts">
/**
 * /brand/:slug — seri (marka) sayfası (SSR; referans: Profilo Home Connect "spotlight" sayfası).
 *
 * Veri: GET /api/brands/:slug (Brand; yoksa 404 hata sayfası) + GET /api/products?brand=… (useProducts;
 * filtre/sıralama/sayfa URL'den — useProductFilters; istemci gezinmesinde lazy → iskelet).
 * Yapı: BrandHero (görsel + H1 + açıklama + öne çıkanlar) → tanıtım satırları (`brand.features` varsa; MediaTextRow,
 * görsel sırayla sağda/solda) → ürün listesi (FilterBar + ProductGrid + Pagination) → "Diğer seriler" (catalog.brands)
 * → bilgi kartları. FilterPanel ("Tüm filtreler" çekmecesi) teleport ile açılır.
 */
import type { ApiResponse, Brand, BrandFeature, ProductQuery } from '~/types'

definePageMeta({ layout: 'default' })

const route = useRoute()
const api = useApi()
const catalog = useCatalogStore()
const pageSize = DEFAULT_PAGE_SIZE

const slug = computed(() => {
  const value = route.params.slug
  return (Array.isArray(value) ? value[0] : value) ?? ''
})

// ---- Ürünler ----
const { query: filterQuery, hasActiveFilters, setPage, clearAll } = useProductFilters()

const productQuery = computed<ProductQuery>(() => ({
  ...filterQuery.value,
  brand: slug.value,
  limit: pageSize,
}))

const {
  products,
  meta,
  pending: productsPending,
  status: productsStatus,
  error: productsError,
  refresh: refreshProducts,
} = useProducts(productQuery, { key: 'brand-products', lazy: true })

// ---- Seri ----
const {
  data: brandResponse,
  error: brandError,
  refresh: refreshBrand,
} = await useAsyncData(
  () => `brand-${slug.value}`,
  () => api<ApiResponse<Brand>>(`/brands/${encodeURIComponent(slug.value)}`),
)

if (brandError.value && getApiErrorStatus(brandError.value) === 404) {
  throw createError({ statusCode: 404, statusMessage: 'Not Found', message: 'Seri bulunamadı', fatal: true })
}

const brand = computed<Brand | null>(() => brandResponse.value?.data ?? null)
const brandErrorMessage = computed(() =>
  brandError.value ? getApiErrorMessage(brandError.value, 'Seri bilgileri yüklenemedi.') : '',
)

const otherBrands = computed(() => catalog.brands.filter((entry) => entry.slug !== slug.value))
/** Tanıtım satırları (Profilo "spotlight"; isteğe bağlı veri — yoksa bölüm çizilmez) */
const features = computed<BrandFeature[]>(() => brand.value?.features ?? [])

// ---- Liste durumu ----
const loading = computed(() => productsPending.value || productsStatus.value === 'idle')
const facets = computed(() => meta.value?.facets ?? [])
const priceRange = computed(() => meta.value?.priceRange ?? { min: 0, max: 0 })
const total = computed(() => meta.value?.total ?? 0)
const totalText = computed(() => {
  const count = meta.value ? meta.value.total : hasActiveFilters.value ? undefined : brand.value?.productCount
  return count === undefined ? '' : `Toplam ${count.toLocaleString('tr-TR')} Ürün`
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
  await Promise.all([refreshBrand(), refreshProducts()])
}

useSeo(() => ({
  title: brand.value ? `${brand.value.name} Ürünleri` : 'Seri',
  description: brand.value ? `${brand.value.tagline}. ${brand.value.description}` : SITE_DESCRIPTION,
  image: brand.value?.heroImage,
  path: `/brand/${slug.value}`,
}))
</script>

<template>
  <div class="brand-page">
    <div v-if="!brand" class="brand-page__band">
      <div class="brand-page__container container-wide">
        <ErrorState title="Seri yüklenemedi" :message="brandErrorMessage" @retry="retryAll" />
      </div>
    </div>

    <template v-else>
      <div class="brand-page__breadcrumb container-wide">
        <Breadcrumb :items="[{ label: 'Ana Sayfa', to: '/' }, { label: 'Seriler' }, { label: brand.name }]" />
      </div>

      <BrandHero :brand="brand" products-anchor="urunler" />

      <div v-if="features.length > 0" class="brand-page__features">
        <div class="brand-page__container brand-page__feature-list container-wide">
          <MediaTextRow
            v-for="(feature, index) in features"
            :key="feature.title"
            :title="feature.title"
            :text="feature.text"
            :image="feature.image"
            :image-alt="feature.imageAlt"
            :link-label="feature.linkLabel"
            :link="feature.link"
            :media-position="index % 2 === 0 ? 'end' : 'start'"
          />
        </div>
      </div>

      <div class="brand-page__band">
        <div class="brand-page__container container-wide">
          <section
            id="urunler"
            ref="listing"
            class="brand-page__listing"
            aria-labelledby="brand-products-title"
          >
            <div class="brand-page__listing-head">
              <h2 id="brand-products-title" class="brand-page__title">{{ brand.name }} ürünleri</h2>
              <p v-if="totalText" class="brand-page__total">{{ totalText }}</p>
            </div>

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
              :aria-label="`${brand.name} ürün listesi`"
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
                  title="Bu seride henüz ürün yok"
                  description="Yeni ürünler eklendiğinde burada listelenecek."
                  action-label="Tüm ürünleri incele"
                  action-to="/products"
                />
              </template>
            </ProductGrid>

            <div v-if="products.length > 0 && total > 0" class="brand-page__pager">
              <p class="brand-page__range">{{ rangeText }}</p>
              <BaseProgressBar
                class="brand-page__progress"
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

      <section v-if="otherBrands.length > 0" class="brand-page__others" aria-labelledby="brand-others-title">
        <div class="brand-page__container container-wide">
          <h2 id="brand-others-title" class="brand-page__title">Diğer seriler</h2>
          <SliderTrack
            class="brand-page__slider"
            ariaLabel="Diğer Profilo serileri"
            :per-view="{ mobile: 1.3, tablet: 2.6, desktop: 4 }"
            gap="var(--space-6)"
          >
            <div v-for="entry in otherBrands" :key="entry.slug" class="brand-page__other">
              <CategoryTile
                :name="entry.name"
                :image="entry.heroImage"
                :to="`/brand/${entry.slug}`"
                :count="entry.productCount"
              />
              <p class="brand-page__other-tagline">{{ entry.tagline }}</p>
            </div>
          </SliderTrack>
        </div>
      </section>
    </template>

    <div class="brand-page__info">
      <div class="brand-page__container container-wide">
        <InfoCardsSection />
      </div>
    </div>

    <FilterPanel v-if="brand" :facets="facets" :price-range="priceRange" :total="total" :loading="loading" />
  </div>
</template>

<style scoped>
.brand-page__breadcrumb {
  padding-block: var(--space-4);
}

.brand-page__band {
  padding-block: var(--space-10) var(--space-12);
  background: var(--color-surface-alt);
}

/* ---- Tanıtım satırları (beyaz zemin, satırlar arası mobil 40px / masaüstü 80px) ---- */
.brand-page__features {
  padding-block: var(--space-10) var(--space-12);
  background: var(--color-surface);
}

.brand-page__feature-list {
  display: flex;
  flex-direction: column;
  gap: var(--space-10);
}

.brand-page__listing {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
}

.brand-page__listing:focus {
  outline: none;
}

.brand-page__listing-head {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  justify-content: space-between;
  gap: var(--space-2) var(--space-6);
}

.brand-page__title {
  font-size: var(--fs-xl);
  font-weight: var(--fw-semibold);
  line-height: var(--lh-tight);
}

.brand-page__total {
  color: var(--color-text-secondary);
  font-size: var(--fs-md);
}

.brand-page__pager {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--space-3);
  margin-top: var(--space-6);
  text-align: center;
}

.brand-page__range {
  color: var(--color-text-secondary);
  font-size: var(--fs-sm);
}

.brand-page__progress {
  width: min(100%, 11rem);
  margin-bottom: var(--space-3);
}

/* ---- Diğer seriler ---- */
.brand-page__others {
  padding-block: var(--space-12);
  background: var(--color-surface);
}

.brand-page__slider {
  margin-top: var(--space-6);
}

.brand-page__other {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
  height: 100%;
  padding: var(--space-2) var(--space-2) var(--space-4);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  background: var(--color-surface);
}

.brand-page__other-tagline {
  padding-inline: var(--space-1);
  color: var(--color-text-secondary);
  font-size: var(--fs-sm);
  line-height: var(--lh-normal);
}

.brand-page__info {
  padding-block: var(--space-12);
  border-top: 1px solid var(--color-border);
  background: var(--color-surface);
}

@media (min-width: 720px) {
  .brand-page__band {
    padding-block: var(--space-12) var(--space-16);
  }

  .brand-page__title {
    font-size: var(--fs-2xl);
  }

  .brand-page__total {
    font-size: var(--fs-lg);
  }

  .brand-page__features {
    padding-block: var(--space-16);
  }

  .brand-page__feature-list {
    gap: var(--space-20);
  }
}

@media (min-width: 1200px) {
  .brand-page__band {
    padding-block: var(--space-16) var(--space-20);
  }

  .brand-page__others,
  .brand-page__info {
    padding-block: var(--space-16);
  }
}
</style>
