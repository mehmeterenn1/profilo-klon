<script setup lang="ts">
/**
 * /campaigns/:slug — kampanya detayı (SSR). Profilo'daki kampanya listeleme sayfası düzeni (kategori sayfası gibi).
 *
 * Veri: GET /api/campaigns/:slug (CampaignDetail; yoksa 404 hata sayfası) + GET /api/products?campaign=… (useProducts;
 * filtre/sıralama/yüklenen sayfa URL'den — useProductFilters; istemci gezinmesinde lazy → iskelet).
 * Yapı (açık mavi-gri sayfa): H1 (kampanya başlığı) → "Toplam N Ürün" → FilterBar → ProductGrid (3 sütun) →
 * "Daha fazla görüntüle" (ListingLoadMore) → beyaz bantta kampanya koşulları satırı (Profilo megafon görseli | "Kampanya
 * koşulları" başlığı + koşul maddeleri tek paragrafta) → bilgi kartları. FilterPanel ("Tüm filtreler" çekmecesi)
 * teleport ile açılır. Sayfa başlığı (SEO) " | Profilo" ekiyle 65 karakteri aşmayacak biçimde kelime sınırında kısaltılır.
 * Üstte breadcrumb yoktur; yol footer'da çizilir (useFooterBreadcrumb: Ana Sayfa / Ürünler / Kampanyalar / başlık).
 * Sona ermiş kampanyada başlığın altında kısa bir uyarı gösterilir (ürünler bilgi amaçlı listelenir).
 */
import type { ApiResponse, BreadcrumbItem, CampaignDetail, ProductQuery } from '~/types'
import { pickSeoTitle, SEO_TITLE_MAX, SEO_TITLE_SUFFIX, truncateAtWord } from '~/utils/seo'

definePageMeta({ layout: 'default' })

const api = useApi()
const route = useRoute()
const config = useRuntimeConfig()
const pageSize = DEFAULT_PAGE_SIZE

const slug = computed(() => {
  const value = route.params.slug
  return (Array.isArray(value) ? value[0] : value) ?? ''
})

// ---- Ürünler (filtre/sıralama/yüklenen sayfa URL'den) ----
const { hasActiveFilters, listingQuery, loadMore, clearAll } = useProductFilters()

const productQuery = computed<ProductQuery>(() => ({ ...listingQuery(pageSize), campaign: slug.value }))

const {
  products,
  meta,
  pending: productsPending,
  status: productsStatus,
  error: productsError,
  refresh: refreshProducts,
} = useProducts(productQuery, { key: 'campaign-products', lazy: true })

// ---- Kampanya ----
const {
  data: campaignResponse,
  error: campaignError,
  refresh: refreshCampaign,
} = await useAsyncData(
  () => `campaign-${slug.value}`,
  () => api<ApiResponse<CampaignDetail>>(`/campaigns/${encodeURIComponent(slug.value)}`),
)

if (campaignError.value && getApiErrorStatus(campaignError.value) === 404) {
  throw createError({ statusCode: 404, statusMessage: 'Not Found', message: 'Kampanya bulunamadı', fatal: true })
}

const campaign = computed<CampaignDetail | null>(() => campaignResponse.value?.data ?? null)
/**
 * Koşullar satırının metni. Profilo bu satırda başlığın altında tek paragraf (~220 karakter) gösterir; klonda kampanya
 * koşul maddeleri tek paragrafta birleşir, madde yoksa kampanya açıklaması (yoksa özeti) kullanılır.
 */
const conditionsText = computed(() => {
  const current = campaign.value
  if (!current) return ''
  const terms = current.terms.map((term) => term.trim()).filter((term) => term.length > 0)
  return terms.length > 0 ? terms.join(' ') : current.description || current.summary
})
const campaignErrorMessage = computed(() =>
  campaignError.value ? getApiErrorMessage(campaignError.value, 'Kampanya bilgileri yüklenemedi.') : '',
)

// ---- Liste durumu ----
const loading = computed(() => productsPending.value || productsStatus.value === 'idle')
const facets = computed(() => meta.value?.facets ?? [])
const priceRange = computed(() => meta.value?.priceRange ?? { min: 0, max: 0 })
const total = computed(() => meta.value?.total ?? 0)
/** "Toplam N Ürün": liste gelene kadar (filtre yoksa) kampanyadaki ürün sayısı */
const totalText = computed(() => {
  const count = meta.value ? meta.value.total : hasActiveFilters.value ? undefined : campaign.value?.productIds.length
  return count === undefined ? '' : `Toplam ${count.toLocaleString('tr-TR')} Ürün`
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
  await Promise.all([refreshCampaign(), refreshProducts()])
}

// ---- Footer breadcrumb (Profilo: Ana Sayfa / Ürünler / Kampanyalar / kampanya) ----
const footerTrail = computed<BreadcrumbItem[]>(() =>
  campaign.value
    ? [
        { label: 'Ana Sayfa', to: '/' },
        { label: 'Ürünler', to: '/products' },
        { label: 'Kampanyalar', to: '/campaigns' },
        { label: campaign.value.title },
      ]
    : [],
)
useFooterBreadcrumb(() => footerTrail.value)

// ---- SEO ----
/** Uzun kampanya başlıkları (ör. "Çamaşır Makinesi ile Kurutma Makinesini Aynı…") ekle birlikte 65 karaktere sığar */
const seoTitle = computed(() => {
  const title = campaign.value?.title
  if (!title) return 'Kampanya'
  return pickSeoTitle([title, truncateAtWord(title, SEO_TITLE_MAX - SEO_TITLE_SUFFIX.length)])
})

useSeo(() => ({
  title: seoTitle.value,
  description:
    campaign.value?.summary ?? 'Profilo kampanya ayrıntıları, katılım koşulları ve kampanyaya dahil ürünler.',
  image: campaign.value?.heroImage || campaign.value?.image,
  path: `/campaigns/${slug.value}`,
  type: 'article',
}))

useHead(() => {
  const current = campaign.value
  if (!current) return {}
  const siteUrl = String(config.public.siteUrl || '').replace(/\/+$/, '')
  return {
    script: [
      {
        key: 'ld-breadcrumb',
        type: 'application/ld+json',
        innerHTML: JSON.stringify({
          '@context': 'https://schema.org',
          '@type': 'BreadcrumbList',
          itemListElement: [
            { '@type': 'ListItem', position: 1, name: 'Ana Sayfa', item: `${siteUrl}/` },
            { '@type': 'ListItem', position: 2, name: 'Kampanyalar', item: `${siteUrl}/campaigns` },
            {
              '@type': 'ListItem',
              position: 3,
              name: current.title,
              item: `${siteUrl}/campaigns/${encodeURIComponent(current.slug)}`,
            },
          ],
        }),
      },
    ],
  }
})
</script>

<template>
  <div class="campaign-page listing-page">
    <div class="campaign-page__band">
      <div class="campaign-page__container container-wide">
        <ErrorState
          v-if="!campaign"
          title="Kampanya yüklenemedi"
          :message="campaignErrorMessage"
          :loading="loading"
          @retry="retryAll"
        />

        <template v-else>
          <header class="campaign-page__head">
            <h1 class="campaign-page__title">{{ campaign.title }}</h1>
            <AlertBox
              v-if="!campaign.isActive"
              variant="warning"
              :live="false"
              title="Bu kampanya sona erdi"
              class="campaign-page__ended"
            >
              Ürünler bilgi amaçlı listelenmektedir.
              <NuxtLink to="/campaigns">Aktif kampanyalara göz atın</NuxtLink>
            </AlertBox>
          </header>

          <section
            id="urunler"
            ref="listing"
            class="campaign-page__listing"
            aria-labelledby="campaign-total"
          >
            <h2 id="campaign-total" class="campaign-page__total">
              {{ totalText || `${campaign.title} ürünleri` }}
            </h2>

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
              :aria-label="`${campaign.title} ürün listesi`"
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
                  title="Bu kampanyada listelenecek ürün bulunmuyor"
                  description="Kampanya koşulları için yetkili satıcılarımıza danışabilir ya da tüm ürünlerimize göz atabilirsiniz."
                  action-label="Tüm ürünleri incele"
                  action-to="/products"
                />
              </template>
            </ProductGrid>

            <ListingLoadMore
              v-if="products.length > 0 && total > 0"
              class="campaign-page__more"
              :shown="products.length"
              :total="total"
              :loading="loadingMore"
              @load-more="onLoadMore"
            />
          </section>
        </template>
      </div>

      <!-- Profilo: listenin altında beyaz bantta görsel + metin satırı (kampanya koşulları) -->
      <section
        v-if="campaign"
        class="campaign-page__conditions"
        aria-labelledby="campaign-conditions-title"
      >
        <div class="campaign-page__container container-wide">
          <div class="campaign-page__teaser">
            <div class="campaign-page__teaser-media">
              <!-- Profilo: dekoratif megafon görseli (651×448), kutuyu kaplar (mobil 4:3, tablette satır yüksekliği) -->
              <BaseImage
                class="campaign-page__teaser-image"
                src="/images/campaigns/kampanya-kosullari.webp"
                alt=""
                :width="651"
                :height="448"
                ratio="4/3"
                fit="cover"
              />
            </div>
            <div class="campaign-page__teaser-content">
              <h2 id="campaign-conditions-title" class="campaign-page__teaser-title">Kampanya koşulları</h2>
              <p v-if="conditionsText" class="campaign-page__teaser-text">{{ conditionsText }}</p>
            </div>
          </div>
        </div>
      </section>
    </div>

    <div class="campaign-page__info">
      <div class="campaign-page__container container-wide">
        <InfoCardsSection />
      </div>
    </div>

    <FilterPanel v-if="campaign" :facets="facets" :price-range="priceRange" :total="total" :loading="loading" />
  </div>
</template>

<style scoped>
/*
 * Profilo kampanya listesi (1440 ölçümü): sayfa #eff3f9; H1 bandın 80px altında (mobil 48, ≥720 64), H1'den 80px
 * (mobil 48, ≥720 64) sonra "Toplam N Ürün" → 48px (mobil 24, ≥720 32) → filtre düğmeleri → 48px → 3 sütunlu ızgara →
 * 64px → "Daha fazla görüntüle"; 80px sonra beyaz koşullar bandı (80px iç boşluk; mobil 48).
 */
.campaign-page__band {
  padding-top: var(--space-12);
  background: var(--color-surface-alt);
}

.campaign-page__head {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
  padding-bottom: var(--space-12);
}

/* Profilo H1: mobil 28/36, ≥720 32/40, ≥1600 36/44 */
.campaign-page__title {
  color: var(--color-text);
  font-size: var(--fs-2xl);
  font-weight: var(--fw-semibold);
  line-height: 2.25rem;
  overflow-wrap: anywhere;
}

.campaign-page__ended {
  max-width: 40rem;
}

.campaign-page__listing {
  display: flex;
  flex-direction: column;
  gap: var(--space-6);
  padding-bottom: var(--space-12);
}

/* "Toplam N Ürün": mobil 16/24, ≥720 20/28, ≥1200 24/32 */
.campaign-page__total {
  color: var(--color-text);
  font-size: var(--fs-md);
  font-weight: var(--fw-semibold);
  line-height: 1.5rem;
}

.campaign-page .campaign-page__more {
  margin-top: var(--space-10);
}

/*
 * ---- Koşullar satırı: beyaz bant, 1px açık mavi kenarlı satır (mobilde sütun: görsel üstte) ----
 * Profilo'da akordeon değil, sabit bir görsel + metin satırıdır. Ölçüler mobil · 720–1199 · ≥1200: bant iç boşluğu
 * 48 · 80 · 80px; satır kabın 16 · 32 · 0px içinde; metin alanı 24/16 · 48 · 48/64px iç boşluklu (tablette en az
 * 416px yüksek, görsel bu yüksekliği kaplar), başlık → metin 8 · 12 · 16px.
 */
.campaign-page__conditions {
  padding-block: var(--space-12);
  background: var(--color-surface);
}

.campaign-page__teaser {
  display: flex;
  flex-direction: column;
  margin-inline: var(--space-4);
  overflow: hidden;
  border: 1px solid var(--color-border-soft);
  border-radius: var(--radius-sm);
}

.campaign-page__teaser-media {
  flex: 1 1 50%;
  min-width: 0;
}

.campaign-page .campaign-page__teaser-image {
  width: 100%;
  height: 100%;
}

.campaign-page__teaser-content {
  display: flex;
  flex: 1 1 50%;
  flex-direction: column;
  justify-content: center;
  gap: var(--space-2);
  min-width: 0;
  padding: var(--space-6) var(--space-4);
  background: var(--color-surface);
}

.campaign-page__teaser-title {
  color: var(--color-text);
  font-size: var(--fs-xl);
  font-weight: var(--fw-semibold);
  line-height: 2rem;
}

/* Profilo: 16/24, 30 satırla sınırlı (uzun metinde güvenlik payı; kampanya koşulları bu sınıra ulaşmaz) */
.campaign-page__teaser-text {
  display: -webkit-box;
  overflow: hidden;
  color: var(--color-text);
  font-size: var(--fs-md);
  line-height: 1.5rem;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 30;
  line-clamp: 30;
}

.campaign-page__info {
  padding-block: var(--space-12);
  background: var(--color-surface);
}

@media (min-width: 720px) {
  .campaign-page__info {
    padding-block: var(--space-16);
  }

  .campaign-page__band {
    padding-top: var(--space-16);
  }

  .campaign-page__head {
    padding-bottom: var(--space-16);
  }

  .campaign-page__title {
    font-size: var(--fs-3xl);
    line-height: 2.5rem;
  }

  .campaign-page__listing {
    gap: var(--space-8);
    padding-bottom: var(--space-16);
  }

  .campaign-page__total {
    font-size: var(--fs-lg);
    line-height: 1.75rem;
  }

  .campaign-page .campaign-page__more {
    margin-top: var(--space-8);
  }

  .campaign-page__conditions {
    padding-block: var(--space-20);
  }

  .campaign-page__teaser {
    flex-direction: row;
    margin-inline: var(--space-8);
  }

  .campaign-page__teaser-content {
    gap: var(--space-3);
    min-height: 26rem;
    padding: var(--space-12);
  }

  .campaign-page__teaser-title {
    font-size: var(--fs-3xl);
    line-height: 2.5rem;
  }
}

@media (min-width: 1200px) {
  .campaign-page__band {
    padding-top: var(--space-20);
  }

  .campaign-page__head {
    padding-bottom: var(--space-20);
  }

  .campaign-page__listing {
    gap: var(--space-12);
    padding-bottom: var(--space-20);
  }

  .campaign-page__total {
    font-size: var(--fs-xl);
    line-height: 2rem;
  }

  .campaign-page .campaign-page__more {
    margin-top: var(--space-4);
  }

  .campaign-page__teaser {
    margin-inline: 0;
  }

  .campaign-page__teaser-content {
    gap: var(--space-4);
    padding: var(--space-12) var(--space-16);
  }

  .campaign-page__teaser-title {
    font-size: var(--fs-4xl);
    line-height: 2.75rem;
  }

  .campaign-page__info {
    padding-block: var(--space-20);
  }
}

@media (min-width: 1600px) {
  .campaign-page__title {
    font-size: var(--fs-4xl);
    line-height: 2.75rem;
  }
}
</style>
