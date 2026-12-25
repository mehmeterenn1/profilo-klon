<script setup lang="ts">
/**
 * /buying-guides/:slug — satın alma rehberi (info layout; routeRules prerender → SSG, dev'de SSR).
 *
 * Sayfa rehberi çeker, SEO'yu kurar ve organizmaları dizer. Profilo'da rehberler iki şablondadır; hangisinin çizileceği
 * veriden gelir (`BuyingGuide.template`):
 *
 * 1) `spotlight` — yeni şablon (buzdolabı, derin dondurucu, kurutma makinesi, ankastre / solo farkı, SSS): /contact ve
 *    /about ile aynı ritim. Header'ın hemen altında tam genişlik kahraman görseli ve sol altta beyaz kutuda h1
 *    (InfoHero, görsel `banner`) → giriş → yapışkan bölüm çubuğu (GuideTabBar) → bölümler (GuideSectionBlock) →
 *    kontrol listesi (GuideChecklist) → ilgili ürünler → yönlendirme kartları (`teasers`; FeatureSlider) → 4'lü bilgi
 *    kartları (InfoCardsSection). Kontrol listesi ve ilgili ürünler Profilo'da yoktur (klonun eki). Bloklar ve bölümler
 *    arası 32 / 64 / 80px.
 *    - Girişi olmayan rehber (`introTitle: null`: ankastre / solo farkı, SSS) Profilo'daki gibi doğrudan satırlarla başlar:
 *      giriş ve bölüm çubuğu çizilmez.
 *    - Bu sayfalar Profilo'nun öbür spotlight sayfaları gibi akışkan kök kullanır (useHead → `root-fluid`).
 *
 * 2) `classic` — eski şablon (varsayılan; ör. /tr/one-cikanlar/camasir-makinesi-rehberi). Kök yazı boyutu her genişlikte
 *    16px: 1050px ortalı sütun (dar ekranda genişliğin %97,27'si → 375: 5, 768: 10.5, 1024: 14px kenar); header'ın 102px
 *    (mobilde 50px) altında mavi h1 (25/32.5) → 30px sonra tam genişlik banner (doğal oranında: çoğu 2400×929, davlumbaz
 *    16:9; kendi bannerı olmayan klima rehberinde "Satın Alma Rehberleri" bannerı) → giriş (h2 + `intro`) → 50px sonra
 *    içindekiler (GuideToc; Profilo'daki gibi yalnız `tocTitle` olan rehberlerde görünür başlıklı) → bölümler → kontrol
 *    listesi → ilgili ürünler → diğer rehberler (GuideRelated) → servis şeridi (GuideServiceStrip). Bloklar 40px arayla.
 *    - Profilo eski şablonunda layout'un 4'lü bilgi kartları yoktur: `definePageMeta({ infoCards: false })`. Meta sayfa
 *      dosyası için sabittir; spotlight rehberde kartları sayfa kendisi çizer.
 *    - Kırıntı, okuma süresi / tarih / kategori satırı, yapışkan yan içindekiler ve not kutusu Profilo'da olmadığı için yok.
 *
 * - Bilinmeyen slug → API 404 → fatal 404 hata sayfası (brand/[slug] deseni). Diğer hatalarda ErrorState + yeniden dene
 *   (noindex). Yeniden deneme başarılı olunca ilgili ürünler de çekilir.
 * - İlgili ürünler yalnız istemcide çekilir (`server: false`): SSG çıktısına derleme anındaki fiyat/stok gömülmez.
 *   `categorySlug: null` olan rehberde (davlumbaz, su sebili, televizyon, SSS) istek atılmaz, bölüm ve kategori
 *   bağlantısı çizilmez.
 * - JSON-LD: Article + BreadcrumbList (useHead, anahtarlı script'ler; görünür kırıntı yok).
 */
import type {
  ApiResponse,
  BuyingGuide,
  BuyingGuideSummary,
  FeatureSlide,
  GuideImage,
  GuideMediaSide,
  GuideTemplate,
  PaginatedResponse,
  ProductListMeta,
  ProductSummary,
  TabNavItem,
} from '~/types'

definePageMeta({ layout: 'info', infoCards: false })

const RELATED_LIMIT = 8
/** Rehber yüklenemediğinde (API hatası) başlık, JSON-LD kırıntısının son öğesi ve sayfa başlığı */
const ERROR_TITLE = 'Satın Alma Rehberi'
/** Giriş bölümünün ortak başlığı (Profilo'daki slogan yerine özgün ifade); rehber `introTitle` ile değiştirir ya da kaldırır */
const INTRO_TITLE = 'Size uygun seçim için öneriler'
/** Yönlendirme kartlarının düğme metni (Profilo) */
const TEASER_CTA = 'Keşfedin'
/** Kendi bannerı olmayan rehberde (klima) başlığın altındaki görsel: "Satın Alma Rehberleri" bannerı */
const DEFAULT_BANNER: GuideImage = {
  src: '/images/banners/hero-satin-alma-rehberleri.webp',
  alt: 'Profilo ürünlerinden kolaj: ankastre fırın ve mikrodalga, çamaşır ve kurutma makinesi, buzdolabı, ocak, bulaşık makinesi ve “Oh be Profilo yapmış!” yazısı',
  width: 1599,
  height: 619,
}

const api = useApi()
const route = useRoute()
const config = useRuntimeConfig()

const slug = computed(() => {
  const value = route.params.slug
  return ((Array.isArray(value) ? value[0] : value) ?? '').trim()
})

const { data, error, status, refresh } = await useAsyncData(
  () => `buying-guide-${slug.value}`,
  () => api<ApiResponse<BuyingGuide>>(`/guides/${encodeURIComponent(slug.value)}`),
)

if (getApiErrorStatus(error.value) === 404) {
  // statusMessage HTTP durum satırına yazılır (yalnız ASCII); Türkçe açıklama message alanında
  throw createError({ statusCode: 404, statusMessage: 'Not Found', message: 'Rehber bulunamadı', fatal: true })
}

const guide = computed<BuyingGuide | null>(() => data.value?.data ?? null)
const errorMessage = computed(() => getApiErrorMessage(error.value, 'Rehber yüklenemedi. Lütfen tekrar deneyin.'))
const template = computed<GuideTemplate>(() => guide.value?.template ?? 'classic')
const isSpotlight = computed(() => template.value === 'spotlight')

// ---- Diğer rehberler (yalnız eski şablon; sunucuda da çekilir → SSG çıktısında yer alır; gezinmeyi bekletmez) ----
const { data: listData } = useLazyAsyncData(
  'buying-guide-others',
  () => api<ApiResponse<BuyingGuideSummary[]>>('/guides'),
  { immediate: !isSpotlight.value },
)
const otherGuides = computed(() => pickOtherGuides(listData.value?.data ?? [], slug.value, 3))

// ---- İlgili ürünler (yalnız istemcide) ----
// `immediate` bilinçli olarak açık (varsayılan): rehber ilk denemede yüklenemeyip "Tekrar dene" ile gelirse anahtar
// değişir ve Nuxt yeni anahtarı yalnız immediate açıkken çeker (kapalıyken ürün iskeleti sonsuza dek kalıyordu).
// Kategori yokken (rehber henüz yüklenmedi ya da categorySlug null) istek atılmaz; null döner.
const relatedCategory = computed(() => guide.value?.categorySlug ?? '')
const hasCategory = computed(() => relatedCategory.value !== '')
const {
  data: relatedData,
  status: relatedStatus,
  error: relatedError,
  refresh: refreshRelated,
} = useLazyAsyncData(
  () => `buying-guide-products-${relatedCategory.value}`,
  async (): Promise<PaginatedResponse<ProductSummary, ProductListMeta> | null> => {
    if (relatedCategory.value === '') return null
    return await api<PaginatedResponse<ProductSummary, ProductListMeta>>('/products', {
      query: { category: relatedCategory.value, limit: RELATED_LIMIT },
    })
  },
  { server: false },
)
const relatedProducts = computed(() => relatedData.value?.data ?? [])
const relatedLoading = computed(() => relatedStatus.value === 'idle' || relatedStatus.value === 'pending')
const relatedErrorMessage = computed(() =>
  getApiErrorMessage(relatedError.value, 'İlgili ürünler yüklenemedi. Lütfen tekrar deneyin.'),
)

// ---- Türetilen görünüm verisi ----
const toc = computed(() => (guide.value ? buildGuideToc(guide.value) : []))
// Yalnız BreadcrumbList JSON-LD için (görünür kırıntı yok); son öğe rehber başlığı
const breadcrumb = computed(() => buildGuideBreadcrumb(guide.value ?? { title: ERROR_TITLE }))
const categoryPath = computed(() => `/category/${encodeURIComponent(relatedCategory.value)}`)
const banner = computed<GuideImage>(() => guide.value?.banner ?? DEFAULT_BANNER)
/** Eski şablonun bannerı Profilo'daki gibi kırpılmadan, doğal oranında çizilir */
const bannerRatio = computed(() => `${banner.value.width}/${banner.value.height}`)
const introText = computed(() => guide.value?.intro ?? guide.value?.summary ?? '')
/** `null`: rehberin giriş bölümü yoktur (ankastre / solo farkı, SSS) */
const introTitle = computed(() => (guide.value?.introTitle === undefined ? INTRO_TITLE : guide.value.introTitle))
const teaserSlides = computed<FeatureSlide[]>(() =>
  (guide.value?.teasers ?? []).map((teaser) => ({
    id: teaser.to,
    title: teaser.title,
    text: teaser.text,
    image: teaser.image,
    link: teaser.to,
    ctaLabel: TEASER_CTA,
  })),
)

/** Yeni şablonun yapışkan bölüm çubuğu (eski şablonda içindekiler GuideToc'tur) */
const tabs = computed<TabNavItem[]>(() =>
  isSpotlight.value ? toc.value.map((item) => ({ id: item.id, label: item.title, href: `#${item.id}` })) : [],
)
/**
 * Bölüm kimliği → görselin tarafı. Görselli bölümlerde taraf dönüşümlüdür: ilkinde `firstMediaSide` tarafında (yoksa
 * sağda), sonrakinde öbür tarafta ...
 */
const mediaSides = computed(() => {
  const sides = new Map<string, GuideMediaSide>()
  let side: GuideMediaSide = guide.value?.firstMediaSide ?? 'end'
  for (const section of guide.value?.sections ?? []) {
    if (!section.images?.length) continue
    sides.set(section.id, side)
    side = side === 'end' ? 'start' : 'end'
  }
  return sides
})

// ---- SEO ----
useSeo(() => ({
  title: guide.value?.seoTitle ?? ERROR_TITLE,
  description:
    guide.value?.summary ?? 'Beyaz eşya ve ankastre ürün seçerken kapasite, enerji, ölçü ve kurulum için pratik rehber.',
  image: guide.value?.image,
  path: guidePath(slug.value),
  type: 'article',
  // Rehber yüklenemediyse (404 dışı API hatası) hata görünümü dizine eklenmez; canonical da üretilmez
  noindex: guide.value === null,
}))

const siteUrl = String(config.public.siteUrl || '').replace(/\/+$/, '')
useHead(() => ({
  // Akışkan kök şablona, yani veriye bağlıdır: `definePageMeta({ fluidRoot })` sabit olduğundan aynı sınıf buradan eklenir
  // (unhead, app.vue'nun <html> sınıflarıyla birleştirir)
  htmlAttrs: { class: { 'root-fluid': isSpotlight.value } },
  script: guide.value
    ? [
        {
          key: 'guide-article-jsonld',
          type: 'application/ld+json',
          innerHTML: serializeJsonLd(buildGuideArticleJsonLd(guide.value, siteUrl)),
        },
        {
          key: 'guide-breadcrumb-jsonld',
          type: 'application/ld+json',
          innerHTML: serializeJsonLd(buildBreadcrumbJsonLd(breadcrumb.value, siteUrl, guidePath(guide.value.slug))),
        },
      ]
    : [],
}))
</script>

<template>
  <article class="info-page guide-page" :class="{ 'guide-page--error': !guide, 'guide-page--spotlight': isSpotlight }">
    <template v-if="guide">
      <InfoHero
        v-if="isSpotlight"
        :title="guide.title"
        :image="banner.src"
        :image-alt="banner.alt"
        :image-width="banner.width"
        :image-height="banner.height"
      />
      <template v-else>
        <header class="guide-page__header">
          <h1 class="guide-page__title">{{ guide.title }}</h1>
        </header>

        <div class="guide-page__banner">
          <BaseImage
            :src="banner.src"
            :alt="banner.alt"
            :width="banner.width"
            :height="banner.height"
            :ratio="bannerRatio"
            fit="cover"
            loading="eager"
            fetchpriority="high"
            sizes="100vw"
            class="guide-page__banner-image"
          />
        </div>
      </template>

      <div class="guide-page__inner">
        <section v-if="introTitle" class="guide-page__intro" aria-labelledby="guide-intro-title">
          <h2 id="guide-intro-title" class="guide-page__heading">{{ introTitle }}</h2>
          <p class="guide-page__lead">{{ introText }}</p>
        </section>

        <!-- İçindekiler: yeni şablonda yapışkan bölüm çubuğu, eski şablonda düğme görünümlü bağlantı listesi -->
        <GuideTabBar v-if="tabs.length > 0" :tabs="tabs" class="guide-page__tabs" />
        <GuideToc
          v-else-if="!isSpotlight"
          :items="toc"
          :title="guide.tocTitle"
          :show-title="guide.tocTitle !== undefined"
          class="guide-page__toc"
        />

        <div class="guide-page__content">
          <GuideSectionBlock
            v-for="section in guide.sections"
            :key="section.id"
            :section="section"
            :template="template"
            :media-side="mediaSides.get(section.id)"
            class="guide-page__section"
          />
          <GuideChecklist
            v-if="guide.checklist.length > 0"
            :items="guide.checklist"
            :template="template"
            class="guide-page__section"
          />
        </div>

        <!-- Kategorisi olmayan rehberde (categorySlug: null) ilgili ürünler ve kategori bağlantısı yok -->
        <div v-if="hasCategory" :id="GUIDE_PRODUCTS_ID" class="guide-page__products">
          <section v-if="relatedError" class="guide-page__block" aria-labelledby="guide-products-title">
            <h2 id="guide-products-title" class="guide-page__block-title">Bu rehberle ilgili ürünler</h2>
            <ErrorState
              title="Ürünler yüklenemedi"
              :message="relatedErrorMessage"
              :loading="relatedStatus === 'pending'"
              @retry="refreshRelated()"
            />
          </section>
          <section
            v-else-if="!relatedLoading && relatedProducts.length === 0"
            class="guide-page__block"
            aria-labelledby="guide-products-title"
          >
            <h2 id="guide-products-title" class="guide-page__block-title">Bu rehberle ilgili ürünler</h2>
            <EmptyState
              variant="plain"
              title="Bu kategoride şu an listelenen ürün yok"
              description="Diğer ürün gruplarımıza göz atabilirsiniz."
              action-label="Tüm ürünler"
              action-to="/products"
            />
          </section>
          <ProductCarousel
            v-else
            title="Bu rehberle ilgili ürünler"
            :products="relatedProducts"
            :loading="relatedLoading"
            :link-to="categoryPath"
            link-label="Tümünü gör"
          />
        </div>

        <!-- Yeni şablon: aksesuarlar, bakım ürünleri ve SSS kartları (bölüm çubuğu bunların sonuna kadar yapışık kalır) -->
        <div v-if="teaserSlides.length > 0" class="guide-page__teasers">
          <FeatureSlider :banners="teaserSlides" label="Bu rehberle ilgili sayfalar" />
        </div>
      </div>

      <!-- Profilo eski şablonu: sayfa sonunda üç görselli bağlantı kartı (aksesuarlar, bakım, SSS) — klonda diğer rehberler -->
      <GuideRelated v-if="!isSpotlight && otherGuides.length > 0" :guides="otherGuides" class="guide-page__related" />
    </template>

    <template v-else>
      <header class="guide-page__header">
        <h1 class="guide-page__title">{{ ERROR_TITLE }}</h1>
      </header>
      <div class="guide-page__inner">
        <ErrorState
          title="Rehber yüklenemedi"
          :message="errorMessage"
          :loading="status === 'pending'"
          @retry="refresh()"
        />
      </div>
    </template>

    <!-- Yeni şablon öbür spotlight sayfaları gibi 4'lü bilgi kartlarıyla, eski şablon 3'lü servis şeridiyle biter -->
    <InfoCardsSection v-if="isSpotlight" class="guide-page__cards" />
    <GuideServiceStrip v-else class="guide-page__service" />
  </article>
</template>

<style scoped>
/*
 * Sayfa yalnız iskeleti kurar: blokların genişliği, araları, başlık + banner, giriş ve ilgili ürün başlığı. Bölümlerin,
 * kartların ve şeritlerin iç görünümü bileşenlerindedir.
 *
 * Profilo eski rehber şablonu: içerik layout kabının kenar boşluğunu yok sayar (negatif kenar), bloklar
 * min(1050px, %97,27) genişlikte ortalanır → kenar 375: 5, 768: 10.5, 1024: 14, 1440: 195, 2560: 755px.
 */
.guide-page {
  min-width: 0;
  margin-inline: calc(-1 * var(--container-wide-pad));
}

.guide-page__header,
.guide-page__inner,
.guide-page__related,
.guide-page__service {
  width: min(65.625rem, 97.27%);
  margin-inline: auto;
}

/* ---- Başlık: header'ın 50px (≥720 102px) altında mavi h1 25/32.5; layout'un üst boşluğu (48 / 64 / 80px) düşülür ---- */
.guide-page__header {
  margin-top: calc(3.125rem - var(--info-section-space, 3rem));
}

.guide-page .guide-page__title {
  margin: 0;
  color: var(--color-brand);
  font-size: 1.5625rem;
  font-weight: var(--fw-semibold);
  line-height: 1.3;
  text-wrap: balance;
}

.guide-page__banner {
  position: relative;
  left: calc(50% - 50vw);
  width: 100vw;
  margin-top: 1.875rem;
}

.guide-page__banner-image {
  display: block;
  width: 100%;
}

/* ---- Gövde: bannerdan 20px (≥720 40px) sonra giriş → içindekiler → bölümler (aralar 40px) ---- */
.guide-page__inner {
  display: flex;
  flex-direction: column;
  gap: 2.5rem;
  margin-top: 1.25rem;
}

/* İçindekiler girişin 50px altında (sütun aralığı 40 + 10px), bölümlerden 40px önce (Profilo) */
.guide-page__toc {
  margin-top: 0.625rem;
}

.guide-page__content,
.guide-page__products {
  min-width: 0;
}

/* ---- Giriş: mavi başlık 20/26 → 22/28.6, altında 30×2px turuncu çizgi (Profilo h2::after) ---- */
.guide-page .guide-page__heading {
  position: relative;
  margin: 0 0 1.25rem;
  color: var(--color-brand);
  font-size: var(--fs-lg);
  font-weight: var(--fw-semibold);
  line-height: 1.3;
}

.guide-page .guide-page__heading::after {
  content: '';
  position: absolute;
  bottom: -0.625rem;
  left: 0;
  width: 1.875rem;
  height: 2px;
  background: var(--color-primary);
}

.guide-page .guide-page__lead {
  margin: 0;
  color: var(--color-text);
  font-size: var(--fs-md);
  line-height: 1.5rem;
}

/* ---- Bölümler ve ilgili ürünler (hata / boş durum bölümleri bu kabın içinde; Profilo'da yok) ---- */
.guide-page__section,
.guide-page__products {
  /* html scroll-padding-top (header payı) üzerine küçük bir nefes payı */
  scroll-margin-top: var(--space-4);
}

.guide-page__section + .guide-page__section {
  margin-top: 2.5rem;
}

.guide-page .guide-page__block-title {
  margin: 0 0 var(--space-4);
  color: var(--color-brand);
  font-size: var(--fs-lg);
  font-weight: var(--fw-semibold);
  line-height: 1.3;
}

/* .prose (info layout) liste/başlık/bağlantı kuralları içteki bileşenlere sızmasın */
.guide-page :is(.guide-page__tabs, .guide-page__products, .guide-page__teasers, .guide-page__cards) {
  line-height: var(--lh-normal);
}

.guide-page__tabs :deep(ul),
.guide-page__products :deep(ul),
.guide-page__cards :deep(ul) {
  margin: 0;
  padding-left: 0;
  list-style: none;
}

.guide-page__tabs :deep(li + li),
.guide-page__products :deep(li + li),
.guide-page__cards :deep(li + li) {
  margin-top: 0;
}

.guide-page__products :deep(a),
.guide-page__teasers :deep(a),
.guide-page__cards :deep(a) {
  text-decoration: none;
}

.guide-page__products :deep(h3) {
  margin-bottom: 0;
}

.guide-page__teasers :deep(h3),
.guide-page__cards :deep(h3) {
  margin: 0;
}

/* ---- Sayfa sonu (eski şablon): diğer rehberler son bloktan 40px sonra; servis şeridi ona bitişik (kartların altında
   zaten 30px var), kart yoksa 40px sonra; footer'a 40px ---- */
.guide-page__related,
.guide-page__service {
  margin-top: var(--space-10);
}

.guide-page__service {
  margin-bottom: 2.5rem;
}

.guide-page__related + .guide-page__service {
  margin-top: 0;
}

@media (min-width: 720px) {
  .guide-page__header {
    margin-top: calc(6.375rem - var(--info-section-space, 4rem));
  }

  .guide-page__inner {
    margin-top: 2.5rem;
  }

  .guide-page .guide-page__heading,
  .guide-page .guide-page__block-title {
    font-size: 1.375rem;
  }
}

/*
 * ==== Yeni (spotlight) şablon ====
 * Kurallar eski şablonunkilerden sonra gelir ve aynı özgüllükte onları geçersiz kılar. Bölümler arası 32 / 64 / 80px,
 * öbür bloklar arası `--info-section-space` (48 / 64 / 80px).
 */
.guide-page--spotlight {
  /* Kahraman alanı doğrudan header'ın altında: layout'un üst boşluğu geri alınır; içerik kabın kendi kenarında kalır */
  margin-top: calc(-1 * var(--info-section-space, 3rem));
  margin-inline: 0;
}

/* Gövde: giriş → bölüm çubuğu → bölümler → ilgili ürünler → kartlar; aralar 32 / 64 / 80px */
.guide-page--spotlight .guide-page__inner {
  gap: var(--space-8);
  width: 100%;
  margin-top: var(--info-section-space, 3rem);
}

/* Bölüm çubuğu ve kart kaydırıcısı ekranın iki kenarına uzanır (kabın kenar boşluğu geri alınır; ≥1200 aşağıda) */
.guide-page__tabs,
.guide-page__teasers {
  margin-inline: calc(-1 * var(--container-wide-pad));
}

/* Çubuklu rehberde kaydırma çizgisi zaten çubuğun altındadır (GuideTabBar) → ek nefes payı yok */
.guide-page__tabs ~ .guide-page__content .guide-page__section,
.guide-page__tabs ~ .guide-page__products {
  scroll-margin-top: 0;
}

/* Son bölümden kartlara 2X, kartlardan footer'a X (info layout'undaki kart bandıyla aynı) */
.guide-page__cards {
  margin-block: calc(2 * var(--info-section-space, 3rem)) var(--info-section-space, 3rem);
}

.guide-page--spotlight .guide-page__section + .guide-page__section {
  margin-top: var(--space-8);
}

/* Başlıklar bölümlerinkiyle aynı (GuideSectionBlock): koyu, çizgisiz, 24/32 → ≥1200 32/40 */
.guide-page--spotlight :is(.guide-page__heading, .guide-page__block-title) {
  margin-bottom: var(--space-2);
  color: var(--color-text);
  font-size: var(--fs-xl);
  line-height: 2rem;
}

.guide-page--spotlight .guide-page__heading::after {
  content: none;
}

.guide-page--spotlight .guide-page__lead {
  font-size: var(--fs-sm);
  line-height: 1.25rem;
}

@media (min-width: 720px) {
  .guide-page--spotlight .guide-page__inner {
    gap: var(--info-section-space, 4rem);
  }

  .guide-page--spotlight .guide-page__section + .guide-page__section {
    margin-top: var(--info-section-space, 4rem);
  }
}

@media (min-width: 1200px) {
  /* Geniş ekranda içerik kabı ortalıdır → çubuğun kenar boşluğu ekran genişliğinden hesaplanır. Kartların üçü de kaba
     sığdığından kaydırıcı uzamaz (100vw klasik kaydırma çubuğunu da saydığı için kartlar 7.5px dışarı taşardı) */
  .guide-page__tabs {
    margin-inline: calc(50% - 50vw);
  }

  .guide-page--spotlight :is(.guide-page__heading, .guide-page__block-title) {
    margin-bottom: var(--space-4);
    font-size: var(--fs-3xl);
    line-height: 2.5rem;
  }
}

/* ≥1600 (Profilo geniş ekran): gövde metni 16/24 */
@media (min-width: 1600px) {
  .guide-page--spotlight .guide-page__lead {
    font-size: var(--fs-md);
    line-height: 1.5rem;
  }
}
</style>
