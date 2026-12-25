<script setup lang="ts">
/**
 * /applications/:type — yetkili servis (`service-center`) ve yetkili satıcı (`dealer`) başvuru formu (default layout;
 * routeRules prerender → SSG, dev'de SSR). Profilo başvuru sayfası düzeni: açık mavi zemin, kırıntı, h1, beyaz form kartı.
 *
 * - Başlık ve meta açıklaması türe göredir (utils/application.ts → APPLICATION_META); veri çekmez, gönderimi
 *   ApplicationForm yapar.
 * - Bilinmeyen tür → 404 hata sayfası (`validate`: istemci gezinmesinde de sayfa hiç kurulmadan).
 * - JSON-LD: BreadcrumbList (görünür kırıntıyla aynı yol).
 */
import type { ApplicationType, BreadcrumbItem } from '~/types'

definePageMeta({
  layout: 'default',
  fluidRoot: true,
  validate: (route) => isApplicationType(route.params.type) || { statusCode: 404, statusMessage: 'Not Found' },
})

const config = useRuntimeConfig()
const param = useRoute().params.type

// `validate` geçersiz türü elediği için yalnız tipi daraltır
if (!isApplicationType(param)) {
  throw createError({ statusCode: 404, statusMessage: 'Not Found', message: 'Sayfa bulunamadı', fatal: true })
}

const type: ApplicationType = param
const { title, description } = APPLICATION_META[type]
const path = applicationPath(type)

const breadcrumb: BreadcrumbItem[] = [
  { label: 'Ana Sayfa', to: '/' },
  { label: 'Müşteri Hizmetleri', to: '/customer-service' },
  { label: title },
]

useSeo({ title, description, path })

const siteUrl = String(config.public.siteUrl || '').replace(/\/+$/, '')
useHead({
  script: [
    {
      key: 'application-breadcrumb-jsonld',
      type: 'application/ld+json',
      innerHTML: serializeJsonLd(buildBreadcrumbJsonLd(breadcrumb, siteUrl, path)),
    },
  ],
})
</script>

<template>
  <div class="application-page">
    <div class="container-wide">
      <Breadcrumb :items="breadcrumb" class="application-page__breadcrumb" />
      <h1 class="application-page__title">{{ title }}</h1>
      <div class="application-page__card">
        <ApplicationForm :type="type" />
      </div>
    </div>
  </div>
</template>

<style scoped>
/* En az bir ekran: başarı görünümünde (form kapalı) açık mavi zemin footer'dan önce kesilmez */
.application-page {
  min-height: calc(100dvh - var(--header-height));
  padding-block: var(--space-4) var(--space-12);
  background: var(--color-surface-alt);
}

/* 32px dokunma alanında ortalı ev ikonu içerik kenarına hizalanır */
.application-page__breadcrumb {
  margin-left: -0.4375rem;
}

.application-page__title {
  margin: var(--space-4) 0 var(--space-6);
  color: var(--color-text);
  font-size: var(--fs-3xl);
  line-height: 2.5rem;
  text-wrap: balance;
}

.application-page__card {
  padding: var(--space-6) var(--space-4);
  border-radius: var(--radius-sm);
  background: var(--color-surface);
}

@media (min-width: 720px) {
  .application-page {
    padding-block: var(--space-6) var(--space-16);
  }

  .application-page__title {
    margin-bottom: var(--space-8);
    font-size: var(--fs-4xl);
    line-height: 2.75rem;
  }

  .application-page__card {
    padding: var(--space-8);
  }
}

@media (min-width: 1200px) {
  .application-page {
    padding-block: var(--space-8) var(--space-20);
  }

  .application-page__title {
    font-size: var(--fs-5xl);
    line-height: 3.5rem;
  }

  .application-page__card {
    padding: var(--space-12);
  }
}
</style>
