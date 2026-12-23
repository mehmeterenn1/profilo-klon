<script setup lang="ts">
/**
 * /forgot-password — Şifre sıfırlama bağlantısı isteği (CSR, layout 'auth', middleware 'guest').
 * Emülatörde gerçek e-posta gönderilmez; bağlantı emülatör günlüğünde görünür (docs/notes/faz2-kimlik-hesap.md).
 */
definePageMeta({
  layout: 'auth',
  middleware: 'guest',
})

useSeo({
  title: 'Şifremi unuttum',
  description: 'Profilo hesabınızın şifresini yenilemek için e-posta adresinize sıfırlama bağlantısı isteyin.',
  noindex: true,
})
</script>

<template>
  <div class="auth-page">
    <header class="auth-page__header">
      <h1 class="auth-page__title">Şifrenizi mi unuttunuz?</h1>
      <p class="auth-page__lead">
        Üye olurken kullandığınız e-posta adresini girin; şifrenizi yenilemeniz için size bir bağlantı gönderelim.
      </p>
    </header>

    <ForgotPasswordForm />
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

@media (min-width: 720px) {
  .auth-page__title {
    font-size: var(--fs-3xl);
  }
}
</style>
