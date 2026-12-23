<script setup lang="ts">
/**
 * Kampanyalar sayfası (SSR, default layout).
 *
 * Yapı (Profilo kampanyalar sayfası): başlığın hemen altında tam genişlik hero (sağ altta beyaz kutuda kampanya sloganı)
 * → breadcrumb → büyük H1 "Kampanyalar" + kısa açıklama → kanal filtresi çipleri + dönüşümlü 2 sütun kampanya satırları
 * (CampaignCard row / row-reverse; kenarlıklı kutu, görsel yarım genişlikte kenardan kenara) → "Sona eren kampanyalar"
 * → bilgi kartları.
 * Hero kutusundaki metin bir slogan paragrafıdır (başlık etiketi değil): sayfanın tek H1'i hero'nun altındaki başlıktır.
 *
 * Veri: '/banners?placement=campaigns-hero' + '/campaigns' (API aktifleri önce sıralar). Kanal filtresi URL'dedir
 * (`?channel=online|store`; paylaşılabilir, SSR'da da doğru çizilir) ve liste istemcide süzülür (yeni istek yok).
 */
import type { ApiResponse, Banner, Campaign, PaginatedResponse } from '~/types'

definePageMeta({ layout: 'default' })

type ChannelFilter = 'all' | 'online' | 'store'

const CHANNEL_FILTERS: readonly { value: ChannelFilter; label: string }[] = [
  { value: 'all', label: 'Tümü' },
  { value: 'online', label: 'Online' },
  { value: 'store', label: 'Mağazada' },
]

const LIST_ANCHOR = 'aktif-kampanyalar'

const PAGE_LEAD =
  'Beyaz eşya, ankastre ve küçük ev aletlerindeki güncel indirimleri, hediye fırsatlarını ve katılım koşullarını tek sayfada inceleyin.'

const api = useApi()
const route = useRoute()
const config = useRuntimeConfig()

const [hero, list] = await Promise.all([
  useAsyncData('campaigns-hero', () =>
    api<ApiResponse<Banner[]>>('/banners', { query: { placement: 'campaigns-hero' } }),
  ),
  useAsyncData('campaigns-list', () => api<PaginatedResponse<Campaign>>('/campaigns', { query: { limit: 48 } })),
])

/**
 * Hero kutusu Profilo'daki gibi yalnız slogan taşır: banner metni (yoksa başlığı) slogan olur. Sayfa başlığı
 * ("Kampanyalar") hero'nun altındaki H1'dir; kendi sayfasına giden CTA gösterilmez.
 */
const heroBanners = computed<Banner[]>(() =>
  (hero.data.value?.data ?? []).map((banner) => ({
    ...banner,
    title: banner.text.trim() || banner.title,
    text: '',
    ctaLabel: banner.link === route.path ? null : banner.ctaLabel,
  })),
)

const channel = computed<ChannelFilter>(() => {
  const value = route.query.channel
  return value === 'online' || value === 'store' ? value : 'all'
})

function matchesChannel(campaign: Campaign, filter: ChannelFilter): boolean {
  return filter === 'all' || campaign.channel === 'all' || campaign.channel === filter
}

const campaigns = computed(() => list.data.value?.data ?? [])
const activeAll = computed(() => campaigns.value.filter((campaign) => campaign.isActive))
const activeCampaigns = computed(() => activeAll.value.filter((campaign) => matchesChannel(campaign, channel.value)))
const endedCampaigns = computed(() =>
  campaigns.value.filter((campaign) => !campaign.isActive && matchesChannel(campaign, channel.value)),
)

const filterCounts = computed<Record<ChannelFilter, number>>(() => ({
  all: activeAll.value.length,
  online: activeAll.value.filter((campaign) => matchesChannel(campaign, 'online')).length,
  store: activeAll.value.filter((campaign) => matchesChannel(campaign, 'store')).length,
}))

const listLoading = computed(() => list.status.value === 'pending' && campaigns.value.length === 0)

function setChannel(value: ChannelFilter): void {
  if (value === channel.value) return
  const query = { ...route.query }
  if (value === 'all') delete query.channel
  else query.channel = value
  void navigateTo({ query }, { replace: true })
}

function rowLayout(index: number): 'row' | 'row-reverse' {
  return index % 2 === 0 ? 'row' : 'row-reverse'
}

const breadcrumb = [{ label: 'Ana sayfa', to: '/' }, { label: 'Kampanyalar' }]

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

    <header class="campaigns-page__container campaigns-page__intro">
      <Breadcrumb :items="breadcrumb" />
      <h1 class="campaigns-page__heading">Kampanyalar</h1>
      <p class="campaigns-page__lead">{{ PAGE_LEAD }}</p>
    </header>

    <div class="campaigns-page__container campaigns-page__body">
      <section :id="LIST_ANCHOR" class="campaigns-page__section" aria-label="Aktif kampanyalar">
        <div class="campaigns-page__toolbar">
          <p class="campaigns-page__count" aria-live="polite">
            <strong>{{ activeCampaigns.length }}</strong> aktif kampanya
          </p>
          <div v-if="activeAll.length > 0" class="campaigns-page__filters" role="group" aria-label="Kampanya kanalı">
            <BaseTag
              v-for="filter in CHANNEL_FILTERS"
              :key="filter.value"
              :active="channel === filter.value"
              @click="setChannel(filter.value)"
            >
              {{ filter.label }} ({{ filterCounts[filter.value] }})
            </BaseTag>
          </div>
        </div>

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
          v-else-if="activeCampaigns.length === 0"
          icon="tag"
          :title="channel === 'all' ? 'Şu anda aktif kampanya bulunmuyor' : 'Bu kanalda aktif kampanya bulunmuyor'"
          description="Yeni fırsatlar çok yakında burada olacak. Bu sırada tüm ürünlerimize göz atabilirsiniz."
          :action-label="channel === 'all' ? 'Tüm ürünleri incele' : 'Tüm kampanyaları göster'"
          :action-to="channel === 'all' ? '/products' : '/campaigns'"
        />
        <ul v-else class="campaigns-page__rows">
          <li v-for="(campaign, index) in activeCampaigns" :key="campaign.slug">
            <CampaignCard class="campaigns-page__row" :campaign="campaign" :layout="rowLayout(index)" />
          </li>
        </ul>
      </section>

      <section v-if="endedCampaigns.length > 0" class="campaigns-page__section" aria-labelledby="ended-campaigns-title">
        <div class="campaigns-page__ended-head">
          <h2 id="ended-campaigns-title" class="campaigns-page__subheading">Sona eren kampanyalar</h2>
          <p class="campaigns-page__note">
            Bu kampanyaların süresi doldu; koşulları bilgi amaçlı listelenmektedir.
          </p>
        </div>
        <ul class="campaigns-page__rows">
          <li v-for="(campaign, index) in endedCampaigns" :key="campaign.slug">
            <CampaignCard class="campaigns-page__row" :campaign="campaign" :layout="rowLayout(index)" />
          </li>
        </ul>
      </section>

      <InfoCardsSection class="campaigns-page__info" />
    </div>
  </div>
</template>

<style scoped>
.campaigns-page {
  padding-bottom: var(--space-12);
}

/* Profilo içerik kapsayıcısı: en fazla 87.5rem (iç boşluk dahil), yan boşluk 1 / 2 / 3rem */
.campaigns-page__container {
  width: 100%;
  max-width: 87.5rem;
  margin-inline: auto;
  padding-inline: var(--space-4);
}

/* ---- Breadcrumb + sayfa başlığı (hero'nun altında, Profilo'daki büyük "Kampanyalar" başlığı) ---- */
.campaigns-page__intro {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  padding-top: var(--space-2);
}

.campaigns-page__heading {
  margin-top: var(--space-4);
  font-size: var(--fs-4xl);
  font-weight: var(--fw-semibold);
  line-height: var(--lh-tight);
}

.campaigns-page__lead {
  max-width: 48rem;
  margin-top: var(--space-3);
  color: var(--color-text-secondary);
  font-size: var(--fs-md);
  line-height: var(--lh-normal);
}

.campaigns-page__body {
  display: flex;
  flex-direction: column;
  gap: var(--space-12);
  padding-top: var(--space-8);
}

.campaigns-page__section {
  display: flex;
  flex-direction: column;
  gap: var(--space-6);
}

/* ---- Sayaç + kanal filtresi ---- */
.campaigns-page__toolbar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-3) var(--space-6);
}

.campaigns-page__count {
  color: var(--color-text-secondary);
  font-size: var(--fs-md);
}

.campaigns-page__count strong {
  color: var(--color-text);
  font-weight: var(--fw-semibold);
}

.campaigns-page__filters {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-2);
}

.campaigns-page__loading {
  display: flex;
  justify-content: center;
  padding-block: var(--space-12);
}

/* ---- Dönüşümlü satırlar: kenarlıklı kutu, görsel kenardan kenara yarım genişlik ---- */
.campaigns-page__rows {
  display: flex;
  flex-direction: column;
  gap: var(--space-6);
}

.campaigns-page .campaigns-page__row {
  overflow: hidden;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-sm);
  background: var(--color-surface);
}

.campaigns-page .campaigns-page__row :deep(.campaign-card__media) {
  border-radius: 0;
}

.campaigns-page .campaigns-page__row :deep(.campaign-card__body) {
  padding: var(--space-5) var(--space-4) var(--space-6);
}

/* ---- Sona eren ---- */
.campaigns-page__ended-head {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
}

.campaigns-page__subheading {
  font-size: var(--fs-xl);
  font-weight: var(--fw-semibold);
}

.campaigns-page__note {
  color: var(--color-text-secondary);
  font-size: var(--fs-md);
}

@media (min-width: 720px) {
  .campaigns-page__container {
    padding-inline: var(--space-8);
  }

  .campaigns-page__heading {
    margin-top: var(--space-6);
    font-size: var(--fs-5xl);
  }

  .campaigns-page__lead {
    font-size: var(--fs-lg);
  }

  .campaigns-page__body {
    gap: var(--space-16);
    padding-top: var(--space-10);
  }

  .campaigns-page__rows {
    gap: var(--space-8);
  }

  /* Görsel yarısı satır yüksekliğini doldurur (metin daha uzunsa altta boşluk kalmaz), metin dikeyde ortalanır */
  .campaigns-page .campaigns-page__row {
    gap: 0;
    align-items: stretch;
  }

  .campaigns-page .campaigns-page__row :deep(.campaign-card__image-link),
  .campaigns-page .campaigns-page__row :deep(.campaign-card__image) {
    height: 100%;
  }

  .campaigns-page .campaigns-page__row :deep(.campaign-card__body) {
    justify-content: center;
    padding: var(--space-8);
  }

  .campaigns-page__subheading {
    font-size: var(--fs-2xl);
  }
}

@media (min-width: 1200px) {
  .campaigns-page {
    padding-bottom: var(--space-20);
  }

  .campaigns-page__container {
    padding-inline: var(--space-12);
  }

  /* Profilo: 56px sayfa başlığı */
  .campaigns-page__heading {
    font-size: calc(var(--fs-5xl) * 4 / 3);
  }

  .campaigns-page__body {
    gap: var(--space-20);
    padding-top: var(--space-12);
  }

  .campaigns-page__rows {
    gap: var(--space-12);
  }

  .campaigns-page .campaigns-page__row :deep(.campaign-card__body) {
    padding: var(--space-10) var(--space-12);
  }

  .campaigns-page__subheading {
    font-size: var(--fs-3xl);
  }
}
</style>
