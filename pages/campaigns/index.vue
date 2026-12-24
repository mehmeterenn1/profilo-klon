<script setup lang="ts">
/**
 * Kampanyalar sayfası (SSR, default layout).
 *
 * Yapı (Profilo kampanyalar sayfası): başlığın hemen altında tam genişlik hero (sağ altta beyaz kutuda kampanya sloganı
 * ve kısa açıklama) → beyaz bölümde büyük "Kampanyalar" başlığı + dönüşümlü 2 sütun kampanya satırları (CampaignCard
 * row / row-reverse: kenarlıklı kutu, görsel yarım genişlikte, metin alanı tek bağlantı) → bilgi kartları.
 * Profilo'da ekmek kırıntısı, açıklama paragrafı, kanal filtresi ve "sona eren kampanyalar" bölümü yoktur; yalnız
 * güncel kampanyalar listelenir (rozet ve "Son gün" satırı da yok). BreadcrumbList JSON-LD arama motorları için kalır.
 * Hero kutusundaki metinler slogan paragraflarıdır (başlık etiketi değil): sayfanın tek H1'i hero'nun altındaki başlıktır.
 *
 * Ölçüler (Profilo): bölüm 48 / 64 / 80px dikey iç boşluk, başlık–satırlar arası 32 / 64 / 80px; başlık 36/44 →
 * 42/56 (≥720) → 64/72 (≥1200); satırlar arası 32px (≥1200 48px); bilgi kartları bölümü 48 / 64 / 80px iç boşluk.
 *
 * Veri: '/banners?placement=campaigns-hero' + '/campaigns?active=true&list=campaigns' (en fazla 48; satır sırası
 * `listing.campaigns`).
 */
import type { ApiResponse, Banner, Campaign, PaginatedResponse } from '~/types'

definePageMeta({ layout: 'default', fluidRoot: true })

/**
 * Hero kutusundaki açıklama (Profilo'da sloganın altında 20/28 paragraf; metin yeniden yazılmıştır).
 * Uzunluğu (≈80 karakter) Profilo'daki gibi 1440'ta da 375'te de iki satır tutacak şekilde seçildi.
 */
const HERO_TEXT = 'Beyaz eşyadan küçük ev aletlerine kadar güncel indirimleri ve hediyeleri keşfedin.'

const api = useApi()
const route = useRoute()
const config = useRuntimeConfig()

const [hero, list] = await Promise.all([
  useAsyncData('campaigns-hero', () =>
    api<ApiResponse<Banner[]>>('/banners', { query: { placement: 'campaigns-hero' } }),
  ),
  useAsyncData('campaigns-list', () =>
    // Profilo kampanyalar sayfasının satırları ve sırası (listing.campaigns); ana sayfa slider'ından farklıdır
    api<PaginatedResponse<Campaign>>('/campaigns', { query: { active: 'true', list: 'campaigns', limit: 48 } }),
  ),
])

/**
 * Hero kutusu Profilo'daki gibi slogan + kısa açıklama taşır: banner metni (yoksa başlığı) slogan olur. Sayfa başlığı
 * ("Kampanyalar") hero'nun altındaki H1'dir; kendi sayfasına giden CTA gösterilmez.
 */
const heroBanners = computed<Banner[]>(() =>
  (hero.data.value?.data ?? []).map((banner) => ({
    ...banner,
    title: banner.text.trim() || banner.title,
    text: HERO_TEXT,
    ctaLabel: banner.link === route.path ? null : banner.ctaLabel,
  })),
)

/** API yalnız aktifleri döndürür; eski önbellekten gelen yanıta karşı süzme yine yapılır */
const campaigns = computed(() => (list.data.value?.data ?? []).filter((campaign) => campaign.isActive))
const listLoading = computed(() => list.status.value === 'pending' && campaigns.value.length === 0)

function rowLayout(index: number): 'row' | 'row-reverse' {
  return index % 2 === 0 ? 'row' : 'row-reverse'
}

useSeo(() => ({
  title: 'Kampanyalar',
  description:
    'Profilo beyaz eşya, ankastre ve küçük ev aletlerinde güncel kampanyalar, indirimler ve hediye fırsatları. Kampanya koşullarını inceleyin.',
  image: heroBanners.value[0]?.image ?? '/images/banners/hero-kampanya.webp',
  path: '/campaigns',
}))

const siteUrl = String(config.public.siteUrl || '').replace(/\/+$/, '')
useHead({
  script: [
    {
      key: 'ld-breadcrumb',
      type: 'application/ld+json',
      innerHTML: JSON.stringify({
        '@context': 'https://schema.org',
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Ana sayfa', item: `${siteUrl}/` },
          { '@type': 'ListItem', position: 2, name: 'Kampanyalar', item: `${siteUrl}/campaigns` },
        ],
      }),
    },
  ],
})
</script>

<template>
  <div class="campaigns-page">
    <HeroBanner
      v-if="heroBanners.length > 0"
      :banners="heroBanners"
      heading-level="none"
      content-align="right"
      aria-label="Kampanya vitrini"
    />

    <section class="campaigns-page__section" aria-labelledby="campaigns-title">
      <div class="campaigns-page__container">
        <h1 id="campaigns-title" class="campaigns-page__heading">Kampanyalar</h1>
      </div>

      <div class="campaigns-page__container">
        <div v-if="listLoading" class="campaigns-page__loading">
          <BaseSpinner size="lg" label="Kampanyalar yükleniyor" />
        </div>
        <ErrorState
          v-else-if="list.error.value"
          title="Kampanyalar yüklenemedi"
          :message="getApiErrorMessage(list.error.value)"
          @retry="list.refresh()"
        />
        <EmptyState
          v-else-if="campaigns.length === 0"
          icon="tag"
          title="Şu anda aktif kampanya bulunmuyor"
          description="Yeni fırsatlar çok yakında burada olacak. Bu sırada tüm ürünlerimize göz atabilirsiniz."
          action-label="Tüm ürünleri incele"
          action-to="/products"
        />
        <ul v-else class="campaigns-page__rows">
          <li v-for="(campaign, index) in campaigns" :key="campaign.slug">
            <CampaignCard
              :campaign="campaign"
              :layout="rowLayout(index)"
              :show-badges="false"
              :show-date="false"
            />
          </li>
        </ul>
      </div>
    </section>

    <!-- Bilgi kartları: Profilo'da ayrı şerit (48 / 64 / 80px) -->
    <InfoCardsSection class="campaigns-page__container" padded />
  </div>
</template>

<style scoped>
/* Profilo içerik kapsayıcısı: en fazla 87.5rem (iç boşluk dahil), yan boşluk 1 / 2 / 3rem */
.campaigns-page__container {
  width: 100%;
  max-width: var(--container-max);
  margin-inline: auto;
  padding-inline: var(--space-4);
}

/* ---- Başlık + satırlar (beyaz bölüm) ---- */
.campaigns-page__section {
  display: flex;
  flex-direction: column;
  gap: var(--space-8);
  padding-block: var(--space-12);
}

.campaigns-page__heading {
  font-size: var(--fs-4xl);
  font-weight: var(--fw-semibold);
  line-height: 2.75rem;
  text-wrap: balance;
}

.campaigns-page__loading {
  display: flex;
  justify-content: center;
  padding-block: var(--space-12);
}

.campaigns-page__rows {
  display: flex;
  flex-direction: column;
  gap: var(--space-8);
}

@media (min-width: 720px) {
  .campaigns-page__container {
    padding-inline: var(--space-8);
  }

  .campaigns-page__section {
    gap: var(--space-16);
    padding-block: var(--space-16);
  }

  .campaigns-page__heading {
    font-size: var(--fs-5xl);
    line-height: 3.5rem;
  }
}

@media (min-width: 1200px) {
  .campaigns-page__container {
    padding-inline: var(--space-12);
  }

  .campaigns-page__section {
    gap: var(--space-20);
    padding-block: var(--space-20);
  }

  /* Profilo: 64/72 başlık 1200'den itibaren (1600'de değişmez) */
  .campaigns-page__heading {
    font-size: 4rem;
    line-height: 4.5rem;
  }

  .campaigns-page__rows {
    gap: var(--space-12);
  }
}
</style>
