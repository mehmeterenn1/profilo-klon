<script setup lang="ts">
/**
 * /buying-guides — Satın Alma Rehberleri (info layout + `infoHero`; routeRules prerender → SSG, dev'de SSR).
 *
 * Profilo deseni: InfoHero (h1, Profilo'nun "Satın Alma Rehberleri" bannerı) → giriş (H1 ölçeğinde, Profilo'daki gibi
 * birkaç satıra yayılan h2 + kısa açıklama; en çok 42rem → ≥1200 60rem) → Profilo listesindeki sırayla 13 metin / görsel
 * satırı (GuideCard: satır başlığı, metni ve bağlantı metni veriden — `cardTitle` / `intro` / `cardCta`; <1200 alt alta,
 * ≥1200 dönüşümlü iki sütun; satırlar arası 32 → 64 → 80px).
 * - Banner kırpımı: dar ekranlarda (dikey sahne) görselin bulaşık makinesi bölümü, ≥1200'de sağdaki "Oh be Profilo
 *   yapmış!" yazısı görünür kalır — `image-position` değeri sayfadaki `--guides-hero-x` özelliğinden gelir.
 * Kırıntı, rehber sayısı, "Her rehberde neler var?" kartları, yönlendirme kutusu ve not kutusu Profilo'da olmadığı
 * için yok; eğitim amaçlı klon notu footer'dadır.
 * Veri: GET /api/guides (useAsyncData + useApi). Durumlar: yükleniyor (iskelet satırlar) → hata (ErrorState +
 * "Tekrar dene") → boş (EmptyState) → satırlar.
 * Rehber metinleri özgündür; sayısal değerler sitenin kataloğuyla (products.json) tutarlıdır.
 */
import type { ApiResponse, BuyingGuideSummary } from '~/types'

definePageMeta({ layout: 'info', infoHero: true, fluidRoot: true })

const HERO_IMAGE = '/images/banners/hero-satin-alma-rehberleri.webp'
const HERO_ALT =
  'Profilo ürünlerinden kolaj: ankastre fırın ve mikrodalga, çamaşır ve kurutma makinesi, buzdolabı, ocak, bulaşık makinesi ve “Oh be Profilo yapmış!” yazısı'
const SKELETON_KEYS = [1, 2] as const

const api = useApi()

const { data, error, status, refresh } = await useAsyncData('buying-guides', () =>
  api<ApiResponse<BuyingGuideSummary[]>>('/guides'),
)

const guides = computed<BuyingGuideSummary[]>(() => data.value?.data ?? [])
const loading = computed(() => status.value === 'pending' && !data.value)
const errorMessage = computed(() => getApiErrorMessage(error.value, 'Rehberler yüklenemedi. Lütfen tekrar deneyin.'))

useSeo(() => ({
  title: GUIDES_TITLE,
  description:
    'Buzdolabından klimaya, ocaktan televizyona: kapasite, ölçü, enerji ve kurulum konularında seçimi kolaylaştıran satın alma rehberleri ve sık sorulan sorular.',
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
      :image-alt="HERO_ALT"
      :image-width="1599"
      :image-height="619"
      image-position="var(--guides-hero-x) 50%"
    />

    <div class="guides-page__body">
      <section class="guides-page__intro" aria-labelledby="guides-intro-title">
        <h2 id="guides-intro-title" class="guides-page__intro-title">
          Yeni bir ev aleti alırken hangi özelliklere bakmanız gerektiğini ürün gruplarına ayrılmış rehberlerde adım adım
          anlattık
        </h2>
        <p class="guides-page__lead">
          Buzdolabından klimaya, ocaktan televizyona kadar yeni bir ürün seçerken nelere bakmanız gerektiğini adım adım
          anlatan rehberler: karşılaştırma tabloları, ölçü ve kurulum notları, pratik ipuçları ve satın almadan önce
          gözden geçirebileceğiniz bir kontrol listesi.
        </p>
      </section>

      <div v-if="loading" class="guides-page__loading" aria-busy="true">
        <p class="visually-hidden" role="status">Rehberler yükleniyor</p>
        <div v-for="key in SKELETON_KEYS" :key="key" class="guides-page__skeleton" aria-hidden="true">
          <BaseSkeleton variant="rect" height="auto" class="guides-page__skeleton-media" />
          <div class="guides-page__skeleton-text">
            <BaseSkeleton width="70%" :height="32" />
            <BaseSkeleton :lines="3" />
            <BaseSkeleton width="7rem" :height="20" />
          </div>
        </div>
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

      <ul v-else class="guides-page__list" aria-labelledby="guides-intro-title">
        <li v-for="(guide, index) in guides" :key="guide.slug" class="guides-page__item">
          <GuideCard :guide="guide" :heading-level="3" :reverse="index % 2 === 1" />
        </li>
      </ul>
    </div>
  </article>
</template>

<style scoped>
.guides-page {
  /* InfoHero image-position'ın yatay değeri: dikey sahnede bulaşık makinesi bölümü, ≥1200 sağdaki yazı */
  --guides-hero-x: 57%;

  min-width: 0;
}

/* Kahramanın altında bölüm boşluğu (info layout X: 48 → 64 → 80px); giriş, satırlar arasıyla aynı aralıkta */
.guides-page__body {
  display: flex;
  flex-direction: column;
  gap: var(--space-8);
  padding-top: var(--info-section-space, var(--space-12));
}

/* ---- Giriş: h2 sayfa başlığı ölçeğinde (36/44 → 42/56 → 64/72), açıklama 14/20 → 16/24 → 20/28;
   başlık → açıklama 4 / 8 / 12px, genişlik sınırı yok → 42rem → 60rem (Profilo) ---- */
.guides-page__intro {
  display: flex;
  flex-direction: column;
  gap: var(--space-1);
}

.guides-page__intro > * {
  margin: 0;
}

.guides-page__intro-title {
  color: var(--color-text);
  font-size: var(--fs-4xl);
  font-weight: var(--fw-semibold);
  line-height: 2.75rem;
  text-wrap: balance;
  hyphens: auto;
}

.guides-page__lead {
  color: var(--color-text);
  font-size: var(--fs-sm);
  line-height: 1.25rem;
}

/* ---- Rehber satırları ---- */
.guides-page__list {
  display: flex;
  flex-direction: column;
  gap: var(--space-8);
  margin: 0;
  padding: 0;
  list-style: none;
}

.guides-page__list > .guides-page__item {
  margin: 0;
  padding: 0;
}

/* ---- İskelet (GuideCard satırının biçimi) ---- */
.guides-page__loading {
  display: flex;
  flex-direction: column;
  gap: var(--space-8);
}

.guides-page__skeleton {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
}

.guides-page__skeleton-media {
  aspect-ratio: 16 / 9;
}

.guides-page__skeleton-text {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
}

@media (min-width: 720px) {
  .guides-page__body,
  .guides-page__list,
  .guides-page__loading {
    gap: var(--space-16);
  }

  .guides-page__intro {
    gap: var(--space-2);
    max-width: 42rem;
  }

  .guides-page__intro-title {
    font-size: var(--fs-5xl);
    line-height: 3.5rem;
  }

  .guides-page__lead {
    font-size: var(--fs-md);
    line-height: 1.5rem;
  }
}

@media (min-width: 1200px) {
  .guides-page {
    --guides-hero-x: 90%;
  }

  .guides-page__body,
  .guides-page__list,
  .guides-page__loading {
    gap: var(--space-20);
  }

  .guides-page__intro {
    gap: var(--space-3);
    max-width: 60rem;
  }

  .guides-page__intro-title {
    font-size: 4rem;
    line-height: 4.5rem;
  }

  .guides-page__lead {
    font-size: var(--fs-lg);
    line-height: 1.75rem;
  }

  /* İskelet de GuideCard gibi ≥1200 iki sütun (görsel sağda) */
  .guides-page__skeleton {
    flex-direction: row;
    gap: var(--space-6);
  }

  .guides-page__skeleton-media,
  .guides-page__skeleton-text {
    flex: 1 1 0;
  }

  .guides-page__skeleton-media {
    order: 1;
  }
}
</style>
