<script setup lang="ts">
/**
 * BackToTop — sayfa 600px'ten fazla kaydırılınca sağ altta beliren yuvarlak "yukarı çık" düğmesi
 * (Profilo'daki açık mavi-gri, gölgeli 48px daire; docs/ARCHITECTURE.md §13.3).
 *
 * - Tıklanınca sayfa başına kaydırır (hareket azaltma tercihinde anında); odak sayfa başına taşınır:
 *   klavyeyle etkinleştirildiyse ilk odaklanabilir "İçeriğe geç" bağlantısına (skip-link), aksi halde `#main`'e
 *   (kaydırmayı bozmamak için `preventScroll`).
 * - Alt sabit katmanların üstünde durur: `--cookie-banner-height` + `--compare-bar-height`.
 * - Görünürken `--back-to-top-offset` CSS değişkenini (düğme + boşluk) yayınlar → ToastContainer yığını bu düğmenin üstüne çıkar.
 * - SSR ve hidrasyon sırasında gizlidir (kaydırma konumu yalnız istemcide bilinir) → hidrasyon uyumsuzluğu olmaz.
 */
const SHOW_AFTER_PX = 600
/** Düğme yüksekliği (3rem) + üstündeki katmanla arası */
const OFFSET_VALUE = 'calc(3rem + var(--space-3))'
const OFFSET_VAR = '--back-to-top-offset'

const visible = ref(false)

function update(): void {
  visible.value = window.scrollY > SHOW_AFTER_PX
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

watch(visible, (isVisible) => {
  if (!import.meta.client) return
  const root = document.documentElement.style
  if (isVisible) root.setProperty(OFFSET_VAR, OFFSET_VALUE)
  else root.removeProperty(OFFSET_VAR)
})

onMounted(() => {
  update()
  window.addEventListener('scroll', update, { passive: true })
})

onBeforeUnmount(() => {
  window.removeEventListener('scroll', update)
  document.documentElement.style.removeProperty(OFFSET_VAR)
})
</script>

<template>
  <Transition name="back-to-top">
    <div v-if="visible" class="back-to-top">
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
.back-to-top {
  position: fixed;
  right: var(--space-4);
  bottom: calc(
    var(--space-4) + env(safe-area-inset-bottom, 0px) + var(--cookie-banner-height, 0px) +
      var(--compare-bar-height, 0px)
  );
  z-index: calc(var(--z-header) + 2);
  transition: bottom var(--transition);
}

/* Profilo: açık mavi-gri zemin, katmanlı yumuşak gölge, koyu ikon */
.back-to-top .back-to-top__button {
  background: var(--color-surface-alt);
  color: var(--color-text);
  box-shadow: var(--shadow-md);
}

.back-to-top .back-to-top__button:focus-visible {
  box-shadow: var(--shadow-md), var(--focus-ring);
}

@media (hover: hover) {
  .back-to-top .back-to-top__button:hover {
    background: var(--color-accent-soft);
    color: var(--color-brand);
  }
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
  .back-to-top {
    right: var(--space-6);
    bottom: calc(
      var(--space-6) + env(safe-area-inset-bottom, 0px) + var(--cookie-banner-height, 0px) +
        var(--compare-bar-height, 0px)
    );
  }
}
</style>
