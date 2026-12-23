<script setup lang="ts">
/**
 * Hesap şablonu (docs/ARCHITECTURE.md §14): AppHeader, açık gri zeminde iki sütun
 * (≥1200px: solda ~280px AccountSidebar, sağda sayfa slotu; daha dar ekranlarda sidebar üstte), AppFooter.
 * AccountSidebar kendi duyarlı görünümünü yönetir. Template katmanı: yalnızca yerleşim — veri çekmez.
 */
</script>

<template>
  <div class="layout-account">
    <a href="#main" class="skip-link">İçeriğe geç</a>
    <AppHeader />

    <div class="layout-account__body bg-alt">
      <div class="container-wide layout-account__grid">
        <div class="layout-account__sidebar">
          <AccountSidebar />
        </div>
        <main id="main" class="layout-account__main" tabindex="-1">
          <slot />
        </main>
      </div>
    </div>

    <AppFooter />
  </div>
</template>

<style scoped>
.layout-account {
  display: flex;
  flex-direction: column;
  min-height: 100vh;
  min-height: 100dvh;
}

.layout-account__body {
  flex: 1 0 auto;
}

.layout-account__grid {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: var(--space-5);
  align-items: start;
  padding-block: var(--space-6) var(--space-12);
}

.layout-account__sidebar,
.layout-account__main {
  min-width: 0;
}

.layout-account__main:focus {
  outline: none;
  box-shadow: none;
}

@media (min-width: 720px) {
  .layout-account__grid {
    gap: var(--space-6);
    padding-block: var(--space-8) var(--space-16);
  }
}

@media (min-width: 1200px) {
  .layout-account__grid {
    grid-template-columns: 17.5rem minmax(0, 1fr);
    gap: var(--space-8);
    padding-block: var(--space-10) var(--space-16);
  }

  .layout-account__sidebar {
    position: sticky;
    top: calc(var(--header-height-compact) + var(--space-6));
  }
}
</style>
