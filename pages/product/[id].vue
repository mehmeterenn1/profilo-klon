<script setup lang="ts">
/**
 * /product/:id — ürün detayı (SSR).
 *
 * Veri: useProduct(id) (GET /api/products/:id; 404 → hata sayfası), benzer ürünler (GET /api/products/:id/similar)
 * ve tamamlayıcı bakım ürünleri (GET /api/products?category=temizlik-bakim). Benzer/tamamlayıcı istekleri ürünle
 * paralel başlar (lazy: istemci gezinmesini bekletmez; SSR'da HTML'e girer).
 *
 * Yerleşim (Profilo product-camasir referansı). DOM sırası her kırılımda görsel sırayla aynıdır (CSS `order` /
 * `display: contents` yok → odak ve ekran okuyucu sırası: başlık → galeri → satın alma):
 *   <1200px tek sütun: ProductHeading (geri bağlantısı, puan, H1, kod) → ProductGallery → ProductBuyBox.
 *   ≥1200px tam genişlik ızgara (header ile aynı 48px kenar boşluğu): solda galeri (~%62, yapışkan), 1px dikey ayırıcı,
 *   sağda 25.5rem sütunda başlık + satın alma kutusu (grid-template-areas).
 *   Altında: StickyProductBar → ProductInfoSections (Özet → Öne Çıkanlar → Sertifikalar → Ek Ürün Bilgileri →
 *   [Benzer Ürünler bandı] → Kılavuz ve Dokümanlar) → Tamamlayıcı ürünler bandı → Değerlendirmeler → Son baktıklarınız.
 * Puan özeti: ReviewSection yorumları (istemcide) yükleyince `summary-change` ile Firestore özetini verir; ProductHeading
 *   en az bir yorum varsa onu, yoksa katalog puanını gösterir (listelerde katalog puanı kalır; §17.5).
 * SEO: useSeo (type product) + JSON-LD Product ve BreadcrumbList (serializeJsonLd ile HTML güvenli kaçışlı).
 */
import type { ApiResponse, PaginatedResponse, ProductListMeta, ProductSummary, RatingBreakdown } from '~/types'
import { getApiErrorMessage, getApiErrorStatus } from '~/utils/errors'
import {
  PRODUCT_SECTION_IDS,
  buildBreadcrumbJsonLd,
  buildProductBreadcrumb,
  buildProductJsonLd,
  buildProductSections,
  serializeJsonLd,
} from '~/utils/product-detail'
import { pickSeoTitle } from '~/utils/seo'

definePageMeta({ layout: 'default' })

const CARE_CATEGORY = 'temizlik-bakim'
const CAROUSEL_LIMIT = 8

const route = useRoute()
const api = useApi()
const catalog = useCatalogStore()
const config = useRuntimeConfig()

const productId = computed(() => {
  const value = route.params.id
  return ((Array.isArray(value) ? value[0] : value) ?? '').trim()
})

// ---- Benzer ve tamamlayıcı ürünler (ürünle paralel, gezinmeyi bekletmez) ----
const { data: similarResponse, status: similarStatus } = useAsyncData(
  () => `product-similar-${productId.value}`,
  () =>
    api<ApiResponse<ProductSummary[]>>(`/products/${encodeURIComponent(productId.value)}/similar`, {
      query: { limit: CAROUSEL_LIMIT },
    }),
  { lazy: true },
)

const { data: careResponse, status: careStatus } = useAsyncData(
  'product-care-products',
  () =>
    api<PaginatedResponse<ProductSummary, ProductListMeta>>('/products', {
      query: { category: CARE_CATEGORY, limit: CAROUSEL_LIMIT + 1 },
    }),
  { lazy: true },
)

// ---- Ürün ----
const { product, error, pending, refresh } = await useProduct(productId)

if (getApiErrorStatus(error.value) === 404 || (!error.value && !product.value && !pending.value)) {
  // statusMessage HTTP durum satırına yazılır (yalnız ASCII); Türkçe açıklama message alanında
  throw createError({ statusCode: 404, statusMessage: 'Not Found', message: 'Ürün bulunamadı', fatal: true })
}

const errorMessage = computed(() =>
  error.value ? getApiErrorMessage(error.value, 'Ürün bilgileri yüklenemedi. Lütfen tekrar deneyin.') : '',
)

const similarProducts = computed(() =>
  (similarResponse.value?.data ?? []).filter((item) => item.id !== productId.value).slice(0, CAROUSEL_LIMIT),
)
const similarLoading = computed(() => similarStatus.value === 'pending' || similarStatus.value === 'idle')
const showSimilar = computed(() => similarLoading.value || similarProducts.value.length > 0)

const careProducts = computed(() =>
  (careResponse.value?.data ?? []).filter((item) => item.id !== productId.value).slice(0, CAROUSEL_LIMIT),
)
const careLoading = computed(() => careStatus.value === 'pending' || careStatus.value === 'idle')
const showCare = computed(() => careLoading.value || careProducts.value.length > 0)

const breadcrumb = computed(() => (product.value ? buildProductBreadcrumb(product.value, catalog.categories) : []))

const sections = computed(() =>
  product.value ? buildProductSections(product.value, { similar: similarProducts.value.length > 0 }) : [],
)

// ---- Yorum özeti (yalnız istemcide; SSR/hidrasyonda null → başlıkta katalog puanı, uyuşmazlık yok) ----
const reviewSummary = ref<RatingBreakdown | null>(null)

watch(productId, () => {
  reviewSummary.value = null
})

function onReviewSummary(summary: RatingBreakdown | null): void {
  reviewSummary.value = summary
}

// ---- SEO ----
const siteUrl = String(config.public.siteUrl || '')
const pagePath = computed(() => `/product/${encodeURIComponent(productId.value)}`)

function summarize(text: string, max = 160): string {
  const clean = text.replace(/\s+/g, ' ').trim()
  if (clean.length <= max) return clean
  const cut = clean.slice(0, max - 1)
  const lastSpace = cut.lastIndexOf(' ')
  return `${(lastSpace > 80 ? cut.slice(0, lastSpace) : cut).replace(/[\s,.;:]+$/, '')}…`
}

useSeo(() => {
  const current = product.value
  if (!current) return { title: 'Ürün', description: 'Profilo ürün detayı', path: pagePath.value, noindex: true }
  // Başlık " | Profilo" ile ≤65 karakter: tam ad + kod sığmazsa ana ad (nameParts[0]) + kod, o da sığmazsa yalnız ana ad
  const baseName = current.nameParts[0] ?? current.name
  return {
    title: pickSeoTitle([`${current.name} ${current.id}`, `${baseName} ${current.id}`, baseName]),
    description: summarize(current.description || `${current.name} — ${current.id}`),
    image: current.images[0]?.src ?? current.image,
    path: pagePath.value,
    type: 'product',
  }
})

useHead(() => {
  const current = product.value
  if (!current) return {}
  return {
    script: [
      {
        key: 'product-jsonld',
        type: 'application/ld+json',
        innerHTML: serializeJsonLd(buildProductJsonLd(current, siteUrl)),
      },
      {
        key: 'breadcrumb-jsonld',
        type: 'application/ld+json',
        innerHTML: serializeJsonLd(buildBreadcrumbJsonLd(breadcrumb.value, siteUrl, pagePath.value)),
      },
    ],
  }
})

onMounted(() => {
  if (product.value) catalog.addRecentlyViewed(product.value.id)
})
</script>

<template>
  <div class="product-page">
    <template v-if="product">
      <div class="product-page__top">
        <ProductHeading
          class="product-page__heading"
          :product="product"
          :breadcrumb="breadcrumb"
          :rating-summary="reviewSummary"
        />
        <ProductGallery
          class="product-page__gallery"
          :images="product.images.length ? product.images : [{ src: product.image, alt: product.name }]"
          :badges="product.badges"
          :product-name="product.name"
        />
        <ProductBuyBox class="product-page__buy-box" :product="product" />
      </div>

      <StickyProductBar :product="product" :sections="sections" />

      <ProductInfoSections :product="product">
        <template #after-specs>
          <!-- Bölge adı ProductCarousel'in kendi <section>'ındadır (iç içe aynı adlı yer işareti olmasın) -->
          <div v-if="showSimilar" :id="PRODUCT_SECTION_IDS.similar" class="product-page__band">
            <div class="container-wide">
              <ProductCarousel title="Benzer Ürünler" :products="similarProducts" :loading="similarLoading" />
            </div>
          </div>
        </template>
      </ProductInfoSections>

      <div v-if="showCare" class="product-page__band">
        <div class="container-wide">
          <ProductCarousel
            title="Tamamlayıcı ürünler"
            :products="careProducts"
            :loading="careLoading"
            :link-to="`/category/${CARE_CATEGORY}`"
            link-label="Tümünü gör"
          />
        </div>
      </div>

      <div class="container-wide">
        <ReviewSection :product="product" @summary-change="onReviewSummary" />
      </div>

      <div class="product-page__recent">
        <div class="container-wide">
          <RecentlyViewed :exclude-id="product.id" />
        </div>
      </div>
    </template>

    <div v-else class="product-page__state container-wide">
      <div v-if="pending" class="product-page__loading" aria-busy="true">
        <p class="visually-hidden" role="status">Ürün yükleniyor…</p>
        <BaseSkeleton variant="rect" width="100%" height="22rem" />
        <BaseSkeleton :lines="4" />
      </div>
      <ErrorState v-else title="Ürün yüklenemedi" :message="errorMessage" @retry="refresh()" />
    </div>
  </div>
</template>

<style scoped>
.product-page {
  --product-bar-offset: 0px;

  padding-bottom: var(--space-8);
}

/* ---- Üst bölüm: mobil/tablet tek sütun (DOM sırası: başlık → galeri → satın alma), masaüstü ızgara ---- */
.product-page__top {
  display: flex;
  flex-direction: column;
  gap: var(--space-5);
  width: 100%;
  max-width: calc(var(--container-wide) + 2 * var(--container-wide-pad));
  margin-inline: auto;
  padding: var(--space-3) var(--container-wide-pad) var(--space-8);
}

/* Benzer / tamamlayıcı ürün bantları (Profilo: açık mavi-gri zemin) */
.product-page__band {
  padding-block: var(--space-10);
  background: var(--color-surface-alt);
  scroll-margin-top: var(--product-bar-offset);
}

.product-page__band :deep(.product-carousel__card) {
  border-color: transparent;
}

.product-page__recent {
  border-top: 1px solid var(--color-border);
}

.product-page__state {
  padding-block: var(--space-10);
}

.product-page__loading {
  display: flex;
  flex-direction: column;
  gap: var(--space-6);
}

@media (min-width: 720px) {
  .product-page {
    /* StickyProductBar yüksekliği: ürün satırı (4rem) + sekmeler (3.5rem) + kenarlıklar */
    --product-bar-offset: 7.75rem;
  }

  .product-page__top {
    gap: var(--space-6);
    padding-top: var(--space-4);
  }

  .product-page__band {
    padding-block: var(--space-12);
  }
}

/*
 * Masaüstü (Profilo ölçüleri, 1440px): tam genişlik, header ile aynı 48px kenar boşluğu; galeri ~%62 (kalan alan),
 * 1px dikey ayırıcı, 25.5rem (408px) satın alma sütunu; sütun aralıkları 48px. Başlık sağ sütunun üstünde, satın alma
 * kutusu altında; galeri iki satırı kaplar ve yapışkandır (sağ sütun kayarken görünür kalır).
 */
@media (min-width: 1200px) {
  .product-page__top {
    display: grid;
    grid-template-columns: minmax(0, 1fr) 1px 25.5rem;
    grid-template-rows: auto minmax(0, 1fr);
    grid-template-areas:
      'gallery divider heading'
      'gallery divider buy';
    column-gap: var(--space-12);
    row-gap: var(--space-8);
    align-items: start;
    max-width: calc(var(--container-max) + 2 * var(--gutter));
    padding: var(--space-6) var(--space-12) var(--space-12);
  }

  /* Dikey ayırıcı: header'ın alt kenarından bölümün sonuna kadar */
  .product-page__top::before {
    content: '';
    grid-area: divider;
    align-self: stretch;
    margin-top: calc(var(--space-6) * -1);
    background: var(--color-border);
  }

  .product-page__heading {
    grid-area: heading;
  }

  .product-page__gallery {
    grid-area: gallery;
    position: sticky;
    top: calc(var(--header-height-compact) + var(--space-6));
  }

  .product-page__buy-box {
    grid-area: buy;
  }
}
</style>
