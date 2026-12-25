<script setup lang="ts">
/**
 * /product/:id — ürün detayı (SSR).
 *
 * Veri: useProduct(id) (GET /api/products/:id; 404 → hata sayfası), benzer ürünler (GET /api/products/:id/similar)
 * ve tamamlayıcı bakım ürünleri (GET /api/products?category=temizlik-bakim; liste her ürün için aynıdır, istemcide
 * ürünün kategorisine uygun olanlar seçilir — bkz. CARE_FEATURES_BY_CATEGORY). Benzer/tamamlayıcı istekleri ürünle
 * paralel başlar (lazy: istemci gezinmesini bekletmez; SSR'da HTML'e girer).
 *
 * Yerleşim (Profilo BD3186ICFP ölçüleri; 375 / 768 / 1024 / 1440 / 2560). DOM sırası her kırılımda görsel sırayla aynıdır
 * (CSS `order` / `display: contents` yok → odak ve ekran okuyucu sırası: başlık → galeri → satın alma):
 *   <720px tek sütun, kenar boşluksuz: ProductHeading (24px 16px) → ProductGallery (tam genişlik) → ProductBuyBox (0 16px).
 *   720–1199px iki sütun (Profilo: calc(50% − 1px) / 1px / 50% → 768'de 383 / 1 / 384px): solda galeri (yapışkan,
 *   12.5rem), 1px dikey ayırıcı, sağda başlık + satın alma kutusu (2rem iç boşluk); bölüm kenar boşluğu 2rem
 *   (`--container-wide-pad`).
 *   ≥1200px solda galeri (görünür yüksekliği doldurur, yapışkan 14rem), sağ sütun clamp(26rem, 35vw, 42rem) + 3rem iç
 *   boşluk; ≥1600px galeri içeriği 87.5rem'de ortalı (ProductGallery).
 *   Altında: StickyProductBar → ProductInfoSections (Özet → Öne Çıkanlar → Sertifikalar → Ek Ürün Bilgileri →
 *   [Benzer ürünler] → Kılavuz ve Dokümanlar) → Temizlik ve Bakım Ürünleri → Yorumlar. Profilo'daki "Aksesuarlar" bölümü
 *   gösterilmez (katalogda yalnız iki taze saklama kiti var; bakım kaydırıcısına da alınmazlar).
 *   Bölüm ritmi (Profilo): bölümler arası 48 / 64 / 80px (mobil / tablet / masaüstü); üst bölümden ilk bölüme 48 / 64 / 80px.
 *   Kaydırıcılar beyaz zeminli, 16px aralık (≥1600 24px), Profilo Swiper ayarıyla (`sizing="swiper"`): kartlar
 *   sığmıyorsa 1.1 / 2.15 / 3 kart (375'te 310.36px, 768'de 318.88px, 1024'te 437.95px, 1440'ta 424px, 2560'ta
 *   418.67px), sığıyorsa mobilde 1, tablette 2. Bütün kartlar sığıyorsa (ör. 1440'ta 3 ürün) oklar ve kaydırma çubuğu
 *   yok (Swiper `watchOverflow`); oklar 32px, ≥1600 48px.
 * Puan özeti: ReviewSection yorumları (istemcide) yükleyince `summary-change` ile Firestore özetini verir; ProductHeading
 *   en az bir yorum varsa onu, yoksa katalog puanını gösterir (listelerde katalog puanı kalır; §17.5).
 * SEO: useSeo (type product) + JSON-LD Product ve BreadcrumbList (serializeJsonLd ile HTML güvenli kaçışlı).
 */
import type {
  ApiResponse,
  PaginatedResponse,
  ProductListMeta,
  ProductSummary,
  RatingBreakdown,
  SliderPerView,
} from '~/types'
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
/** Bakım kategorisinin tamamı tek istekle alınır (12 ürün); uygun olanlar istemcide seçilir */
const CARE_FETCH_LIMIT = 24
/**
 * Profilo ürün detayı kaydırıcıları (Swiper `breakpoints`; ProductCarousel `sizing="swiper"` ile değerler doğrudan):
 * kartlar sığmıyorsa bir sonrakinin ucu görünür (375: 1.1, 720: 2.15), sığıyorsa tam sayıdır (1 / 2); 1200: 3.
 * Aralık 16px, ≥1600 24px (aşağıdaki stil). Kart (alan − (n − 1) × aralık) / n.
 */
function slidesPerView(count: number): SliderPerView {
  return { mobile: count > 1 ? 1.1 : 1, tablet: count > 2 ? 2.15 : 2, desktop: 3 }
}

/**
 * Ürün kategorisi → uygun bakım ürünlerinin `facets.feature` ("Uygun cihaz") değerleri, gösterim önceliğiyle.
 * Profilo'da "Temizlik ve Bakım Ürünleri" yalnız o cihaza uygun ürünleri sıralar: buzdolabında mikrofiber bez +
 * paslanmaz çelik bakımı (BD3186ICFP), çamaşır makinesinde makine temizleyicileri + mikrofiber bez + kireç çözücü
 * (CGK264Y0TR), bulaşık makinesinde sıvı / toz temizleyiciler + mikrofiber bez + kireç çözücü (BMS684V1). Aynı
 * öncelikteki ürünler API sırasında (popülerlik) kalır. Eşlemesi olmayan kategoride (ör. klima, küçük ev aletleri,
 * bakım ürününün kendisi) ya da hiçbir ürün eşleşmezse bütün bakım ürünleri gösterilir.
 */
const CARE_FEATURES_BY_CATEGORY: Readonly<Record<string, readonly string[]>> = {
  buzdolabi: ['tum-yuzeyler', 'paslanmaz-yuzeyler', 'buzdolabi'],
  'derin-dondurucu': ['tum-yuzeyler', 'paslanmaz-yuzeyler', 'buzdolabi'],
  'camasir-makinesi': ['camasir-makinesi', 'tum-yuzeyler', 'camasir-ve-bulasik'],
  'kurutma-makinesi': ['kurutma-makinesi', 'tum-yuzeyler'],
  'bulasik-makinesi': ['bulasik-makinesi', 'tum-yuzeyler', 'camasir-ve-bulasik'],
  'ankastre-bulasik': ['bulasik-makinesi', 'tum-yuzeyler', 'camasir-ve-bulasik'],
  firin: ['paslanmaz-yuzeyler', 'tum-yuzeyler'],
  'ankastre-firin': ['paslanmaz-yuzeyler', 'tum-yuzeyler'],
  'set-ustu-ocak': ['ocak', 'paslanmaz-yuzeyler', 'tum-yuzeyler'],
  'ankastre-ocak': ['ocak', 'paslanmaz-yuzeyler', 'tum-yuzeyler'],
}
/** Profilo'da "Aksesuarlar" bölümünde duran bakım kategorisi ürünleri (taze saklama kitleri) bakım kaydırıcısına girmez */
const CARE_ACCESSORY_TYPES: ReadonlySet<string> = new Set(['taze-saklama-kiti'])

/** Ürünün kategorisine uygun bakım ürünleri (öncelik sırasıyla); uygun ürün yoksa liste olduğu gibi döner */
function pickCareProducts(items: ProductSummary[], categorySlug: string | undefined): ProductSummary[] {
  const features = categorySlug ? CARE_FEATURES_BY_CATEGORY[categorySlug] : undefined
  if (!features) return items
  const ranked = items
    .filter((item) => !CARE_ACCESSORY_TYPES.has(item.facets.type ?? ''))
    .map((item) => ({ item, rank: features.indexOf(item.facets.feature ?? '') }))
    .filter((entry) => entry.rank >= 0)
    .sort((a, b) => a.rank - b.rank)
  return ranked.length > 0 ? ranked.map((entry) => entry.item) : items
}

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
      query: { category: CARE_CATEGORY, limit: CARE_FETCH_LIMIT },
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
const similarPerView = computed(() => slidesPerView(similarLoading.value ? CAROUSEL_LIMIT : similarProducts.value.length))

const careProducts = computed(() =>
  pickCareProducts(
    (careResponse.value?.data ?? []).filter((item) => item.id !== productId.value),
    product.value?.categorySlug,
  ).slice(0, CAROUSEL_LIMIT),
)
const careLoading = computed(() => careStatus.value === 'pending' || careStatus.value === 'idle')
const showCare = computed(() => careLoading.value || careProducts.value.length > 0)
const carePerView = computed(() => slidesPerView(careLoading.value ? CAROUSEL_LIMIT : careProducts.value.length))

const breadcrumb = computed(() => (product.value ? buildProductBreadcrumb(product.value, catalog.categories) : []))

const sections = computed(() =>
  product.value
    ? buildProductSections(product.value, {
        similar: similarProducts.value.length > 0,
        care: careProducts.value.length > 0,
      })
    : [],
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
    // Aynı ailenin modelleri tanıtım metnini paylaşır; ürün kodu açıklamayı benzersiz yapar
    description: summarize(`${current.id}: ${current.description || current.name}`),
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
              <ProductCarousel
                title="Benzer ürünler"
                :products="similarProducts"
                :loading="similarLoading"
                :per-view="similarPerView"
                sizing="swiper"
                controls-size="sm-md-wide"
                focusable-title
              />
            </div>
          </div>
        </template>
      </ProductInfoSections>

      <div v-if="showCare" :id="PRODUCT_SECTION_IDS.care" class="product-page__band product-page__after">
        <div class="container-wide">
          <!-- Profilo: bakım ürünü kartlarında "Karşılaştırın" kutusu yok -->
          <ProductCarousel
            title="Temizlik ve Bakım Ürünleri"
            :products="careProducts"
            :loading="careLoading"
            :per-view="carePerView"
            sizing="swiper"
            controls-size="sm-md-wide"
            :comparable="false"
            focusable-title
          />
        </div>
      </div>

      <div class="container-wide product-page__after">
        <ReviewSection :product="product" @summary-change="onReviewSummary" />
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
/*
 * Bölüm ritmi (Profilo): --pdp-section-gap bölümler arası boşluk (48 / 64 / 80px), --pdp-top-gap üst bölümden ilk bölüme
 * (48 / 64 / 80px — Profilo 375'te taksit kartının altından "Özet Teknik Bilgi"ye 48px); ProductInfoSections aynı
 * değişkenle aralık verir.
 * Sekmeden bölüme kaydırma (Profilo): bölümün üstü (başlık satırı) ekranın üstünden çubuk yüksekliği + 24 / 32 / 40px
 * aşağıda durur (375: 106 + 24 = 130px, 768 / 1024: 134 + 32 = 166px, 1440: 142 + 40 = 182px, 2560: 150 + 40 = 190px);
 * 20px dikey iç boşluklu başlıklarda metin 20px daha aşağıdadır (375'te 150px), kaydırıcı başlıkları doğrudan bu çizgide.
 * --product-bar-height: ürün çubuğunun (StickyProductBar, top 0) yüksekliği; --product-bar-gap: çubukla bölüm arası.
 * --product-bar-offset: bölümlerin scroll-margin-top değeri — html'in scroll-padding-top değeri kaydırmaya zaten
 * eklendiği için burada kaydırma çizgisi (main.css `--scroll-line`) düşülür: kompakt header + 1rem, çubuk görünürken
 * çubuk + 1rem (StickyProductBar). Tam boy header'la başlayan geçişte pay iki header'ın farkı kadar büyüktür; header
 * yolda kompakt moda küçülünce içerik de aynı kadar yukarı kayar ve bölüm yine çubuk + boşluk kadar aşağıda durur.
 */
.product-page {
  --pdp-section-gap: var(--space-12);
  --pdp-top-gap: var(--space-12);
  --product-bar-height: 6.625rem;
  --product-bar-gap: var(--space-6);
  --product-bar-offset: calc(var(--product-bar-height) + var(--product-bar-gap) - var(--scroll-line));

  padding-bottom: var(--pdp-section-gap);
}

/* ---- Üst bölüm: mobil tek sütun, kenar boşluksuz (DOM sırası: başlık → galeri → satın alma) ---- */
.product-page__top {
  display: flex;
  flex-direction: column;
  padding-bottom: var(--pdp-top-gap);
}

.product-page__heading {
  padding: var(--space-6) var(--gutter);
}

.product-page__buy-box {
  padding-inline: var(--gutter);
}

/* ProductInfoSections'tan sonraki bantlar (Temizlik ve Bakım Ürünleri, Yorumlar) */
.product-page__after {
  margin-top: var(--pdp-section-gap);
}

/* Benzer / temizlik-bakım kaydırıcıları: diğer bölümler gibi beyaz zeminli; sekmeden gelince çubuğun altında durur */
.product-page__band {
  scroll-margin-top: var(--product-bar-offset);
}

/*
 * Kaydırıcı başlığı (SectionHeader) — Profilo: satırsız başlık (mobil 24px / 32px, tablet 28px / 36px), 32px oklar her
 * genişlikte başlıkla aynı satırda, sağda ve dikeyde ortalı (uzun başlık mobilde iki satıra kırılır, 24px ara); kartlar
 * mobilde 24px, ≥720px'te 32px altta.
 */
.product-page__band :deep(.section-header) {
  flex-wrap: nowrap;
  align-items: center;
  margin-bottom: var(--space-6);
}

.product-page__band :deep(.section-header__text) {
  flex: 1 1 auto;
}

.product-page__band :deep(.section-header__title) {
  font-size: var(--fs-xl);
  line-height: 2rem;
}

.product-page__state {
  padding-block: var(--space-10);
}

.product-page__loading {
  display: flex;
  flex-direction: column;
  gap: var(--space-6);
}

/*
 * 720–1199px (Profilo 768 / 1024): iki sütun — solda galeri (yarım genişlik eksi 1px, yapışkan 12.5rem), 1px dikey ayırıcı
 * (%70 opak açık mavi), sağda yarım genişlikte 2rem iç boşluklu başlık ve satın alma kutusu. Bölümlerin kenar boşluğu 32px.
 */
@media (min-width: 720px) {
  .product-page {
    --pdp-section-gap: var(--space-16);
    --pdp-top-gap: var(--space-16);
    --product-bar-height: 8.375rem;
    --product-bar-gap: var(--space-8);
  }

  .product-page__top {
    display: grid;
    grid-template-columns: minmax(0, calc(50% - 1px)) 1px minmax(0, 50%);
    grid-template-rows: auto minmax(0, 1fr);
    grid-template-areas:
      'gallery divider heading'
      'gallery divider buy';
    align-items: start;
  }

  .product-page__top::before {
    content: '';
    grid-area: divider;
    align-self: stretch;
    background: var(--color-border-soft);
  }

  .product-page__heading {
    grid-area: heading;
    padding: var(--space-8);
  }

  .product-page__gallery {
    grid-area: gallery;
    position: sticky;
    top: 12.5rem;
  }

  .product-page__buy-box {
    grid-area: buy;
    padding-inline: var(--space-8);
  }

  .product-page__band :deep(.section-header) {
    margin-bottom: var(--space-8);
  }

  .product-page__band :deep(.section-header__title) {
    font-size: var(--fs-2xl);
    line-height: 2.25rem;
  }
}

/*
 * ≥1200px (Profilo 1440): galeri kalan alanı kaplar (görünür yüksekliği doldurur, yapışkan 14rem), sağ sütun
 * clamp(26rem, 35vw, 42rem) ve 3rem iç boşluklu; başlık hücresi dikeyde 2rem boşluklu, satın alma kutusu hemen altında.
 * Kaydırıcı okları Profilo'daki gibi 1599px'e kadar 32px kalır (ProductCarousel `controls-size="sm-md-wide"`).
 */
@media (min-width: 1200px) {
  .product-page {
    --pdp-section-gap: var(--space-20);
    --pdp-top-gap: var(--space-20);
    --product-bar-height: 8.875rem;
    --product-bar-gap: var(--space-10);
  }

  .product-page__top {
    grid-template-columns: minmax(0, 1fr) 1px clamp(26rem, 35vw, 42rem);
  }

  .product-page__heading {
    padding: var(--space-8) var(--space-12);
  }

  .product-page__gallery {
    top: 14rem;
  }

  .product-page__buy-box {
    padding-inline: var(--space-12);
  }
}

/*
 * ≥1600px (Profilo 2560): kaydırıcı başlıkları 32px / 40px, oklar 48px (20px ikon; ok varken başlık satırı 48px, bütün
 * kartlar sığıp ok yokken 40px), satırdan kartlara 48px; kartlar arası 24px (ProductCarousel `sizing="swiper"`;
 * 81.5rem'lik içerikte 3 kart: 418.67px).
 */
@media (min-width: 1600px) {
  .product-page {
    --product-bar-height: 9.375rem;
  }

  .product-page__band :deep(.section-header) {
    margin-bottom: var(--space-12);
  }

  .product-page__band :deep(.section-header__title) {
    font-size: var(--fs-3xl);
    line-height: 2.5rem;
  }
}
</style>
