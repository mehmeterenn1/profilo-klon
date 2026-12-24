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
    <h1 class="auth-page__title">Şifrenizi mi unuttunuz?</h1>
    <p class="auth-page__lead">
      Üye olurken kullandığınız e-posta adresini girin; şifrenizi yenilemeniz için size bir bağlantı gönderelim.
    </p>

    <ForgotPasswordForm />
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

/* Akışı anlatan tek satırlık yönerge (giriş ve kayıt sayfalarında yok) */
.auth-page__lead {
  color: var(--color-text-secondary);
  font-size: var(--fs-md);
  line-height: var(--lh-normal);
}
</style>
