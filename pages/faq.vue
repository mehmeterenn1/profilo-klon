<script setup lang="ts">
/**
 * /faq — Sıkça Sorulan Sorular (info layout; routeRules prerender → SSG, dev'de SSR).
 * Veri: GET /api/faq (FaqGroup[]) build/prerender anında çekilir; arama ve akordeon istemcide (FaqAccordion).
 * FAQPage yapısal verisi (schema.org Question/acceptedAnswer) useHead ile <script type="application/ld+json">
 * olarak SSR HTML'ine yazılır; JSON `<`, `>`, `&` kaçışlıdır (utils/faq → serializeFaqJsonLd).
 */
import { computed } from 'vue'
import type { ApiResponse, FaqGroup } from '~/types'
import { CUSTOMER_SERVICE_PHONE } from '~/utils/constants'
import { getApiErrorMessage } from '~/utils/errors'
import { serializeFaqJsonLd } from '~/utils/faq'

definePageMeta({ layout: 'info' })

const api = useApi()

const { data, status, error, refresh } = await useAsyncData('info-faq', () => api<ApiResponse<FaqGroup[]>>('/faq'))

const groups = computed(() => data.value?.data ?? [])
const loading = computed(() => status.value === 'pending' && !data.value)
const errorMessage = computed(() => (error.value ? getApiErrorMessage(error.value, 'Sorular yüklenemedi.') : ''))
const phoneHref = `tel:${CUSTOMER_SERVICE_PHONE.replace(/\s/g, '')}`

const breadcrumb = [
  { label: 'Ana Sayfa', to: '/' },
  { label: 'Müşteri Hizmetleri', to: '/customer-service' },
  { label: 'Sıkça Sorulan Sorular' },
]

useHead(() => ({
  script:
    groups.value.length > 0
      ? [{ key: 'faq-jsonld', type: 'application/ld+json', innerHTML: serializeFaqJsonLd(groups.value) }]
      : [],
}))

useSeo({
  title: 'Sıkça Sorulan Sorular',
  description:
    'Sipariş takibi, teslimat süreleri, kargo ücreti, taksit, iade, garanti ve üyelik hakkında en çok sorulan soruların yanıtları.',
  path: '/faq',
})
</script>

<template>
  <article class="info-page">
    <Breadcrumb :items="breadcrumb" class="info-page__breadcrumb" />

    <header class="info-page__header">
      <h1 class="info-page__title">Sıkça Sorulan Sorular</h1>
      <p class="info-page__lead">
        Siparişten teslimata, ödemeden garantiye kadar en çok merak edilen konuları tek sayfada topladık. Aradığınız
        yanıtı bulmak için konu başlıklarına göz atabilir ya da aşağıdaki kutuya birkaç kelime yazabilirsiniz.
      </p>
    </header>

    <div v-if="loading" class="faq-page__loading" aria-busy="true">
      <span class="visually-hidden">Sorular yükleniyor</span>
      <BaseSkeleton variant="rect" height="7rem" />
      <div v-for="index in 2" :key="index" class="faq-page__skeleton-group">
        <BaseSkeleton width="40%" :height="28" />
        <BaseSkeleton v-for="row in 4" :key="row" variant="rect" :height="56" />
      </div>
    </div>

    <ErrorState
      v-else-if="error"
      title="Sorular yüklenemedi"
      :message="errorMessage"
      @retry="refresh()"
    />

    <EmptyState
      v-else-if="groups.length === 0"
      icon="help-circle"
      title="Henüz soru eklenmedi"
      description="Sıkça sorulan sorular yakında burada olacak. Sorularınız için bize ulaşabilirsiniz."
      action-label="Bize ulaşın"
      action-to="/contact"
    />

    <FaqAccordion v-else :groups="groups" />

    <section class="faq-page__contact" aria-labelledby="faq-contact-title">
      <BaseIcon name="message" :size="36" :stroke-width="1.5" class="faq-page__contact-icon" />
      <div class="faq-page__contact-text">
        <h2 id="faq-contact-title" class="faq-page__contact-title">Sorunuzun yanıtını bulamadınız mı?</h2>
        <p>
          Çağrı merkezimize haftanın her günü
          <a :href="phoneHref" class="faq-page__phone">{{ CUSTOMER_SERVICE_PHONE }}</a> numarasından ulaşabilirsiniz.
          Dilerseniz sorunuzu iletişim formuyla yazılı olarak da iletebilirsiniz.
        </p>
      </div>
      <div class="faq-page__contact-actions">
        <BaseButton to="/contact" icon-left="mail">Bize yazın</BaseButton>
        <BaseButton variant="outline" to="/customer-service">Müşteri Hizmetleri</BaseButton>
      </div>
    </section>
  </article>
</template>

<style scoped>
/* ---- Bilgi sayfası iskeleti (info layout .prose alanı içinde) ---- */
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

/* ---- Yükleniyor ---- */
.faq-page__loading {
  display: flex;
  flex-direction: column;
  gap: var(--space-8);
}

.faq-page__skeleton-group {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
}

/* ---- İletişim kutusu ---- */
.faq-page__contact {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: var(--space-4);
  margin-top: var(--space-12);
  padding: var(--space-6) var(--space-5);
  border-radius: var(--radius-sm);
  background: var(--color-surface-alt);
}

.faq-page__contact-icon {
  flex-shrink: 0;
  color: var(--color-primary);
}

.faq-page__contact-text {
  display: flex;
  flex: 1 1 auto;
  flex-direction: column;
  gap: var(--space-2);
  color: var(--color-text-secondary);
  font-size: var(--fs-md);
}

.faq-page__contact .faq-page__contact-title {
  margin: 0;
  color: var(--color-text);
  font-size: var(--fs-lg);
  font-weight: var(--fw-semibold);
}

.faq-page__phone {
  font-weight: var(--fw-semibold);
  white-space: nowrap;
}

.faq-page__contact-actions {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-3);
}

@media (min-width: 720px) {
  .info-page__title {
    font-size: var(--fs-4xl);
  }

  .info-page__lead {
    font-size: var(--fs-lg);
  }

  .faq-page__contact {
    display: grid;
    grid-template-columns: auto minmax(0, 1fr);
    align-items: start;
    column-gap: var(--space-5);
    padding: var(--space-8);
  }

  .faq-page__contact-actions {
    grid-column: 2;
  }
}

@media (min-width: 1200px) {
  /* Profilo bilgi sayfası başlığı: 1440'ta 64px; uzun başlıklar iki satıra iner */
  .info-page__title {
    max-width: 52rem;
    font-size: clamp(var(--fs-5xl), 4.5vw, 4rem);
    line-height: 1.1;
  }
}
</style>
