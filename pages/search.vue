<script setup lang="ts">
/**
 * /search?q=… — arama sonuçları (SSR).
 *
 * - `q` 2 karakterden kısaysa istek atılmaz; yönlendirici boş durum gösterilir.
 * - Aksi halde GET /api/search?q=…&<filtreler> (useAsyncData; anahtar q + filtre sorgusuna bağlı → URL değişince
 *   yeniden çekilir; istemci gezinmesinde lazy). API'nin 400 yanıtı (ör. çok uzun terim) mesajıyla gösterilir.
 * - Üstte SearchBar (gönderince yalnız `q` ile yeni arama — filtreler sıfırlanır), eşleşen kategori çipleri,
 *   FilterBar + ProductGrid + Pagination; sonuç yoksa öneri kategorileri ve popüler aramalar.
 * - SEO: noindex — iç arama sonuç sayfaları sınırsız sorgu varyasyonu üreten, özgün içeriği olmayan sayfalardır;
 *   arama motorlarında dizinlenmeleri yinelenen/zayıf içerik oluşturur (kategori sayfaları dizinlenir).
 */
import type { PaginatedResponse, ProductListMeta, ProductQuery, ProductSummary, SearchMeta } from '~/types'

type SearchResponse = PaginatedResponse<ProductSummary, ProductListMeta & SearchMeta>

/** API sözleşmesi: 2–100 karakter */
const MIN_QUERY_LENGTH = 2
const SUGGESTED_CATEGORY_COUNT = 6
const POPULAR_SEARCHES = [
  'Buzdolabı',
  'Çamaşır makinesi',
  'Bulaşık makinesi',
  'Türk kahve makinesi',
  'Klima',
  'Home Connect',
] as const

definePageMeta({ layout: 'default' })

const route = useRoute()
const api = useApi()
const catalog = useCatalogStore()
const pageSize = DEFAULT_PAGE_SIZE

const q = computed(() => {
  const value = route.query.q
  const raw = Array.isArray(value) ? value[0] : value
  return typeof raw === 'string' ? raw.trim().replace(/\s+/g, ' ') : ''
})
const tooShort = computed(() => q.value.length < MIN_QUERY_LENGTH)

const { query: filterQuery, hasActiveFilters, setPage, clearAll } = useProductFilters()

function isFiniteNumber(value: number | undefined): value is number {
  return typeof value === 'number' && Number.isFinite(value)
}

/** Arama terimi + filtre sorgusu → API sorgu parametreleri (anahtarlar sıralı; useProducts ile aynı biçim) */
function toSearchParams(term: string, query: ProductQuery): Record<string, string> {
  const params: Record<string, string> = { q: term }
  if (query.sort) params.sort = query.sort
  if (isFiniteNumber(query.page) && query.page > 1) params.page = String(Math.floor(query.page))
  if (isFiniteNumber(query.limit) && query.limit > 0) params.limit = String(Math.floor(query.limit))
  if (isFiniteNumber(query.minPrice)) params.minPrice = String(query.minPrice)
  if (isFiniteNumber(query.maxPrice)) params.maxPrice = String(query.maxPrice)
  if (query.inStock) params.inStock = 'true'
  if (query.onSale) params.onSale = 'true'
  for (const [key, values] of Object.entries(query.filters ?? {})) {
    const clean = [...new Set((values ?? []).filter((value) => value.trim() !== ''))].sort()
    if (clean.length > 0) params[key] = clean.join(',')
  }
  return Object.fromEntries(Object.entries(params).sort(([a], [b]) => a.localeCompare(b)))
}

const searchParams = computed<Record<string, string> | null>(() =>
  tooShort.value ? null : toSearchParams(q.value, { ...filterQuery.value, limit: pageSize }),
)

/** Terim kısayken istek atılmaz; useAsyncData'nın null/undefined döndürmemesi için boş sonuç kullanılır */
function emptyResult(): SearchResponse {
  return {
    data: [],
    meta: {
      page: 1,
      limit: pageSize,
      total: 0,
      totalPages: 0,
      hasNext: false,
      hasPrev: false,
      sort: 'recommended',
      facets: [],
      priceRange: { min: 0, max: 0 },
      query: q.value,
      matchedCategories: [],
    },
  }
}

const {
  data: response,
  pending,
  status,
  error,
  refresh,
} = useAsyncData(
  () => `search-${JSON.stringify(searchParams.value)}`,
  (_nuxtApp, { signal }) => {
    const params = searchParams.value
    if (!params) return Promise.resolve(emptyResult())
    return api<SearchResponse>('/search', { query: params, signal })
  },
  { lazy: true },
)

// ---- Arama kutusu ----
const searchText = ref(q.value)
watch(q, (value) => {
  searchText.value = value
})

function onSearch(value: string): void {
  const term = value.trim().replace(/\s+/g, ' ')
  // Yeni arama: filtreler, sıralama ve sayfa sıfırlanır (geri tuşu önceki aramaya döner)
  void navigateTo({ path: '/search', query: term ? { q: term } : {} })
}

// ---- Liste durumu ----
const loading = computed(() => !tooShort.value && (pending.value || status.value === 'idle'))
const meta = computed(() => response.value?.meta ?? null)
const products = computed<ProductSummary[]>(() => response.value?.data ?? [])
const facets = computed(() => meta.value?.facets ?? [])
const priceRange = computed(() => meta.value?.priceRange ?? { min: 0, max: 0 })
const total = computed(() => meta.value?.total ?? 0)
const matchedCategories = computed(() => meta.value?.matchedCategories ?? [])
const currentPage = computed(() => meta.value?.page ?? filterQuery.value.page ?? 1)
const totalPages = computed(() => meta.value?.totalPages ?? 0)
const outOfRange = computed(() => !loading.value && totalPages.value > 0 && currentPage.value > totalPages.value)

const badRequest = computed(() => (error.value ? getApiErrorStatus(error.value) === 400 : false))
const errorMessage = computed(() =>
  error.value ? getApiErrorMessage(error.value, 'Arama sonuçları yüklenemedi.') : '',
)

/** Hiç sonuç yok (filtre seçili değilken) → öneriler gösterilir */
const noResults = computed(
  () => !tooShort.value && !loading.value && !error.value && total.value === 0 && !hasActiveFilters.value,
)
/** Sonuç var ya da filtreler daraltıyor → liste (FilterBar + ızgara) gösterilir */
const showListing = computed(() => !tooShort.value && !badRequest.value && !noResults.value)

const heading = computed(() => {
  if (tooShort.value) return 'Ürün arama'
  if (loading.value && !meta.value) return `“${q.value}” aranıyor…`
  return `“${q.value}” için ${total.value.toLocaleString('tr-TR')} sonuç`
})

const suggestedCategories = computed(() => catalog.homeCategories.slice(0, SUGGESTED_CATEGORY_COUNT))

const rangeStart = computed(() => (products.value.length > 0 ? (currentPage.value - 1) * pageSize + 1 : 0))
const rangeEnd = computed(() => (products.value.length > 0 ? rangeStart.value + products.value.length - 1 : 0))
const rangeText = computed(
  () =>
    `${total.value.toLocaleString('tr-TR')} sonuçtan ${rangeStart.value.toLocaleString('tr-TR')}–${rangeEnd.value.toLocaleString('tr-TR')} arası görüntüleniyor`,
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

function popularSearchLink(term: string): { path: string; query: { q: string } } {
  return { path: '/search', query: { q: term } }
}

useSeo(() => ({
  title: tooShort.value ? 'Ürün arama' : `“${q.value}” arama sonuçları`,
  description: tooShort.value
    ? 'Profilo ürünleri arasında arama yapın.'
    : `Profilo ürünleri arasında “${q.value}” için arama sonuçları.`,
  path: '/search',
  noindex: true,
}))
</script>

<template>
  <div class="search-page">
    <div class="search-page__band">
      <div class="search-page__container container-wide">
        <Breadcrumb :items="[{ label: 'Ana Sayfa', to: '/' }, { label: 'Arama' }]" />

        <header class="search-page__header">
          <BaseHeading :level="1" size="3xl" class="search-page__title">{{ heading }}</BaseHeading>
          <SearchBar
            v-model="searchText"
            class="search-page__search"
            size="lg"
            placeholder="Ürün, kategori veya model ara"
            :loading="loading"
            @submit="onSearch"
          />
          <nav
            v-if="matchedCategories.length > 0"
            class="search-page__matches"
            aria-label="Aramayla eşleşen kategoriler"
          >
            <span class="search-page__matches-label">İlgili kategoriler:</span>
            <ul class="search-page__match-list">
              <li v-for="category in matchedCategories" :key="category.slug">
                <NuxtLink :to="`/category/${category.slug}`" class="search-page__match">
                  {{ category.name }}
                  <BaseIcon name="chevron-right" :size="16" />
                </NuxtLink>
              </li>
            </ul>
          </nav>
        </header>

        <!-- Çok kısa terim: istek atılmaz -->
        <div v-if="tooShort" class="search-page__panel">
          <EmptyState
            icon="search"
            title="Aramak için en az 2 karakter girin"
            description="Ürün adı, kategori ya da model numarasıyla arama yapabilirsiniz."
          >
            <div class="search-page__popular">
              <h3 class="search-page__popular-title">Popüler aramalar</h3>
              <ul class="search-page__popular-list">
                <li v-for="term in POPULAR_SEARCHES" :key="term">
                  <NuxtLink :to="popularSearchLink(term)" class="search-page__popular-link">{{ term }}</NuxtLink>
                </li>
              </ul>
            </div>
          </EmptyState>
        </div>

        <!-- API 400 (geçersiz terim) -->
        <div v-else-if="badRequest" class="search-page__panel">
          <EmptyState icon="alert-circle" title="Bu terimle arama yapılamıyor" :description="errorMessage" />
        </div>

        <!-- Hiç sonuç yok: öneriler -->
        <section v-else-if="noResults" class="search-page__empty" aria-label="Arama önerileri">
          <div class="search-page__panel">
            <EmptyState icon="search" title="Aradığınız ürünü bulamadık">
              <p class="search-page__empty-text">
                “{{ q }}” ile eşleşen ürün yok. Yazımı kontrol edebilir, daha genel bir terim deneyebilir ya da aşağıdaki
                kategorilere göz atabilirsiniz.
              </p>
              <div class="search-page__popular">
                <h3 class="search-page__popular-title">Popüler aramalar</h3>
                <ul class="search-page__popular-list">
                  <li v-for="term in POPULAR_SEARCHES" :key="term">
                    <NuxtLink :to="popularSearchLink(term)" class="search-page__popular-link">{{ term }}</NuxtLink>
                  </li>
                </ul>
              </div>
            </EmptyState>
          </div>

          <div v-if="suggestedCategories.length > 0" class="search-page__suggestions">
            <h2 class="search-page__suggestions-title">Kategorilere göz atın</h2>
            <ul class="search-page__suggestion-grid">
              <li v-for="category in suggestedCategories" :key="category.slug">
                <CategoryTile
                  :name="category.name"
                  :image="category.image"
                  :to="`/category/${category.slug}`"
                  :count="category.productCount"
                />
              </li>
            </ul>
          </div>
        </section>

        <section
          v-else-if="showListing"
          id="urunler"
          ref="listing"
          class="search-page__listing"
          aria-label="Arama sonuçları"
        >
          <FilterBar :facets="facets" :total="total" :loading="loading" />

          <ErrorState
            v-if="error && products.length === 0"
            title="Arama sonuçları yüklenemedi"
            :message="errorMessage"
            @retry="refresh"
          />

          <ProductGrid
            v-else
            :products="products"
            :loading="loading"
            :skeleton-count="pageSize"
            :heading-level="2"
            :eager-count="1"
            aria-label="Arama sonuçları listesi"
          >
            <template #empty>
              <EmptyState
                v-if="outOfRange"
                icon="file-text"
                title="Bu sayfada sonuç bulunmuyor"
                :description="`Sonuçlar ${totalPages} sayfadan oluşuyor.`"
              >
                <BaseButton @click="goToFirstPage">İlk sayfaya dön</BaseButton>
              </EmptyState>
              <EmptyState
                v-else
                icon="filter"
                title="Seçtiğiniz filtrelere uygun sonuç bulunamadı"
                description="Filtrelerin bir kısmını kaldırarak yeniden deneyebilirsiniz."
              >
                <BaseButton icon-left="refresh" @click="clearFilters">Filtreleri temizle</BaseButton>
              </EmptyState>
            </template>
          </ProductGrid>

          <div v-if="products.length > 0 && total > 0" class="search-page__pager">
            <p class="search-page__range">{{ rangeText }}</p>
            <BaseProgressBar
              class="search-page__progress"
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

    <FilterPanel v-if="showListing" :facets="facets" :price-range="priceRange" :total="total" :loading="loading" />
  </div>
</template>

<style scoped>
.search-page__band {
  min-height: 60vh;
  padding-block: var(--space-6) var(--space-12);
  background: var(--color-surface-alt);
}

.search-page__header {
  display: flex;
  flex-direction: column;
  gap: var(--space-5);
  max-width: 59rem;
  margin-top: var(--space-6);
}

.search-page__title {
  overflow-wrap: anywhere;
}

.search-page__search {
  width: 100%;
  max-width: 40rem;
}

.search-page__matches {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-2) var(--space-3);
}

.search-page__matches-label {
  color: var(--color-text-secondary);
  font-size: var(--fs-sm);
}

.search-page__match-list {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-2);
}

.search-page__match {
  display: inline-flex;
  align-items: center;
  gap: var(--space-1);
  min-height: 2.75rem;
  padding: 0 var(--space-3) 0 var(--space-4);
  border: 1px solid var(--color-border-strong);
  border-radius: var(--radius-pill);
  background: var(--color-surface);
  color: var(--color-text);
  font-size: var(--fs-sm);
  font-weight: var(--fw-semibold);
  transition:
    border-color var(--transition-fast),
    color var(--transition-fast);
}

@media (hover: hover) {
  .search-page__match:hover {
    border-color: var(--color-brand);
    color: var(--color-brand);
  }
}

.search-page__panel,
.search-page__empty,
.search-page__listing {
  margin-top: var(--space-8);
}

.search-page__panel {
  border-radius: var(--radius-md);
  background: var(--color-surface);
}

.search-page__empty > .search-page__panel {
  margin-top: 0;
}

.search-page__empty {
  display: flex;
  flex-direction: column;
  gap: var(--space-10);
}

.search-page__empty-text {
  max-width: 34rem;
  margin-inline: auto;
  color: var(--color-text-secondary);
  overflow-wrap: anywhere;
}

.search-page__popular {
  margin-top: var(--space-6);
}

.search-page__popular-title {
  margin-bottom: var(--space-3);
  font-size: var(--fs-md);
  font-weight: var(--fw-semibold);
}

.search-page__popular-list {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: var(--space-2);
}

.search-page__popular-link {
  display: inline-flex;
  align-items: center;
  min-height: 2.75rem;
  padding: 0 var(--space-4);
  border: 1px solid var(--color-border-strong);
  border-radius: var(--radius-pill);
  background: var(--color-surface);
  color: var(--color-text);
  font-size: var(--fs-sm);
  transition:
    border-color var(--transition-fast),
    color var(--transition-fast);
}

@media (hover: hover) {
  .search-page__popular-link:hover {
    border-color: var(--color-brand);
    color: var(--color-brand);
  }
}

.search-page__suggestions-title {
  margin-bottom: var(--space-5);
  font-size: var(--fs-xl);
  font-weight: var(--fw-semibold);
}

.search-page__suggestion-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: var(--space-4);
}

.search-page__suggestion-grid > li {
  display: flex;
  padding: var(--space-2) var(--space-2) var(--space-3);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  background: var(--color-surface);
}

.search-page__suggestion-grid > li > * {
  flex: 1;
}

.search-page__listing {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
}

.search-page__listing:focus {
  outline: none;
}

.search-page__pager {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--space-3);
  margin-top: var(--space-6);
  text-align: center;
}

.search-page__range {
  color: var(--color-text-secondary);
  font-size: var(--fs-sm);
}

.search-page__progress {
  width: min(100%, 11rem);
  margin-bottom: var(--space-3);
}

@media (min-width: 720px) {
  .search-page__band {
    padding-block: var(--space-8) var(--space-16);
  }

  .search-page__header {
    margin-top: var(--space-8);
  }

  .search-page__suggestion-grid {
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: var(--space-5);
  }

  .search-page__suggestions-title {
    font-size: var(--fs-2xl);
  }
}

@media (min-width: 1200px) {
  .search-page__band {
    padding-block: var(--space-10) var(--space-20);
  }

  .search-page__header {
    margin-top: var(--space-12);
  }

  .search-page__suggestion-grid {
    grid-template-columns: repeat(6, minmax(0, 1fr));
    gap: var(--space-6);
  }
}
</style>
