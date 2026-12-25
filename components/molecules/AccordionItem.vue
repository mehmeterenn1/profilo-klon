<script setup lang="ts">
/**
 * AccordionItem — Profilo SSS / "Ek Ürün Bilgileri" akordeon satırı.
 *
 * - Başlık, `headingLevel` düzeyinde bir başlığın içindeki düğmedir (`aria-expanded`, `aria-controls`);
 *   sağda turuncu chevron (Profilo: 20px, ≥720 24px) açıkken 180° döner; üzerine gelince/odakta -90° dönüp küçülür.
 * - Profilo BSH akordeonu: başlık 16/24 → 20/28 → 24/32, dikey iç boşluk 12 → 16 → 24px (satır 48 / 60 / 80px),
 *   içerik 14/20 (≥1600 16/24), ayırıcı %70 opak açık mavi çizgi; geçişler 600ms cubic-bezier(0.25, 0.1, 0, 1).
 * - İçerik `role="region"` (başlık düğmesiyle etiketli); grid satır yüksekliği geçişiyle yumuşak açılır.
 *   Kapalıyken `inert` + `visibility: hidden` → odaklanamaz, ekran okuyucuya okunmaz; içerik yine DOM'dadır (SEO).
 * - İçerik başlık düğmesiyle aynı hizadadır (Profilo: yatay iç boşluk / taşma payı yok). Taşma kırpması yalnız kapalıyken
 *   ve açılma geçişi sürerken uygulanır; açılış tamamlanınca (`--settled`) kaldırılır → içerikteki bağlantı/düğmelerin
 *   odak halkası kenarlarda kesilmez.
 * - `v-model:open` desteklenir; bağlanmazsa yerel durum kullanılır (`defineModel` yerel geri dönüşü).
 * - `id` verilirse kök öğenin id'si olur (bağlantıyla doğrudan bu satıra gelinebilir) ve iç id'lerin önekidir.
 */
import { computed, onBeforeUnmount, ref, useId, watch } from 'vue'
import { prefersReducedMotion } from '~/utils/dom'

const props = withDefaults(
  defineProps<{
    title: string
    id?: string
    headingLevel?: 2 | 3 | 4
  }>(),
  { id: undefined, headingLevel: 3 },
)

const open = defineModel<boolean>('open', { default: false })

const generatedId = useId()
const baseId = computed(() => props.id ?? generatedId)
const buttonId = computed(() => `${baseId.value}-button`)
const panelId = computed(() => `${baseId.value}-panel`)
const headingTag = computed(() => `h${props.headingLevel}`)

/** Açılma geçişinin süresi (CSS `grid-template-rows` geçişiyle aynı) */
const REVEAL_MS = 500

/** Açık ve açılma geçişi bitmiş mi? (taşma kırpması yalnız geçiş sırasında gerekir) */
const settled = ref(open.value)
let settleTimer: ReturnType<typeof setTimeout> | undefined

// Yalnız istemcide çalışır (SSR'da `immediate` olmayan izleyiciler çalıştırılmaz; koruma yine de açık)
watch(open, (value) => {
  clearTimeout(settleTimer)
  settled.value = false
  if (!value || !import.meta.client) return
  if (prefersReducedMotion()) {
    settled.value = true
    return
  }
  settleTimer = setTimeout(() => {
    settled.value = true
  }, REVEAL_MS)
})

onBeforeUnmount(() => clearTimeout(settleTimer))

function toggle(): void {
  open.value = !open.value
}
</script>

<template>
  <div
    :id="id"
    class="accordion-item"
    :class="{ 'accordion-item--open': open, 'accordion-item--settled': open && settled }"
  >
    <component :is="headingTag" class="accordion-item__heading">
      <button
        :id="buttonId"
        type="button"
        class="accordion-item__trigger"
        :aria-expanded="open ? 'true' : 'false'"
        :aria-controls="panelId"
        @click="toggle"
      >
        <span class="accordion-item__title">{{ title }}</span>
        <span class="accordion-item__icon" aria-hidden="true">
          <BaseIcon name="chevron-down" size="1em" :stroke-width="1.4" />
        </span>
      </button>
    </component>

    <div :id="panelId" class="accordion-item__region" role="region" :aria-labelledby="buttonId" :inert="!open">
      <div class="accordion-item__inner">
        <div class="accordion-item__content">
          <slot />
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.accordion-item {
  --accordion-ease: var(--ease-profilo);

  border-bottom: 1px solid var(--color-border-soft);
}

.accordion-item__heading {
  margin: 0;
  font-size: var(--fs-md);
  font-weight: var(--fw-semibold);
  line-height: 1.5rem;
}

.accordion-item__trigger {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-4);
  width: 100%;
  padding: var(--space-3) 0;
  color: var(--color-text);
  font: inherit;
  text-align: left;
  transition:
    padding 600ms var(--accordion-ease),
    gap 600ms var(--accordion-ease);
}

.accordion-item__title {
  min-width: 0;
  overflow-wrap: anywhere;
  text-wrap: balance;
  hyphens: auto;
  transition:
    color 600ms var(--accordion-ease),
    opacity 600ms var(--accordion-ease);
}

/* Profilo chevron'u 24'lük kutuda 18×9 px; çizgi ikonumuz (12×6) 1,5 kat ölçeklenir → aynı boy ve ~2px kalınlık */
.accordion-item__icon {
  display: inline-flex;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
  width: 1.25rem;
  height: 1.25rem;
  font-size: 1.25rem;
  color: var(--color-primary);
  transition:
    transform 600ms var(--accordion-ease),
    color 600ms var(--accordion-ease),
    opacity 600ms var(--accordion-ease);
}

.accordion-item__icon :deep(svg) {
  transform: scale(1.5);
}

.accordion-item--open .accordion-item__icon {
  transform: rotate(-180deg);
}

@media (hover: hover) {
  .accordion-item__trigger:hover {
    padding-left: 0.375rem;
  }

  .accordion-item__trigger:hover .accordion-item__title {
    opacity: 0.8;
  }

  .accordion-item__trigger:hover .accordion-item__icon {
    color: var(--color-primary-dark);
    opacity: 0.8;
    transform: rotate(-90deg) scale(0.94);
  }
}

.accordion-item__trigger:focus-visible .accordion-item__title {
  color: var(--color-primary-dark);
}

.accordion-item__trigger:focus-visible .accordion-item__icon {
  color: var(--color-primary-dark);
  transform: rotate(-90deg) scale(0.94);
}

.accordion-item__trigger:active .accordion-item__title,
.accordion-item__trigger:active .accordion-item__icon {
  opacity: 0.65;
}

.accordion-item__trigger:active .accordion-item__icon {
  color: var(--color-primary-pressed);
}

/* ---- Yumuşak aç/kapa: grid satırı 0fr → 1fr ---- */
.accordion-item__region {
  display: grid;
  grid-template-rows: 0fr;
  visibility: hidden;
  transition:
    grid-template-rows 500ms var(--accordion-ease),
    visibility 0s linear 500ms;
}

.accordion-item--open .accordion-item__region {
  grid-template-rows: 1fr;
  visibility: visible;
  transition:
    grid-template-rows 500ms var(--accordion-ease),
    visibility 0s;
}

/* İçerik düğmeyle aynı hizada (yatay pay yok). Kırpma yalnız kapalıyken / geçiş sırasında: açılış bitince
   kaldırılır → kenardaki bağlantıların odak halkası (--focus-ring, 4px) görünür kalır */
.accordion-item__inner {
  min-height: 0;
  overflow: hidden;
}

.accordion-item--settled .accordion-item__inner {
  overflow: visible;
}

.accordion-item__content {
  padding-bottom: var(--space-3);
  color: var(--color-text);
  font-size: var(--fs-sm);
  line-height: 1.25rem;
}

@media (prefers-reduced-motion: reduce) {
  .accordion-item__trigger,
  .accordion-item__title,
  .accordion-item__icon,
  .accordion-item__region,
  .accordion-item--open .accordion-item__region {
    transition: none;
  }
}

@media (min-width: 720px) {
  .accordion-item__heading {
    font-size: var(--fs-lg);
    line-height: 1.75rem;
  }

  .accordion-item__trigger {
    padding-block: var(--space-4);
  }

  .accordion-item__icon {
    width: 1.5rem;
    height: 1.5rem;
    font-size: 1.5rem;
  }

  .accordion-item__content {
    padding-bottom: var(--space-4);
  }

  @media (hover: hover) {
    .accordion-item__trigger:hover {
      padding-left: var(--space-2);
    }
  }
}

@media (min-width: 1200px) {
  .accordion-item__heading {
    font-size: var(--fs-xl);
    line-height: 2rem;
  }

  .accordion-item__trigger {
    gap: var(--space-6);
    padding-block: var(--space-6);
  }

  .accordion-item__content {
    padding-bottom: var(--space-6);
  }

  @media (hover: hover) {
    .accordion-item__trigger:hover {
      padding-left: var(--space-3);
    }
  }
}

/* ≥1600 (Profilo geniş ekran): içerik metni 16/24 */
@media (min-width: 1600px) {
  .accordion-item__content {
    font-size: var(--fs-md);
    line-height: 1.5rem;
  }
}
</style>
