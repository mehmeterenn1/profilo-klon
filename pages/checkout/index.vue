<script setup lang="ts">
/**
 * /checkout (index) → ilk adım /checkout/address.
 * Yönlendirme rota kaydı düzeyindedir (vue-router `redirect`): geçmişe ara kayıt eklenmez (replace ile eşdeğer) ve
 * auth / cart-not-empty / checkout-step middleware'leri doğrudan hedef rotada çalışır (checkout-step erişilebilen en ileri adıma taşır).
 */
definePageMeta({
  redirect: '/checkout/address',
})
</script>

<template>
  <div class="checkout-index" aria-hidden="true" />
</template>
