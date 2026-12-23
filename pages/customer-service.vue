<script setup lang="ts">
/**
 * /customer-service — Müşteri Hizmetleri merkezi (info layout; routeRules prerender → SSG, dev'de SSR).
 * İletişim şeridi (telefon + e-posta + Bize Ulaşın), alışveriş, servis/onarım (/services, /repair, /buying-guides,
 * /after-sales-terms) ve kurumsal bilgi sayfalarına ikonlu kart ızgaraları (InfoCard), SSS önizlemesi
 * (GET /api/faq → ilk 4 soru, AccordionItem) ve "Tüm sorular" bağlantısı.
 */
import { computed, reactive } from 'vue'
import type { ApiResponse, FaqGroup } from '~/types'
import type { IconName } from '~/utils/icons'
import { CUSTOMER_SERVICE_PHONE } from '~/utils/constants'
import { getApiErrorMessage } from '~/utils/errors'
import { buildFaqSections } from '~/utils/faq'

definePageMeta({ layout: 'info' })

interface HubCard {
  icon: IconName
  title: string
  text: string
  to: string
}

/** SSS önizlemesinde gösterilecek soru sayısı */
const FAQ_PREVIEW_COUNT = 4
const SUPPORT_EMAIL = 'destek@profiloklon.example'

const api = useApi()

const { data, status, error, refresh } = await useAsyncData('customer-service-faq', () =>
  api<ApiResponse<FaqGroup[]>>('/faq'),
)

const previewItems = computed(() =>
  buildFaqSections(data.value?.data ?? [])
    .flatMap((section) => section.items)
    .slice(0, FAQ_PREVIEW_COUNT),
)
const faqLoading = computed(() => status.value === 'pending' && !data.value)
const faqErrorMessage = computed(() => (error.value ? getApiErrorMessage(error.value, 'Sorular yüklenemedi.') : ''))

const openIds = reactive(new Set<string>())

function setOpen(id: string, value: boolean): void {
  if (value) openIds.add(id)
  else openIds.delete(id)
}

const phoneHref = `tel:${CUSTOMER_SERVICE_PHONE.replace(/\s/g, '')}`

const breadcrumb = [{ label: 'Ana Sayfa', to: '/' }, { label: 'Müşteri Hizmetleri' }]

const shoppingCards: readonly HubCard[] = [
  {
    icon: 'truck',
    title: 'Kargo ve Teslimat',
    text: 'Teslimat yöntemleri, ücretler, tahmini süreler ve kurulum hizmeti.',
    to: '/shipping',
  },
  {
    icon: 'credit-card',
    title: 'Ödeme Seçenekleri',
    text: 'Kart ile ödeme, 12 aya varan taksit seçenekleri ve güvenli ödeme.',
    to: '/payment-options',
  },
  {
    icon: 'refresh',
    title: 'İade Koşulları',
    text: '14 günlük cayma hakkı, adım adım iade süreci ve ücret iadesi.',
    to: '/returns',
  },
  {
    icon: 'shield',
    title: 'Garanti Koşulları',
    text: 'Garanti süreleri, yetkili servis talebi ve kapsam dışı durumlar.',
    to: '/warranty',
  },
  {
    icon: 'help-circle',
    title: 'Sıkça Sorulan Sorular',
    text: 'Sipariş, ödeme, iade ve üyelikle ilgili soruların yanıtları.',
    to: '/faq',
  },
  {
    icon: 'map-pin',
    title: 'Yetkili Satıcılar',
    text: 'İl ve ilçeye göre size en yakın yetkili satıcıyı bulun.',
    to: '/stores',
  },
]

const serviceCards: readonly HubCard[] = [
  {
    icon: 'wrench',
    title: 'Servis Hizmetlerimiz',
    text: 'Kurulum, bakım ve arıza için yetkili servis talebi oluşturun.',
    to: '/services',
  },
  {
    icon: 'clock',
    title: 'Onarım Takibi',
    text: 'Talep numaranızla onarımınızın hangi aşamada olduğunu izleyin.',
    to: '/repair',
  },
  {
    icon: 'file-text',
    title: 'Satın Alma Rehberleri',
    text: 'Doğru ürünü seçmek için ölçü, kapasite ve özellik ipuçları.',
    to: '/buying-guides',
  },
  {
    icon: 'check-circle',
    title: 'Satış Sonrası Hizmet Koşulları',
    text: 'Servis randevusu, ücretlendirme ilkeleri, yedek parça ve kurulum kuralları.',
    to: '/after-sales-terms',
  },
]

const corporateCards: readonly HubCard[] = [
  {
    icon: 'home',
    title: 'Profilo Dünyası',
    text: 'Markanın hikâyesi, değerlerimiz ve sürdürülebilir üretim yaklaşımımız.',
    to: '/about',
  },
  {
    icon: 'gift',
    title: 'Üyelik Avantajları',
    text: 'BenimProfilom ile sipariş takibi, kayıtlı adresler ve favoriler.',
    to: '/member-benefits',
  },
  {
    icon: 'thumbs-up',
    title: 'Müşteri Memnuniyeti Politikası',
    text: 'Hizmet ilkelerimiz, şikâyet süreci ve yanıt süresi taahhütlerimiz.',
    to: '/customer-satisfaction',
  },
  {
    icon: 'shield',
    title: 'Ürün Güvenlik Açığı Bildirimi',
    text: 'Bağlantılı ürünlerde bulunan güvenlik açıklarını sorumlu şekilde bildirin.',
    to: '/product-security',
  },
  {
    icon: 'lock',
    title: 'Gizlilik ve KVKK',
    text: 'Kişisel verilerin korunması, haklarınız ve çerez politikası.',
    to: '/privacy',
  },
  {
    icon: 'file-text',
    title: 'Kullanım Koşulları',
    text: 'Site kullanım kuralları ve mesafeli satış ön bilgilendirme özeti.',
    to: '/terms',
  },
]

useSeo({
  title: 'Müşteri Hizmetleri',
  description:
    'Kargo, ödeme, iade, garanti, servis talebi ve onarım takibi hakkında aradığınız bilgiler; sık sorulan sorular ve iletişim kanalları tek sayfada.',
  path: '/customer-service',
})
</script>

<template>
  <article class="info-page">
    <Breadcrumb :items="breadcrumb" class="info-page__breadcrumb" />

    <header class="info-page__header">
      <h1 class="info-page__title">Müşteri Hizmetleri</h1>
      <p class="info-page__lead">
        Size nasıl yardımcı olabiliriz? Siparişten teslimata, ödemeden garantiye kadar ihtiyaç duyduğunuz bilgilere
        buradan ulaşabilir, dilerseniz doğrudan bizimle iletişime geçebilirsiniz.
      </p>
    </header>

    <section class="cs-contact" aria-labelledby="cs-contact-title">
      <div class="cs-contact__intro">
        <BaseIcon name="headset" :size="36" :stroke-width="1.5" class="cs-contact__icon" />
        <div>
          <h2 id="cs-contact-title" class="cs-contact__title">Çağrı merkezimiz her gün yanınızda</h2>
          <p class="cs-contact__text">Hafta içi 08.00–22.00, hafta sonu 09.00’dan itibaren hizmet veriyoruz.</p>
        </div>
      </div>
      <ul class="cs-contact__channels">
        <li>
          <a :href="phoneHref" class="cs-contact__channel">
            <BaseIcon name="phone" :size="20" />
            {{ CUSTOMER_SERVICE_PHONE }}
          </a>
        </li>
        <li>
          <a :href="`mailto:${SUPPORT_EMAIL}`" class="cs-contact__channel">
            <BaseIcon name="mail" :size="20" />
            {{ SUPPORT_EMAIL }}
          </a>
        </li>
      </ul>
      <BaseButton to="/contact" icon-right="arrow-right" class="cs-contact__button">Bize Ulaşın</BaseButton>
    </section>

    <section class="info-page__section" aria-labelledby="cs-shopping-title">
      <h2 id="cs-shopping-title">Alışverişiniz hakkında</h2>
      <ul class="cs-cards">
        <li v-for="card in shoppingCards" :key="card.to" class="cs-cards__item">
          <InfoCard :icon="card.icon" :title="card.title" :text="card.text" :to="card.to" class="cs-cards__card" />
        </li>
      </ul>
    </section>

    <section class="info-page__section" aria-labelledby="cs-service-title">
      <h2 id="cs-service-title">Servis ve onarım</h2>
      <ul class="cs-cards cs-cards--four">
        <li v-for="card in serviceCards" :key="card.to" class="cs-cards__item">
          <InfoCard :icon="card.icon" :title="card.title" :text="card.text" :to="card.to" class="cs-cards__card" />
        </li>
      </ul>
    </section>

    <section class="info-page__section" aria-labelledby="cs-faq-title">
      <div class="cs-faq__head">
        <h2 id="cs-faq-title">Sık sorulan sorular</h2>
        <NuxtLink to="/faq" class="cs-faq__all">
          Tüm sorular
          <BaseIcon name="arrow-right" :size="18" />
        </NuxtLink>
      </div>

      <div v-if="faqLoading" class="cs-faq__loading" aria-busy="true">
        <span class="visually-hidden">Sorular yükleniyor</span>
        <BaseSkeleton v-for="row in FAQ_PREVIEW_COUNT" :key="row" variant="rect" :height="56" />
      </div>
      <ErrorState v-else-if="error" title="Sorular yüklenemedi" :message="faqErrorMessage" @retry="refresh()" />
      <div v-else-if="previewItems.length > 0" class="cs-faq__list">
        <AccordionItem
          v-for="item in previewItems"
          :id="`cs-${item.id}`"
          :key="item.id"
          :title="item.question"
          :heading-level="3"
          :open="openIds.has(item.id)"
          @update:open="setOpen(item.id, $event)"
        >
          <p class="cs-faq__answer">{{ item.answer }}</p>
          <NuxtLink :to="{ path: '/faq', hash: `#${item.id}` }" class="cs-faq__more">
            SSS sayfasında görüntüleyin
          </NuxtLink>
        </AccordionItem>
      </div>
      <p v-else class="info-page__muted">Henüz soru eklenmedi.</p>
    </section>

    <section class="info-page__section" aria-labelledby="cs-corporate-title">
      <h2 id="cs-corporate-title">Kurumsal</h2>
      <ul class="cs-cards">
        <li v-for="card in corporateCards" :key="card.to" class="cs-cards__item">
          <InfoCard :icon="card.icon" :title="card.title" :text="card.text" :to="card.to" class="cs-cards__card" />
        </li>
      </ul>
    </section>
  </article>
</template>

<style scoped>
/* ---- Ortak bilgi sayfası parçaları (info layout .prose alanı içinde) ---- */
.info-page {
  min-width: 0;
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

.info-page__header {
  margin: var(--space-3) 0 var(--space-8);
}

.info-page__title {
  font-size: var(--fs-3xl);
  font-weight: var(--fw-semibold);
  line-height: 1.15;
}

.info-page__lead {
  max-width: 46rem;
  margin-top: var(--space-4);
  color: var(--color-text-secondary);
  font-size: var(--fs-md);
  line-height: var(--lh-normal);
}

.info-page__section {
  margin-top: var(--space-12);
}

.info-page__section > h2:first-child {
  margin-top: 0;
}

.info-page__muted {
  color: var(--color-text-secondary);
  font-size: var(--fs-sm);
}

/* ---- İletişim şeridi ---- */
.cs-contact {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: var(--space-4);
  padding: var(--space-6) var(--space-5);
  border-radius: var(--radius-sm);
  background: var(--color-surface-alt);
}

.cs-contact__intro {
  display: flex;
  align-items: flex-start;
  gap: var(--space-4);
}

.cs-contact__icon {
  flex-shrink: 0;
  color: var(--color-primary);
}

.cs-contact .cs-contact__title {
  margin: 0;
  font-size: var(--fs-lg);
  font-weight: var(--fw-semibold);
  line-height: var(--lh-tight);
}

.cs-contact__text {
  margin: var(--space-1) 0 0;
  color: var(--color-text-secondary);
  font-size: var(--fs-sm);
}

.cs-contact__channels {
  display: flex;
  flex-wrap: wrap;
  gap: 0 var(--space-6);
  margin: 0;
  padding: 0;
  list-style: none;
}

.cs-contact__channels > li {
  margin: 0;
}

.cs-contact__channel {
  display: inline-flex;
  align-items: center;
  gap: var(--space-2);
  min-height: 2.75rem;
  color: var(--color-brand);
  font-weight: var(--fw-semibold);
  overflow-wrap: anywhere;
  text-decoration: none;
}

@media (hover: hover) {
  .cs-contact__channel:hover {
    text-decoration: underline;
    text-underline-offset: 0.2em;
  }
}

/* ---- Kart ızgarası (InfoCard) ---- */
.cs-cards {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: var(--space-4);
  margin: var(--space-5) 0 0;
  padding: 0;
  list-style: none;
}

.cs-cards__item {
  display: flex;
  min-width: 0;
  margin: 0;
}

.cs-cards .cs-cards__card {
  flex: 1;
  background: var(--color-surface-alt);
}

.cs-cards :deep(.info-card__title) {
  margin: 0;
}

.cs-cards :deep(.info-card__text) {
  margin: 0;
}

.cs-cards :deep(.info-card:not(:hover) .info-card__link) {
  text-decoration: none;
}

/* ---- SSS önizlemesi ---- */
.cs-faq__head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-2) var(--space-4);
}

.cs-faq__head h2 {
  margin: 0;
}

.cs-faq__all {
  display: inline-flex;
  align-items: center;
  gap: var(--space-1);
  min-height: 2.75rem;
  color: var(--color-primary-strong);
  font-weight: var(--fw-semibold);
  text-decoration: none;
}

@media (hover: hover) {
  .cs-faq__all:hover {
    text-decoration: underline;
    text-underline-offset: 0.2em;
  }
}

.cs-faq__loading {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
  margin-top: var(--space-4);
}

.cs-faq__list {
  margin-top: var(--space-3);
}

.cs-faq__answer {
  margin: 0;
  max-width: 46rem;
  color: var(--color-text-secondary);
}

.cs-faq__more {
  display: inline-flex;
  align-items: center;
  min-height: 2.75rem;
  margin-top: var(--space-1);
  font-size: var(--fs-sm);
  font-weight: var(--fw-semibold);
}

@media (min-width: 720px) {
  .info-page__title {
    font-size: var(--fs-4xl);
  }

  .info-page__lead {
    font-size: var(--fs-lg);
  }

  .info-page__section {
    margin-top: var(--space-16);
  }

  .cs-contact {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    align-items: center;
    column-gap: var(--space-6);
    padding: var(--space-8);
  }

  .cs-contact__channels {
    grid-column: 1;
    padding-left: calc(36px + var(--space-4));
  }

  .cs-contact__button {
    grid-row: 1 / span 2;
    grid-column: 2;
  }

  .cs-cards {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (min-width: 1200px) {
  /* Profilo bilgi sayfası başlığı: 1440'ta 64px; uzun başlıklar iki satıra iner */
  .info-page__title {
    max-width: 52rem;
    font-size: clamp(var(--fs-5xl), 4.5vw, 4rem);
    line-height: 1.1;
  }

  .cs-cards {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }

  /* Dört kartlık grup tek satırda */
  .cs-cards--four {
    grid-template-columns: repeat(4, minmax(0, 1fr));
  }
}
</style>
