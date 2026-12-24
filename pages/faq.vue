<script setup lang="ts">
/**
 * /faq — Sıkça Sorulan Sorular (info layout; routeRules prerender → SSG, dev'de SSR).
 * Veri: GET /api/faq (FaqGroup[]) build/prerender anında çekilir; arama ve akordeon istemcide (FaqAccordion).
 * FAQPage yapısal verisi (schema.org Question/acceptedAnswer) useHead ile <script type="application/ld+json">
 * olarak SSR HTML'ine yazılır; JSON `<`, `>`, `&` kaçışlıdır (utils/faq → serializeFaqJsonLd).
 * Profilo SSS sayfası gibi: kırıntı, giriş paragrafı ve iletişim kutusu yok — H1, (klona özgü, işlevsel) arama, gruplar.
 */
import { computed } from 'vue'
import type { ApiResponse, FaqGroup } from '~/types'
import { getApiErrorMessage } from '~/utils/errors'
import { serializeFaqJsonLd } from '~/utils/faq'

definePageMeta({ layout: 'info', fluidRoot: true })

const api = useApi()

const { data, status, error, refresh } = await useAsyncData('info-faq', () => api<ApiResponse<FaqGroup[]>>('/faq'))

const groups = computed(() => data.value?.data ?? [])
const loading = computed(() => status.value === 'pending' && !data.value)
const errorMessage = computed(() => (error.value ? getApiErrorMessage(error.value, 'Sorular yüklenemedi.') : ''))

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
    <header class="info-page__header">
      <h1 class="info-page__title">Online Satış Hakkında Sıkça Sorulan Sorular</h1>
    </header>

    <div v-if="loading" class="faq-page__loading" aria-busy="true">
      <span class="visually-hidden">Sorular yükleniyor</span>
      <div v-for="index in 2" :key="index" class="faq-page__skeleton-group">
        <BaseSkeleton width="40%" :height="32" />
        <BaseSkeleton v-for="row in 4" :key="row" variant="rect" :height="48" />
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
  </article>
</template>

<style scoped>
/* Başlık ve dikey ritim info layout'tan gelir (.info-page__header / .info-page__title) */
.info-page {
  min-width: 0;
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
  gap: var(--space-2);
}

@media (min-width: 720px) {
  .faq-page__loading {
    gap: var(--space-16);
  }
}

@media (min-width: 1200px) {
  .faq-page__loading {
    gap: var(--space-20);
  }
}
</style>
