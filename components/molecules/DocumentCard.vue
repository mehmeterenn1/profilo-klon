<script setup lang="ts">
/**
 * DocumentCard — "Kılavuz ve Dokümanlar" kartı (Profilo referansı): çerçevesiz açık mavi-gri (#eff3f9) zeminde başlık,
 * sağ altta küçük turuncu indir (PDF) / bağlantı ikonu. Tür ("PDF" / "Bağlantı") ve eylem ("indir" / "aç") yalnız
 * ekran okuyucuya okunur (görünür dosya ikonu ve tür etiketi yok).
 * Kartın tamamı bir düğmedir; tıklanınca `open(document)` yayılır (klonda gerçek dosya yok — sayfa bilgi bildirimi gösterir).
 */
import { computed } from 'vue'
import type { ProductDocument } from '~/types'

const props = defineProps<{
  document: ProductDocument
}>()

const emit = defineEmits<{
  open: [document: ProductDocument]
}>()

const isPdf = computed(() => props.document.kind === 'pdf')
const kindLabel = computed(() => (isPdf.value ? 'PDF' : 'Bağlantı'))
const actionText = computed(() => (isPdf.value ? 'indir' : 'aç'))
</script>

<template>
  <button type="button" class="document-card" @click="emit('open', props.document)">
    <span class="document-card__title">{{ document.title }}</span>
    <span class="visually-hidden">, {{ kindLabel }}, {{ actionText }}</span>
    <BaseIcon class="document-card__action" :name="isPdf ? 'download' : 'external-link'" :size="16" :stroke-width="2" />
  </button>
</template>

<style scoped>
/*
 * Profilo ölçüleri: mobil 343×112, ≥720 128px yükseklik; iç boşluk 24px 16px 16px; başlık 20px / 28px (≥720 24px / 32px)
 * yarı kalın, 16px indir ikonu sağ altta (16px içeride).
 */
.document-card {
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  gap: var(--space-4);
  width: 100%;
  height: 100%;
  min-height: 7rem;
  padding: var(--space-6) var(--space-4) var(--space-4);
  border: 0;
  border-radius: var(--radius-sm);
  background: var(--color-surface-alt);
  color: var(--color-text);
  text-align: left;
}

.document-card__title {
  min-width: 0;
  font-size: var(--fs-lg);
  font-weight: var(--fw-semibold);
  line-height: 1.75rem;
  overflow-wrap: anywhere;
}

.document-card__action {
  flex-shrink: 0;
  align-self: flex-end;
  color: var(--color-primary-strong);
  transition: transform var(--transition-fast);
}

@media (hover: hover) {
  .document-card:hover .document-card__title {
    color: var(--color-brand);
  }

  .document-card:hover .document-card__action {
    transform: translateY(2px);
  }
}

@media (min-width: 720px) {
  .document-card {
    min-height: 8rem;
  }

  .document-card__title {
    font-size: var(--fs-xl);
    line-height: 2rem;
  }
}
</style>
