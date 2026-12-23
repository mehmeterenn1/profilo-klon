<script setup lang="ts">
/**
 * HighlightCard — ürün detayındaki "Öne Çıkanlar" kartı (Profilo referansı).
 * Çerçevesiz açık mavi-gri (#eff3f9) zeminde büyük başlık (masaüstü 28px) ve hemen altında açıklama (masaüstü 20px);
 * sağ alttaki ince turuncu "+" (dairesiz, 44px dokunma alanı) ayrıntı metnini açar/kapatır
 * (aria-expanded + aria-controls; açıkken ikon "−" olur). Ayrıntı DOM'da kalır (v-show) → SSR/SEO içeriği korunur.
 */
import { ref, useId } from 'vue'
import type { ProductHighlight } from '~/types'

defineProps<{
  highlight: ProductHighlight
}>()

const open = ref(false)
const titleId = useId()
const detailId = useId()

function toggle(): void {
  open.value = !open.value
}
</script>

<template>
  <article class="highlight-card" :class="{ 'highlight-card--open': open }" :aria-labelledby="titleId">
    <h3 :id="titleId" class="highlight-card__title">{{ highlight.title }}</h3>
    <p class="highlight-card__description">{{ highlight.description }}</p>
    <Transition name="fade">
      <p v-show="open" :id="detailId" class="highlight-card__detail">{{ highlight.detail }}</p>
    </Transition>
    <button
      v-if="highlight.detail"
      type="button"
      class="highlight-card__toggle"
      :aria-expanded="open ? 'true' : 'false'"
      :aria-controls="detailId"
      :aria-label="`Ayrıntılar: ${highlight.title}`"
      @click="toggle"
    >
      <BaseIcon :name="open ? 'minus' : 'plus'" :size="18" :stroke-width="2" />
    </button>
  </article>
</template>

<style scoped>
.highlight-card {
  position: relative;
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
  height: 100%;
  min-width: 0;
  min-height: 11rem;
  padding: var(--space-6) var(--space-4) calc(var(--space-4) + 2.75rem);
  border: 0;
  border-radius: var(--radius-sm);
  background: var(--color-surface-alt);
  color: var(--color-text);
}

/* Referans: kartın ana metni büyük ve yarı kalın (mobil 20px → masaüstü 28px) */
.highlight-card__title {
  color: var(--color-text);
  font-size: var(--fs-lg);
  font-weight: var(--fw-semibold);
  line-height: 1.3;
  overflow-wrap: break-word;
}

.highlight-card__description {
  color: var(--color-text);
  font-size: var(--fs-md);
  line-height: 1.45;
}

.highlight-card__detail {
  padding-top: var(--space-3);
  border-top: 1px solid var(--color-border-blue);
  color: var(--color-text-secondary);
  font-size: var(--fs-sm);
  line-height: 1.6;
}

/* İnce turuncu "+" (dairesiz); görünür ikon küçük, dokunma alanı 44px */
.highlight-card__toggle {
  position: absolute;
  right: var(--space-2);
  bottom: var(--space-2);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 2.75rem;
  height: 2.75rem;
  border-radius: var(--radius-sm);
  background: none;
  color: var(--color-primary-strong);
  transition: color var(--transition-fast);
}

.highlight-card__toggle:focus-visible {
  box-shadow: var(--focus-ring);
}

@media (hover: hover) {
  .highlight-card__toggle:hover {
    color: var(--color-primary-dark);
  }
}

@media (min-width: 720px) {
  .highlight-card {
    padding: var(--space-6) var(--space-6) calc(var(--space-4) + 2.75rem);
  }

  .highlight-card__title {
    font-size: var(--fs-xl);
  }
}

@media (min-width: 1200px) {
  .highlight-card {
    min-height: 15.25rem;
    padding: var(--space-8) var(--space-6) calc(var(--space-6) + 2.75rem);
  }

  .highlight-card__title {
    font-size: var(--fs-2xl);
  }

  .highlight-card__description {
    font-size: var(--fs-lg);
  }

  .highlight-card__toggle {
    right: var(--space-3);
    bottom: var(--space-3);
  }
}
</style>
