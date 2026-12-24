<script setup lang="ts">
/**
 * HighlightCard — ürün detayındaki "Öne Çıkanlar" kutucuğu (Profilo özellik kutucuğu).
 * Çerçevesiz açık mavi-gri (#eff3f9) zeminde yalnız büyük başlık (mobil 20px / 28px, tablet 24px / 32px, ≥1200 28px / 36px)
 * ve sağ altta 24px turuncu "+". Kutucuğun tamamı tek düğmedir: tıklanınca `open` yayar; açıklama ve ayrıntı metni
 * üst bileşenin açtığı pencerede gösterilir (Profilo: kutucuk ayrıntı penceresini açar). Molekül: yalnız props / emits.
 */
import type { ProductHighlight } from '~/types'

const props = defineProps<{
  highlight: ProductHighlight
}>()

const emit = defineEmits<{
  open: [highlight: ProductHighlight]
}>()
</script>

<template>
  <button type="button" class="highlight-card" aria-haspopup="dialog" @click="emit('open', props.highlight)">
    <span class="highlight-card__title">{{ highlight.title }}</span>
    <span class="visually-hidden">: ayrıntıları göster</span>
    <BaseIcon class="highlight-card__icon" name="plus" :size="24" :stroke-width="1.5" />
  </button>
</template>

<style scoped>
/*
 * Profilo ölçüleri: yükseklik içerikten gelir (satırdaki kutucuklar en uzununa uzar) — üst boşluk + başlık + başlıktan "+"ya
 * 28 / 40 / 56px + 24px ikon + alt boşluk (mobil 24px 16px 16px, ≥1200 32px 24px 24px). Ör. 768'de 6 satırlık başlık 296px,
 * 1440'ta 3 satırlık başlık 244px. En az yükseklik 3 satırlık başlık kadardır (kısa başlıklı ürünlerde kutucuk basık kalmasın;
 * Profilo başlıkları cümle uzunluğundadır).
 */
.highlight-card {
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  gap: 1.75rem;
  width: 100%;
  height: 100%;
  min-height: 11rem;
  padding: var(--space-6) var(--space-4) var(--space-4);
  border: 0;
  border-radius: var(--radius-sm);
  background: var(--color-surface-alt);
  color: var(--color-text);
  text-align: left;
  cursor: pointer;
}

.highlight-card__title {
  min-width: 0;
  font-size: var(--fs-lg);
  font-weight: var(--fw-semibold);
  line-height: 1.75rem;
  overflow-wrap: break-word;
}

.highlight-card__icon {
  flex-shrink: 0;
  align-self: flex-end;
  color: var(--color-primary-strong);
  transition: transform var(--transition-fast);
}

@media (hover: hover) {
  .highlight-card:hover .highlight-card__icon {
    transform: rotate(90deg);
  }
}

@media (prefers-reduced-motion: reduce) {
  .highlight-card__icon {
    transition: none;
  }
}

@media (min-width: 720px) {
  .highlight-card {
    gap: var(--space-10);
    min-height: 12.5rem;
  }

  .highlight-card__title {
    font-size: var(--fs-xl);
    line-height: 2rem;
  }
}

@media (min-width: 1200px) {
  .highlight-card {
    gap: 3.5rem;
    min-height: 15.25rem;
    padding: var(--space-8) var(--space-6) var(--space-6);
  }

  .highlight-card__title {
    font-size: var(--fs-2xl);
    line-height: 2.25rem;
  }
}
</style>
