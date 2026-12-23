<script setup lang="ts">
/**
 * /buying-guides — Satın Alma Rehberleri (info layout + `infoHero`; routeRules prerender → SSG, dev'de SSR).
 *
 * Yapı: InfoHero (h1) → kırıntı → kısa giriş → "Tüm rehberler" kart ızgarası (GuideCard; 390: 1, 768: 2, 1440: 4
 * sütun — 4 rehber tek satırda, alttaki 4'lü özet ızgarasıyla aynı ritim) → "Her rehberde neler var?" → kararsız
 * kalanlar için yönlendirme kutusu → eğitim amaçlı içerik notu.
 * Veri: GET /api/guides (useAsyncData + useApi). Durumlar: yükleniyor (iskelet kartlar) → hata (ErrorState +
 * "Tekrar dene") → boş (EmptyState) → ızgara. Kart üst başlığındaki kategori adı katalog store'undan gelir.
 * Rehber metinleri özgündür; sayısal değerler sitenin kataloğuyla (products.json) tutarlıdır.
 */
import type { ApiResponse, BuyingGuideSummary } from '~/types'
import type { IconName } from '~/utils/icons'

definePageMeta({ layout: 'info', infoHero: true })

interface GuideHighlight {
  icon: IconName
  title: string
  text: string
}

const HERO_IMAGE = '/images/banners/hero-camasir.webp'
const SKELETON_KEYS = [1, 2, 3, 4] as const

const highlights: readonly GuideHighlight[] = [
  {
    icon: 'grid',
    title: 'Kapasite tabloları',
    text: 'Hane büyüklüğüne ve kullanım sıklığına göre hangi kapasitenin yeteceğini tek bakışta görün.',
  },
  {
    icon: 'bolt',
    title: 'Enerji ve gürültü',
    text: 'A–G enerji etiketini, yıllık tüketimi ve desibel değerlerini katalogdaki örneklerle karşılaştırın.',
  },
  {
    icon: 'wrench',
    title: 'Ölçü ve kurulum',
    text: 'Yerleşim ölçüleri, havalandırma payı ve elektrik altyapısı için dikkat edilmesi gerekenler.',
  },
  {
    icon: 'check-circle',
    title: 'Kontrol listesi',
    text: 'Her rehberin sonunda, satın almadan önce gözden geçirebileceğiniz kısa bir soru listesi.',
  },
]

const api = useApi()
const catalog = useCatalogStore()

const { data, error, status, refresh } = await useAsyncData('buying-guides', () =>
  api<ApiResponse<BuyingGuideSummary[]>>('/guides'),
)

const guides = computed<BuyingGuideSummary[]>(() => data.value?.data ?? [])
const loading = computed(() => status.value === 'pending' && !data.value)
const errorMessage = computed(() => getApiErrorMessage(error.value, 'Rehberler yüklenemedi. Lütfen tekrar deneyin.'))
const breadcrumb = buildGuideBreadcrumb()

function categoryLabel(slug: string): string | undefined {
  return catalog.categoryBySlug(slug)?.name
}

useSeo(() => ({
  title: GUIDES_TITLE,
  description:
    'Çamaşır makinesi, buzdolabı, bulaşık makinesi ve ankastre fırın-ocak seçerken kapasite, enerji, ölçü ve kurulum için pratik satın alma rehberleri.',
  path: GUIDES_PATH,
  image: HERO_IMAGE,
  // Liste yüklenemediyse (API hatası) hata görünümü dizine eklenmez
  noindex: Boolean(error.value) && guides.value.length === 0,
}))
</script>

<template>
  <article class="info-page guides-page">
    <InfoHero
      :title="GUIDES_TITLE"
      :image="HERO_IMAGE"
      image-alt="Çamaşır odasında üst üste yerleştirilmiş kurutma ve çamaşır makinesinin başında sohbet eden bir çift"
      image-position="76% 50%"
    />

    <Breadcrumb :items="breadcrumb" class="info-page__breadcrumb" />

    <p class="guides-page__lead">
      Yeni bir beyaz eşya ya da ankastre ürün seçerken nelere bakmanız gerektiğini adım adım anlatan rehberler.
      Kapasite tabloları, enerji etiketi örnekleri, ölçü ve kurulum notları her rehberde bir arada; sonunda da satın
      almadan önce gözden geçirebileceğiniz bir kontrol listesi var.
    </p>

    <section class="guides-page__section" aria-labelledby="guides-list-title">
      <h2 id="guides-list-title" class="guides-page__section-title">Tüm rehberler</h2>

      <div v-if="loading" class="guides-page__loading" aria-busy="true">
        <p class="visually-hidden" role="status">Rehberler yükleniyor</p>
        <ul class="guide-grid" aria-hidden="true">
          <li v-for="key in SKELETON_KEYS" :key="key" class="guide-grid__item guide-grid__skeleton">
            <BaseSkeleton variant="rect" height="auto" class="guide-grid__skeleton-media" />
            <BaseSkeleton width="35%" :height="14" />
            <BaseSkeleton width="80%" :height="24" />
            <BaseSkeleton :lines="3" />
            <BaseSkeleton variant="rect" width="8rem" :height="32" radius="999px" />
          </li>
        </ul>
      </div>

      <ErrorState v-else-if="error" title="Rehberler yüklenemedi" :message="errorMessage" @retry="refresh()" />

      <EmptyState
        v-else-if="guides.length === 0"
        icon="file-text"
        title="Henüz yayımlanmış bir rehber yok"
        description="Rehberler hazırlandığında burada listelenecek. Bu sırada ürünleri inceleyebilirsiniz."
        action-label="Ürünlere göz atın"
        action-to="/products"
      />

      <template v-else>
        <p class="guides-page__count">{{ guides.length }} rehber</p>
        <ul class="guide-grid">
          <li v-for="guide in guides" :key="guide.slug" class="guide-grid__item">
            <GuideCard :guide="guide" :heading-level="3" :category-label="categoryLabel(guide.categorySlug)" />
          </li>
        </ul>
      </template>
    </section>

    <section class="guides-page__section" aria-labelledby="guides-highlights-title">
      <h2 id="guides-highlights-title" class="guides-page__section-title">Her rehberde neler var?</h2>
      <ul class="guide-highlights">
        <li v-for="item in highlights" :key="item.title" class="guide-highlights__item">
          <BaseIcon :name="item.icon" :size="32" :stroke-width="1.5" class="guide-highlights__icon" />
          <h3 class="guide-highlights__title">{{ item.title }}</h3>
          <p class="guide-highlights__text">{{ item.text }}</p>
        </li>
      </ul>
    </section>

    <section class="guides-page__help" aria-labelledby="guides-help-title">
      <BaseIcon name="help-circle" :size="36" :stroke-width="1.5" class="guides-page__help-icon" />
      <div class="guides-page__help-text">
        <h2 id="guides-help-title" class="guides-page__help-title">Hâlâ kararsız mısınız?</h2>
        <p>
          Beğendiğiniz modelleri yan yana karşılaştırabilir ya da size en yakın yetkili satıcıda ürünleri yerinde
          inceleyebilirsiniz.
        </p>
      </div>
      <div class="guides-page__help-actions">
        <BaseButton to="/compare" icon-left="compare">Ürünleri karşılaştır</BaseButton>
        <BaseButton variant="outline" to="/stores" icon-left="map-pin">Mağaza bul</BaseButton>
      </div>
    </section>

    <AlertBox :live="false" variant="info" title="Eğitim amaçlı örnek içerik" class="guides-page__note">
      <p>
        Rehberler bu eğitim amaçlı klon site için özgün olarak yazılmıştır; sayısal örnekler sitenin kataloğundaki
        ürünlere dayanır. Kurulum ve kullanım ayrıntılarında ürünün kendi kılavuzunu esas alın.
      </p>
    </AlertBox>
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

.guides-page__lead {
  max-width: 48rem;
  margin: var(--space-6) 0 0;
  color: var(--color-text-secondary);
  font-size: var(--fs-md);
  line-height: var(--lh-normal);
}

/* ---- Bölümler ---- */
.guides-page__section {
  margin-top: var(--space-10);
}

.guides-page__section .guides-page__section-title {
  margin: 0;
  font-size: var(--fs-xl);
  font-weight: var(--fw-semibold);
  line-height: var(--lh-tight);
}

.guides-page__count {
  margin: var(--space-2) 0 0;
  color: var(--color-text-secondary);
  font-size: var(--fs-sm);
}

/* ---- Kart ızgarası: 1 / 2 / 4 sütun (1440'ta 3 sütun 4. kartı tek başına alt satıra bırakıyordu) ---- */
.guide-grid {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: var(--space-8) var(--space-6);
  margin: var(--space-6) 0 0;
  padding: 0;
  list-style: none;
}

.guide-grid > .guide-grid__item {
  min-width: 0;
  margin: 0;
}

.guide-grid__skeleton {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
}

.guide-grid__skeleton-media {
  aspect-ratio: 16 / 9;
  border-radius: var(--radius-md);
}

/* ---- Rehber içeriği özeti ---- */
.guide-highlights {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: var(--space-4);
  margin: var(--space-6) 0 0;
  padding: 0;
  list-style: none;
}

.guide-highlights > .guide-highlights__item {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
  margin: 0;
  padding: var(--space-6) var(--space-5);
  border-radius: var(--radius-sm);
  background: var(--color-surface-alt);
}

.guide-highlights__icon {
  color: var(--color-primary);
}

.guide-highlights .guide-highlights__title {
  margin: var(--space-2) 0 0;
  font-size: var(--fs-lg);
  font-weight: var(--fw-semibold);
  line-height: var(--lh-tight);
}

.guide-highlights__text {
  margin: 0;
  color: var(--color-text-secondary);
  font-size: var(--fs-sm);
  line-height: var(--lh-normal);
}

/* ---- Yönlendirme kutusu (SSS sayfasındaki iletişim kutusu görünümü) ---- */
.guides-page__help {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: var(--space-4);
  margin-top: var(--space-12);
  padding: var(--space-6) var(--space-5);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-sm);
}

.guides-page__help-icon {
  flex-shrink: 0;
  color: var(--color-primary);
}

.guides-page__help-text {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
  color: var(--color-text-secondary);
}

.guides-page__help-text > p {
  margin: 0;
  line-height: var(--lh-normal);
}

.guides-page__help .guides-page__help-title {
  margin: 0;
  color: var(--color-text);
  font-size: var(--fs-lg);
  font-weight: var(--fw-semibold);
  line-height: var(--lh-tight);
}

.guides-page__help-actions {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-3);
}

.guides-page__note {
  margin-top: var(--space-12);
}

@media (min-width: 720px) {
  .guides-page__lead {
    font-size: var(--fs-lg);
  }

  .guides-page__section {
    margin-top: var(--space-12);
  }

  .guides-page__section .guides-page__section-title {
    font-size: var(--fs-2xl);
  }

  .guide-grid,
  .guide-highlights {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .guides-page__help {
    display: grid;
    grid-template-columns: auto minmax(0, 1fr);
    align-items: start;
    column-gap: var(--space-5);
    padding: var(--space-8);
  }

  .guides-page__help-actions {
    grid-column: 2;
  }
}

@media (min-width: 1200px) {
  .guides-page__section {
    margin-top: var(--space-16);
  }

  .guide-grid {
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: var(--space-10) var(--space-6);
  }

  .guide-highlights {
    grid-template-columns: repeat(4, minmax(0, 1fr));
  }

  .guides-page__help {
    grid-template-columns: auto minmax(0, 1fr) auto;
    align-items: center;
  }

  .guides-page__help-actions {
    grid-column: 3;
  }
}
</style>
