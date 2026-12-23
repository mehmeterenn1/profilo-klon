<script setup lang="ts">
/**
 * ToastContainer — `ui.toasts` bildirim yığını (docs/ARCHITECTURE.md §13.3).
 *
 * - İki kalıcı canlı bölge: hata bildirimleri `aria-live="assertive"`, diğerleri `aria-live="polite"`
 *   (bölgeler sayfa açılışından beri DOM'dadır; eklenen ToastItem ekran okuyucuya duyurulur).
 * - Konum: masaüstü/tablet sağ alt (25rem), mobil altta tam genişlik. Alt sabit katmanların üstünde durur:
 *   `--cookie-banner-height` + `--compare-bar-height` (CookieBanner / CompareBar) ve görünürse `--back-to-top-offset` (BackToTop).
 * - Mini sepet çekmecesi açıkken (≥720px) çekmecenin soluna kayar; mobilde bir çekmece/modal açıkken üste, çekmece
 *   başlığının altına taşınır (alttaki "Alışverişi Tamamla" vb. düğmeleri ve üstteki kapat düğmesini örtmesin).
 * - TransitionGroup: giriş/çıkışta yükseklik de animasyonludur (kalanlar yumuşakça kayar); hareket azaltma tercihinde
 *   main.css geçişleri kısaltır. z-index `--z-toast`. Boş alanı tıklamayı engellemez (pointer-events).
 * - Süre/zamanlayıcı ui store'dadır (vars. 4 sn); kapatma → `ui.dismissToast(id)`.
 */
const ui = useUiStore()

const politeToasts = computed(() => ui.toasts.filter((toast) => toast.type !== 'error'))
const errorToasts = computed(() => ui.toasts.filter((toast) => toast.type === 'error'))

/** Mobilde alttan açılan modal / tam ekran çekmece varken yığın üste alınır */
const atTopOnMobile = computed(() => ui.activeModal !== null || ui.isAnyDrawerOpen)
/** Sağdan açılan mini sepet varken (≥720px) yığın çekmecenin soluna kayar */
const besideDrawer = computed(() => ui.drawers.miniCart)

function dismiss(id: number): void {
  ui.dismissToast(id)
}
</script>

<template>
  <div
    class="toast-container"
    :class="{
      'toast-container--top-mobile': atTopOnMobile,
      'toast-container--beside-drawer': besideDrawer,
    }"
  >
    <TransitionGroup
      tag="ol"
      name="toast"
      class="toast-container__list"
      aria-live="polite"
      aria-relevant="additions"
      aria-label="Bildirimler"
    >
      <li v-for="toast in politeToasts" :key="toast.id" class="toast-container__item">
        <ToastItem :toast="toast" @dismiss="dismiss" />
      </li>
    </TransitionGroup>
    <TransitionGroup
      tag="ol"
      name="toast"
      class="toast-container__list"
      aria-live="assertive"
      aria-relevant="additions"
      aria-label="Hata bildirimleri"
    >
      <li v-for="toast in errorToasts" :key="toast.id" class="toast-container__item">
        <ToastItem :toast="toast" @dismiss="dismiss" />
      </li>
    </TransitionGroup>
  </div>
</template>

<style scoped>
.toast-container {
  /* Ekran kenarına uzaklık; alt sabit katmanlar (çerez bandı, karşılaştırma çubuğu, yukarı çık) kadar yukarıda durur */
  --toast-edge: var(--space-3);
  --toast-bottom: calc(
    var(--toast-edge) + env(safe-area-inset-bottom, 0px) + var(--cookie-banner-height, 0px) +
      var(--compare-bar-height, 0px) + var(--back-to-top-offset, 0px)
  );

  position: fixed;
  right: var(--toast-edge);
  bottom: var(--toast-bottom);
  left: var(--toast-edge);
  z-index: var(--z-toast);
  display: flex;
  flex-direction: column;
  pointer-events: none;
  transition:
    bottom var(--transition),
    right var(--transition);
}

/* Mobil: alttan açılan modal / tam ekran çekmece varken üstte — çekmece başlığının (kapat düğmesi) altında */
.toast-container--top-mobile {
  top: calc(env(safe-area-inset-top, 0px) + 4rem);
  bottom: auto;
}

.toast-container__list {
  display: flex;
  flex-direction: column;
  margin: 0;
  padding: 0;
  list-style: none;
}

/* Boşluk öğenin içinde (padding): çıkışta yükseklikle birlikte kapanır, yığın sıçramaz */
.toast-container__item {
  display: flex;
  justify-content: flex-end;
  max-height: 14rem;
  padding-top: var(--space-2);
}

/* ---- Geçişler ---- */
.toast-enter-active,
.toast-leave-active {
  overflow: hidden;
  transition:
    opacity var(--transition),
    transform var(--transition),
    max-height var(--transition),
    padding-top var(--transition);
}

.toast-enter-from {
  max-height: 0;
  padding-top: 0;
  opacity: 0;
  transform: translateY(0.75rem) scale(0.98);
}

.toast-leave-to {
  max-height: 0;
  padding-top: 0;
  opacity: 0;
  transform: translateX(1.5rem);
}

.toast-move {
  transition: transform var(--transition);
}

@media (min-width: 720px) {
  .toast-container {
    --toast-edge: var(--space-6);

    left: auto;
    width: min(25rem, calc(100vw - 2 * var(--toast-edge)));
  }

  .toast-container--top-mobile {
    top: auto;
    bottom: var(--toast-bottom);
  }

  /* Mini sepet (DrawerShell varsayılan genişliği 26.25rem) açıkken çekmecenin solunda; dar tablette daralır */
  .toast-container--beside-drawer {
    right: calc(26.25rem + var(--toast-edge));
    width: min(25rem, calc(100vw - 26.25rem - 2 * var(--toast-edge)));
  }
}
</style>
