<script setup lang="ts">
/**
 * /login — Giriş (CSR, layout 'auth', middleware 'guest').
 * `?redirect=` yalnızca güvenli site içi yol ise kullanılır (utils/redirect.ts — guest middleware ile aynı kurallar);
 * başarılı girişte oraya, yoksa /account'a gidilir. "Üye olun" bağlantısı yönlendirme hedefini taşır.
 */
definePageMeta({
  layout: 'auth',
  middleware: 'guest',
})

const route = useRoute()

const redirect = computed(() => resolveSafeRedirect(route.query.redirect))
const registerLink = computed(() =>
  redirect.value ? { path: '/register', query: { redirect: redirect.value } } : { path: '/register' },
)

useSeo({
  title: 'Giriş yap',
  description: 'Profilo hesabınıza giriş yapın; siparişlerinizi takip edin, adreslerinizi ve favorilerinizi yönetin.',
  noindex: true,
})
</script>

<template>
  <div class="auth-page">
    <h1 class="auth-page__title">Kaydolun veya giriş yapın</h1>

    <AlertBox v-if="redirect" variant="info">Giriş yaptıktan sonra kaldığınız sayfaya geri döneceksiniz.</AlertBox>

    <LoginForm :redirect-to="redirect ?? '/account'" />

    <p class="auth-page__switch">
      Hesabınız yok mu?
      <NuxtLink :to="registerLink" class="auth-page__switch-link">Üye olun</NuxtLink>
    </p>
  </div>
</template>

<style scoped>
/* Başlık → form 16px (gerçek sayfa), form → üyelik bağlantısı 24px */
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
