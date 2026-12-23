<script setup lang="ts">
/**
 * AccordionItem — Profilo SSS / "Ek Ürün Bilgileri" akordeon satırı.
 *
 * - Başlık, `headingLevel` düzeyinde bir başlığın içindeki düğmedir (`aria-expanded`, `aria-controls`);
 *   sağda turuncu chevron açıkken döner.
 * - İçerik `role="region"` (başlık düğmesiyle etiketli); grid satır yüksekliği geçişiyle yumuşak açılır.
 *   Kapalıyken `inert` + `visibility: hidden` → odaklanamaz, ekran okuyucuya okunmaz; içerik yine DOM'dadır (SEO).
 * - `v-model:open` desteklenir; bağlanmazsa yerel durum kullanılır (`defineModel` yerel geri dönüşü).
 * - `id` verilirse kök öğenin id'si olur (bağlantıyla doğrudan bu satıra gelinebilir) ve iç id'lerin önekidir.
 */
import { computed, useId } from 'vue'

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

function toggle(): void {
  open.value = !open.value
}
</script>

<template>
  <div :id="id" class="accordion-item" :class="{ 'accordion-item--open': open }">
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
          <BaseIcon name="chevron-down" :size="22" :stroke-width="2" />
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
  border-bottom: 1px solid var(--color-border);
}

.accordion-item__heading {
  margin: 0;
  font-size: var(--fs-md);
  font-weight: var(--fw-semibold);
  line-height: var(--lh-tight);
}

.accordion-item__trigger {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-4);
  width: 100%;
  min-height: 3.5rem;
  padding: var(--space-4) 0;
  color: var(--color-text);
  font: inherit;
  text-align: left;
  transition: color var(--transition-fast);
}

.accordion-item__title {
  min-width: 0;
  overflow-wrap: anywhere;
}

.accordion-item__icon {
  display: inline-flex;
  flex-shrink: 0;
  color: var(--color-primary);
  transition: transform var(--transition);
}

.accordion-item--open .accordion-item__icon {
  transform: rotate(180deg);
}

@media (hover: hover) {
  .accordion-item__trigger:hover {
    color: var(--color-brand);
  }
}

/* ---- Yumuşak aç/kapa: grid satırı 0fr → 1fr ---- */
.accordion-item__region {
  display: grid;
  grid-template-rows: 0fr;
  visibility: hidden;
  transition:
    grid-template-rows var(--transition),
    visibility 0s linear 250ms;
}

.accordion-item--open .accordion-item__region {
  grid-template-rows: 1fr;
  visibility: visible;
  transition:
    grid-template-rows var(--transition),
    visibility 0s;
}

/* Taşma kırpması içerikteki odak halkalarını kesmesin diye kenarlarda küçük pay */
.accordion-item__inner {
  min-height: 0;
  margin-inline: -0.25rem;
  padding-inline: 0.25rem;
  overflow: hidden;
}

.accordion-item__content {
  padding-bottom: var(--space-5);
  color: var(--color-text-secondary);
  font-size: var(--fs-md);
  line-height: 1.65;
}

@media (min-width: 720px) {
  .accordion-item__heading {
    font-size: var(--fs-lg);
  }

  .accordion-item__trigger {
    min-height: 4rem;
    padding: var(--space-5) 0;
  }
}

@media (min-width: 1200px) {
  .accordion-item__content {
    padding-bottom: var(--space-6);
  }
}
</style>
