<script setup lang="ts">
/**
 * /search?q=… — arama sonuçları (SSR).
 *
 * - `q` boşsa istek atılmaz; yönlendirici boş durum (klon) gösterilir. Profilo gibi tek harfle de aranır (API 1–100).
 * - Aksi halde GET /api/search?q=…&<filtreler> (useAsyncData; anahtar q + filtre sorgusuna bağlı → URL değişince
 *   yeniden çekilir; istemci gezinmesinde lazy). API'nin 400 yanıtı (ör. 100 karakterden uzun terim) mesajıyla
 *   gösterilir; H1 ve sayfa başlığı o zaman boş terimdeki gibi nötr "Ürün arama"dır (sonuç sayısı yazılmaz).
 *   SearchBar terimi zaten 100 karakterle sınırlar (daha uzun terim ancak doğrudan URL'den gelir).
 * - Üstte SearchBar (gönderince yalnız `q` ile yeni arama — filtreler sıfırlanır), eşleşen kategori çipleri,
 *   "N eşleşen ürün" (h2) + FilterBar + ProductGrid + "Daha fazla görüntüle" (ListingLoadMore; URL'de `page` = yüklenen
 *   sayfa sayısı, istek ilk page × 12 sonucu alır). Boş terim durumunda arama katmanıyla aynı "En çok arananlar"
 *   listesi (utils/constants.ts → POPULAR_SEARCHES).
 * - Sonuç yok (Profilo "Arama sonucu yok" sayfası): beyaz bantta yalnız H1 "Sonuç bulunamadı: <kalın terim>" ve tek
 *   satır ipucu (%80 metin rengi; mobil 14/20, ≥720 16/24; H1'den 8px, ≥1200 12px sonra); sekme satırı, liste bandı,
 *   sayfa içi arama kutusu ve öneri listeleri yok — doğrudan bilgi kartları (InfoCardsSection; Profilo'da da aynı 4
 *   kart) gelir, bant 48 · 64 · 80px iç boşluklu.
 * - Profilo arama sayfasında breadcrumb yoktur (ne üstte ne footer'da) → useFooterBreadcrumb çağrılmaz.
 * - Başlık Profilo biçiminde: "83 sonuç <kalın terim>"; listenin başında h2 "N eşleşen ürün"; sayfa sonunda bilgi
 *   kartları (InfoCardsSection — Profilo arama sayfasında da footer'ın hemen üstündedir).
 * - Profilo görünümü (her genişlikte): beyaz başlık bandı (H1, altında sekme satırı — klonda yalnız ürün araması
 *   olduğundan tek, etkin "Ürünler (N)" sekmesi), sonuç varken / sonuç yokken sayfa içi arama kutusu ve kategori çipleri
 *   gizli (arama header'daki kutudan yapılır; yalnız boş terim durumunda kutu kalır); altta açık mavi-gri bantta liste.
 *   Sayfa içi kutudan aranınca kutu gizlenir; odak <body>'ye düşmesin diye sonuç sayısı belli olunca H1'e taşınır
 *   (tabindex -1). Yeni terim yüklenirken başlık önceki terimin sayısını değil "“q” aranıyor…" gösterir.
 *   Ölçüler mobil · 720–1199 · ≥1200: H1 24/32 · 28/36 · 32/40 bandın 48 · 64 · 80px altında; sekme satırı H1'den
 *   24 · 32 · 48px sonra, 48 · 48 · 64px yüksek; liste bandı 48 · 64 · 80px iç boşluklu; h2 → filtre düğmeleri
 *   16 · 16 · 24px.
 * - SEO: noindex — iç arama sonuç sayfaları sınırsız sorgu varyasyonu üreten, özgün içeriği olmayan sayfalardır;
 *   arama motorlarında dizinlenmeleri yinelenen/zayıf içerik oluşturur (kategori sayfaları dizinlenir).
 */
import type { PaginatedResponse, ProductListMeta, ProductQuery, ProductSummary, SearchMeta } from '~/types'
import { POPULAR_SEARCHES } from '~/utils/constants'

type SearchResponse = PaginatedResponse<ProductSummary, ProductListMeta & SearchMeta>

/** API sözleşmesi: 1–100 karakter (Profilo tek harfle de arar) */
const MIN_QUERY_LENGTH = 1

definePageMeta({ layout: 'default' })

const route = useRoute()
const api = useApi()
const pageSize = DEFAULT_PAGE_SIZE

const q = computed(() => {
  const value = route.query.q
  const raw = Array.isArray(value) ? value[0] : value
  return typeof raw === 'string' ? raw.trim().replace(/\s+/g, ' ') : ''
})
const tooShort = computed(() => q.value.length < MIN_QUERY_LENGTH)

const { hasActiveFilters, listingQuery, loadMore, clearAll } = useProductFilters()

function isFiniteNumber(value: number | undefined): value is number {
  return typeof value === 'number' && Number.isFinite(value)
}

/** Arama terimi + filtre sorgusu → API sorgu parametreleri (anahtarlar sıralı; useProducts ile aynı biçim).
 *  `listingQuery` sayfa yerine ilk page × pageSize sonucu isteyen `limit` verir ("Daha fazla görüntüle"). */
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
  tooShort.value ? null : toSearchParams(q.value, listingQuery(pageSize)),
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

/** H1 kimliği: sayfa içi aramadan sonra odak hedefi */
const TITLE_ID = 'search-page-title'
/** Sayfa içi kutudan arandı; sonuçlar yüklenince odak (kutu gizlendiyse) H1'e taşınacak */
const focusTitleAfterSearch = ref(false)

async function onSearch(value: string): Promise<void> {
  const term = value.trim().replace(/\s+/g, ' ')
  // Yeni arama: filtreler, sıralama ve sayfa sıfırlanır (geri tuşu önceki aramaya döner)
  await navigateTo({ path: '/search', query: term ? { q: term } : {} })
  focusTitleAfterSearch.value = true
}

// ---- Liste durumu ----
const loading = computed(() => !tooShort.value && (pending.value || status.value === 'idle'))
const meta = computed(() => response.value?.meta ?? null)
/** Yanıt bu terime ait mi: yeni terim yüklenirken önceki yanıt durur → "0 sonuç <yeni terim>" yanıltıcı olurdu */
const metaCurrent = computed(() => meta.value !== null && meta.value.query === q.value)
const products = computed<ProductSummary[]>(() => response.value?.data ?? [])
const facets = computed(() => meta.value?.facets ?? [])
const priceRange = computed(() => meta.value?.priceRange ?? { min: 0, max: 0 })
const total = computed(() => meta.value?.total ?? 0)
const matchedCategories = computed(() => meta.value?.matchedCategories ?? [])

const badRequest = computed(() => (error.value ? getApiErrorStatus(error.value) === 400 : false))
const errorMessage = computed(() =>
  error.value ? getApiErrorMessage(error.value, 'Arama sonuçları yüklenemedi.') : '',
)

/** Hiç sonuç yok (filtre seçili değilken) → Profilo "Arama sonucu yok" görünümü */
const noResults = computed(
  () => !tooShort.value && !loading.value && !error.value && total.value === 0 && !hasActiveFilters.value,
)
/** Sonuç var ya da filtreler daraltıyor → liste (FilterBar + ızgara) gösterilir */
const showListing = computed(() => !tooShort.value && !badRequest.value && !noResults.value)

/** Arama yapılmadı: terim boş ya da API reddetti (400, ör. çok uzun terim) → "0 sonuç <terim>" yanıltıcı olurdu */
const notSearched = computed(() => tooShort.value || badRequest.value)

const heading = computed(() => {
  if (notSearched.value) return 'Ürün arama'
  if (loading.value && !metaCurrent.value) return `“${q.value}” aranıyor…`
  return `${total.value.toLocaleString('tr-TR')} sonuç ${q.value}`
})
/** Profilo başlığı "83 sonuç buzdolabı": sayı normal, terim kalın (sonuç bilinince; arama yapılmadıysa sayı yok) */
const headingCount = computed(() =>
  notSearched.value || (loading.value && !metaCurrent.value) ? '' : `${total.value.toLocaleString('tr-TR')} sonuç`,
)
const totalLabel = computed(() => total.value.toLocaleString('tr-TR'))
/** Sonuç sayısı henüz bilinmiyor (istemci gezinmesinde ilk yükleme): "0 eşleşen ürün" yanıltıcı olurdu */
const countPending = computed(() => loading.value && !metaCurrent.value)
const countHeading = computed(() => (countPending.value ? 'Sonuçlar yükleniyor…' : `${totalLabel.value} eşleşen ürün`))
const productsTabLabel = computed(() => (countPending.value ? 'Ürünler' : `Ürünler (${totalLabel.value})`))

// Sonuç / sonuç yok görünümünde sayfa içi kutu gizlenir (CSS) → odağı kaybolduysa sayı belli olunca H1'e taşınır;
// kutu görünür kaldıysa (boş ya da reddedilen terim) odak kutuda kalır
watch([focusTitleAfterSearch, loading], async ([wanted, busy]) => {
  if (!wanted || busy) return
  focusTitleAfterSearch.value = false
  await nextTick()
  const active = document.activeElement
  if (!active || active === document.body) document.getElementById(TITLE_ID)?.focus()
})

const listing = ref<HTMLElement | null>(null)
const productCount = computed(() => products.value.length)
const { loadingMore, onLoadMore } = useListingLoadMore({ pending, count: productCount, loadMore, container: listing })
/** "Daha fazla görüntüle" sırasında mevcut kartlar soluklaşmaz; yalnız düğme bekler */
const gridLoading = computed(() => loading.value && !loadingMore.value)

function clearFilters(): void {
  void clearAll()
}

function popularSearchLink(term: string): { path: string; query: { q: string } } {
  return { path: '/search', query: { q: term } }
}

useSeo(() => ({
  // Profilo sonuçsuz arama sayfasının başlığı "Arama sonucu yok"; boş ya da reddedilen terimde nötr başlık
  title: notSearched.value ? 'Ürün arama' : noResults.value ? 'Arama sonucu yok' : `“${q.value}” arama sonuçları`,
  description: notSearched.value
    ? 'Profilo ürünleri arasında arama yapın.'
    : `Profilo ürünleri arasında “${q.value}” için arama sonuçları.`,
  path: '/search',
  noindex: true,
}))
</script>

<template>
  <div class="search-page listing-page" :class="{ 'search-page--no-results': noResults }">
    <div class="search-page__main">
      <div class="search-page__head">
        <div class="search-page__container container-wide">
          <header
            class="search-page__header"
            :class="{ 'search-page__header--results': showListing, 'search-page__header--empty': noResults }"
          >
            <BaseHeading :id="TITLE_ID" :level="1" size="3xl" class="search-page__title" tabindex="-1">
              <template v-if="noResults">
                Sonuç bulunamadı: <strong class="search-page__term">{{ q }}</strong>
              </template>
              <template v-else-if="headingCount">
                {{ headingCount }} <strong class="search-page__term">{{ q }}</strong>
              </template>
              <template v-else>{{ heading }}</template>
            </BaseHeading>
            <p v-if="noResults" class="search-page__hint">Yazımı kontrol edin ya da başka bir terimle arayın.</p>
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
        </div>

        <!-- Profilo sekme satırı: klonda yalnız ürün araması var → tek, etkin "Ürünler (N)" sekmesi (dekoratif;
             sayı h2 "N eşleşen ürün" ile zaten duyurulur) -->
        <div v-if="showListing" class="search-page__container container-wide">
          <div class="search-page__tabs" aria-hidden="true">
            <span class="search-page__tab search-page__tab--active">{{ productsTabLabel }}</span>
          </div>
        </div>
      </div>

      <!-- Sonuç yokken Profilo'da liste bandı yoktur: başlığın ardından doğrudan bilgi kartları gelir -->
      <div v-if="!noResults" class="search-page__band">
        <div class="search-page__container container-wide">
          <!-- Boş terim: istek atılmaz -->
          <div v-if="tooShort" class="search-page__panel">
            <EmptyState
              icon="search"
              title="Aramak istediğiniz ürünü yazın"
              description="Ürün adı, kategori ya da model numarasıyla arama yapabilirsiniz."
            >
              <div class="search-page__popular">
                <h3 class="search-page__popular-title">En çok arananlar</h3>
                <ul class="search-page__popular-list">
                  <li v-for="item in POPULAR_SEARCHES" :key="item.label">
                    <NuxtLink :to="popularSearchLink(item.query)" class="search-page__popular-link">
                      {{ item.label }}
                    </NuxtLink>
                  </li>
                </ul>
              </div>
            </EmptyState>
          </div>

          <!-- API 400 (geçersiz terim) -->
          <div v-else-if="badRequest" class="search-page__panel">
            <EmptyState icon="alert-circle" title="Bu terimle arama yapılamıyor" :description="errorMessage" />
          </div>

          <section
            v-else-if="showListing"
            id="urunler"
            ref="listing"
            class="search-page__listing"
            aria-labelledby="search-page-count"
          >
            <BaseHeading id="search-page-count" :level="2" size="xl" class="search-page__count">
              {{ countHeading }}
            </BaseHeading>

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
              :loading="gridLoading"
              :skeleton-count="pageSize"
              :eager-count="1"
              aria-label="Arama sonuçları listesi"
            >
              <template #empty>
                <EmptyState
                  icon="filter"
                  title="Seçtiğiniz filtrelere uygun sonuç bulunamadı"
                  description="Filtrelerin bir kısmını kaldırarak yeniden deneyebilirsiniz."
                >
                  <BaseButton icon-left="refresh" @click="clearFilters">Filtreleri temizle</BaseButton>
                </EmptyState>
              </template>
            </ProductGrid>

            <ListingLoadMore
              v-if="products.length > 0 && total > 0"
              class="search-page__more"
              :shown="products.length"
              :total="total"
              :loading="loadingMore"
              @load-more="onLoadMore"
            />
          </section>
        </div>
      </div>
    </div>

    <div class="search-page__info">
      <div class="search-page__container container-wide">
        <InfoCardsSection />
      </div>
    </div>

    <FilterPanel v-if="showListing" :facets="facets" :price-range="priceRange" :total="total" :loading="loading" />
  </div>
</template>

<style scoped>
/* Başlık + liste en az ekranın %60'ı (kısa terim / sonuç yok durumunda footer yukarı kaçmasın) */
.search-page__main {
  display: flex;
  flex-direction: column;
  min-height: 60vh;
}

/* Profilo: beyaz başlık bandı (H1 + sekme satırı), ardından açık mavi-gri liste bandı */
.search-page__head {
  padding-top: var(--space-12);
  background: var(--color-surface);
}

.search-page__band {
  flex: 1 0 auto;
  padding-block: var(--space-12);
  background: var(--color-surface-alt);
}

/* H1 → sekme satırı: mobil 24px, ≥720 32px, ≥1200 48px */
.search-page__header {
  display: flex;
  flex-direction: column;
  gap: var(--space-5);
  max-width: 59rem;
  padding-bottom: var(--space-6);
}

/* Sonuç listelenirken ve sonuç yokken arama header'daki kutudan yapılır (Profilo'da sayfa içi kutu ve kategori çipi yok) */
.search-page__header--results .search-page__search,
.search-page__header--results .search-page__matches,
.search-page__header--empty .search-page__search,
.search-page__header--empty .search-page__matches {
  display: none;
}

/* Sonuç yok (Profilo): H1 → ipucu 8px (≥1200 12px); bilgi kartları başlığın hemen ardından (en az yükseklik yok) */
.search-page__header--empty {
  gap: var(--space-2);
}

.search-page--no-results .search-page__main {
  min-height: 0;
}

/* Profilo ipucu satırı: %80 metin rengi, mobil 14/20 (≥720 16/24) */
.search-page__hint {
  color: color-mix(in srgb, var(--color-text) 80%, transparent);
  font-size: var(--fs-sm);
  line-height: 1.25rem;
  overflow-wrap: anywhere;
}

/* Profilo H1 (kategori sayfasından bir kademe küçük): mobil 24/32, ≥720 28/36, ≥1200 32/40 */
.search-page .search-page__title {
  font-size: var(--fs-xl);
  line-height: 2rem;
  overflow-wrap: anywhere;
}

/* "N eşleşen ürün" ("Toplam N Ürün" ile aynı ölçek): mobil 16/24, ≥720 20/28, ≥1200 24/32; filtre düğmelerine
   mobil ve tablette 16px (liste aralığı 24 / 32px) */
.search-page .search-page__count {
  margin-bottom: calc(var(--space-4) - var(--space-6));
  font-size: var(--fs-md);
  line-height: 1.5rem;
}

/* Profilo: sayı yarı kalın, terim kalın */
.search-page__term {
  font-weight: var(--fw-bold);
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

/* Profilo sekme satırı: 2px açık mavi alt çizgi, etkin sekmede 2px turuncu; 48px (≥1200 64px), 12/16 (≥1200 16/24) */
.search-page__tabs {
  display: flex;
  gap: var(--space-6);
  height: 3rem;
  border-bottom: 2px solid color-mix(in srgb, var(--color-border-blue) 70%, transparent);
}

/* Sekmenin alt çizgisi satırın 2px'lik çizgisinin üstüne biner */
.search-page__tab {
  position: relative;
  display: inline-flex;
  flex: none;
  align-items: center;
  height: 3rem;
  padding-block: var(--space-2);
  color: var(--color-text);
  font-size: var(--fs-xs);
  font-weight: var(--fw-semibold);
  line-height: 1rem;
}

.search-page__tab--active::after {
  position: absolute;
  right: 0;
  bottom: 0;
  left: 0;
  height: 2px;
  background: var(--color-primary);
  content: '';
}

.search-page__panel {
  border-radius: var(--radius-md);
  background: var(--color-surface);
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

/* Başlık → çubuk → ızgara: mobil 24px, ≥720 32px, ≥1200 24px / 48px; ızgaradan 64px sonra "Daha fazla görüntüle" */
.search-page__listing {
  display: flex;
  flex-direction: column;
  gap: var(--space-6);
}

.search-page .search-page__more {
  margin-top: var(--space-10);
}

.search-page__info {
  padding-block: var(--space-12);
  background: var(--color-surface);
}

@media (min-width: 720px) {
  .search-page__head {
    padding-top: var(--space-16);
  }

  .search-page__band {
    padding-block: var(--space-16);
  }

  .search-page__header {
    padding-bottom: var(--space-8);
  }

  .search-page .search-page__title {
    font-size: var(--fs-2xl);
    line-height: 2.25rem;
  }

  .search-page .search-page__count {
    margin-bottom: calc(var(--space-4) - var(--space-8));
    font-size: var(--fs-lg);
    line-height: 1.75rem;
  }

  .search-page__listing {
    gap: var(--space-8);
  }

  .search-page .search-page__more {
    margin-top: var(--space-8);
  }

  .search-page__hint {
    font-size: var(--fs-md);
    line-height: 1.5rem;
  }

  /* Profilo sonuçsuz sayfa: bilgi kartları bandı 720–1199'da 64px iç boşluklu */
  .search-page--no-results .search-page__info {
    padding-block: var(--space-16);
  }
}

/*
 * ≥1200 Profilo (1440 ve 2560'ta aynı): H1 32/40 bandın 80px altında, 48px sonra 64px'lik sekme satırı; ardından
 * 80px iç boşluklu açık mavi-gri bant: h2 "N eşleşen ürün" (24/32) → 24px → filtre düğmeleri → 48px → ızgara.
 */
@media (min-width: 1200px) {
  .search-page__head {
    padding-top: var(--space-20);
  }

  .search-page__header {
    max-width: none;
    padding-bottom: var(--space-12);
  }

  .search-page .search-page__title {
    font-size: var(--fs-3xl);
    line-height: 2.5rem;
  }

  .search-page__tabs {
    gap: var(--space-8);
    height: 4rem;
  }

  .search-page__tab {
    height: 4rem;
    font-size: var(--fs-md);
    line-height: 1.5rem;
  }

  .search-page__band {
    padding-block: var(--space-20);
  }

  .search-page__listing {
    gap: var(--space-12);
  }

  /* Başlık → filtre düğmeleri 24px (liste aralığı 48px) */
  .search-page .search-page__count {
    margin-bottom: calc(var(--space-6) - var(--space-12));
    font-size: var(--fs-xl);
    line-height: 2rem;
  }

  .search-page .search-page__more {
    margin-top: var(--space-4);
  }

  .search-page__info,
  .search-page--no-results .search-page__info {
    padding-block: var(--space-20);
  }

  .search-page__header--empty {
    gap: var(--space-3);
  }
}
</style>
