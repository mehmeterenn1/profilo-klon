<script setup lang="ts">
/**
 * /category/:slug — kategori listeleme sayfası (SSR).
 *
 * Veri: GET /api/categories/:slug (CategoryDetail; yoksa 404 hata sayfası) + GET /api/products?category=…
 * (useProducts; filtre/sıralama URL'den — useProductFilters). Sorgu değişince ürünler yeniden çekilir
 * (useProducts anahtarı sorguya bağlı); istemci gezinmesinde ürünler beklenmeden sayfa açılır (lazy → iskelet).
 * Ana kategori (ör. beyaz-esya) alt kategorilerin ürünlerini de listeler (API kapsamı).
 *
 * Yapı (Profilo): CategoryHeader (H1, açıklama, "Kategoriler" kutucukları, "Toplam N Ürün") → FilterBar (sabitlenen
 * çubuk) → ProductGrid → "N / M ürün görüntülüyorsunuz." + "Daha fazla görüntüle" (ListingLoadMore; URL'de `page` =
 * yüklenen sayfa sayısı, sayfa ilk page × 12 ürünü tek istekte ister) → tanıtım satırları (`category.features` varsa;
 * MediaTextRow `card`, görsel sırayla solda / sağda) → bilgi kartları. `category.promo` varsa (klima) ızgaranın
 * dördüncü hücresinde tanıtım kartı durur. Üstte breadcrumb yoktur: yol footer'da çizilir (useFooterBreadcrumb;
 * Ana Sayfa / Ürünler / … ). FilterPanel ("Tüm filtreler" çekmecesi) teleport ile açılır.
 */
import type { ApiResponse, BreadcrumbItem, Category, CategoryDetail, ProductQuery } from '~/types'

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

// ---- Ürünler (filtre/sıralama/yüklenen sayfa URL'den) ----
const { hasActiveFilters, listingQuery, loadMore, clearAll } = useProductFilters()

const productQuery = computed<ProductQuery>(() => ({ ...listingQuery(pageSize), category: slug.value }))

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

/** Alt kategorisi ve kendi kutucukları olmayan sayfada "Kategoriler": aynı üst kategorinin diğer çocukları */
const related = computed<Category[]>(() => {
  const current = category.value
  if (!current?.parentSlug || current.children.length > 0 || current.links.length > 0) return []
  return catalog.childrenOf(current.parentSlug).filter((entry) => entry.slug !== current.slug)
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
const productsErrorMessage = computed(() =>
  productsError.value ? getApiErrorMessage(productsError.value, 'Ürünler yüklenemedi.') : '',
)

const listing = ref<HTMLElement | null>(null)
const productCount = computed(() => products.value.length)
const { loadingMore, onLoadMore } = useListingLoadMore({
  pending: productsPending,
  count: productCount,
  loadMore,
  container: listing,
})
/** "Daha fazla görüntüle" sırasında mevcut kartlar soluklaşmaz; yalnız düğme bekler */
const gridLoading = computed(() => loading.value && !loadingMore.value)

function clearFilters(): void {
  void clearAll()
}

async function retryAll(): Promise<void> {
  await Promise.all([refreshCategory(), refreshProducts()])
}

// ---- Footer breadcrumb (Profilo: Ana Sayfa / Ürünler / üst kategoriler / kategori) ----
const footerTrail = computed<BreadcrumbItem[]>(() => {
  const trail = category.value?.breadcrumb ?? []
  if (trail.length === 0) return []
  const [home, ...rest] = trail
  return home ? [home, { label: 'Ürünler', to: '/products' }, ...rest] : rest
})
useFooterBreadcrumb(() => footerTrail.value)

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
  <div class="category-page listing-page">
    <div class="category-page__band">
      <div class="category-page__container container-wide">
        <ErrorState
          v-if="!category"
          title="Kategori yüklenemedi"
          :message="categoryErrorMessage"
          :loading="loading"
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
              :loading="loading"
              @retry="refreshProducts"
            />

            <ProductGrid
              v-else
              :products="products"
              :loading="gridLoading"
              :skeleton-count="pageSize"
              :aria-label="`${category.name} ürün listesi`"
              :promo="category.promo"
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
                <EmptyState
                  v-else
                  title="Bu kategoride henüz ürün yok"
                  description="Yeni ürünler eklendiğinde burada listelenecek. Bu arada diğer ürünlerimize göz atabilirsiniz."
                  action-label="Tüm ürünleri incele"
                  action-to="/products"
                />
              </template>
            </ProductGrid>

            <ListingLoadMore
              v-if="products.length > 0 && total > 0"
              class="category-page__more"
              :shown="products.length"
              :total="total"
              :loading="loadingMore"
              @load-more="onLoadMore"
            />
          </section>
        </template>
      </div>
    </div>

    <div v-if="category && category.features.length > 0" class="category-page__features">
      <div class="category-page__feature-list container-wide">
        <MediaTextRow
          v-for="(feature, index) in category.features"
          :key="feature.title"
          variant="card"
          :title="feature.title"
          :text="feature.text"
          :image="feature.image"
          :image-alt="feature.imageAlt"
          :link-label="feature.linkLabel"
          :link="feature.link"
          :media-position="index % 2 === 0 ? 'start' : 'end'"
        />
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
/* Profilo: H1 bandın mobil 48px / ≥720 64px / ≥1200 80px altında; band sonu 48px (≥1600 80px) */
.category-page__band {
  padding-block: var(--space-12);
  background: var(--color-surface-alt);
}

/* "Toplam N Ürün" → çubuk → ızgara aralığı: mobil 24px, ≥720 32px, ≥1200 48px; ızgaradan sonra 64px'te sayfa altı */
.category-page__listing {
  display: flex;
  flex-direction: column;
  gap: var(--space-6);
  margin-top: var(--space-6);
}

.category-page .category-page__more {
  margin-top: var(--space-10);
}

/* ---- Tanıtım satırları (Profilo): beyaz zemin, kartlar arası 48 / 64 / 80px; <1200 sayfa kabından bir pay daha içeride ---- */
.category-page__features {
  padding-block: var(--space-12);
  background: var(--color-surface);
}

.category-page .category-page__feature-list {
  display: flex;
  flex-direction: column;
  gap: var(--space-12);
  padding-inline: calc(2 * var(--container-wide-pad));
}

.category-page__info {
  padding-block: var(--space-12);
  background: var(--color-surface);
}

@media (min-width: 720px) {
  .category-page__features {
    padding-block: var(--space-20);
  }

  .category-page .category-page__feature-list {
    gap: var(--space-16);
  }

  .category-page__info {
    padding-block: var(--space-16);
  }

  .category-page__band {
    padding-block: var(--space-16);
  }

  .category-page__listing {
    gap: var(--space-8);
    margin-top: var(--space-8);
  }

  .category-page .category-page__more {
    margin-top: var(--space-8);
  }
}

@media (min-width: 1200px) {
  .category-page__band {
    padding-block: var(--space-20) var(--space-12);
  }

  .category-page__listing {
    gap: var(--space-12);
    margin-top: var(--space-12);
  }

  .category-page .category-page__more {
    margin-top: var(--space-4);
  }

  .category-page .category-page__feature-list {
    gap: var(--space-20);
    padding-inline: var(--container-wide-pad);
  }

  /* İçerik sütunu .container-wide'dan gelir (1440'ta x=68–1372; tüm sayfalarla tek kaynak) */
  .category-page__info {
    padding-block: var(--space-20);
  }
}

@media (min-width: 1600px) {
  .category-page__band {
    padding-bottom: var(--space-20);
  }
}
</style>
