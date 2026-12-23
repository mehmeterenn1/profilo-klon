<script setup lang="ts">
/**
 * Varsayılan şablon (docs/ARCHITECTURE.md §14): skip-link, AppHeader, <main id="main"> + slot, AppFooter.
 * Template katmanı: yalnızca yerleşim — veri çekmez.
 */
</script>

<template>
  <div class="layout-default">
    <a href="#main" class="skip-link">İçeriğe geç</a>
    <AppHeader />
    <main id="main" class="layout-default__main" tabindex="-1">
      <slot />
    </main>
    <AppFooter />
  </div>
</template>

<style scoped>
.layout-default {
  display: flex;
  flex-direction: column;
  min-height: 100vh;
  min-height: 100dvh;
}

.layout-default__main {
  flex: 1 0 auto;
  min-width: 0;
}

.layout-default__main:focus {
  outline: none;
  box-shadow: none;
}
</style>
