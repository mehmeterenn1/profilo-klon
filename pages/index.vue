<script setup lang="ts">
/**
 * Ana sayfa (SSR, default layout) — Profilo bölüm sırası:
 * HeroBanner → "Öne Çıkan Yenilikler" (CampaignSlider) → "Hangi ürünü arıyorsunuz?" (CategoryShowcase)
 * → özellik kartları (FeatureSlider) → "Sizin için seçtiklerimiz" (ProductCarousel) → "Benim Profilom" (PromoBlock)
 * → bilgi kartları (InfoCardsSection).
 *
 * Veri: her bölüm kendi anahtarlı useAsyncData çağrısıyla paralel çekilir; bir bölümün hatası sayfayı düşürmez
 * (o bölümde ErrorState + "Tekrar dene" ya da bölüm gizlenir). Ürün önerileri `lazy` yüklenir (istemci gezinmesinde
 * iskelet kartlar görünür). Tüm istekler başarısızsa tek bir sayfa düzeyi hata durumu gösterilir.
 */
import type { ApiResponse, Banner, Campaign, Category, PaginatedResponse } from '~/types'

definePageMeta({ layout: 'default' })

const api = useApi()
const config = useRuntimeConfig()

// Ürün önerileri sayfanın alt kısmında: istemci gezinmesini bekletmez (lazy), SSR'da yine sunucuda çizilir.
const recommended = useProducts({ sort: 'recommended', limit: 10 }, { key: 'home-recommended', lazy: true })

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
    api<PaginatedResponse<Campaign>>('/campaigns', { query: { active: 'true', limit: 12 } }),
  ),
  useAsyncData('home-categories', () => api<ApiResponse<Category[]>>('/categories', { query: { home: 'true' } })),
])

const heroBanners = computed(() => hero.data.value?.data ?? [])
const featureBanners = computed(() => features.data.value?.data ?? [])
const promoBanner = computed<Banner | null>(() => promo.data.value?.data[0] ?? null)
const activeCampaigns = computed(() => campaigns.data.value?.data ?? [])
const homeCategories = computed(() => categories.data.value?.data ?? [])

const recommendedLoading = computed(() => recommended.status.value === 'pending' || recommended.status.value === 'idle')

/** API tamamen erişilemezse bölüm bölüm altı hata yerine tek bir hata durumu */
const allFailed = computed(
  () =>
    [hero, features, promo, campaigns, categories].every((section) => Boolean(section.error.value)) &&
    Boolean(recommended.error.value),
)

const retryingAll = ref(false)

async function retryAll(): Promise<void> {
  if (retryingAll.value) return
  retryingAll.value = true
  try {
    await Promise.all([
      hero.refresh(),
      features.refresh(),
      promo.refresh(),
      campaigns.refresh(),
      categories.refresh(),
      recommended.refresh(),
    ])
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
        :retry-label="retryingAll ? 'Deneniyor…' : 'Tekrar dene'"
        @retry="retryAll"
      />
    </div>

    <template v-else>
      <HeroBanner v-if="heroBanners.length > 0" :banners="heroBanners" aria-label="Öne çıkan ürünler ve fırsatlar" />

      <div class="home-page__container home-page__sections">
        <!-- Öne Çıkan Yenilikler -->
        <CampaignSlider v-if="activeCampaigns.length > 0" :campaigns="activeCampaigns" title="Öne Çıkan Yenilikler" />
        <ErrorState
          v-else-if="campaigns.error.value"
          title="Kampanyalar yüklenemedi"
          :message="errorMessage(campaigns.error.value)"
          @retry="campaigns.refresh()"
        />

        <!-- Hangi ürünü arıyorsunuz? -->
        <CategoryShowcase v-if="homeCategories.length > 0" :categories="homeCategories" title="Hangi ürünü arıyorsunuz?" />
        <ErrorState
          v-else-if="categories.error.value"
          title="Kategoriler yüklenemedi"
          :message="errorMessage(categories.error.value)"
          @retry="categories.refresh()"
        />

        <!-- Özellik kartları (görünür başlıksız; Profilo'daki gibi) -->
        <FeatureSlider v-if="featureBanners.length > 0" :banners="featureBanners" />

        <!-- Sizin için seçtiklerimiz -->
        <ProductCarousel
          v-if="!recommended.error.value"
          title="Sizin için seçtiklerimiz"
          :products="recommended.products.value"
          :loading="recommendedLoading"
          link-to="/products"
          link-label="Tüm ürünler"
        />
        <ErrorState
          v-else
          title="Ürün önerileri yüklenemedi"
          :message="errorMessage(recommended.error.value)"
          @retry="recommended.refresh()"
        />

        <!-- Benim Profilom -->
        <PromoBlock v-if="promoBanner" :banner="promoBanner" />

        <!-- Bilgi kartları -->
        <InfoCardsSection class="home-page__info" />
      </div>
    </template>
  </div>
</template>

<style scoped>
.home-page {
  padding-bottom: var(--space-12);
}

/* Profilo içerik kapsayıcısı: en fazla 87.5rem (iç boşluk dahil), yan boşluk 1 / 2 / 3rem */
.home-page__container {
  width: 100%;
  max-width: 87.5rem;
  margin-inline: auto;
  padding-inline: var(--space-4);
}

.home-page__sections {
  display: flex;
  flex-direction: column;
  gap: var(--space-12);
  padding-top: var(--space-10);
}

.home-page__failed {
  padding-block: var(--space-10);
}

@media (min-width: 720px) {
  .home-page__container {
    padding-inline: var(--space-8);
  }

  .home-page__sections {
    gap: var(--space-16);
    padding-top: var(--space-12);
  }
}

@media (min-width: 1200px) {
  .home-page {
    padding-bottom: var(--space-20);
  }

  .home-page__container {
    padding-inline: var(--space-12);
  }

  .home-page__sections {
    gap: var(--space-20);
    padding-top: var(--space-20);
  }

  /* Profilo ana sayfa bölüm başlıkları masaüstünde 32px, içerikle arası 48px */
  .home-page__sections :deep(.section-header) {
    margin-bottom: var(--space-12);
  }

  .home-page__sections :deep(.section-header__title) {
    font-size: var(--fs-3xl);
  }

  .home-page__info {
    margin-top: var(--space-20);
  }
}
</style>
