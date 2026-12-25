<script setup lang="ts">
/**
 * /buying-guides/:slug — satın alma rehberi (info layout; routeRules prerender → SSG, dev'de SSR).
 *
 * Profilo'da rehberler iki şablondadır; hangisinin çizileceği veriden gelir (`BuyingGuide.template`):
 *
 * 1) `spotlight` — yeni şablon (buzdolabı, derin dondurucu, kurutma makinesi, ankastre / solo farkı, SSS): /contact ve
 *    /about ile aynı ritim. Header'ın hemen altında tam genişlik kahraman görseli ve sol altta beyaz kutuda h1
 *    (InfoHero, görsel `banner`) → giriş → yapışkan bölüm çubuğu (TabNav `segment`) → 1304px genişlikte bölümler →
 *    kontrol listesi → ilgili ürünler → yönlendirme kartları (`teasers`; FeatureSlider) → sonda 4'lü bilgi kartları.
 *    Kontrol listesi ve ilgili ürünler Profilo'da yoktur (klonun eki). Bloklar ve bölümler arası 32 / 64 / 80px.
 *    - Bölüm çubuğu tam genişliktedir, kompakt header'ın altına yapışır ve gövdenin (kartlar dahil) sonuna kadar kalır.
 *      Okunan bölümün sekmesi vurgulanır: üst kenarı, sekmeye tıklanınca oturacağı çizgiyi geçmiş son bölüm.
 *    - Bölüm: koyu 24/32 → ≥1200 32/40 başlık (çizgisiz), 14/20 → ≥1600 16/24 gövde; metin + görsel satırı <1200 alt alta
 *      (görsel üstte), ≥1200 metin 616 + görsel 640px; tablosu ve ipucu olmayan satırda bağlantılar da metin
 *      sütunundadır. `level: 'sub'` üstteki bölümün alt satırıdır (h3, aynı görünüm, sekmesi yok), `level: 'group'`
 *      altındaki satırları toplayan sayfa başlığı ölçüsünde h2'dir (36/44 → 42/56 → 64/72).
 *    - Girişi olmayan rehber (`introTitle: null`: ankastre / solo farkı, SSS) Profilo'daki gibi doğrudan satırlarla başlar:
 *      giriş ve bölüm çubuğu çizilmez.
 *    Bu sayfalar Profilo'nun öbür spotlight sayfaları gibi akışkan kök kullanır (useHead → `root-fluid`).
 *
 * 2) `classic` — eski şablon (varsayılan; ör. /tr/one-cikanlar/camasir-makinesi-rehberi). Aşağıdaki ayrıntılar bu
 *    şablonundur; bölüm yapısı (tablo, ipuçları, bağlantılar, kaydırıcı) iki şablonda da aynıdır.
 *
 * Kök yazı boyutu her genişlikte 16px (akışkan kök yok): 1050px ortalı sütun (dar ekranda genişliğin %97,27'si → 375: 5,
 * 768: 10.5, 1024: 14px kenar); header'ın 102px (mobilde 50px) altında mavi h1 (25/32.5) → 30px sonra tam genişlik
 * banner (doğal oranında: çoğu 2400×929, davlumbaz 16:9; kendi bannerı olmayan klima rehberinde "Satın Alma Rehberleri"
 * bannerı) → giriş (h2 + `intro`) → 50px sonra gri düğme görünümlü
 * içindekiler (GuideToc; Profilo'daki gibi çoğu rehberde görünür başlıksız — erişilebilir adı "Bu rehberde" —, yalnız
 * `tocTitle` olan rehberlerde, ör. bulaşık makinesi ve ocak, mavi liste başlığıyla) → bölümler → kontrol listesi →
 * "Bu rehberle ilgili ürünler" (ProductCarousel; yalnız kategorisi olan rehberlerde) → sayfa sonunda üç görselli
 * bağlantı kartı (diğer rehberler) → 3'lü servis yönlendirme şeridi → footer.
 * - Profilo eski şablonunda layout'un 4'lü bilgi kartları yoktur: `definePageMeta({ infoCards: false })`. Meta sayfa
 *   dosyası için sabittir; spotlight rehberde kartları sayfa kendisi çizer (InfoCardsSection).
 * - Bloklar (bölümler, kontrol listesi, ilgili ürünler, sayfa sonu kartları) Profilo'daki gibi her genişlikte 40px
 *   arayla.
 * - Sayfa sonu kartları (Profilo teaser'ı; görsel + 20/26 mavi başlık + 2 satır özet + turuncu "› Keşfedin"; her kartın
 *   altında 30px): <600 alt alta (görsel tam genişlik, 20px sonra metin), 600–899 yatay kart (görsel solda yarım
 *   genişlik), ≥900 üç sütun (1440: 3 × 330, 30px ara; görsel ve metin sütunun %1.389'u kadar kaydırılmış).
 * - Servis şeridi (Müşteri Hizmetleri, Tüm Ürünler, Kampanyalar; 100×100 ikon + turuncu başlık + metin + "› Ayrıntılı
 *   Bilgi"): <900 alt alta (üst/alt 20px, aralar 40px), ≥900 üç eşit yükseklikte sütun (üst/alt 40px); footer'a 40px.
 * - Ek kırılımlar 600 / 900px Profilo eski şablonundandır (bu sayfaya özgü izinli kırılımlar).
 * - Bölümler: mavi h2 (16/20.8 → ≥720 18/23.4, altında 30×2px turuncu çizgi), paragraf 16/24. Görselli bölüm Profilo'nun
 *   metin + görsel satırıdır: ≥720 iki eşit sütun (ara min(30px, 2.734vw) → 1440: 510 + 30 + 510), görsel taraf
 *   satırdan satıra değişir (ilki `firstMediaSide` tarafında — çamaşır makinesi rehberinde Profilo'daki gibi solda —,
 *   yoksa sağda); <720 görsel üstte, 20px sonra metin. Tek görsel düz 16:9 resim; birden çok
 *   görsel ince çerçeveli kaydırıcı (dikey iç boşluk 10 → sütun ≥430px'te 20px; 70×70 şeffaf önceki / sonraki okları,
 *   döngülü; nokta yok). Tablo, ipuçları ve ilgili sayfa bağlantıları satırın altında tam genişliktedir (tablo kendi
 *   kabında yatay kayar); görselsiz bölümde de aynı sırayla (başlık → paragraflar → tablo → ipuçları → bağlantılar).
 * - Kırıntı, okuma süresi / tarih / kategori satırı, yapışkan yan içindekiler ve not kutusu Profilo'da olmadığı için yok.
 *
 * - Bilinmeyen slug → API 404 → fatal 404 hata sayfası (brand/[slug] deseni). Diğer hatalarda ErrorState + yeniden dene
 *   (noindex). Yeniden deneme başarılı olunca ilgili ürünler de çekilir.
 * - İlk render deterministik: bölüm çubuğunda ilk sekme etkindir (okunan bölüm yalnız istemcide, kaydırmayla
 *   hesaplanır); kaydırıcılar ilk görselle başlar.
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
  GuideSection,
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
/** Bölüm görselinin genişliği: eski şablon ≥720 yarım sütun, yeni şablon ≥1200 640px */
const MEDIA_SIZES = {
  classic: '(min-width: 1200px) 510px, (min-width: 720px) 50vw, 100vw',
  spotlight: '(min-width: 1200px) 640px, 100vw',
} as const satisfies Record<GuideTemplate, string>
/** Sayfa sonu kartı görselinin genişliği: ≥900 sütun (~325px), 600–899 kartın yarısı, <600 tam genişlik */
const MORE_SIZES = '(min-width: 900px) 330px, (min-width: 600px) 50vw, 100vw'

interface GuideServiceLink {
  title: string
  text: string
  to: string
  image: string
}

/** Profilo eski şablonunun servis yönlendirme şeridi (görseller gerçek sitedeki 100×100 ikonlar, metinler klona özgü) */
const SERVICE_LINKS: readonly GuideServiceLink[] = [
  {
    title: 'Müşteri Hizmetleri',
    text: 'Servis talebi, onarım takibi ve sık sorulan sorular için müşteri hizmetleri sayfamıza hemen göz atın.',
    to: '/customer-service',
    image: '/images/teasers/musteri-hizmetleri.webp',
  },
  {
    title: 'Tüm Ürünler',
    text: 'Tüm Profilo ürünlerini tek listede inceleyin ve karşılaştırın.',
    to: '/products',
    image: '/images/teasers/tum-urunler.webp',
  },
  {
    title: 'Kampanyalar',
    text: 'Güncel indirim ve fırsatları kampanyalar sayfasında bulun.',
    to: '/campaigns',
    image: '/images/teasers/kampanyalar.webp',
  },
]

const api = useApi()
const route = useRoute()
const config = useRuntimeConfig()

const slug = computed(() => {
  const value = route.params.slug
  return ((Array.isArray(value) ? value[0] : value) ?? '').trim()
})

const { data, error, refresh } = await useAsyncData(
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

/** Tablo genişliği: dar ekranda sütun başına ~7rem altına inmez → kendi kabında yatay kayar (sayfa taşmaz) */
function tableMinWidth(columns: number): string {
  return `${Math.max(2, columns) * 7}rem`
}

// ---- Bölüm görselleri ----
function sectionImages(section: GuideSection): GuideImage[] {
  return section.images ?? []
}

/**
 * Görselli bölümlerde görselin tarafı dönüşümlüdür: ilk görselli bölümde `firstMediaSide` tarafında (yoksa sağda),
 * sonrakinde öbür tarafta ... Küme, görseli solda (başta) duran bölümlerin kimlikleridir.
 */
const mediaStartIds = computed(() => {
  const ids = new Set<string>()
  const startParity = guide.value?.firstMediaSide === 'start' ? 0 : 1
  let count = 0
  for (const section of guide.value?.sections ?? []) {
    if (sectionImages(section).length === 0) continue
    if (count % 2 === startParity) ids.add(section.id)
    count += 1
  }
  return ids
})

/** 4:3–16:9 sahne fotoğrafları kutuyu doldurur; ürün çekimi gibi farklı oranlı görseller kırpılmadan sığdırılır */
function imageFit(image: GuideImage): 'cover' | 'contain' {
  const ratio = image.width / image.height
  return ratio >= 1.3 && ratio <= 1.95 ? 'cover' : 'contain'
}

/**
 * Yeni şablon: tablosu ve ipucu olmayan görselli satırda bağlantılar metnin hemen altındadır; listenin başlığı o zaman
 * yalnız ekran okuyucular içindir (Profilo satırı: başlık, metin, turuncu bağlantı).
 */
function hasInlineLinks(section: GuideSection): boolean {
  if (!isSpotlight.value || sectionImages(section).length === 0 || section.table) return false
  return (section.links?.length ?? 0) > 0 && (section.tips?.length ?? 0) === 0
}

// Kaydırıcı konumları (bölüm kimliğine göre; ilk render'da hepsi ilk görsel)
const slideIndexes = ref<Record<string, number>>({})

function slideIndex(sectionId: string): number {
  return slideIndexes.value[sectionId] ?? 0
}

function moveSlide(section: GuideSection, step: number): void {
  const count = sectionImages(section).length
  if (count < 2) return
  const next = (slideIndex(section.id) + step + count) % count
  slideIndexes.value = { ...slideIndexes.value, [section.id]: next }
}

// ---- Bölüm çubuğu (yeni şablon): okunan bölümün sekmesi (yalnız istemci) ----
const tabs = computed<TabNavItem[]>(() =>
  isSpotlight.value ? toc.value.map((item) => ({ id: item.id, label: item.title, href: `#${item.id}` })) : [],
)
const readingId = ref('')
/** İlk bölüme gelinene kadar (ve ilk render'da) ilk sekme etkindir */
const activeTab = computed(() => readingId.value || (tabs.value[0]?.id ?? ''))

/** Çizgiye tam oturan bölüm, alt piksel yuvarlamasında "henüz gelinmedi" sayılmasın (px) */
const LINE_TOLERANCE = 2

/**
 * Okunan bölüm: üst kenarı, sekmesine tıklanınca oturacağı çizgiyi (html `scroll-padding-top` + bölümün
 * `scroll-margin-top` değeri) geçmiş son bölüm. Böylece tıklanan sekme ile vurgulanan sekme her genişlikte aynıdır.
 */
function updateReadingSection(): void {
  if (tabs.value.length === 0) return
  const headerSpace = Number.parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0
  let current = ''
  for (const { id } of tabs.value) {
    const section = document.getElementById(id)
    if (!section) continue
    const line = headerSpace + (Number.parseFloat(getComputedStyle(section).scrollMarginTop) || 0)
    if (section.getBoundingClientRect().top > line + LINE_TOLERANCE) break
    current = id
  }
  readingId.value = current
}

/** Tıklanan sekmeye kayarken yol üstündeki bölümlerin sekmeleri işaretlenmez; kaydırma bitince yeniden bakılır */
const spy = useScrollSpyLock(updateReadingSection)

function onTabSelect(id: string): void {
  readingId.value = id
  spy.lock()
}

let frame = 0
/** Kaydırınca ve pencere boyutu değişince (metin yeniden akar, kaydırma olayı gelmez) */
function scheduleReadingUpdate(): void {
  if (frame !== 0) return
  frame = window.requestAnimationFrame(() => {
    frame = 0
    if (!spy.isLocked()) updateReadingSection()
  })
}

onMounted(() => {
  updateReadingSection()
  window.addEventListener('scroll', scheduleReadingUpdate, { passive: true })
  window.addEventListener('resize', scheduleReadingUpdate, { passive: true })
})
// Rehber sonradan gelirse ("Tekrar dene") ya da değişirse: kaydırıcılar başa döner, okunan bölüm yeniden hesaplanır
watch(guide, () => {
  slideIndexes.value = {}
  readingId.value = ''
  void nextTick(updateReadingSection)
})
onBeforeUnmount(() => {
  window.removeEventListener('scroll', scheduleReadingUpdate)
  window.removeEventListener('resize', scheduleReadingUpdate)
  if (frame !== 0) window.cancelAnimationFrame(frame)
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
          <p class="guide-section__text guide-page__lead">{{ introText }}</p>
        </section>

        <!-- İçindekiler: yeni şablonda yapışkan bölüm çubuğu, eski şablonda düğme görünümlü bağlantı listesi -->
        <div v-if="tabs.length > 0" class="guide-page__tabs">
          <TabNav :tabs="tabs" :active="activeTab" variant="segment" aria-label="Bu rehberde" @select="onTabSelect" />
        </div>
        <GuideToc
          v-else-if="!isSpotlight"
          :items="toc"
          :title="guide.tocTitle"
          :show-title="guide.tocTitle !== undefined"
          class="guide-page__toc"
        />

        <div class="guide-page__content">
          <section
            v-for="section in guide.sections"
            :id="section.id"
            :key="section.id"
            class="guide-section"
            :class="{
              'guide-section--group': section.level === 'group',
              'guide-section--media': sectionImages(section).length > 0,
              'guide-section--media-start': mediaStartIds.has(section.id),
              'guide-section--inline-links': hasInlineLinks(section),
            }"
            :aria-labelledby="`${section.id}-baslik`"
          >
            <div class="guide-section__body">
              <component
                :is="section.level === 'sub' ? 'h3' : 'h2'"
                :id="`${section.id}-baslik`"
                class="guide-section__title"
              >
                {{ section.title }}
              </component>
              <p v-for="(paragraph, index) in section.paragraphs" :key="index" class="guide-section__text">
                {{ paragraph }}
              </p>
              <ul v-if="section.bullets" class="guide-section__bullets">
                <li v-for="(bullet, index) in section.bullets" :key="index" class="guide-section__bullet">{{ bullet }}</li>
              </ul>
            </div>

            <!-- Profilo metin + görsel satırı: tek görsel düz, birden çok görsel kaydırıcı -->
            <div v-if="sectionImages(section).length === 1" class="guide-section__media">
              <BaseImage
                v-for="image in sectionImages(section)"
                :key="image.src"
                :src="image.src"
                :alt="image.alt"
                :width="image.width"
                :height="image.height"
                ratio="16/9"
                :fit="imageFit(image)"
                :sizes="MEDIA_SIZES[template]"
                class="guide-section__image"
              />
            </div>
            <div v-else-if="sectionImages(section).length > 1" class="guide-section__media">
              <div
                class="guide-slider"
                role="region"
                aria-roledescription="carousel"
                :aria-label="`${section.title}: görseller`"
                :data-testid="`guide-slider-${section.id}`"
              >
                <div class="guide-slider__viewport">
                  <!-- Slaytlar liste değil: <li>'ye role="group" verilemez (SliderTrack ve ProductGallery ile aynı işaretleme). -->
                  <div class="guide-slider__track" :style="{ transform: `translateX(-${slideIndex(section.id) * 100}%)` }">
                    <div
                      v-for="(image, imageIndex) in sectionImages(section)"
                      :key="image.src"
                      class="guide-slider__slide"
                      role="group"
                      aria-roledescription="slayt"
                      :aria-label="`${imageIndex + 1} / ${sectionImages(section).length}`"
                      :aria-hidden="imageIndex === slideIndex(section.id) ? undefined : 'true'"
                    >
                      <BaseImage
                        :src="image.src"
                        :alt="image.alt"
                        :width="image.width"
                        :height="image.height"
                        ratio="16/9"
                        :fit="imageFit(image)"
                        :sizes="MEDIA_SIZES[template]"
                        class="guide-section__image"
                      />
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  class="guide-slider__arrow guide-slider__arrow--prev"
                  aria-label="Önceki görsel"
                  @click="moveSlide(section, -1)"
                >
                  <BaseIcon name="chevron-left-long" :size="40" :stroke-width="1" />
                </button>
                <button
                  type="button"
                  class="guide-slider__arrow guide-slider__arrow--next"
                  aria-label="Sonraki görsel"
                  @click="moveSlide(section, 1)"
                >
                  <BaseIcon name="chevron-right-long" :size="40" :stroke-width="1" />
                </button>
                <p class="visually-hidden" aria-live="polite" aria-atomic="true">
                  Görsel {{ slideIndex(section.id) + 1 }} / {{ sectionImages(section).length }}
                </p>
              </div>
            </div>

            <div
              v-if="section.table"
              class="guide-table"
              role="region"
              :aria-labelledby="`${section.id}-tablo`"
              tabindex="0"
            >
              <table class="guide-table__table" :style="{ '--guide-table-min': tableMinWidth(section.table.columns.length) }">
                <caption :id="`${section.id}-tablo`" class="guide-table__caption">
                  <span class="guide-table__caption-text">{{ section.table.caption }}</span>
                </caption>
                <thead>
                  <tr>
                    <th v-for="column in section.table.columns" :key="column" scope="col">{{ formatGuideTableCell(column) }}</th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-for="(row, rowIndex) in section.table.rows" :key="rowIndex">
                    <template v-for="(cell, cellIndex) in row" :key="cellIndex">
                      <th v-if="cellIndex === 0" scope="row">{{ formatGuideTableCell(cell) }}</th>
                      <td v-else>{{ formatGuideTableCell(cell) }}</td>
                    </template>
                  </tr>
                </tbody>
              </table>
            </div>

            <div v-if="section.tips && section.tips.length > 0" class="guide-tips">
              <component :is="section.level === 'sub' ? 'h4' : 'h3'" class="guide-tips__title">
                {{ section.tips.length > 1 ? 'İpuçları' : 'İpucu' }}
              </component>
              <ul class="guide-tips__list">
                <li v-for="(tip, tipIndex) in section.tips" :key="tipIndex" class="guide-tips__item">{{ tip }}</li>
              </ul>
            </div>

            <div v-if="section.links && section.links.length > 0" class="guide-links">
              <p
                :id="`${section.id}-baglantilar`"
                class="guide-links__label"
                :class="{ 'visually-hidden': hasInlineLinks(section) }"
              >
                İlgili sayfalar
              </p>
              <ul class="guide-links__list" :aria-labelledby="`${section.id}-baglantilar`">
                <li v-for="link in section.links" :key="link.to" class="guide-links__item">
                  <NuxtLink :to="link.to" class="guide-links__link">{{ link.label }}</NuxtLink>
                </li>
              </ul>
            </div>
          </section>

          <section
            v-if="guide.checklist.length > 0"
            :id="GUIDE_CHECKLIST_ID"
            class="guide-section guide-checklist"
            aria-labelledby="guide-checklist-title"
          >
            <h2 id="guide-checklist-title" class="guide-section__title">{{ GUIDE_CHECKLIST_TITLE }}</h2>
            <p class="guide-section__text">Mağazaya gitmeden ya da siparişi onaylamadan önce bu soruları yanıtlayın:</p>
            <ul class="guide-checklist__list">
              <li v-for="(item, itemIndex) in guide.checklist" :key="itemIndex" class="guide-checklist__item">{{ item }}</li>
            </ul>
          </section>
        </div>

        <!-- Kategorisi olmayan rehberde (categorySlug: null) ilgili ürünler ve kategori bağlantısı yok -->
        <div v-if="hasCategory" :id="GUIDE_PRODUCTS_ID" class="guide-page__products">
          <section v-if="relatedError" class="guide-page__block" aria-labelledby="guide-products-title">
            <h2 id="guide-products-title" class="guide-page__block-title">Bu rehberle ilgili ürünler</h2>
            <ErrorState title="Ürünler yüklenemedi" :message="relatedErrorMessage" @retry="refreshRelated()" />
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

      <!-- Profilo eski şablonu: sayfa sonunda üç görselli bağlantı kartı (aksesuarlar, bakım, SSS) — klonda diğer rehberler.
           Kartın adı başlığı, açıklaması özeti; "Keşfedin" yalnız görseldir (bağlantının kendisi kartın tamamı). -->
      <section
        v-if="!isSpotlight && otherGuides.length > 0"
        :id="GUIDE_OTHERS_ID"
        class="guide-more"
        aria-labelledby="guide-others-title"
      >
        <h2 id="guide-others-title" class="visually-hidden">Diğer rehberler</h2>
        <ul class="guide-more__list">
          <li v-for="item in otherGuides" :key="item.slug" class="guide-more__item">
            <NuxtLink
              :to="guidePath(item.slug)"
              class="guide-more__link"
              :aria-labelledby="`guide-more-${item.slug}`"
              :aria-describedby="`guide-more-${item.slug}-text`"
            >
              <div class="guide-more__media">
                <BaseImage
                  :src="item.image"
                  alt=""
                  :width="item.imageWidth"
                  :height="item.imageHeight"
                  ratio="16/9"
                  fit="cover"
                  :sizes="MORE_SIZES"
                  class="guide-more__image"
                />
              </div>
              <div class="guide-more__body">
                <h3 :id="`guide-more-${item.slug}`" class="guide-more__title">{{ item.title }}</h3>
                <p :id="`guide-more-${item.slug}-text`" class="guide-more__text">{{ item.summary }}</p>
                <span class="guide-more__cta" aria-hidden="true">
                  <BaseIcon name="chevron-right" :size="10" />
                  <span>Keşfedin</span>
                </span>
              </div>
            </NuxtLink>
          </li>
        </ul>
      </section>
    </template>

    <template v-else>
      <header class="guide-page__header">
        <h1 class="guide-page__title">{{ ERROR_TITLE }}</h1>
      </header>
      <div class="guide-page__inner">
        <ErrorState title="Rehber yüklenemedi" :message="errorMessage" @retry="refresh()" />
      </div>
    </template>

    <!-- Yeni şablon öbür spotlight sayfaları gibi 4'lü bilgi kartlarıyla, eski şablon 3'lü servis şeridiyle biter -->
    <InfoCardsSection v-if="isSpotlight" class="guide-page__cards" />
    <section v-else class="guide-service" aria-labelledby="guide-service-title">
      <h2 id="guide-service-title" class="visually-hidden">Size nasıl yardımcı olabiliriz?</h2>
      <ul class="guide-service__list">
        <li v-for="link in SERVICE_LINKS" :key="link.to" class="guide-service__item">
          <BaseImage :src="link.image" alt="" :width="100" :height="100" fit="contain" class="guide-service__image" />
          <div class="guide-service__body">
            <h3 class="guide-service__title">{{ link.title }}</h3>
            <p class="guide-service__text">{{ link.text }}</p>
            <NuxtLink :to="link.to" class="guide-service__link">
              <BaseIcon name="chevron-right" :size="10" />
              <span>Ayrıntılı Bilgi<span class="visually-hidden">: {{ link.title }}</span></span>
            </NuxtLink>
          </div>
        </li>
      </ul>
    </section>
  </article>
</template>

<style scoped>
/*
 * Profilo eski rehber şablonu: içerik layout kabının kenar boşluğunu yok sayar (negatif kenar), bloklar
 * min(1050px, %97,27) genişlikte ortalanır → kenar 375: 5, 768: 10.5, 1024: 14, 1440: 195, 2560: 755px.
 */
.guide-page {
  min-width: 0;
  margin-inline: calc(-1 * var(--container-wide-pad));
}

.guide-page__header,
.guide-page__inner,
.guide-more,
.guide-service {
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

.guide-page__content {
  min-width: 0;
}

/* ---- Başlıklar: mavi, altında 30×2px turuncu çizgi (Profilo h2::after) ---- */
.guide-page :is(.guide-page__heading, .guide-section__title) {
  position: relative;
  margin: 0 0 1.25rem;
  color: var(--color-brand);
  font-weight: var(--fw-semibold);
  line-height: 1.3;
}

.guide-page :is(.guide-page__heading, .guide-section__title)::after {
  content: '';
  position: absolute;
  bottom: -0.625rem;
  left: 0;
  width: 1.875rem;
  height: 2px;
  background: var(--color-primary);
}

/* Giriş başlığı 20/26 → 22/28.6; bölüm başlığı 16/20.8 → 18/23.4 */
.guide-page .guide-page__heading {
  font-size: var(--fs-lg);
}

.guide-page .guide-section__title {
  font-size: var(--fs-md);
}

.guide-page .guide-section__text {
  margin: 0 0 0.625rem;
  color: var(--color-text);
  font-size: var(--fs-md);
  line-height: 1.5rem;
}

.guide-page .guide-page__lead {
  margin: 0;
}

/* ---- Bölümler ---- */
.guide-section {
  /* html scroll-padding-top (header payı) üzerine küçük bir nefes payı */
  scroll-margin-top: var(--space-4);
}

.guide-section + .guide-section {
  margin-top: 2.5rem;
}

.guide-section__body {
  min-width: 0;
}

.guide-section__body > :last-child {
  margin-bottom: 0;
}

/* Görselli bölüm: <720 görsel üstte, 20px sonra metin; tablo, ipuçları ve bağlantılar ardından (aralar 20px) */
.guide-section--media {
  display: flex;
  flex-direction: column;
  gap: 1.25rem;
}

.guide-section--media .guide-section__media {
  order: -1;
}

.guide-section--media > :is(.guide-table, .guide-tips, .guide-links) {
  margin-top: 0;
}

.guide-section__media {
  min-width: 0;
  /* cqi birimi için: kaydırıcının dikey iç boşluğu sütun genişliğine bağlıdır */
  container-type: inline-size;
}

.guide-section__image {
  display: block;
  width: 100%;
}

/* ---- Kaydırıcı: 1px açık gri çerçeve, dikey iç boşluk 10px (sütun ≥ 430px → 20px), oklar görselin üstünde ---- */
.guide-slider {
  position: relative;
  padding-block: clamp(0.625rem, 100cqi - 26.25rem, 1.25rem);
  border: 1px solid var(--color-border);
  background: var(--color-surface);
}

.guide-slider__viewport {
  overflow: hidden;
}

.guide-page .guide-slider__track {
  display: flex;
  transition: transform 0.4s ease;
}

.guide-page .guide-slider__slide {
  flex: 0 0 100%;
  min-width: 0;
}

.guide-slider__arrow {
  position: absolute;
  top: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 4.375rem;
  height: 4.375rem;
  padding: 0;
  border: 0;
  border-radius: 0;
  background: transparent;
  color: var(--color-brand);
  cursor: pointer;
  transform: translateY(-50%);
  transition: color var(--transition-fast);
}

.guide-slider__arrow--prev {
  left: 1.5625rem;
}

.guide-slider__arrow--next {
  right: 1.5625rem;
}

@media (hover: hover) {
  .guide-slider__arrow:hover {
    color: var(--color-brand-dark);
  }
}

.guide-slider__arrow:focus-visible {
  outline: none;
  box-shadow: var(--focus-ring);
}

/* ---- Tablo: kendi kabında yatay kayar; sade ince çizgiler ---- */
.guide-table {
  /* cqi birimi için: başlık metni kabın görünen genişliğinde kırılır */
  container-type: inline-size;
  max-width: 100%;
  margin-top: 1.25rem;
  overflow-x: auto;
  overscroll-behavior-x: contain;
}

.guide-table:focus-visible {
  outline: none;
  box-shadow: var(--focus-ring);
}

.guide-table__table {
  width: 100%;
  min-width: var(--guide-table-min, 0);
  border-collapse: collapse;
  color: var(--color-text);
  font-size: var(--fs-md);
  line-height: 1.5rem;
}

.guide-table__caption {
  padding: 0 0 0.625rem;
  color: var(--color-brand);
  font-size: var(--fs-md);
  font-weight: var(--fw-semibold);
  line-height: 1.3;
  text-align: left;
  caption-side: top;
}

/* Dar ekranda tablo yana kayarken başlık kesilmesin: görünen alanda kalır ve kap genişliğinde satır kırar */
.guide-table__caption-text {
  position: sticky;
  left: 0;
  display: inline-block;
  max-width: 100cqi;
}

.guide-table th,
.guide-table td {
  padding: var(--space-2) var(--space-4) var(--space-2) 0;
  border-bottom: 1px solid var(--color-border-soft);
  text-align: left;
  vertical-align: top;
}

.guide-table thead th,
.guide-table tbody th {
  font-weight: var(--fw-bold);
}

/* ---- İpuçları ve ilgili sayfalar (16 → 18px mavi, düz liste) ---- */
.guide-tips,
.guide-links {
  margin-top: 1.25rem;
}

.guide-page .guide-tips__title,
.guide-page .guide-links__label {
  margin: 0 0 0.625rem;
  color: var(--color-brand);
  font-size: var(--fs-md);
  font-weight: var(--fw-semibold);
  line-height: 1.3;
}

.guide-page :is(.guide-tips__list, .guide-checklist__list) {
  margin: 0;
  padding-left: var(--space-5);
  list-style: disc;
}

.guide-page :is(.guide-tips__item, .guide-checklist__item) {
  margin: 0;
  color: var(--color-text);
  font-size: var(--fs-md);
  line-height: 1.5rem;
}

.guide-page :is(.guide-tips__item, .guide-checklist__item) + :is(.guide-tips__item, .guide-checklist__item) {
  margin-top: 0.3125rem;
}

.guide-page .guide-links__list {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-2) var(--space-6);
  margin: 0;
  padding: 0;
  list-style: none;
}

.guide-page .guide-links__item {
  margin: 0;
}

.guide-page .guide-links__link {
  color: var(--color-brand);
  font-size: var(--fs-md);
  line-height: 1.5rem;
  text-decoration: underline;
  text-underline-offset: 0.15em;
}

@media (hover: hover) {
  .guide-page .guide-links__link:hover {
    color: var(--color-brand-dark);
  }
}

/* ---- İlgili ürünler (hata / boş durum bölümleri bu kabın içinde; Profilo'da yok) — gövdenin blok aralığıyla ---- */
.guide-page__products {
  min-width: 0;
  scroll-margin-top: var(--space-4);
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

/* ---- Sayfa sonu kartları (Profilo teaser'ı): son bloktan 40px (Profilo'da her genişlikte); her kartın altında 30px
   (son kartla servis şeridi arası da) ---- */
.guide-more {
  margin-top: var(--space-10);
}

.guide-more__list {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  margin: 0;
  padding: 0;
  list-style: none;
}

.guide-more .guide-more__item {
  margin: 0 0 1.875rem;
}

/* <600: görsel tam genişlik, 20px sonra metin */
.guide-more__link {
  display: flex;
  flex-direction: column;
  color: var(--color-brand);
  text-decoration: none;
}

.guide-more__media {
  min-width: 0;
  margin-bottom: 1.25rem;
}

.guide-more__image {
  display: block;
  width: 100%;
}

.guide-more__body {
  min-width: 0;
}

/* Profilo: mavi 20/26 başlık → 20px → 16/24 metin (2 satır) → 10px → turuncu "› Keşfedin" (25px) → 10px */
.guide-more .guide-more__title {
  margin: 0 0 1.25rem;
  color: inherit;
  font-size: var(--fs-lg);
  font-weight: var(--fw-semibold);
  line-height: 1.3;
}

.guide-more .guide-more__text {
  display: -webkit-box;
  margin: 0 0 0.625rem;
  overflow: hidden;
  color: var(--color-text);
  font-size: var(--fs-md);
  line-height: 1.5rem;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
  line-clamp: 2;
}

.guide-more__cta {
  display: flex;
  align-items: center;
  gap: 0.3125rem;
  min-height: 1.5625rem;
  margin-bottom: 0.625rem;
  color: var(--color-primary-strong);
  font-size: var(--fs-md);
  line-height: 1.5rem;
  transition: color var(--transition-profilo);
}

@media (hover: hover) {
  .guide-more__link:hover .guide-more__title {
    color: var(--color-brand-dark);
    text-decoration: underline;
  }

  .guide-more__link:hover .guide-more__cta {
    color: var(--color-primary-dark);
  }
}

.guide-more__link:active .guide-more__cta {
  color: var(--color-primary-pressed);
}

.guide-more__link:focus-visible {
  outline: none;
  box-shadow: var(--focus-ring);
}

/* ---- Servis yönlendirme şeridi (Profilo eski şablon): <900 alt alta, üst/alt 20px, aralar 40px; footer'a 40px ---- */
.guide-service {
  margin-top: var(--space-10);
  margin-bottom: 2.5rem;
  padding-block: 1.25rem;
}

.guide-more + .guide-service {
  margin-top: 0;
}

.guide-service__list {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  row-gap: 2.5rem;
  margin: 0;
  padding: 0;
  list-style: none;
}

/* 100×100 ikon + 15px + metin; kısa metinli kutu en az ikon + 15px yüksekliğinde (Profilo) */
.guide-service .guide-service__item {
  display: flex;
  align-items: flex-start;
  gap: 0.9375rem;
  min-height: 7.1875rem;
  margin: 0;
}

.guide-service__image {
  flex-shrink: 0;
  width: 6.25rem;
  height: 6.25rem;
  object-fit: contain;
}

.guide-service__body {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  align-self: stretch;
  min-width: 0;
}

/* Profilo: turuncu 16/20.8 600 başlık, 20px sonra 16/25.6 metin */
.guide-service .guide-service__title {
  margin: 0;
  color: var(--color-primary-strong);
  font-size: var(--fs-md);
  font-weight: var(--fw-semibold);
  line-height: 1.3;
}

.guide-service .guide-service__text {
  margin: 1.25rem 0 0;
  color: var(--color-text);
  font-size: var(--fs-md);
  line-height: 1.6;
}

/* Metin → bağlantı 10px, altında 10px: dikey iç boşlukla dokunma alanı 44px; ok 10px, etiket 15px içeriden.
   Eşit yükseklikli sütunlarda (≥900) bağlantılar kutunun altında hizalanır. */
.guide-service .guide-service__link {
  display: inline-flex;
  align-items: center;
  gap: 0.3125rem;
  margin-top: auto;
  padding-block: 0.625rem;
  color: var(--color-primary-strong);
  font-size: var(--fs-md);
  line-height: 1.5rem;
  text-decoration: none;
  transition: color var(--transition-profilo);
}

@media (hover: hover) {
  .guide-service .guide-service__link:hover {
    color: var(--color-primary-dark);
    text-decoration: underline;
  }
}

.guide-service .guide-service__link:active {
  color: var(--color-primary-pressed);
}

.guide-service__link:focus-visible {
  outline: none;
  box-shadow: var(--focus-ring);
}

/* 600–899: yatay kart — görsel solda yarım genişlik (sağında kartın %1.389'u boşluk), metin sağda (solunda aynı boşluk) */
@media (min-width: 600px) {
  .guide-more__link {
    flex-direction: row;
    align-items: flex-start;
  }

  .guide-more__media {
    flex: 0 0 50%;
    padding-right: 1.389%;
  }

  .guide-more__body {
    flex: 0 0 50%;
    padding-left: 1.389%;
  }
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

  .guide-page .guide-section__title,
  .guide-table__caption,
  .guide-page .guide-tips__title,
  .guide-page .guide-links__label {
    font-size: 1.125rem;
  }

  /* Görselli bölüm: iki eşit sütun (ara 2 × min(15px, 1.367vw)); görsel sağda, --media-start'ta solda;
     tablo, ipuçları ve bağlantılar satırın altında iki sütunu kaplar */
  .guide-section--media {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    column-gap: min(1.875rem, 2.734vw);
    row-gap: 1.25rem;
    align-items: start;
  }

  .guide-section--media .guide-section__body {
    grid-row: 1;
    grid-column: 1;
  }

  .guide-section--media .guide-section__media {
    grid-row: 1;
    grid-column: 2;
    order: 0;
  }

  .guide-section--media-start .guide-section__body {
    grid-column: 2;
  }

  .guide-section--media-start .guide-section__media {
    grid-column: 1;
  }

  .guide-section--media > :is(.guide-table, .guide-tips, .guide-links) {
    grid-column: 1 / -1;
  }
}

/* ≥900 (Profilo eski şablon): kartlar ve servis şeridi üç sütun — ara kabın %2.856'sı (1440: 30px, 1024: 28.4px);
   kartta görsel sağdan, metin soldan sütunun %1.389'u kadar içeride */
@media (min-width: 900px) {
  .guide-more__list,
  .guide-service__list {
    grid-template-columns: repeat(3, minmax(0, 1fr));
    column-gap: 2.856%;
  }

  .guide-more__link {
    flex-direction: column;
    align-items: stretch;
  }

  .guide-more__media,
  .guide-more__body {
    flex: none;
  }

  /* Profilo 900–1199'da sütun daraldığı için metin 3 satır */
  .guide-more .guide-more__text {
    -webkit-line-clamp: 3;
    line-clamp: 3;
  }

  .guide-service {
    padding-block: 2.5rem;
  }
}

@media (min-width: 1200px) {
  .guide-more .guide-more__text {
    -webkit-line-clamp: 2;
    line-clamp: 2;
  }
}

/*
 * ==== Yeni (spotlight) şablon ====
 * Kurallar eski şablonunkilerden sonra gelir ve aynı özgüllükte onları geçersiz kılar. Ölçüler info layout'un
 * metin / görsel satırlarıyla (`.info-row`) aynıdır: bölümler arası 32 / 64 / 80px, öbür bloklar arası
 * `--info-section-space` (48 / 64 / 80px), bölümün parçaları (metin, tablo, ipuçları, bağlantılar) arası 16 → ≥1200 32px.
 */
.guide-page--spotlight {
  --guide-part-gap: var(--space-4);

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

/* Profilo bölüm çubuğu: kompakt header'ın altına yapışır, gövdenin sonunda bırakır */
.guide-page__tabs {
  position: sticky;
  top: var(--header-height-compact);
  z-index: var(--z-sticky);
  border-bottom: 1px solid var(--color-border-soft);
  background: var(--color-surface);
  box-shadow: var(--shadow-float-hover);
}

/* Yapışan çubuk kaydırma payının içindedir: sekmelerin kaydırma alanı payın altına taşınır, yoksa tarayıcı her Tab'da
   sayfayı yukarı kaydırırdı (AppHeader'daki gibi) */
.guide-page__tabs :deep(.tab-nav__tab) {
  --guide-tab-scroll-shift: calc(var(--scroll-line) - var(--header-height-compact));

  scroll-margin-block: calc(-1 * var(--guide-tab-scroll-shift)) var(--guide-tab-scroll-shift);
}

/* Kâğıtta yapışkan çubuk metnin üstüne basılmasın */
@media print {
  .guide-page__tabs {
    position: static;
  }
}

/* Çubuklu rehberde kaydırma çizgisi (main.css `--scroll-line`) çubuğun altındadır: bölüm de klavyeyle odaklanan öğe de
   arkasında kalmaz. Profilo'da bölümün üstü ekranın 8 / 11 / 11.25rem altında durur. */
:global(html:has(.guide-page__tabs)) {
  --scroll-line: 8rem;
}

.guide-page__tabs ~ .guide-page__content .guide-section,
.guide-page__tabs ~ .guide-page__products {
  scroll-margin-top: 0;
}

/* Son bölümden kartlara 2X, kartlardan footer'a X (info layout'undaki kart bandıyla aynı) */
.guide-page__cards {
  margin-block: calc(2 * var(--info-section-space, 3rem)) var(--info-section-space, 3rem);
}

.guide-page--spotlight .guide-section + .guide-section {
  margin-top: var(--space-8);
}

@media (min-width: 720px) {
  .guide-page--spotlight .guide-page__inner {
    gap: var(--info-section-space, 4rem);
  }

  .guide-page--spotlight .guide-section + .guide-section {
    margin-top: var(--info-section-space, 4rem);
  }

  :global(html:has(.guide-page__tabs)) {
    --scroll-line: 11rem;
  }
}

.guide-page--spotlight :is(.guide-page__heading, .guide-section__title, .guide-page__block-title) {
  margin-bottom: var(--space-2);
  color: var(--color-text);
  font-size: var(--fs-xl);
  line-height: 2rem;
}

.guide-page--spotlight :is(.guide-page__heading, .guide-section__title)::after {
  content: none;
}

/* Büyük grup başlığı: sayfa başlığı ölçüleri (info layout `.info-page__title`) 36/44 → 42/56 → 64/72 */
.guide-page--spotlight .guide-section--group .guide-section__title {
  font-size: var(--fs-4xl);
  line-height: 2.75rem;
  text-wrap: balance;
}

/* Metinsiz grupta satırlar başlıktan tam bir bölüm aralığı sonra başlar */
.guide-page--spotlight .guide-section--group .guide-section__title:last-child {
  margin-bottom: 0;
}

@media (min-width: 720px) {
  .guide-page--spotlight .guide-section--group .guide-section__title {
    max-width: 42rem;
    font-size: var(--fs-5xl);
    line-height: 3.5rem;
  }
}

.guide-page--spotlight :is(.guide-section__text, .guide-tips__item, .guide-checklist__item, .guide-table__table) {
  font-size: var(--fs-sm);
  line-height: 1.25rem;
}

.guide-page--spotlight .guide-section__text:not(:last-child) {
  margin-bottom: var(--space-3);
}

/* Maddeler: turuncu yuvarlak nokta (8px), metin noktanın başından 20px sonra. Nokta kenarlıkla çizilir: zemin rengi
   yüksek karşıtlık modunda ve arka plan grafikleri kapalı baskıda kaybolur */
.guide-page .guide-section__bullets {
  margin: var(--space-6) 0 0;
  padding-left: var(--space-5);
  list-style: none;
}

.guide-page .guide-section__bullet {
  position: relative;
  margin: 0;
  padding-left: var(--space-5);
  color: var(--color-text);
  font-size: var(--fs-sm);
  line-height: 1.25rem;
}

.guide-page .guide-section__bullet + .guide-section__bullet {
  margin-top: var(--space-4);
}

.guide-section__bullet::before {
  content: '';
  position: absolute;
  top: calc(0.5lh - 0.25rem);
  left: 0;
  width: 0.5rem;
  height: 0.5rem;
  border: 0.25rem solid var(--color-primary);
  border-radius: 50%;
}

.guide-page--spotlight :is(.guide-table__caption, .guide-tips__title, .guide-links__label) {
  color: var(--color-text);
  font-size: var(--fs-md);
  line-height: 1.5rem;
}

/* Bağlantılar öbür spotlight sayfalarındaki gibi her genişlikte 16/24, turuncu ve altı çizili (`.info-row__links`) */
.guide-page--spotlight .guide-links__link {
  color: var(--color-primary);
}

@media (hover: hover) {
  .guide-page--spotlight .guide-links__link:hover {
    color: var(--color-primary-dark);
  }
}

/* Metin + görsel satırı: <1200 görsel üstte, 16px sonra metin */
.guide-page--spotlight .guide-section--media {
  display: flex;
  flex-direction: column;
  align-items: stretch;
  gap: var(--guide-part-gap);
}

.guide-page--spotlight .guide-section__media {
  order: -1;
}

.guide-page--spotlight .guide-section:not(.guide-section--media) > :is(.guide-table, .guide-tips, .guide-links) {
  margin-top: var(--guide-part-gap);
}

/* Metnin hemen altındaki bağlantılar <1200 24px sonra (`.info-row__text`) */
.guide-page--spotlight .guide-section--inline-links > .guide-links {
  margin-top: var(--space-2);
}

/* ≥1200: iki eşit sütun, 24px ara; metnin görsele bakan 24px iç boşluğu sütunun içinde (616 + 24 + 24 + 640) */
@media (min-width: 1200px) {
  .guide-page--spotlight {
    --guide-part-gap: var(--space-8);
  }

  /* Geniş ekranda içerik kabı ortalıdır → çubuğun kenar boşluğu ekran genişliğinden hesaplanır. Kartların üçü de kaba
     sığdığından kaydırıcı uzamaz (100vw klasik kaydırma çubuğunu da saydığı için kartlar 7.5px dışarı taşardı) */
  .guide-page__tabs {
    margin-inline: calc(50% - 50vw);
  }

  :global(html:has(.guide-page__tabs)) {
    --scroll-line: 11.25rem;
  }

  .guide-page--spotlight :is(.guide-page__heading, .guide-section__title, .guide-page__block-title) {
    margin-bottom: var(--space-4);
    font-size: var(--fs-3xl);
    line-height: 2.5rem;
  }

  .guide-page--spotlight .guide-section--group .guide-section__title {
    max-width: 60rem;
    font-size: 4rem;
    line-height: 4.5rem;
  }

  .guide-page--spotlight .guide-section__text:not(:last-child) {
    margin-bottom: var(--space-4);
  }

  .guide-page .guide-section__bullets {
    margin-top: var(--space-8);
    padding-left: var(--space-6);
  }

  .guide-page .guide-section__bullet {
    font-size: var(--fs-md);
    line-height: 1.5rem;
  }

  .guide-page--spotlight .guide-section--media {
    display: grid;
    align-items: start;
    gap: var(--guide-part-gap) var(--space-6);
  }

  .guide-page--spotlight .guide-section__media {
    order: 0;
  }

  .guide-page--spotlight .guide-section--media .guide-section__body {
    padding-right: var(--space-6);
  }

  .guide-page--spotlight .guide-section--media-start .guide-section__body {
    padding-right: 0;
    padding-left: var(--space-6);
  }

  /* Bağlantılar metin sütununda: görsel iki satıra yayılır, metin ilk satırda, bağlantılar kalan yerdedir */
  .guide-page--spotlight .guide-section--inline-links {
    grid-template-rows: auto 1fr;
  }

  .guide-page--spotlight .guide-section--inline-links .guide-section__media {
    grid-row: 1 / span 2;
  }

  .guide-page--spotlight .guide-section--inline-links > .guide-links {
    grid-row: 2;
    grid-column: 1;
    margin-top: 0;
    padding-right: var(--space-6);
  }

  .guide-page--spotlight .guide-section--inline-links.guide-section--media-start > .guide-links {
    grid-column: 2;
    padding-right: 0;
    padding-left: var(--space-6);
  }
}

/* ≥1600 (Profilo geniş ekran): gövde metni 16/24 */
@media (min-width: 1600px) {
  .guide-page--spotlight :is(.guide-section__text, .guide-tips__item, .guide-checklist__item, .guide-table__table) {
    font-size: var(--fs-md);
    line-height: 1.5rem;
  }
}
</style>
