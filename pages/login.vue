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
    <header class="auth-page__header">
      <h1 class="auth-page__title">Kayıt olun veya giriş yapın</h1>
      <p class="auth-page__lead">
        Profilo hesabınızla siparişlerinizi takip edin, adreslerinizi kaydedin ve favorilerinize her cihazdan ulaşın.
      </p>
    </header>

    <AlertBox v-if="redirect" variant="info">Giriş yaptıktan sonra kaldığınız sayfaya geri döneceksiniz.</AlertBox>

    <LoginForm :redirect-to="redirect ?? '/account'" />

    <p class="auth-page__switch">
      Hesabınız yok mu?
      <NuxtLink :to="registerLink" class="auth-page__switch-link">Üye olun</NuxtLink>
    </p>
  </div>
</template>

<style scoped>
.auth-page {
  display: flex;
  flex-direction: column;
  gap: var(--space-6);
}

.auth-page__header {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
}

.auth-page__title {
  color: var(--color-text);
  font-size: var(--fs-2xl);
  font-weight: var(--fw-semibold);
  line-height: var(--lh-tight);
}

.auth-page__lead {
  color: var(--color-text-secondary);
  font-size: var(--fs-md);
  line-height: var(--lh-normal);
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

@media (min-width: 720px) {
  .auth-page__title {
    font-size: var(--fs-3xl);
  }
}
</style>
