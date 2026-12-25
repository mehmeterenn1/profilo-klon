<script setup lang="ts">
/**
 * /account — Hesabım üst sayfası (CSR, layout 'account', middleware 'auth').
 * Alt sayfalar (<NuxtPage>): Profilim, Siparişlerim (+ detay), Ürünlerim, Adreslerim, Favorilerim, Değerlendirmelerim.
 * Layout ve middleware alt rotalara da uygulanır (Nuxt eşleşen rota kayıtlarının meta'sını birleştirir).
 * Sol menü (AccountSidebar) layout'tadır. Sayfa yolu (breadcrumb) çizilmez: Profilo'da yol yalnız listeleme sayfalarında,
 * footer'ın içinde görünür; hesap sayfalarında konumu menüdeki etkin öğe gösterir.
 */
definePageMeta({
  layout: 'account',
  middleware: 'auth',
})

useSeo({
  title: 'Hesabım',
  description: 'Profilo hesabınız: profil bilgileri, siparişler, kayıtlı ürünler, adresler, favoriler ve değerlendirmeler.',
  noindex: true,
})
</script>

<template>
  <div class="account-page">
    <NuxtPage />
  </div>
</template>

<style scoped>
.account-page {
  min-width: 0;
}
</style>
