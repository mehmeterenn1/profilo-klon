<script setup lang="ts">
/**
 * /buying-guides/:slug — satın alma rehberi (info layout + `infoHero`; routeRules prerender → SSG, dev'de SSR).
 *
 * Yapı: InfoHero (rehber görseli + h1) → kırıntı (Ana Sayfa › Satın Alma Rehberleri › başlık) → okuma süresi,
 * güncelleme tarihi ve kategori bağlantısı → özet → [1200px+: içerik | yapışkan "Bu rehberde"] bölümler (h2,
 * paragraflar, kendi kabında yatay kayan tablo, ipucu kutusu, ilgili kategori/seri bağlantıları) → kontrol listesi →
 * "Bu rehberle ilgili ürünler" (ProductCarousel) → "Diğer rehberler" (GuideCard) → eğitim amaçlı içerik notu.
 *
 * - Bilinmeyen slug → API 404 → fatal 404 hata sayfası (brand/[slug] deseni). Diğer hatalarda ErrorState + yeniden dene
 *   (noindex; kırıntıda rehber listesi bağlantılı kalır). Yeniden deneme başarılı olunca ilgili ürünler de çekilir.
 * - İlk render deterministik: okuma süresi ve tarih veriden gelir (`formatGuideDate` Date/Intl kullanmaz); içindekiler
 *   vurgusu (activeId) yalnız istemcide, onMounted içinde IntersectionObserver ile hesaplanır.
 * - İlgili ürünler yalnız istemcide çekilir (`server: false`): SSG çıktısına derleme anındaki fiyat/stok gömülmez.
 * - JSON-LD: Article + BreadcrumbList (useHead, anahtarlı script'ler).
 */
import type { ApiResponse, BuyingGuide, BuyingGuideSummary, PaginatedResponse, ProductListMeta, ProductSummary } from '~/types'

definePageMeta({ layout: 'info', infoHero: true })

const RELATED_LIMIT = 8
/** Rehber yüklenemediğinde (API hatası) başlık, kırıntının son öğesi ve sayfa başlığı */
const ERROR_TITLE = 'Satın Alma Rehberi'

const api = useApi()
const route = useRoute()
const config = useRuntimeConfig()
const catalog = useCatalogStore()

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

// ---- Diğer rehberler (sunucuda da çekilir → SSG çıktısında yer alır; gezinmeyi bekletmez) ----
const { data: listData } = useLazyAsyncData('buying-guide-others', () => api<ApiResponse<BuyingGuideSummary[]>>('/guides'))
const otherGuides = computed(() => pickOtherGuides(listData.value?.data ?? [], slug.value, 3))

// ---- İlgili ürünler (yalnız istemcide) ----
// `immediate` bilinçli olarak açık (varsayılan): rehber ilk denemede yüklenemeyip "Tekrar dene" ile gelirse anahtar
// değişir ve Nuxt yeni anahtarı yalnız immediate açıkken çeker (kapalıyken ürün iskeleti sonsuza dek kalıyordu).
// Kategori henüz yokken istek atılmaz; null döner.
const relatedCategory = computed(() => guide.value?.categorySlug ?? '')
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
// Hata görünümünde de rehber listesi bağlantılı kalır; son öğe (geçerli sayfa) genel "Satın Alma Rehberi" olur
const breadcrumb = computed(() => buildGuideBreadcrumb(guide.value ?? { title: ERROR_TITLE }))
const readingTime = computed(() => (guide.value ? formatGuideReadingTime(guide.value.readingMinutes) : ''))
const updatedText = computed(() => (guide.value ? formatGuideDate(guide.value.updatedAt) : ''))
const category = computed(() => (guide.value ? catalog.categoryBySlug(guide.value.categorySlug) : null))
const categoryPath = computed(() => `/category/${encodeURIComponent(relatedCategory.value)}`)

function categoryLabel(categorySlug: string): string | undefined {
  return catalog.categoryBySlug(categorySlug)?.name
}

/** Tablo genişliği: dar ekranda sütun başına ~7rem altına inmez → kendi kabında yatay kayar (sayfa taşmaz) */
function tableMinWidth(columns: number): string {
  return `${Math.max(2, columns) * 7}rem`
}

// ---- İçindekiler vurgusu: okunan bölüm (yalnız istemci) ----
const activeId = ref('')
let observer: IntersectionObserver | null = null

function observeSections(): void {
  observer?.disconnect()
  observer = null
  if (typeof IntersectionObserver === 'undefined' || toc.value.length === 0) return
  const visible = new Set<string>()
  observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) visible.add(entry.target.id)
        else visible.delete(entry.target.id)
      }
      const current = toc.value.find((item) => visible.has(item.id))
      if (current) activeId.value = current.id
    },
    // Görünüm alanının üst bandı (header altından ekranın ~%40'ına kadar) "okunan bölüm" sayılır
    { rootMargin: '-72px 0px -60% 0px' },
  )
  for (const item of toc.value) {
    const element = document.getElementById(item.id)
    if (element) observer.observe(element)
  }
}

onMounted(observeSections)
watch(toc, () => {
  activeId.value = ''
  void nextTick(observeSections)
})
onBeforeUnmount(() => {
  observer?.disconnect()
  observer = null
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
  <article v-if="guide" class="info-page guide-page">
    <InfoHero
      :title="guide.title"
      :image="guide.image"
      :image-alt="guide.imageAlt"
      :image-width="guide.imageWidth"
      :image-height="guide.imageHeight"
    />

    <Breadcrumb :items="breadcrumb" class="info-page__breadcrumb" />

    <div class="guide-page__intro">
      <p class="guide-page__meta">
        <span class="guide-page__meta-item">
          <BaseIcon name="clock" :size="18" class="guide-page__meta-icon" />
          <span>{{ readingTime }}</span>
        </span>
        <span class="guide-page__meta-item">
          <BaseIcon name="calendar" :size="18" class="guide-page__meta-icon" />
          <span>Güncelleme: <time :datetime="guide.updatedAt">{{ updatedText }}</time></span>
        </span>
        <span v-if="category" class="guide-page__meta-item">
          <BaseIcon name="tag" :size="18" class="guide-page__meta-icon" />
          <span>Kategori: <NuxtLink :to="categoryPath" class="guide-page__meta-link">{{ category.name }}</NuxtLink></span>
        </span>
      </p>
      <p class="guide-page__lead">{{ guide.summary }}</p>
    </div>

    <div class="guide-page__layout">
      <div class="guide-page__aside">
        <GuideToc :items="toc" :active-id="activeId" placement="aside" class="guide-page__toc" />
      </div>

      <div class="guide-page__content">
        <section
          v-for="section in guide.sections"
          :id="section.id"
          :key="section.id"
          class="guide-section"
          :aria-labelledby="`${section.id}-baslik`"
        >
          <h2 :id="`${section.id}-baslik`" class="guide-section__title">{{ section.title }}</h2>
          <p v-for="(paragraph, index) in section.paragraphs" :key="index" class="guide-section__text">{{ paragraph }}</p>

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
            <p class="guide-tips__title">
              <BaseIcon name="info" :size="20" class="guide-tips__icon" />
              <span>{{ section.tips.length > 1 ? 'İpuçları' : 'İpucu' }}</span>
            </p>
            <ul class="guide-tips__list">
              <li v-for="(tip, tipIndex) in section.tips" :key="tipIndex" class="guide-tips__item">{{ tip }}</li>
            </ul>
          </div>

          <div v-if="section.links && section.links.length > 0" class="guide-links">
            <p :id="`${section.id}-baglantilar`" class="guide-links__label">İlgili sayfalar</p>
            <ul class="guide-links__list" :aria-labelledby="`${section.id}-baglantilar`">
              <li v-for="link in section.links" :key="link.to" class="guide-links__item">
                <NuxtLink :to="link.to" class="guide-links__link">
                  <span>{{ link.label }}</span>
                  <BaseIcon name="chevron-right" :size="16" :stroke-width="2" />
                </NuxtLink>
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
          <p class="guide-checklist__intro">Mağazaya gitmeden ya da siparişi onaylamadan önce bu soruları yanıtlayın:</p>
          <ul class="guide-checklist__list">
            <li v-for="(item, itemIndex) in guide.checklist" :key="itemIndex" class="guide-checklist__item">{{ item }}</li>
          </ul>
        </section>
      </div>
    </div>

    <div :id="GUIDE_PRODUCTS_ID" class="guide-page__products">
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

    <section v-if="otherGuides.length > 0" :id="GUIDE_OTHERS_ID" class="guide-page__block" aria-labelledby="guide-others-title">
      <h2 id="guide-others-title" class="guide-page__block-title">Diğer rehberler</h2>
      <ul class="guide-grid">
        <li v-for="item in otherGuides" :key="item.slug" class="guide-grid__item">
          <GuideCard :guide="item" :heading-level="3" :category-label="categoryLabel(item.categorySlug)" />
        </li>
      </ul>
      <p class="guide-page__all">
        <NuxtLink :to="GUIDES_PATH" class="guide-page__all-link">
          <span>Tüm satın alma rehberleri</span>
          <BaseIcon name="chevron-right" :size="18" :stroke-width="2" />
        </NuxtLink>
      </p>
    </section>

    <AlertBox :live="false" variant="info" title="Eğitim amaçlı örnek içerik" class="guide-page__note">
      <p>
        Bu rehber, eğitim amaçlı hazırlanan bir klon sitenin özgün örnek içeriğidir. Sayısal değerler sitenin
        kataloğundaki ürünlere dayanır; kurulum ve kullanım ayrıntılarında ürünün kendi kılavuzunu esas alın.
      </p>
    </AlertBox>
  </article>

  <article v-else class="info-page guide-page guide-page--error">
    <Breadcrumb :items="breadcrumb" class="info-page__breadcrumb" />
    <h1 class="guide-page__error-title">{{ ERROR_TITLE }}</h1>
    <ErrorState title="Rehber yüklenemedi" :message="errorMessage" @retry="refresh()" />
  </article>
</template>

<style scoped>
/* ---- Ortak bilgi sayfası parçaları (info layout .prose alanı içinde) ---- */
.info-page {
  min-width: 0;
}

.info-page__breadcrumb {
  margin-top: var(--space-4);
}

.info-page__breadcrumb :deep(.breadcrumb__list) {
  margin: 0;
  padding-left: 0;
}

.info-page__breadcrumb :deep(.breadcrumb__item) {
  margin-top: 0;
}

.info-page__breadcrumb :deep(a) {
  text-decoration: none;
}

/* ---- Giriş: okuma süresi, tarih, kategori + özet ---- */
.guide-page__intro {
  max-width: 48rem;
  margin-top: var(--space-6);
}

.guide-page__meta {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-2) var(--space-6);
  margin: 0;
  color: var(--color-text-secondary);
  font-size: var(--fs-sm);
  line-height: var(--lh-normal);
}

.guide-page__meta-item {
  display: inline-flex;
  align-items: center;
  gap: var(--space-2);
}

.guide-page__meta-icon {
  flex-shrink: 0;
  color: var(--color-primary);
}

.guide-page__meta time {
  color: var(--color-text);
  font-weight: var(--fw-semibold);
}

.guide-page__meta .guide-page__meta-link {
  font-weight: var(--fw-semibold);
  text-underline-offset: 0.2em;
}

.guide-page .guide-page__lead {
  margin: var(--space-4) 0 0;
  color: var(--color-text);
  font-size: var(--fs-lg);
  line-height: var(--lh-normal);
}

/* ---- İçerik + içindekiler ---- */
.guide-page__layout {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: var(--space-8);
  margin-top: var(--space-8);
}

.guide-page__content {
  min-width: 0;
}

/* ---- Bölümler ---- */
.guide-section {
  /* html scroll-padding-top (header payı) üzerine küçük bir nefes payı */
  scroll-margin-top: var(--space-4);
}

.guide-section + .guide-section {
  margin-top: var(--space-10);
}

.guide-page .guide-section__title {
  margin: 0;
  color: var(--color-text);
  font-size: var(--fs-xl);
  font-weight: var(--fw-semibold);
  line-height: var(--lh-tight);
}

.guide-page .guide-section__text {
  max-width: 46rem;
  margin: var(--space-3) 0 0;
}

/* ---- Tablo: kendi kabında yatay kayar ---- */
.guide-table {
  /* cqi birimi için: başlık metni kabın görünen genişliğinde kırılır */
  container-type: inline-size;
  max-width: 100%;
  margin-top: var(--space-5);
  overflow-x: auto;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-sm);
  overscroll-behavior-x: contain;
}

.guide-table__table {
  width: 100%;
  min-width: var(--guide-table-min, 0);
  border-collapse: collapse;
  font-size: var(--fs-sm);
  line-height: var(--lh-normal);
}

.guide-table__caption {
  padding: var(--space-3) var(--space-4);
  border-bottom: 1px solid var(--color-border);
  color: var(--color-text);
  font-weight: var(--fw-semibold);
  text-align: left;
  caption-side: top;
}

/* Dar ekranda tablo yana kayarken başlık kesilmesin: görünen alanda kalır ve kap genişliğinde satır kırar */
.guide-table__caption-text {
  position: sticky;
  left: var(--space-4);
  display: inline-block;
  max-width: calc(100cqi - 2 * var(--space-4));
}

.guide-table th,
.guide-table td {
  padding: var(--space-3) var(--space-4);
  border-bottom: 1px solid var(--color-border);
  text-align: left;
  vertical-align: top;
}

.guide-table thead th {
  background: var(--color-surface-alt);
  font-weight: var(--fw-semibold);
}

.guide-table tbody th {
  font-weight: var(--fw-semibold);
}

.guide-table tbody tr:last-child > th,
.guide-table tbody tr:last-child > td {
  border-bottom: 0;
}

/* ---- İpucu kutusu ---- */
.guide-tips {
  max-width: 46rem;
  margin-top: var(--space-5);
  padding: var(--space-4) var(--space-5);
  border-left: 4px solid var(--color-primary);
  border-radius: var(--radius-sm);
  background: var(--color-primary-soft);
}

.guide-tips .guide-tips__title {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  margin: 0;
  color: var(--color-text);
  font-weight: var(--fw-bold);
  line-height: var(--lh-tight);
}

.guide-tips__icon {
  flex-shrink: 0;
  color: var(--color-primary-strong);
}

.guide-tips .guide-tips__list {
  margin: var(--space-2) 0 0;
  padding-left: var(--space-5);
  list-style: disc;
}

.guide-tips .guide-tips__item {
  margin: 0;
  line-height: var(--lh-normal);
}

.guide-tips .guide-tips__item + .guide-tips__item {
  margin-top: var(--space-2);
}

/* ---- İlgili sayfa bağlantıları ---- */
.guide-links {
  margin-top: var(--space-5);
}

.guide-links .guide-links__label {
  margin: 0;
  color: var(--color-text-secondary);
  font-size: var(--fs-sm);
  font-weight: var(--fw-semibold);
}

.guide-links .guide-links__list {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-2) var(--space-3);
  margin: var(--space-2) 0 0;
  padding: 0;
  list-style: none;
}

.guide-links .guide-links__item {
  margin: 0;
}

.guide-links .guide-links__link {
  display: inline-flex;
  align-items: center;
  gap: var(--space-1);
  min-height: 2.75rem;
  padding: 0 var(--space-3) 0 var(--space-4);
  border: 1px solid var(--color-border-strong);
  border-radius: var(--radius-pill);
  color: var(--color-brand);
  font-size: var(--fs-sm);
  font-weight: var(--fw-semibold);
  line-height: var(--lh-tight);
  text-decoration: none;
  transition:
    border-color var(--transition-fast),
    background-color var(--transition-fast);
}

@media (hover: hover) {
  .guide-links .guide-links__link:hover {
    border-color: var(--color-brand);
    background: var(--color-surface-alt);
  }
}

/* ---- Kontrol listesi ---- */
.guide-page .guide-checklist {
  margin-top: var(--space-12);
  padding: var(--space-6) var(--space-5);
  border-radius: var(--radius-sm);
  background: var(--color-surface-alt);
}

.guide-page .guide-checklist__intro {
  margin: var(--space-2) 0 0;
  color: var(--color-text-secondary);
}

.guide-checklist .guide-checklist__list {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: var(--space-3) var(--space-8);
  margin: var(--space-5) 0 0;
  padding: 0;
  list-style: none;
}

.guide-checklist .guide-checklist__item {
  position: relative;
  margin: 0;
  padding-left: var(--space-8);
  line-height: var(--lh-normal);
}

/* Turuncu onay işareti (Profilo Dünyası sayfasındaki liste deseni) */
.guide-checklist__item::before {
  position: absolute;
  top: 0.4em;
  left: var(--space-1);
  width: 0.875rem;
  height: 0.5rem;
  border-bottom: 2px solid var(--color-primary);
  border-left: 2px solid var(--color-primary);
  content: '';
  transform: rotate(-45deg);
}

/* ---- Alt bloklar: ilgili ürünler, diğer rehberler ---- */
.guide-page__products,
.guide-page__block {
  margin-top: var(--space-12);
  scroll-margin-top: var(--space-4);
}

.guide-page .guide-page__block-title {
  margin: 0 0 var(--space-4);
  font-size: var(--fs-xl);
  font-weight: var(--fw-semibold);
  line-height: var(--lh-tight);
}

/* .prose (info layout) liste/başlık/bağlantı kuralları ürün kartlarına sızmasın */
.guide-page__products {
  line-height: var(--lh-normal);
}

.guide-page__products :deep(ul) {
  margin: 0;
  padding-left: 0;
  list-style: none;
}

.guide-page__products :deep(li + li) {
  margin-top: 0;
}

.guide-page__products :deep(a) {
  text-decoration: none;
}

.guide-page__products :deep(h3) {
  margin-bottom: 0;
}

.guide-grid {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: var(--space-8) var(--space-6);
  margin: 0;
  padding: 0;
  list-style: none;
}

.guide-grid > .guide-grid__item {
  min-width: 0;
  margin: 0;
}

.guide-page .guide-page__all {
  margin: var(--space-6) 0 0;
}

.guide-page__all .guide-page__all-link {
  display: inline-flex;
  align-items: center;
  gap: var(--space-1);
  min-height: 2.75rem;
  font-weight: var(--fw-semibold);
  text-decoration: none;
}

@media (hover: hover) {
  .guide-page__all .guide-page__all-link:hover {
    text-decoration: underline;
    text-underline-offset: 0.2em;
  }
}

.guide-page__note {
  margin-top: var(--space-12);
}

/* ---- Hata durumu (görsel yok → başlık header'ın altına yapışmasın) ---- */
.guide-page--error {
  padding-top: var(--space-6);
}

.guide-page--error .guide-page__error-title {
  margin: var(--space-6) 0 var(--space-6);
  font-size: var(--fs-3xl);
  line-height: var(--lh-tight);
}

@media (min-width: 720px) {
  .guide-section + .guide-section {
    margin-top: var(--space-12);
  }

  .guide-page .guide-section__title,
  .guide-page .guide-page__block-title {
    font-size: var(--fs-2xl);
  }

  .guide-page .guide-checklist {
    padding: var(--space-8);
  }

  .guide-checklist .guide-checklist__list {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .guide-page__products,
  .guide-page__block {
    margin-top: var(--space-16);
  }

  .guide-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (min-width: 1200px) {
  /* İçerik solda, içindekiler sağda yapışkan yan sütunda */
  .guide-page__layout {
    grid-template-columns: minmax(0, 1fr) 18.5rem;
    column-gap: var(--space-16);
    margin-top: var(--space-10);
  }

  .guide-page__aside {
    grid-row: 1;
    grid-column: 2;
  }

  .guide-page__content {
    grid-row: 1;
    grid-column: 1;
  }

  .guide-page__toc {
    position: sticky;
    top: calc(var(--header-height-compact) + var(--space-6));
  }

  .guide-grid {
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: var(--space-10) var(--space-8);
  }
}
</style>
