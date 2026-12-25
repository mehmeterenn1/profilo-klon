<script setup lang="ts">
/**
 * Ana sayfa (SSR, default layout) — Profilo bölüm sırası:
 * HeroBanner → "Öne Çıkan Yenilikler" (CampaignSlider) → "Hangi ürünü arıyorsunuz?" (CategoryShowcase)
 * → özellik kartları (FeatureSlider) → "Benim Profilom" (PromoBlock) → bilgi kartları (InfoCardsSection).
 * Profilo ana sayfasında ürün rafı yoktur; "Sizin için seçtiklerimiz" (ProductCarousel) bu yüzden kaldırıldı
 * (bileşen kategori/ürün/kampanya sayfalarında kullanılmaya devam eder).
 *
 * Hero: Profilo'da tek, sabit bir görsel vardır (slayt okları/noktaları yok) → `home-hero` banner'larından yalnız ilki
 * gösterilir; HeroBanner birden çok banner alırsa slayt gösterisine döner (veri dosyasındaki diğer banner'lar korunur).
 * Görsel mobilde (<720) dikey, tablette (720–1199) banner'ın `tabletImage` kırpımı (kişiler ortada), masaüstünde yataydır.
 *
 * Yerleşim (Profilo): bölümler şeridi tam genişliktedir; üstte ve altta 48 / 64 / 80px boşluk, bölümler arası 32 / 64 /
 * 80px (mobil / ≥720 / ≥1200). Slider bölümleri (CampaignSlider, FeatureSlider) tam genişlikte kalır — kaydırma alanları
 * sayfa kenarına uzanır, başlıkları içerik kabı hizasındadır; diğer bölümler içerik kabındadır (en fazla 87.5rem, yan
 * boşluk 1 / 2 / 3rem). Bilgi kartları ayrı bir şerittir (InfoCardsSection `padded`: üstte / altta 48 / 64 / 80px).
 *
 * Veri: her bölüm kendi anahtarlı useAsyncData çağrısıyla paralel çekilir; bir bölümün hatası sayfayı düşürmez
 * (o bölümde ErrorState + "Tekrar dene" ya da bölüm gizlenir). Tüm istekler başarısızsa tek bir sayfa düzeyi hata
 * durumu gösterilir.
 */
import type { ApiResponse, Banner, Campaign, Category, PaginatedResponse } from '~/types'

definePageMeta({ layout: 'default', fluidRoot: true })

const api = useApi()
const config = useRuntimeConfig()

const [hero, features, promo, campaigns, categories] = await Promise.all([
  useAsyncData('home-banners-hero', () =>
    api<ApiResponse<Banner[]>>('/banners', { query: { placement: 'home-hero' } }),
  ),
  useAsyncData('home-banners-feature', () =>
    api<ApiResponse<Banner[]>>('/banners', { query: { placement: 'home-feature' } }),
  ),
  useAsyncData('home-banners-promo', () =>
    api<ApiResponse<Banner[]>>('/banners', { query: { placement: 'home-promo' } }),
  ),
  useAsyncData('home-campaigns-active', () =>
    // Profilo slider'ının kampanyaları ve sırası (listing.home); kampanyalar sayfasının satırlarından farklıdır
    api<PaginatedResponse<Campaign>>('/campaigns', { query: { active: 'true', list: 'home', limit: 12 } }),
  ),
  useAsyncData('home-categories', () => api<ApiResponse<Category[]>>('/categories', { query: { home: 'true' } })),
])

/** Profilo'daki gibi tek hero görseli: yalnız ilk banner (slayt kontrolleri çizilmez) */
const heroBanners = computed(() => (hero.data.value?.data ?? []).slice(0, 1))
const featureBanners = computed(() => features.data.value?.data ?? [])
const promoBanner = computed<Banner | null>(() => promo.data.value?.data[0] ?? null)
const activeCampaigns = computed(() => campaigns.data.value?.data ?? [])
const homeCategories = computed(() => categories.data.value?.data ?? [])

/** API tamamen erişilemezse bölüm bölüm altı hata yerine tek bir hata durumu */
const allFailed = computed(() =>
  [hero, features, promo, campaigns, categories].every((section) => Boolean(section.error.value)),
)

const retryingAll = ref(false)

async function retryAll(): Promise<void> {
  if (retryingAll.value) return
  retryingAll.value = true
  try {
    await Promise.all([hero.refresh(), features.refresh(), promo.refresh(), campaigns.refresh(), categories.refresh()])
  } finally {
    retryingAll.value = false
  }
}

function errorMessage(error: unknown): string {
  return getApiErrorMessage(error, 'Bu bölüm şu anda yüklenemedi. Lütfen tekrar deneyin.')
}

useSeo(() => ({
  // ≤65 karakter (utils/seo.ts SEO_TITLE_MAX; Faz 3 KAL-18 — eski başlık 74 karakterdi)
  title: 'Dayanıklı Beyaz Eşya, Ankastre ve Küçük Ev Aletleri | Profilo',
  description:
    'Profilo buzdolabı, çamaşır makinesi, bulaşık makinesi, ankastre ve küçük ev aletlerini inceleyin; güncel kampanyaları ve size özel fırsatları kaçırmayın.',
  image: heroBanners.value[0]?.image,
  path: '/',
}))

// Arama kutusu zengin sonucu (WebSite + SearchAction)
const siteUrl = String(config.public.siteUrl || '').replace(/\/+$/, '')
useHead({
  script: [
    {
      key: 'ld-website',
      type: 'application/ld+json',
      innerHTML: JSON.stringify({
        '@context': 'https://schema.org',
        '@type': 'WebSite',
        name: 'Profilo',
        url: `${siteUrl}/`,
        potentialAction: {
          '@type': 'SearchAction',
          target: `${siteUrl}/search?q={search_term_string}`,
          'query-input': 'required name=search_term_string',
        },
      }),
    },
  ],
})
</script>

<template>
  <div class="home-page">
    <h1 class="visually-hidden">Profilo Dayanıklı Ev Aletleri</h1>

    <div v-if="allFailed" class="home-page__container home-page__failed">
      <ErrorState
        title="Ana sayfa içeriği yüklenemedi"
        :message="errorMessage(hero.error.value)"
        :loading="retryingAll"
        @retry="retryAll"
      />
    </div>

    <template v-else>
      <HeroBanner v-if="heroBanners.length > 0" :banners="heroBanners" aria-label="Öne çıkan ürünler ve fırsatlar" />

      <div class="home-page__sections">
        <!-- Öne Çıkan Yenilikler (tam genişlik: kaydırma alanı sayfa kenarına uzanır) -->
        <CampaignSlider v-if="activeCampaigns.length > 0" :campaigns="activeCampaigns" title="Öne Çıkan Yenilikler" />
        <ErrorState
          v-else-if="campaigns.error.value"
          class="home-page__container"
          title="Kampanyalar yüklenemedi"
          :message="errorMessage(campaigns.error.value)"
          :loading="campaigns.status.value === 'pending'"
          @retry="campaigns.refresh()"
        />

        <!-- Hangi ürünü arıyorsunuz? -->
        <CategoryShowcase
          v-if="homeCategories.length > 0"
          class="home-page__container"
          :categories="homeCategories"
          title="Hangi ürünü arıyorsunuz?"
        />
        <ErrorState
          v-else-if="categories.error.value"
          class="home-page__container"
          title="Kategoriler yüklenemedi"
          :message="errorMessage(categories.error.value)"
          :loading="categories.status.value === 'pending'"
          @retry="categories.refresh()"
        />

        <!-- Özellik kartları (görünür başlıksız; Profilo'daki gibi; tam genişlik) -->
        <FeatureSlider v-if="featureBanners.length > 0" :banners="featureBanners" />

        <!-- Benim Profilom -->
        <div v-if="promoBanner" class="home-page__container">
          <PromoBlock :banner="promoBanner" />
        </div>
      </div>

      <!-- Bilgi kartları: Profilo'da ayrı şerit -->
      <InfoCardsSection class="home-page__container" padded />
    </template>
  </div>
</template>

<style scoped>
/* Profilo içerik kapsayıcısı: en fazla 87.5rem (iç boşluk dahil), yan boşluk 1 / 2 / 3rem */
.home-page__container {
  width: 100%;
  max-width: var(--container-max);
  margin-inline: auto;
  padding-inline: var(--space-4);
}

/* Bölümler şeridi (tam genişlik): üstte ve altta 48px, bölümler arası 32px */
.home-page__sections {
  display: flex;
  flex-direction: column;
  gap: var(--space-8);
  padding-block: var(--space-12);
}

.home-page__failed {
  padding-block: var(--space-10);
}

/* Profilo ana sayfa bölüm başlıkları: 24 / 32px; ≥720 28 / 36px; ≥1200 32 / 40px. İçerikle arası 24 / 32 / 48px */
.home-page__sections :deep(.section-header__title) {
  line-height: 2rem;
}

@media (min-width: 720px) {
  .home-page__container {
    padding-inline: var(--space-8);
  }

  .home-page__sections {
    gap: var(--space-16);
    padding-block: var(--space-16);
  }

  .home-page__sections :deep(.section-header__title) {
    line-height: 2.25rem;
  }
}

@media (min-width: 1200px) {
  .home-page__container {
    padding-inline: var(--space-12);
  }

  .home-page__sections {
    gap: var(--space-20);
    padding-block: var(--space-20);
  }

  .home-page__sections :deep(.section-header) {
    margin-bottom: var(--space-12);
  }

  .home-page__sections :deep(.section-header__title) {
    font-size: var(--fs-3xl);
    line-height: 2.5rem;
  }
}
</style>
