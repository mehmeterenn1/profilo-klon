<script setup lang="ts">
// Uygulama kökü (docs/ARCHITECTURE.md §14):
// layout + sayfa, uygulama genelindeki katmanlar (çekmeceler, modallar, toast, çerez bandı) ve katalog önyüklemesi.
// Katalog (menü, kategoriler, seriler) SSR'da bir kez yüklenir; istemci aynı veriyi Pinia yükünden alır.
// Not: Nuxt hata durumunda bu bileşen yerine error.vue'yu çizer; oradaki katman listesi bununla aynı tutulmalıdır.
const catalog = useCatalogStore()
await callOnce('catalog-bootstrap', () => catalog.bootstrap())
</script>

<template>
  <div class="app-root">
    <NuxtLoadingIndicator color="var(--color-primary)" :height="3" />
    <!-- İstemci tarafı gezinmede yeni sayfa başlığını ekran okuyuculara duyurur -->
    <NuxtRouteAnnouncer />
    <!-- Çerez bandı DOM'da sayfadan ÖNCE: klavye ve ekran okuyucu kullanıcısı karara ilk Tab'da ulaşır (WCAG 2.4.11);
         görsel konumu yine alttadır (position: fixed), sayfa sonu boşluğu #teleports'a çizilir -->
    <CookieBanner />
    <NuxtLayout>
      <NuxtPage />
    </NuxtLayout>

    <!-- Uygulama genelindeki katmanlar (organizmalar) -->
    <NavDrawer />
    <SearchOverlay />
    <MiniCartDrawer />
    <LoginModal />
    <QuickViewModal />
    <AddressFormModal />
    <InstallmentsModal />
    <ConfirmDialog />
    <ToastContainer />
    <CompareBar />
    <BackToTop />
  </div>
</template>
