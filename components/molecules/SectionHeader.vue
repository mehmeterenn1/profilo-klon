<script setup lang="ts">
/**
 * SectionHeader — Profilo bölüm başlığı ("Öne Çıkan Yenilikler", "Hangi ürünü arıyorsunuz?" ...).
 *
 * - Sol hizalı, yarı kalın başlık (h2 → --fs-2xl, h3 → --fs-xl; mobilde bir kademe küçük), isteğe bağlı alt başlık.
 * - Sağda mavi "Tümünü gör ›" bağlantısı (`linkLabel` + `linkTo`) ve/veya `actions` slot'u (ör. slider okları).
 * - `align="center"`: başlık ve alt başlık ortalanır, eylemler alta ortalanmış olarak iner.
 * - `focusable`: başlık programla odaklanabilir (`tabindex="-1"`, sekme sırasına girmez) ve `data-section-heading`
 *   taşır → ürün detayının sekme çubuğu (StickyProductBar) bölüme geçince odağı başlığa taşır.
 */
import { computed } from 'vue'

const props = withDefaults(
  defineProps<{
    title: string
    subtitle?: string
    level?: 2 | 3
    linkLabel?: string
    linkTo?: string
    align?: 'left' | 'center'
    focusable?: boolean
  }>(),
  { subtitle: undefined, level: 2, linkLabel: undefined, linkTo: undefined, align: 'left', focusable: false },
)

const slots = defineSlots<{ actions?: () => unknown }>()

const hasLink = computed(() => Boolean(props.linkLabel && props.linkTo))
const hasActions = computed(() => hasLink.value || Boolean(slots.actions))
const headingSize = computed(() => (props.level === 2 ? '2xl' : 'xl'))
</script>

<template>
  <div class="section-header" :class="[`section-header--${align}`, { 'section-header--with-actions': hasActions }]">
    <div class="section-header__text">
      <BaseHeading
        :level="level"
        :size="headingSize"
        class="section-header__title"
        :tabindex="focusable ? -1 : undefined"
        :data-section-heading="focusable ? '' : undefined"
      >
        {{ title }}
      </BaseHeading>
      <p v-if="subtitle" class="section-header__subtitle">{{ subtitle }}</p>
    </div>

    <div v-if="hasActions" class="section-header__actions">
      <slot name="actions" />
      <BaseLink v-if="hasLink && linkTo" :to="linkTo" variant="brand" class="section-header__link">
        <span>{{ linkLabel }}</span>
        <BaseIcon name="chevron-right" :size="18" :stroke-width="2" />
      </BaseLink>
    </div>
  </div>
</template>

<style scoped>
.section-header {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  justify-content: space-between;
  gap: var(--space-3) var(--space-6);
  margin-bottom: var(--space-6);
}

.section-header__text {
  flex: 1 1 16rem;
  min-width: 0;
}

.section-header__subtitle {
  margin-top: var(--space-2);
  color: var(--color-text-secondary);
  font-size: var(--fs-md);
  line-height: var(--lh-normal);
}

.section-header__actions {
  display: flex;
  flex-shrink: 0;
  align-items: center;
  gap: var(--space-4);
}

.section-header__link {
  display: inline-flex;
  align-items: center;
  gap: 0.125rem;
  min-height: 2.75rem;
  white-space: nowrap;
}

/* ---- Ortalanmış ---- */
.section-header--center {
  flex-direction: column;
  align-items: center;
  text-align: center;
}

.section-header--center .section-header__text {
  flex-basis: auto;
  max-width: 48rem;
}

@media (min-width: 720px) {
  .section-header {
    margin-bottom: var(--space-8);
  }

  .section-header__subtitle {
    font-size: var(--fs-lg);
  }
}

@media (min-width: 1200px) {
  .section-header__actions {
    gap: var(--space-6);
  }
}
</style>
