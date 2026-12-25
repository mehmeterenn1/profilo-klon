<script setup lang="ts">
/**
 * Genel hata sayfası (docs/ARCHITECTURE.md §15) — Nuxt hata durumunda app.vue YERİNE çizilir.
 * - default layout içinde (header/footer çalışsın diye katalog önyüklemesi ve çekmece/modal katmanları burada da var).
 * - 404 → NotFoundView (homeMode "clear-error"); diğer kodlar → "Bir şeyler ters gitti" içeriği
 *   (geliştirmede hata mesajı da gösterilir). "Ana sayfaya dön" → clearError({ redirect: '/' }).
 * Sayfa içindeki bağlantılarla gezinmek de hatayı temizler (Nuxt router afterEach → clearError).
 */
import type { NuxtError } from '#app'

const props = defineProps<{ error: NuxtError }>()

const catalog = useCatalogStore()
await callOnce('catalog-bootstrap', () => catalog.bootstrap())

const statusCode = computed(() => {
  const code = Number(props.error.statusCode ?? props.error.status ?? 500)
  return Number.isFinite(code) && code >= 400 ? code : 500
})
const is404 = computed(() => statusCode.value === 404)
const isDev = import.meta.dev
const detail = computed(() => props.error.message || props.error.statusMessage || '')

useSeo(() => ({
  title: is404.value ? 'Sayfa bulunamadı' : 'Bir şeyler ters gitti',
  description: is404.value
    ? 'Aradığınız sayfa bulunamadı. Profilo ürünlerini arayabilir veya popüler kategorilere göz atabilirsiniz.'
    : 'Beklenmeyen bir hata oluştu. Lütfen daha sonra tekrar deneyin.',
  noindex: true,
}))

async function goHome(): Promise<void> {
  await clearError({ redirect: '/' })
}

function reload(): void {
  window.location.reload()
}
</script>

<template>
  <div class="app-root">
    <!-- app.vue ile aynı kök parçalar (hata durumunda app.vue çizilmez) -->
    <NuxtLoadingIndicator color="var(--color-primary)" :height="3" />
    <NuxtRouteAnnouncer />
    <!-- Çerez bandı sayfadan önce (app.vue ile aynı sıra; WCAG 2.4.11) -->
    <CookieBanner />
    <NuxtLayout name="default">
      <NotFoundView v-if="is404" home-mode="clear-error" />

      <section v-else class="error-page" aria-labelledby="error-page-title">
        <div class="container error-page__inner">
          <span class="error-page__icon" aria-hidden="true">
            <BaseIcon name="alert-triangle" :size="40" />
          </span>
          <p class="error-page__code">Hata {{ statusCode }}</p>
          <h1 id="error-page-title" class="error-page__title">Bir şeyler ters gitti</h1>
          <p class="error-page__text">
            İsteğinizi işlerken beklenmeyen bir sorun oluştu. Sayfayı yenilemeyi deneyebilir ya da ana sayfaya dönerek
            alışverişe devam edebilirsiniz.
          </p>

          <pre v-if="isDev && detail" class="error-page__detail">{{ detail }}</pre>

          <div class="error-page__actions">
            <BaseButton icon-left="home" @click="goHome">Ana sayfaya dön</BaseButton>
            <BaseButton variant="outline" icon-left="refresh" @click="reload">Sayfayı yenile</BaseButton>
          </div>
        </div>
      </section>
    </NuxtLayout>

    <!-- app.vue çizilmediği için uygulama genelindeki katmanlar burada da yer alır -->
    <PageLoading />
    <NavDrawer />
    <SearchOverlay />
    <MiniCartDrawer />
    <LoginModal />
    <AddressFormModal />
    <InstallmentsModal />
    <QuickViewModal />
    <ConfirmDialog />
    <ToastContainer />
    <CompareBar />
    <BackToTop />
  </div>
</template>

<style scoped>
.error-page__inner {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding-block: var(--space-16);
  text-align: center;
}

.error-page__icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 5rem;
  height: 5rem;
  border-radius: 50%;
  background: var(--color-primary-soft);
  color: var(--color-primary-strong);
}

.error-page__code {
  margin-top: var(--space-5);
  color: var(--color-text-secondary);
  font-size: var(--fs-sm);
  font-weight: var(--fw-semibold);
  letter-spacing: 0.06em;
  text-transform: uppercase;
}

.error-page__title {
  margin-top: var(--space-2);
  font-size: var(--fs-2xl);
  font-weight: var(--fw-semibold);
}

.error-page__text {
  max-width: 36rem;
  margin-top: var(--space-4);
  color: var(--color-text-secondary);
}

.error-page__detail {
  width: 100%;
  max-width: 40rem;
  margin: var(--space-6) 0 0;
  padding: var(--space-4);
  overflow-x: auto;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-sm);
  background: var(--color-surface-muted);
  color: var(--color-danger);
  font-size: var(--fs-sm);
  text-align: left;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}

.error-page__actions {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: var(--space-3);
  margin-top: var(--space-8);
}

@media (min-width: 720px) {
  .error-page__inner {
    padding-block: var(--space-20);
  }

  .error-page__title {
    font-size: var(--fs-4xl);
  }
}
</style>
