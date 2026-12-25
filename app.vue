<script setup lang="ts">
// Uygulama kökü (docs/ARCHITECTURE.md §14):
// layout + sayfa, uygulama genelindeki katmanlar (çekmeceler, modallar, toast, çerez bandı) ve katalog önyüklemesi.
// Katalog (menü, kategoriler, seriler) SSR'da bir kez yüklenir; istemci aynı veriyi Pinia yükünden alır.
// Not: Nuxt hata durumunda bu bileşen yerine error.vue'yu çizer; oradaki katman listesi bununla aynı tutulmalıdır.
const catalog = useCatalogStore()
await callOnce('catalog-bootstrap', () => catalog.bootstrap())

// Kök yazı boyutu (assets/css/main.css): Profilo'nun ana sayfa, kampanya, sepet ve içerik sayfaları akışkan kök kullanır;
// sayfa `definePageMeta({ fluidRoot: true })` ile seçer. Uygulama kökündeki rota `page:finish`'te güncellenir, bu yüzden
// sınıf yeni sayfa çizilmeye hazır olduğunda değişir (sunucuda SSR HTML'ine yazılır, hidrasyonda sıçrama olmaz).
const route = useRoute()

// Yumuşak kaydırma (main.css `smooth-scroll`) ilk konumlanma bitince açılır: çapalı adres doğrudan açılınca bölüm
// animasyonsuz yerine oturur.
const settled = ref(false)
onMounted(() => {
  settled.value = true
})

useHead({
  htmlAttrs: { class: computed(() => ({ 'root-fluid': route.meta.fluidRoot === true, 'smooth-scroll': settled.value })) },
})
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

    <!-- Veri bekleyen sayfa geçişinde spinner -->
    <PageLoading />

    <!-- Uygulama genelindeki katmanlar (organizmalar) -->
    <NavDrawer />
    <SearchOverlay />
    <MiniCartDrawer />
    <LoginModal />
    <AddressFormModal />
    <InstallmentsModal />
    <QuickViewModal />
    <ConfirmDialog />
    <ToastContainer />
    <CompareBar />
    <BackToTop />
  </div>
</template>
