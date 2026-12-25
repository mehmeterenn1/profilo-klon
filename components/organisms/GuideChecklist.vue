<script setup lang="ts">
/**
 * GuideChecklist — satın alma rehberinin sonundaki "Satın almadan önce kontrol listesi" (klonun eki; Profilo'da yok).
 *
 * - İçindekiler listesinin son öğesi bu bölüme gider: çapası sabittir (`GUIDE_CHECKLIST_ID`), rehber verisindeki
 *   bölümlerle çakışamaz.
 * - Ölçüler rehberin öbür bölümleriyle aynıdır (GuideSectionBlock): `classic` şablonda mavi başlık ve altında turuncu
 *   çizgi, `spotlight` şablonda koyu ve daha büyük başlık. Bölümün dış boşluğu sayfanındır.
 */
import type { GuideTemplate } from '~/types'
import { GUIDE_CHECKLIST_ID, GUIDE_CHECKLIST_TITLE } from '~/utils/guide'

withDefaults(
  defineProps<{
    items: string[]
    template?: GuideTemplate
  }>(),
  { template: 'classic' },
)
</script>

<template>
  <section
    :id="GUIDE_CHECKLIST_ID"
    class="guide-checklist"
    :class="`guide-checklist--${template}`"
    aria-labelledby="guide-checklist-title"
  >
    <h2 id="guide-checklist-title" class="guide-checklist__title">{{ GUIDE_CHECKLIST_TITLE }}</h2>
    <p class="guide-checklist__text">Mağazaya gitmeden ya da siparişi onaylamadan önce bu soruları yanıtlayın:</p>
    <ul class="guide-checklist__list">
      <li v-for="(item, index) in items" :key="index" class="guide-checklist__item">{{ item }}</li>
    </ul>
  </section>
</template>

<style scoped>
.guide-checklist__title {
  margin: 0;
  font-weight: var(--fw-semibold);
}

.guide-checklist__text {
  margin: 0;
}

:is(.guide-checklist__text, .guide-checklist__item) {
  color: var(--color-text);
  font-size: var(--fs-md);
  line-height: 1.5rem;
}

.guide-checklist__list {
  margin: 0;
  padding-left: var(--space-5);
  list-style: disc;
}

.guide-checklist__item {
  margin: 0;
}

.guide-checklist__item + .guide-checklist__item {
  margin-top: 0.3125rem;
}

/* ---- Eski şablon (classic): mavi 16/20.8 → ≥720 18/23.4 başlık, altında 30×2px turuncu çizgi ---- */
.guide-checklist--classic .guide-checklist__title {
  position: relative;
  margin-bottom: 1.25rem;
  color: var(--color-brand);
  font-size: var(--fs-md);
  line-height: 1.3;
}

.guide-checklist--classic .guide-checklist__title::after {
  content: '';
  position: absolute;
  bottom: -0.625rem;
  left: 0;
  width: 1.875rem;
  height: 2px;
  background: var(--color-primary);
}

.guide-checklist--classic .guide-checklist__text {
  margin-bottom: 0.625rem;
}

@media (min-width: 720px) {
  .guide-checklist--classic .guide-checklist__title {
    font-size: 1.125rem;
  }
}

/* ---- Yeni şablon (spotlight): koyu 24/32 → ≥1200 32/40 başlık, 14/20 → ≥1600 16/24 metin ---- */
.guide-checklist--spotlight .guide-checklist__title {
  margin-bottom: var(--space-2);
  color: var(--color-text);
  font-size: var(--fs-xl);
  line-height: 2rem;
}

.guide-checklist--spotlight :is(.guide-checklist__text, .guide-checklist__item) {
  font-size: var(--fs-sm);
  line-height: 1.25rem;
}

.guide-checklist--spotlight .guide-checklist__text {
  margin-bottom: var(--space-3);
}

@media (min-width: 1200px) {
  .guide-checklist--spotlight .guide-checklist__title {
    margin-bottom: var(--space-4);
    font-size: var(--fs-3xl);
    line-height: 2.5rem;
  }

  .guide-checklist--spotlight .guide-checklist__text {
    margin-bottom: var(--space-4);
  }
}

@media (min-width: 1600px) {
  .guide-checklist--spotlight :is(.guide-checklist__text, .guide-checklist__item) {
    font-size: var(--fs-md);
    line-height: 1.5rem;
  }
}
</style>
