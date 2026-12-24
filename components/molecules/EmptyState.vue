<script setup lang="ts">
/**
 * EmptyState — boş liste / sonuç durumu (boş sepet, favori yok, arama sonucu yok ...).
 *
 * - Ortalanmış ikon dairesi + başlık (h2) + açıklama + (isteğe bağlı) turuncu eylem düğmesi.
 * - Düğme yalnız `actionLabel` ve `actionTo` birlikte verildiğinde çizilir (NuxtLink).
 * - Varsayılan slot, açıklamanın altına ek içerik (ör. ikinci bir düğme, öneri listesi) koymak içindir.
 * - `variant="plain"`: sade, sola hizalı satır — ikon dairesi yok, başlık normal metin boyutunda (yine h2), düğme küçük
 *   çerçeveli. Sayfa içindeki bir bölümün boş sonucu içindir (StoreLocator: aramaya uyan satıcı yok; satın alma rehberi:
 *   ilgili ürün yok). Boş sepet artık kendi işaretlemesini kullanır (pages/cart.vue). Varsayılan 'default' görünüm değişmez.
 */
import type { IconName } from '~/utils/icons'

const props = withDefaults(
  defineProps<{
    icon?: IconName
    title: string
    description?: string
    actionLabel?: string
    actionTo?: string
    variant?: 'default' | 'plain'
  }>(),
  { icon: 'package', description: undefined, actionLabel: undefined, actionTo: undefined, variant: 'default' },
)
</script>

<template>
  <section class="empty-state" :class="{ 'empty-state--plain': props.variant === 'plain' }">
    <span v-if="props.variant !== 'plain'" class="empty-state__icon" aria-hidden="true">
      <BaseIcon :name="icon" :size="36" :stroke-width="1.5" />
    </span>
    <BaseHeading :level="2" :size="props.variant === 'plain' ? 'md' : 'lg'" class="empty-state__title">{{ title }}</BaseHeading>
    <p v-if="description" class="empty-state__description">{{ description }}</p>
    <div v-if="$slots.default" class="empty-state__extra">
      <slot />
    </div>
    <BaseButton
      v-if="actionLabel && actionTo"
      :to="actionTo"
      :variant="props.variant === 'plain' ? 'outline' : 'primary'"
      :size="props.variant === 'plain' ? 'sm' : 'md'"
      class="empty-state__action"
    >
      {{ actionLabel }}
    </BaseButton>
  </section>
</template>

<style scoped>
.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--space-3);
  max-width: 32rem;
  margin-inline: auto;
  padding: var(--space-10) var(--space-4);
  text-align: center;
}

.empty-state__icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 4.5rem;
  height: 4.5rem;
  margin-bottom: var(--space-2);
  border-radius: 50%;
  background: var(--color-surface-alt);
  color: var(--color-brand);
}

.empty-state__description {
  color: var(--color-text-secondary);
  font-size: var(--fs-md);
  line-height: var(--lh-normal);
}

.empty-state__extra {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: var(--space-3);
  width: 100%;
}

.empty-state .empty-state__action {
  width: 100%;
  margin-top: var(--space-3);
}

/* ---- Sade görünüm (variant="plain") ---- */
.empty-state--plain {
  align-items: flex-start;
  max-width: none;
  margin-inline: 0;
  padding: 0;
  text-align: left;
}

.empty-state--plain .empty-state__title {
  font-weight: var(--fw-regular);
  line-height: var(--lh-normal);
}

.empty-state--plain .empty-state__description {
  font-size: var(--fs-sm);
}

.empty-state--plain .empty-state__extra {
  justify-content: flex-start;
}

.empty-state.empty-state--plain .empty-state__action {
  width: auto;
  min-width: 0;
  margin-top: var(--space-1);
}

@media (min-width: 720px) {
  .empty-state {
    padding: var(--space-12) var(--space-6);
  }

  .empty-state.empty-state--plain {
    padding: 0;
  }

  .empty-state__icon {
    width: 5rem;
    height: 5rem;
  }

  .empty-state .empty-state__action {
    width: auto;
    min-width: 13rem;
  }
}

@media (min-width: 1200px) {
  .empty-state {
    padding-block: var(--space-16);
  }

  .empty-state.empty-state--plain {
    padding-block: 0;
  }
}
</style>
