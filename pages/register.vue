<script setup lang="ts">
/**
 * /register — Üye ol (CSR, layout 'auth', middleware 'guest').
 * Başarılı kayıtta (RegisterForm hoş geldin toast'ı gösterir) güvenli `?redirect=` hedefine, yoksa /account'a gidilir.
 */
definePageMeta({
  layout: 'auth',
  middleware: 'guest',
})

const route = useRoute()

const redirect = computed(() => resolveSafeRedirect(route.query.redirect))
const loginLink = computed(() =>
  redirect.value ? { path: '/login', query: { redirect: redirect.value } } : { path: '/login' },
)

useSeo({
  title: 'Üye ol',
  description: 'Ücretsiz Profilo hesabı oluşturun; siparişlerinizi takip edin, adres ve favorilerinizi kaydedin.',
  noindex: true,
})
</script>

<template>
  <div class="auth-page">
    <h1 class="auth-page__title">Hesap oluşturun</h1>

    <RegisterForm :redirect-to="redirect ?? '/account'" />

    <p class="auth-page__switch">
      Zaten üye misiniz?
      <NuxtLink :to="loginLink" class="auth-page__switch-link">Giriş yapın</NuxtLink>
    </p>
  </div>
</template>

<style scoped>
/* Başlık → form 16px (gerçek sayfa), sonraki bloklar 24px */
.auth-page {
  display: flex;
  flex-direction: column;
  gap: var(--space-6);
}

.auth-page__title + * {
  margin-top: calc(var(--space-4) - var(--space-6));
}

/* Giriş sayfası başlığı (SingleKey ID): her genişlikte 20px / 24px, lacivert #0f1b46, 0.25px harf aralığı */
.auth-page__title {
  color: var(--color-navy);
  font-size: var(--fs-lg);
  font-weight: var(--fw-semibold);
  line-height: var(--lh-tight);
  letter-spacing: 0.015625rem;
}

.auth-page__switch {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: center;
  gap: var(--space-1) var(--space-2);
  padding-top: var(--space-5);
  border-top: 1px solid var(--color-border);
  font-size: var(--fs-md);
}

.auth-page__switch-link {
  display: inline-flex;
  align-items: center;
  min-height: 2.75rem;
  color: var(--color-brand);
  font-weight: var(--fw-semibold);
  text-decoration: underline;
  text-underline-offset: 0.2em;
}

.auth-page__switch-link:hover {
  color: var(--color-brand-dark);
}
</style>
