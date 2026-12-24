<script setup lang="ts">
/**
 * DrawerShell — yandan / alttan kayan çekmece kabuğu (mini sepet, mobil menü, mobil filtre; arama katmanı kendi
 * Teleport'unu kullanır).
 *
 * - `<Teleport to="#teleports">`; karartma `fade`, panel `side`'a göre `slide-left` / `slide-right`
 *   ya da alttan kayma geçişiyle açılır.
 * - `role="dialog"` + `aria-modal="true"`. Varsayılan başlık: `title` (h2) + turuncu "×" kapatma düğmesi;
 *   `header` slotu verilirse başlığın yerini alır (slot props: `close`, `titleId`) ve erişilebilir ad
 *   `aria-label` (title ya da "Yan panel") ile verilir.
 * - Esc, karartmaya tıklama ve "×" → `close` yayar. Açıkken odak tuzağı + sayfa kaydırma kilidi;
 *   kapanınca odak tetikleyiciye döner.
 * - Gövde kendi içinde kayar; `footer` slotu altta sabittir (iOS güvenli alan boşluğu dahil).
 * - `width` (ör. "22rem") tablet ve üstünde yan çekmecenin genişliğidir. <720 her yan çekmece en çok
 *   `--drawer-width-mobile` (21.5rem; Profilo filtre ve menü çekmeceleri 375px'te 344px — solda 31px karartma görünür),
 *   daha dar `width` verilirse o; görünür alanı hiçbir zaman aşmaz.
 * - `variant="menu"` (Profilo menü çekmecesi): hafif karartma (%10), gölgesiz panel, çizgisiz başlık — başlık
 *   üst boşluğu mobil/tablet 1.5rem, ≥1200 2rem (kapatma düğmesi y=32), içerik üst boşluğu 0.5rem / ≥720 1rem;
 *   genişlik değişimi (≥1200 yan yana sütunlar) yumuşak geçişle olur.
 */
import { computed, ref, useId } from 'vue'
import { useFocusTrap } from '~/composables/useFocusTrap'
import { useScrollLock } from '~/composables/useScrollLock'

type DrawerSide = 'left' | 'right' | 'bottom'

const props = withDefaults(
  defineProps<{
    open: boolean
    title?: string
    side?: DrawerSide
    width?: string
    variant?: 'default' | 'menu'
  }>(),
  { title: undefined, side: 'right', width: undefined, variant: 'default' },
)

const emit = defineEmits<{ close: [] }>()

const slots = defineSlots<{
  header?: (props: { close: () => void; titleId: string }) => unknown
  default?: () => unknown
  footer?: (props: { close: () => void }) => unknown
}>()

const titleId = `${useId()}-title`
const panel = ref<HTMLElement | null>(null)
const isOpen = computed(() => props.open)

useFocusTrap(panel, isOpen)
useScrollLock(isOpen)

const transitionName = computed(() => {
  if (props.side === 'left') return 'slide-left'
  if (props.side === 'right') return 'slide-right'
  return 'drawer-bottom'
})

const panelStyle = computed(() => (props.width ? { '--drawer-width': props.width } : undefined))

/** Varsayılan başlık görünür h2'ye bağlanır; özel başlıkta ad `aria-label` ile verilir */
const useDefaultHeader = computed(() => !slots.header)
const accessibleLabel = computed(() => (useDefaultHeader.value && props.title ? undefined : (props.title ?? 'Yan panel')))

function requestClose(): void {
  emit('close')
}

function onKeydown(event: KeyboardEvent): void {
  // İçerideki bir bileşen (ör. açık açılır menü) Esc'yi zaten işlediyse çekmeceyi kapatma
  if (event.key !== 'Escape' || event.defaultPrevented) return
  event.preventDefault()
  event.stopPropagation()
  requestClose()
}
</script>

<template>
  <Teleport to="#teleports">
    <Transition name="fade">
      <div
        v-if="open"
        class="drawer-shell__overlay"
        :class="`drawer-shell__overlay--${variant}`"
        aria-hidden="true"
        @click="requestClose"
      />
    </Transition>

    <Transition :name="transitionName">
      <div
        v-if="open"
        ref="panel"
        class="drawer-shell"
        :class="[`drawer-shell--${side}`, `drawer-shell--${variant}`]"
        :style="panelStyle"
        role="dialog"
        aria-modal="true"
        :aria-labelledby="accessibleLabel ? undefined : titleId"
        :aria-label="accessibleLabel"
        tabindex="-1"
        @keydown="onKeydown"
      >
        <div v-if="slots.header" class="drawer-shell__header drawer-shell__header--custom">
          <slot name="header" :close="requestClose" :titleId="titleId" />
        </div>
        <div v-else class="drawer-shell__header">
          <BaseHeading v-if="title" :id="titleId" :level="2" size="lg" class="drawer-shell__title">{{ title }}</BaseHeading>
          <BaseIconButton icon="close" label="Kapat" class="drawer-shell__close" @click="requestClose" />
        </div>

        <div class="drawer-shell__body" :class="{ 'drawer-shell__body--last': !slots.footer }">
          <slot />
        </div>

        <div v-if="slots.footer" class="drawer-shell__footer">
          <slot name="footer" :close="requestClose" />
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<style scoped>
.drawer-shell__overlay {
  position: fixed;
  inset: 0;
  z-index: var(--z-overlay);
  background: var(--color-overlay);
}

.drawer-shell {
  --drawer-width: 26.25rem;
  --drawer-padding: var(--space-4);

  position: fixed;
  z-index: var(--z-drawer);
  display: flex;
  flex-direction: column;
  border-radius: 0;
  background: var(--color-surface);
  color: var(--color-text);
  box-shadow: var(--shadow-lg);
  outline: none;
}

/* <720 (Profilo): yan çekmeceler en çok 21.5rem; daha dar bir `width` verilirse o */
.drawer-shell--left,
.drawer-shell--right {
  top: 0;
  bottom: 0;
  width: min(100%, var(--drawer-width), var(--drawer-width-mobile));
}

.drawer-shell--left {
  left: 0;
}

.drawer-shell--right {
  right: 0;
}

.drawer-shell--bottom {
  right: 0;
  bottom: 0;
  left: 0;
  max-height: 85dvh;
  border-radius: var(--radius-md) var(--radius-md) 0 0;
}

.drawer-shell__header {
  display: flex;
  flex-shrink: 0;
  align-items: center;
  gap: var(--space-3);
  min-height: 3.75rem;
  padding: var(--space-2) var(--space-2) var(--space-2) var(--drawer-padding);
  border-bottom: 1px solid var(--color-border);
}

.drawer-shell__header--custom {
  padding: var(--space-2) var(--drawer-padding);
}

.drawer-shell__title {
  min-width: 0;
  overflow-wrap: anywhere;
}

/* Profilo çekmecelerindeki turuncu "×" */
.drawer-shell__header .drawer-shell__close {
  margin-left: auto;
  color: var(--color-primary);
}

.drawer-shell__body {
  flex: 1 1 auto;
  min-height: 0;
  padding: var(--drawer-padding);
  overflow-y: auto;
  overscroll-behavior: contain;
}

.drawer-shell__body--last {
  padding-bottom: max(var(--drawer-padding), env(safe-area-inset-bottom));
}

.drawer-shell__footer {
  flex-shrink: 0;
  padding: var(--space-3) var(--drawer-padding);
  padding-bottom: max(var(--space-3), env(safe-area-inset-bottom));
  border-top: 1px solid var(--color-border);
  background: var(--color-surface);
}

/* Alttan kayma geçişi */
.drawer-bottom-enter-active,
.drawer-bottom-leave-active {
  transition: transform 300ms cubic-bezier(0.22, 1, 0.36, 1);
}

.drawer-bottom-enter-from,
.drawer-bottom-leave-to {
  transform: translateY(100%);
}

@media (min-width: 720px) {
  .drawer-shell {
    --drawer-padding: var(--space-6);
  }

  .drawer-shell--left,
  .drawer-shell--right {
    width: min(100%, var(--drawer-width));
  }

  .drawer-shell__header {
    min-height: 4.25rem;
  }

  .drawer-shell__footer {
    padding-block: var(--space-4);
    padding-bottom: max(var(--space-4), env(safe-area-inset-bottom));
  }
}

@media (min-width: 1200px) {
  .drawer-shell--bottom {
    max-height: 75dvh;
  }
}

/* ---- variant="menu": Profilo menü çekmecesi ölçüleri ---- */
.drawer-shell__overlay--menu {
  background: var(--color-overlay-light);
}

.drawer-shell--menu {
  box-shadow: none;
  transition: width 300ms var(--ease-profilo);
}

.drawer-shell--menu .drawer-shell__header {
  align-items: flex-start;
  min-height: 4.5rem;
  padding: var(--space-6) var(--space-3) 0 var(--space-4);
  border-bottom: 0;
}

.drawer-shell--menu .drawer-shell__body {
  padding-top: var(--space-2);
}

@media (min-width: 720px) {
  .drawer-shell--menu .drawer-shell__body {
    padding-top: var(--space-4);
  }
}

@media (min-width: 1200px) {
  .drawer-shell--menu .drawer-shell__header {
    min-height: 5rem;
    padding: var(--space-8) var(--space-6) 0;
  }
}
</style>
