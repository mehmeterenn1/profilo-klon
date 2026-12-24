<script setup lang="ts">
/**
 * ModalShell — modal pencere kabuğu (giriş, adres formu, taksit tablosu, onay, çerez ayarları, ödül görseli ...).
 *
 * - `<Teleport to="#teleports">`; karartma katmanı `fade`, pencere `pop` geçişiyle açılır.
 *   Mobilde (< 720px) tam genişlikte, alttan kayan sayfa (bottom sheet) olarak görünür.
 * - `role="dialog"` + `aria-modal="true"` + başlığa `aria-labelledby` (`hideTitle` → başlık yalnız
 *   ekran okuyucuya görünür, kapatma düğmesi içeriğin üstünde yüzer).
 * - Esc, karartmaya tıklama ve "×" → `close` yayar (açık/kapalı durumunu üst bileşen yönetir).
 * - Açıkken odak pencere içinde tutulur (`useFocusTrap`), sayfa kaydırması kilitlenir (`useScrollLock`);
 *   kapanınca odak, açmadan önceki öğeye (tetikleyici düğme) döner.
 * - İçerik uzunsa yalnız gövde kayar; `footer` slotu altta sabit kalır.
 * - `variant="media"`: Profilo görsel (ödül) penceresi — köşesiz ve gölgesiz; ≥1200 960px (80px kapatma şeridi, gövde
 *   24/48/48px), 720–1199 672px (72px şerit, gövde 16/32/32px), <720 tam ekran (gövde kalan yüksekliği doldurur).
 *   Kapatma 48px saydam eylem düğmesi + 20px turuncu ikon (hover #fef4e1; klavye odağında #fef4e1 zemin + #d36200
 *   çerçeve, odak halkası da kalır); karartma %30 + 16px bulanıklık.
 *   `size` bu varyantta yok sayılır; `hideTitle` başlığı gizler ama şerit akışta kalır (düğme içeriğin üstünde yüzmez).
 *   Odak tuzağı, Esc ve odağın geri dönüşü öbür pencerelerle aynıdır (Profilo'da odak tuzağı yok).
 */
import { computed, ref, useId } from 'vue'
import { useFocusTrap } from '~/composables/useFocusTrap'
import { useScrollLock } from '~/composables/useScrollLock'

type ModalSize = 'sm' | 'md' | 'lg' | 'xl'
type ModalVariant = 'dialog' | 'media'

const props = withDefaults(
  defineProps<{
    open: boolean
    title: string
    size?: ModalSize
    hideTitle?: boolean
    /** `dialog`: başlıklı form / bilgi penceresi (varsayılan); `media`: Profilo görsel penceresi */
    variant?: ModalVariant
  }>(),
  { size: 'md', hideTitle: false, variant: 'dialog' },
)

const emit = defineEmits<{ close: [] }>()

const slots = defineSlots<{
  default?: () => unknown
  footer?: () => unknown
}>()

const titleId = `${useId()}-title`
const dialog = ref<HTMLElement | null>(null)
const isOpen = computed(() => props.open)
const isMedia = computed(() => props.variant === 'media')

const dialogClasses = computed(() => [
  `modal-shell__dialog--${props.size}`,
  {
    'modal-shell__dialog--media': isMedia.value,
    // Görsel penceresinde şerit akışta kalır → "bare" (yüzen düğme) düzeni uygulanmaz
    'modal-shell__dialog--bare': props.hideTitle && !isMedia.value,
  },
])

const closeVariant = computed<'action' | 'solid' | 'ghost'>(() => {
  if (isMedia.value) return 'action'
  return props.hideTitle ? 'solid' : 'ghost'
})

useFocusTrap(dialog, isOpen)
useScrollLock(isOpen)

function requestClose(): void {
  emit('close')
}

function onKeydown(event: KeyboardEvent): void {
  // İçerideki bir bileşen (ör. açık açılır menü) Esc'yi zaten işlediyse pencereyi kapatma
  if (event.key !== 'Escape' || event.defaultPrevented) return
  event.preventDefault()
  event.stopPropagation()
  requestClose()
}

/** Yalnız basma ve bırakma ikisi de karartma alanında olursa kapat (metin seçerken kapanmasın) */
let pressedOnBackdrop = false

function onBackdropPointerDown(event: PointerEvent): void {
  pressedOnBackdrop = event.target === event.currentTarget
}

function onBackdropClick(event: MouseEvent): void {
  const shouldClose = pressedOnBackdrop && event.target === event.currentTarget
  pressedOnBackdrop = false
  if (shouldClose) requestClose()
}
</script>

<template>
  <Teleport to="#teleports">
    <Transition name="fade">
      <div
        v-if="open"
        class="modal-shell__overlay"
        :class="{ 'modal-shell__overlay--media': isMedia }"
        aria-hidden="true"
      />
    </Transition>

    <Transition name="pop">
      <div
        v-if="open"
        class="modal-shell"
        :class="{ 'modal-shell--media': isMedia }"
        @pointerdown="onBackdropPointerDown"
        @click="onBackdropClick"
        @keydown="onKeydown"
      >
        <div
          ref="dialog"
          class="modal-shell__dialog"
          :class="dialogClasses"
          role="dialog"
          aria-modal="true"
          :aria-labelledby="titleId"
          tabindex="-1"
        >
          <!-- div (header değil): diyalog içinde ek "banner" bölgesi oluşmaz — DrawerShell ile aynı (Faz 3 KAL-11) -->
          <div class="modal-shell__header">
            <BaseHeading :id="titleId" :level="2" size="lg" class="modal-shell__title" :class="{ 'visually-hidden': hideTitle }">
              {{ title }}
            </BaseHeading>
            <BaseIconButton
              icon="close"
              label="Kapat"
              :variant="closeVariant"
              class="modal-shell__close"
              @click="requestClose"
            />
          </div>

          <div class="modal-shell__body" :class="{ 'modal-shell__body--last': !slots.footer }">
            <slot />
          </div>

          <div v-if="slots.footer" class="modal-shell__footer">
            <slot name="footer" />
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<style scoped>
.modal-shell__overlay {
  position: fixed;
  inset: 0;
  z-index: var(--z-modal);
  background: var(--color-overlay);
}

/* Konumlandırma katmanı: tüm ekranı kaplar, boş alanına tıklama pencereyi kapatır */
.modal-shell {
  position: fixed;
  inset: 0;
  z-index: var(--z-modal);
  display: flex;
  align-items: flex-end;
  justify-content: center;
  padding-top: var(--space-8);
}

.modal-shell__dialog {
  --modal-width: 35rem;
  --modal-padding: var(--space-4);

  position: relative;
  display: flex;
  flex-direction: column;
  width: 100%;
  max-height: 100%;
  border-radius: var(--radius-md) var(--radius-md) 0 0;
  background: var(--color-surface);
  color: var(--color-text);
  box-shadow: var(--shadow-lg);
  outline: none;
}

.modal-shell__dialog--sm {
  --modal-width: 25rem;
}

.modal-shell__dialog--lg {
  --modal-width: 47.5rem;
}

.modal-shell__dialog--xl {
  --modal-width: 65rem;
}

.modal-shell__header {
  display: flex;
  flex-shrink: 0;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-3);
  padding: var(--space-2) var(--space-2) var(--space-2) var(--modal-padding);
  border-bottom: 1px solid var(--color-border);
}

.modal-shell__title {
  min-width: 0;
  padding-block: var(--space-2);
}

.modal-shell__header .modal-shell__close {
  margin-left: auto;
  color: var(--color-text-secondary);
}

/* Başlıksız: kapatma düğmesi içeriğin üstünde yüzer */
.modal-shell__dialog--bare .modal-shell__header {
  position: absolute;
  top: var(--space-2);
  right: var(--space-2);
  z-index: 1;
  padding: 0;
  border-bottom: 0;
}

.modal-shell__dialog--bare .modal-shell__header .modal-shell__close {
  color: var(--color-text);
}

.modal-shell__body {
  flex: 1 1 auto;
  min-height: 0;
  padding: var(--modal-padding);
  overflow-y: auto;
  overscroll-behavior: contain;
}

.modal-shell__footer {
  display: flex;
  flex-shrink: 0;
  flex-wrap: wrap;
  align-items: center;
  justify-content: flex-end;
  gap: var(--space-3);
  padding: var(--space-3) var(--modal-padding);
  padding-bottom: max(var(--space-3), env(safe-area-inset-bottom));
  border-top: 1px solid var(--color-border);
}

/* Footer'sız pencerede gövde, iOS ev çubuğunun altında kalmasın */
.modal-shell__body--last {
  padding-bottom: max(var(--modal-padding), env(safe-area-inset-bottom));
}

/* Mobil: alttan kayarak açılan sayfa */
.modal-shell.pop-enter-active,
.modal-shell.pop-leave-active {
  transition: transform 300ms cubic-bezier(0.22, 1, 0.36, 1);
}

.modal-shell.pop-enter-from,
.modal-shell.pop-leave-to {
  opacity: 1;
  transform: translateY(100%);
}

@media (min-width: 720px) {
  .modal-shell {
    align-items: center;
    padding: var(--space-8) var(--space-6);
  }

  .modal-shell__dialog {
    --modal-padding: var(--space-6);

    width: min(100%, var(--modal-width));
    border-radius: var(--radius-md);
  }

  .modal-shell__header {
    padding: var(--space-3) var(--space-3) var(--space-3) var(--modal-padding);
  }

  .modal-shell__dialog--bare .modal-shell__header {
    top: var(--space-3);
    right: var(--space-3);
    padding: 0;
  }

  .modal-shell__footer {
    padding: var(--space-4) var(--modal-padding);
  }

  .modal-shell.pop-enter-active,
  .modal-shell.pop-leave-active {
    transition:
      opacity var(--transition),
      transform var(--transition);
  }

  .modal-shell.pop-enter-from,
  .modal-shell.pop-leave-to {
    opacity: 0;
    transform: translateY(12px) scale(0.98);
  }
}

@media (min-width: 1200px) {
  .modal-shell {
    padding-block: var(--space-12);
  }

  .modal-shell__dialog {
    --modal-padding: var(--space-8);
  }
}

/*
 * ---- Görsel penceresi (variant="media") — Profilo ödül penceresinden ölçüldü ----
 * Genel kurallardan sonra durur: eşit özgüllükte (ör. ≥720 köşe yuvarlatma) bu bloktaki değer geçerli olur.
 */
.modal-shell__overlay--media {
  background: var(--color-overlay-media);
  -webkit-backdrop-filter: blur(var(--blur-overlay));
  backdrop-filter: blur(var(--blur-overlay));
}

/* Mobil: tam ekran pencere (Profilo 375 × 812) */
.modal-shell--media {
  align-items: stretch;
  padding: 0;
}

.modal-shell__dialog--media {
  --modal-width: 42rem;

  height: 100%;
  border-radius: 0;
  box-shadow: none;
}

/* Kapatma şeridi: 24px üst boşluk + 48px düğme = 72px (≥1200 32 + 48 = 80px) */
.modal-shell__dialog--media .modal-shell__header {
  padding: var(--space-6) var(--space-3) 0 var(--space-4);
  border-bottom: 0;
}

.modal-shell__dialog--media .modal-shell__header .modal-shell__close {
  --ib-size: 3rem;
  --ib-icon: 1.25rem;

  color: var(--color-primary);
}

.modal-shell__dialog--media .modal-shell__header .modal-shell__close:not(:disabled):active {
  color: var(--color-primary-pressed);
}

/* Klavye odağı: Profilo'daki gibi açık turuncu zemin + koyu turuncu çerçeve; --focus-ring halkası da kalır */
.modal-shell__dialog--media .modal-shell__header .modal-shell__close:focus-visible:not(:active) {
  border-color: var(--color-primary-dark);
  background: var(--color-primary-soft);
}

/* Gövde esnek sütundur: mobilde içerik (ör. görsel alanı) kalan yüksekliği doldurabilir */
.modal-shell__dialog--media .modal-shell__body {
  display: flex;
  flex-direction: column;
  padding: var(--space-4) var(--space-8) max(var(--space-8), env(safe-area-inset-bottom));
}

@media (min-width: 720px) {
  .modal-shell--media {
    align-items: center;
    padding: var(--space-8) var(--space-6);
  }

  .modal-shell__dialog--media {
    height: auto;
  }
}

@media (min-width: 1200px) {
  .modal-shell--media {
    padding-block: var(--space-12);
  }

  .modal-shell__dialog--media {
    --modal-width: 60rem;
  }

  .modal-shell__dialog--media .modal-shell__header {
    padding: var(--space-8) var(--space-6) 0;
  }

  .modal-shell__dialog--media .modal-shell__body {
    padding: var(--space-6) var(--space-12) var(--space-12);
  }
}
</style>
