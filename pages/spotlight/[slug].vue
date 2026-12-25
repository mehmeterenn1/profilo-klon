<script setup lang="ts">
/**
 * /spotlight/:slug — Profilo'nun içerik ("spotlight") sayfaları (info layout; routeRules prerender → SSG, dev'de SSR):
 * Öne Çıkanlar, Profilo Dünyası, Teknik Destek ve altlarındaki yazılar. Hepsi aynı şablondadır; içerik API'den gelir
 * (GET /api/spotlights/:slug — server-api/data/spotlights.json). Yeni sayfa eklemek için yalnız veriye kayıt eklenir.
 *
 * - `hero` varsa: header'ın hemen altında tam genişlik görsel + beyaz kutuda h1 (InfoHero); yoksa düz h1 başlık.
 * - Giriş paragrafları → bloklar (SpotlightContent: satırlar, kart kaydırıcısı, metin, soru-cevap) → varsa küçük not →
 *   4'lü bilgi kartları (layout). Bölümler arası 48 / 64 / 80px.
 * - Bilinmeyen slug → API 404 → fatal 404 hata sayfası; diğer hatalarda ErrorState + yeniden dene (noindex).
 * - JSON-LD: BreadcrumbList (Profilo'da bu sayfalarda görünür kırıntı yoktur).
 */
import type { ApiResponse, SpotlightPage } from '~/types'

definePageMeta({ layout: 'info', fluidRoot: true })

/** Sayfa yüklenemediğinde (API hatası) başlık */
const ERROR_TITLE = 'Profilo'

const api = useApi()
const route = useRoute()
const config = useRuntimeConfig()

const slug = computed(() => {
  const value = route.params.slug
  return ((Array.isArray(value) ? value[0] : value) ?? '').trim()
})

const { data, status, error, refresh } = await useAsyncData(
  () => `spotlight-${slug.value}`,
  () => api<ApiResponse<SpotlightPage>>(`/spotlights/${encodeURIComponent(slug.value)}`),
)

if (getApiErrorStatus(error.value) === 404) {
  // statusMessage HTTP durum satırına yazılır (yalnız ASCII); Türkçe açıklama message alanında
  throw createError({ statusCode: 404, statusMessage: 'Not Found', message: 'Sayfa bulunamadı', fatal: true })
}

const page = computed<SpotlightPage | null>(() => data.value?.data ?? null)
const errorMessage = computed(() => getApiErrorMessage(error.value, 'Sayfa yüklenemedi. Lütfen tekrar deneyin.'))

useSeo(() => ({
  title: page.value?.seoTitle ?? ERROR_TITLE,
  description: page.value?.summary ?? 'Profilo ürünleri, teknolojileri ve hizmetleri hakkında bilgi sayfası.',
  image: page.value?.hero?.src,
  path: spotlightPath(slug.value),
  noindex: page.value === null,
}))

const siteUrl = String(config.public.siteUrl || '').replace(/\/+$/, '')
useHead(() => ({
  script: page.value
    ? [
        {
          key: 'spotlight-breadcrumb-jsonld',
          type: 'application/ld+json',
          innerHTML: serializeJsonLd(
            buildBreadcrumbJsonLd(buildSpotlightBreadcrumb(page.value), siteUrl, spotlightPath(page.value.slug)),
          ),
        },
      ]
    : [],
}))
</script>

<template>
  <article class="info-page spotlight-page" :class="{ 'spotlight-page--hero': page?.hero }">
    <template v-if="page">
      <InfoHero
        v-if="page.hero"
        :title="page.title"
        :image="page.hero.src"
        :image-alt="page.hero.alt"
        :image-width="page.hero.width"
        :image-height="page.hero.height"
        :image-position="page.heroPosition"
      />
      <header v-else class="spotlight-page__header">
        <h1 class="info-page__title">{{ page.title }}</h1>
      </header>

      <div v-if="page.intro" class="info-page__section spotlight-page__intro">
        <p v-for="(paragraph, index) in page.intro" :key="index">{{ paragraph }}</p>
      </div>

      <SpotlightContent :blocks="page.blocks" class="spotlight-page__content" />

      <p v-if="page.note" class="spotlight-page__note">{{ page.note }}</p>
    </template>

    <template v-else>
      <header class="info-page__header">
        <h1 class="info-page__title">{{ ERROR_TITLE }}</h1>
      </header>
      <ErrorState title="Sayfa yüklenemedi" :message="errorMessage" :loading="status === 'pending'" @retry="refresh()" />
    </template>
  </article>
</template>

<style scoped>
.spotlight-page {
  min-width: 0;
}

/* Kahramanlı sayfa: şablon veriden geldiği için layout'un üst boşluğu burada geri alınır (rehber detayıyla aynı) */
.spotlight-page--hero {
  margin-top: calc(-1 * var(--info-section-space, var(--space-12)));
}

.spotlight-page__intro {
  max-width: 60rem;
}

/* Düz başlıkta giriş başlığın hemen altında, kahramanda bir bölüm boşluğu sonra */
.spotlight-page__header + .spotlight-page__intro {
  margin-top: var(--space-2);
}

.spotlight-page--hero .spotlight-page__intro {
  margin-top: var(--info-section-space, var(--space-12));
}

.spotlight-page__content {
  margin-top: var(--info-section-space, var(--space-12));
}

.spotlight-page__note {
  max-width: 60rem;
  margin: var(--space-8) 0 0;
  color: var(--color-text-secondary);
  font-size: var(--fs-sm);
  line-height: 1.25rem;
}

@media (min-width: 1200px) {
  .spotlight-page__header + .spotlight-page__intro {
    margin-top: var(--space-4);
  }
}
</style>
