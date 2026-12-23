<script setup lang="ts">
/**
 * Kampanya detay sayfası (SSR, default layout) — '/campaigns/:slug' (CampaignDetail: kampanyalı ürünler dahil).
 *
 * Yapı: breadcrumb (Ana sayfa › Kampanyalar › Başlık) → sona ermişse uyarı kutusu → 2 sütun giriş (kampanya görseli |
 * kanal/rozet, H1, tarih aralığı, özet, açıklama, "Kampanyalı ürünleri gör") → "Katılım koşulları" akordeonu →
 * kampanyalı ürünler (ProductGrid) → bilgi kartları.
 * Kampanya yoksa (API 404) sayfa 404 hata sayfasına düşer; diğer hatalarda ErrorState + "Tekrar dene".
 */
import type { ApiResponse, BreadcrumbItem, CampaignChannel, CampaignDetail } from '~/types'

definePageMeta({ layout: 'default' })

const CHANNEL_LABELS: Record<CampaignChannel, string> = {
  online: "Online'a özel",
  store: 'Yetkili satıcılarda geçerli',
  all: 'Online ve mağazalarda geçerli',
}

const PRODUCTS_ANCHOR = 'kampanyali-urunler'

const api = useApi()
const route = useRoute()
const config = useRuntimeConfig()

const slug = computed(() => {
  const value = route.params.slug
  return (Array.isArray(value) ? value[0] : value) ?? ''
})

const { data, error, status, refresh } = await useAsyncData(
  () => `campaign-${slug.value}`,
  () => api<ApiResponse<CampaignDetail>>(`/campaigns/${encodeURIComponent(slug.value)}`),
)

if (error.value && getApiErrorStatus(error.value) === 404) {
  throw createError({ statusCode: 404, statusMessage: 'Not Found', message: 'Kampanya bulunamadı', fatal: true })
}

const campaign = computed<CampaignDetail | null>(() => data.value?.data ?? null)
const products = computed(() => campaign.value?.products ?? [])
const termsOpen = ref(false)

/** "2026-12-31" → yerel öğle saati (sunucu/tarayıcı saat dilimi farkında gün kaymasın → hidrasyon uyumlu) */
function toLocalNoon(value: string): string {
  return /^\d{4}-\d{2}-\d{2}$/.test(value) ? `${value}T12:00:00` : value
}

const startText = computed(() => (campaign.value ? formatLongDate(toLocalNoon(campaign.value.startDate)) : ''))
const endText = computed(() => (campaign.value ? formatLongDate(toLocalNoon(campaign.value.endDate)) : ''))
const channelLabel = computed(() => (campaign.value ? CHANNEL_LABELS[campaign.value.channel] : ''))

const breadcrumb = computed<BreadcrumbItem[]>(() => [
  { label: 'Ana sayfa', to: '/' },
  { label: 'Kampanyalar', to: '/campaigns' },
  { label: campaign.value?.title ?? 'Kampanya' },
])

const errorMessage = computed(() =>
  getApiErrorMessage(error.value, 'Kampanya bilgileri yüklenemedi. Lütfen tekrar deneyin.'),
)

useSeo(() => ({
  title: campaign.value?.title ?? 'Kampanya',
  description:
    campaign.value?.summary ??
    'Profilo kampanya ayrıntıları, katılım koşulları ve kampanyaya dahil ürünler.',
  image: campaign.value?.heroImage || campaign.value?.image,
  path: `/campaigns/${slug.value}`,
  type: 'article',
}))

const siteUrl = String(config.public.siteUrl || '').replace(/\/+$/, '')
useHead(() => ({
  script: campaign.value
    ? [
        {
          key: 'ld-breadcrumb',
          type: 'application/ld+json',
          innerHTML: JSON.stringify({
            '@context': 'https://schema.org',
            '@type': 'BreadcrumbList',
            itemListElement: [
              { '@type': 'ListItem', position: 1, name: 'Ana sayfa', item: `${siteUrl}/` },
              { '@type': 'ListItem', position: 2, name: 'Kampanyalar', item: `${siteUrl}/campaigns` },
              {
                '@type': 'ListItem',
                position: 3,
                name: campaign.value.title,
                item: `${siteUrl}/campaigns/${encodeURIComponent(campaign.value.slug)}`,
              },
            ],
          }),
        },
      ]
    : [],
}))
</script>

<template>
  <div class="campaign-page">
    <div class="campaign-page__container campaign-page__breadcrumb">
      <Breadcrumb :items="breadcrumb" />
    </div>

    <div v-if="campaign" class="campaign-page__container campaign-page__body">
      <AlertBox v-if="!campaign.isActive" variant="warning" title="Bu kampanya sona erdi" class="campaign-page__alert">
        Kampanya {{ endText }} tarihinde sona erdi; koşullar ve ürünler bilgi amaçlı gösterilmektedir.
        <NuxtLink to="/campaigns">Aktif kampanyalara göz atın</NuxtLink>
      </AlertBox>

      <article class="campaign-page__intro" :class="{ 'campaign-page__intro--ended': !campaign.isActive }">
        <div class="campaign-page__media">
          <BaseImage
            class="campaign-page__image"
            :src="campaign.heroImage || campaign.image"
            :alt="campaign.title"
            ratio="4/3"
            fit="cover"
            loading="eager"
            fetchpriority="high"
          />
        </div>

        <div class="campaign-page__content">
          <ul class="campaign-page__badges" aria-label="Kampanya etiketleri">
            <li v-if="!campaign.isActive"><BaseBadge variant="grey">Sona erdi</BaseBadge></li>
            <li>
              <BaseBadge variant="blue" :icon="campaign.channel === 'store' ? 'store' : 'tag'">{{ channelLabel }}</BaseBadge>
            </li>
            <li v-if="campaign.badge"><BaseBadge variant="orange">{{ campaign.badge }}</BaseBadge></li>
          </ul>

          <h1 class="campaign-page__title">{{ campaign.title }}</h1>

          <p class="campaign-page__dates">
            <BaseIcon name="calendar" :size="18" />
            <span>
              <span class="visually-hidden">Kampanya tarihleri: </span>
              <time :datetime="campaign.startDate">{{ startText }}</time>
              –
              <time :datetime="campaign.endDate">{{ endText }}</time>
            </span>
          </p>

          <p class="campaign-page__summary">{{ campaign.summary }}</p>
          <p v-if="campaign.description" class="campaign-page__description">{{ campaign.description }}</p>

          <div class="campaign-page__actions">
            <BaseButton v-if="products.length > 0" :to="`#${PRODUCTS_ANCHOR}`" icon-right="arrow-down">
              Kampanyalı ürünleri gör
            </BaseButton>
            <BaseButton to="/campaigns" variant="outline">Tüm kampanyalar</BaseButton>
          </div>
        </div>
      </article>

      <section v-if="campaign.terms.length > 0" class="campaign-page__terms" aria-label="Katılım koşulları">
        <AccordionItem id="katilim-kosullari" v-model:open="termsOpen" title="Katılım koşulları" :heading-level="2">
          <ol class="campaign-page__terms-list">
            <li v-for="(term, index) in campaign.terms" :key="index">{{ term }}</li>
          </ol>
        </AccordionItem>
      </section>

      <section :id="PRODUCTS_ANCHOR" class="campaign-page__products" aria-labelledby="campaign-products-title">
        <div class="campaign-page__products-head">
          <h2 id="campaign-products-title" class="campaign-page__subheading">
            {{ campaign.isActive ? 'Kampanyalı ürünler' : 'Kampanyaya dahil olan ürünler' }}
          </h2>
          <p class="campaign-page__count">{{ products.length }} ürün</p>
        </div>
        <ProductGrid
          :products="products"
          :loading="status === 'pending'"
          :columns="4"
          empty-title="Bu kampanyada listelenecek ürün bulunmuyor"
          empty-description="Kampanya koşulları için yetkili satıcılarımıza danışabilir ya da tüm ürünlerimize göz atabilirsiniz."
        />
      </section>

      <InfoCardsSection class="campaign-page__info" />
    </div>

    <div v-else-if="status === 'pending'" class="campaign-page__container campaign-page__state">
      <BaseSpinner size="lg" label="Kampanya yükleniyor" />
    </div>

    <div v-else class="campaign-page__container campaign-page__state">
      <ErrorState title="Kampanya yüklenemedi" :message="errorMessage" @retry="refresh()" />
    </div>
  </div>
</template>

<style scoped>
.campaign-page {
  padding-bottom: var(--space-12);
}

/* Profilo içerik kapsayıcısı: en fazla 87.5rem (iç boşluk dahil), yan boşluk 1 / 2 / 3rem */
.campaign-page__container {
  width: 100%;
  max-width: 87.5rem;
  margin-inline: auto;
  padding-inline: var(--space-4);
}

.campaign-page__breadcrumb {
  padding-block: var(--space-1);
}

.campaign-page__body {
  display: flex;
  flex-direction: column;
  gap: var(--space-10);
  padding-top: var(--space-4);
}

.campaign-page__state {
  display: flex;
  justify-content: center;
  padding-block: var(--space-12);
}

/* ---- Giriş ---- */
.campaign-page__intro {
  display: flex;
  flex-direction: column;
  gap: var(--space-6);
}

.campaign-page__media {
  overflow: hidden;
  border-radius: var(--radius-md);
  background: var(--color-surface-alt);
}

.campaign-page__intro--ended .campaign-page__image {
  filter: grayscale(0.6);
}

.campaign-page__content {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: var(--space-3);
  min-width: 0;
}

.campaign-page__badges {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-2);
}

.campaign-page__badges > li {
  display: flex;
  max-width: 100%;
}

.campaign-page__title {
  font-size: var(--fs-2xl);
  font-weight: var(--fw-semibold);
  line-height: var(--lh-tight);
  overflow-wrap: break-word;
}

.campaign-page__dates {
  display: inline-flex;
  align-items: center;
  gap: var(--space-2);
  color: var(--color-text-secondary);
  font-size: var(--fs-md);
}

.campaign-page__dates time {
  color: var(--color-text);
  font-weight: var(--fw-semibold);
}

.campaign-page__summary {
  color: var(--color-text);
  font-size: var(--fs-lg);
  line-height: var(--lh-normal);
}

.campaign-page__description {
  color: var(--color-text-secondary);
  font-size: var(--fs-md);
  line-height: 1.65;
}

.campaign-page__actions {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-3);
  margin-top: var(--space-3);
}

/* ---- Katılım koşulları ---- */
.campaign-page__terms {
  border-top: 1px solid var(--color-border);
}

.campaign-page__terms-list {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
  padding-left: var(--space-6);
  list-style: decimal;
}

.campaign-page__terms-list li::marker {
  color: var(--color-primary-strong);
  font-weight: var(--fw-semibold);
}

/* ---- Ürünler ---- */
.campaign-page__products {
  display: flex;
  flex-direction: column;
  gap: var(--space-6);
}

.campaign-page__products-head {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  justify-content: space-between;
  gap: var(--space-2) var(--space-6);
}

.campaign-page__subheading {
  font-size: var(--fs-xl);
  font-weight: var(--fw-semibold);
}

.campaign-page__count {
  color: var(--color-text-secondary);
  font-size: var(--fs-md);
}

@media (min-width: 720px) {
  .campaign-page__container {
    padding-inline: var(--space-8);
  }

  .campaign-page__body {
    gap: var(--space-12);
  }

  .campaign-page__intro {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    align-items: center;
    gap: var(--space-8);
  }

  .campaign-page__title {
    font-size: var(--fs-3xl);
  }

  .campaign-page__subheading {
    font-size: var(--fs-2xl);
  }
}

@media (min-width: 1200px) {
  .campaign-page {
    padding-bottom: var(--space-20);
  }

  .campaign-page__container {
    padding-inline: var(--space-12);
  }

  .campaign-page__body {
    gap: var(--space-16);
    padding-top: var(--space-6);
  }

  .campaign-page__intro {
    gap: var(--space-12);
  }

  .campaign-page__title {
    font-size: var(--fs-4xl);
  }
}
</style>
