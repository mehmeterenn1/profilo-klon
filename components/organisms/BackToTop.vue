<script setup lang="ts">
/**
 * BackToTop — Profilo'daki açık mavi-gri, katmanlı gölgeli 48px "başa dön" dairesi (docs/ARCHITECTURE.md §13.3).
 *
 * - `placement="footer"` (AppFooter içinde): Profilo gibi footer'ın üst kenarına oturur — sağa yaslı, kenarı
 *   ortalayarak (translateY(-50%)); sağ boşluk mobil 1rem, ≥720 2rem, ≥1600 3rem. Her zaman görünür, SSR'da da çizilir.
 * - `placement="floating"` (varsayılan; app.vue / error.vue'daki global örnek): sayfa 600px'ten fazla kaydırılınca
 *   sağ altta belirir. Sayfada footer düğmesi varken kendini gizler → yalnız footer'sız şablonlarda (ödeme, giriş)
 *   görünür. Görünürken `--back-to-top-offset` CSS değişkenini yayınlar → ToastContainer yığını bu düğmenin üstüne çıkar;
 *   alt sabit katmanların (`--cookie-banner-height`, `--compare-bar-height`) üstünde durur.
 * - Tıklanınca sayfa başına kaydırır (hareket azaltma tercihinde anında); odak sayfa başına taşınır:
 *   klavyeyle etkinleştirildiyse ilk odaklanabilir "İçeriğe geç" bağlantısına (skip-link), aksi halde `#main`'e
 *   (kaydırmayı bozmamak için `preventScroll`).
 * - Yüzen düğme SSR ve hidrasyon sırasında gizlidir (kaydırma konumu yalnız istemcide bilinir) → hidrasyon uyumsuzluğu olmaz.
 */
const props = withDefaults(
  defineProps<{
    placement?: 'floating' | 'footer'
  }>(),
  { placement: 'floating' },
)

const SHOW_AFTER_PX = 600
/** Düğme yüksekliği (3rem) + üstündeki katmanla arası */
const OFFSET_VALUE = 'calc(3rem + var(--space-3))'
const OFFSET_VAR = '--back-to-top-offset'

/** Sayfadaki footer'a bağlı düğme sayısı (footer şablonu değişirken iki örnek kısa süre birlikte bulunabilir) */
const footerButtons = useState<number>('back-to-top-footer-buttons', () => 0)
const scrolledPast = ref(false)
const isFooter = computed(() => props.placement === 'footer')
const floatingVisible = computed(() => !isFooter.value && scrolledPast.value && footerButtons.value === 0)

function update(): void {
  scrolledPast.value = window.scrollY > SHOW_AFTER_PX
}

function prefersReducedMotion(): boolean {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

function scrollToTop(event: MouseEvent): void {
  // Klavye (Enter/Boşluk) ile tetiklenen tıklamada `detail` 0'dır
  const viaKeyboard = event.detail === 0
  window.scrollTo({ top: 0, behavior: prefersReducedMotion() ? 'auto' : 'smooth' })

  const skipLink = document.querySelector<HTMLElement>('.skip-link')
  const main = document.getElementById('main')
  const target = viaKeyboard && skipLink ? skipLink : (main ?? skipLink)
  if (!target) return
  if (target === main && !main.hasAttribute('tabindex')) main.setAttribute('tabindex', '-1')
  target.focus({ preventScroll: true })
}

watch(floatingVisible, (isVisible) => {
  if (!import.meta.client) return
  const root = document.documentElement.style
  if (isVisible) root.setProperty(OFFSET_VAR, OFFSET_VALUE)
  else root.removeProperty(OFFSET_VAR)
})

onMounted(() => {
  if (isFooter.value) {
    footerButtons.value += 1
    return
  }
  update()
  window.addEventListener('scroll', update, { passive: true })
})

onBeforeUnmount(() => {
  if (isFooter.value) {
    footerButtons.value = Math.max(0, footerButtons.value - 1)
    return
  }
  window.removeEventListener('scroll', update)
  document.documentElement.style.removeProperty(OFFSET_VAR)
})
</script>

<template>
  <div v-if="isFooter" class="back-to-top back-to-top--footer">
    <BaseIconButton
      icon="arrow-up"
      label="Sayfanın başına dön"
      size="lg"
      variant="solid"
      class="back-to-top__button"
      @click="scrollToTop"
    />
  </div>
  <Transition v-else name="back-to-top">
    <div v-if="floatingVisible" class="back-to-top back-to-top--floating">
      <BaseIconButton
        icon="arrow-up"
        label="Sayfanın başına dön"
        size="lg"
        variant="solid"
        class="back-to-top__button"
        @click="scrollToTop"
      />
    </div>
  </Transition>
</template>

<style scoped>
/* ---- Footer'a bağlı (Profilo): footer'ın üst kenarını ortalar ---- */
.back-to-top--footer {
  position: absolute;
  top: 0;
  right: 0;
  z-index: 1;
  padding-inline-end: var(--space-4);
  transform: translateY(-50%);
}

/* ---- Yüzen (footer'sız şablonlar) ---- */
.back-to-top--floating {
  position: fixed;
  right: var(--space-4);
  bottom: calc(
    var(--space-4) + env(safe-area-inset-bottom, 0px) + var(--cookie-banner-height, 0px) +
      var(--compare-bar-height, 0px)
  );
  z-index: calc(var(--z-header) + 2);
  transition: bottom var(--transition);
}

/* Profilo: #eff3f9 zemin, kenarlıksız, katmanlı gölge; ikon koyu metin rengi %65 opaklık.
   Hover: alttan bir gölge katmanı + %96 parlaklık (ikon %80); basılı: %94 parlaklık (ikon %40). */
.back-to-top .back-to-top__button {
  border-color: transparent;
  background: var(--color-surface-alt);
  color: var(--color-text);
  box-shadow: var(--shadow-float);
  transition:
    box-shadow var(--transition),
    filter var(--transition);
}

.back-to-top .back-to-top__button :deep(.base-icon-button__icon) {
  opacity: 0.65;
  transition: opacity var(--transition);
}

.back-to-top .back-to-top__button:focus-visible {
  box-shadow: var(--shadow-float), var(--focus-ring);
}

@media (hover: hover) {
  /* .base-icon-button--solid: atomun kendi hover rengini (turuncu) özgüllükle ezer */
  .back-to-top .back-to-top__button.base-icon-button--solid:hover {
    color: var(--color-text);
    box-shadow: var(--shadow-float-hover);
    filter: brightness(0.96);
  }

  .back-to-top .back-to-top__button:hover :deep(.base-icon-button__icon) {
    opacity: 0.8;
  }
}

.back-to-top .back-to-top__button:active {
  filter: brightness(0.94);
}

.back-to-top .back-to-top__button:active :deep(.base-icon-button__icon) {
  opacity: 0.4;
}

.back-to-top-enter-active,
.back-to-top-leave-active {
  transition:
    opacity var(--transition),
    transform var(--transition);
}

.back-to-top-enter-from,
.back-to-top-leave-to {
  opacity: 0;
  transform: translateY(0.75rem) scale(0.9);
}

@media (min-width: 720px) {
  .back-to-top--footer {
    padding-inline-end: var(--space-8);
  }

  .back-to-top--floating {
    right: var(--space-6);
    bottom: calc(
      var(--space-6) + env(safe-area-inset-bottom, 0px) + var(--cookie-banner-height, 0px) +
        var(--compare-bar-height, 0px)
    );
  }
}

@media (min-width: 1600px) {
  .back-to-top--footer {
    padding-inline-end: var(--space-12);
  }
}
</style>
