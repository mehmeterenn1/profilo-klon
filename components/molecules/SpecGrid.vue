<script setup lang="ts">
/**
 * SpecGrid — Profilo "Özet Teknik Bilgi" ızgarası (<dl>: her hücrede yarı kalın etiket + altında değer, ikisi de koyu).
 * `columns` (2 | 3 | 4, vars. 4): mobilde tek sütun liste, 720–1199px'te 2 sütun, ≥1200px'te istenen sütun sayısı.
 * Profilo ölçüleri: satırlar arasında 16px boşlukla 1px yatay çizgi (ilk satırın üstünde yok), ≥720px sütunlar arasında
 * hücre yüksekliğinde 1px dikey çizgi (iki yanında 16px, ≥1200 24px). Çizgiler hücrelerin sözde öğeleridir: ilk satırın
 * üst çizgisi ve ilk sütunun dikey çizgisi kapsayıcının dışına düşer ve `overflow: hidden` ile kırpılır (sütun sayısına
 * göre :nth-child hesabı gerekmez). Hücreler <div> ile gruplanır (HTML'de <dl> içinde dt/dd gruplaması için geçerli).
 */
import type { ProductSpec } from '~/types'

withDefaults(
  defineProps<{
    specs: ProductSpec[]
    columns?: 2 | 3 | 4
  }>(),
  { columns: 4 },
)
</script>

<template>
  <dl class="spec-grid" :class="`spec-grid--cols-${columns}`">
    <div v-for="(spec, index) in specs" :key="`${index}-${spec.label}`" class="spec-grid__item">
      <dt class="spec-grid__label">{{ spec.label }}</dt>
      <dd class="spec-grid__value">{{ spec.value }}</dd>
    </div>
  </dl>
</template>

<style scoped>
.spec-grid {
  /* Çizginin iki yanındaki boşluk: satırlar arası (dikey) ve sütunlar arası (yatay) */
  --spec-grid-space-y: var(--space-4);
  --spec-grid-space-x: var(--space-4);

  display: grid;
  grid-template-columns: minmax(0, 1fr);
  row-gap: calc(2 * var(--spec-grid-space-y) + 1px);
  column-gap: calc(2 * var(--spec-grid-space-x) + 1px);
  margin: 0;
  overflow: hidden;
}

.spec-grid__item {
  position: relative;
  display: flex;
  flex-direction: column;
  gap: var(--space-1);
  min-width: 0;
}

/* Satırlar arası yatay çizgi: sütun aralığını da kaplar → kesintisiz görünür */
.spec-grid__item::before {
  content: '';
  position: absolute;
  top: calc(-1 * var(--spec-grid-space-y) - 1px);
  right: calc(-1 * var(--spec-grid-space-x) - 1px);
  left: calc(-1 * var(--spec-grid-space-x) - 1px);
  border-top: 1px solid var(--color-border-soft);
  pointer-events: none;
}

.spec-grid__label {
  color: var(--color-text);
  font-size: var(--fs-xs);
  font-weight: var(--fw-semibold);
  line-height: 1rem;
  overflow-wrap: break-word;
}

.spec-grid__value {
  margin: 0;
  color: var(--color-text);
  font-size: var(--fs-xs);
  font-weight: var(--fw-regular);
  line-height: 1rem;
  overflow-wrap: break-word;
}

@media (min-width: 720px) {
  .spec-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  /* Sütunlar arası dikey ayırıcı (hücre yüksekliğinde); ilk sütununki kapsayıcının dışında kalıp kırpılır */
  .spec-grid__item::after {
    content: '';
    position: absolute;
    top: 0;
    bottom: 0;
    left: calc(-1 * var(--spec-grid-space-x) - 1px);
    border-left: 1px solid var(--color-border-soft);
    pointer-events: none;
  }
}

/* ≥1200px (Profilo 1440 / 2560): tek satır, etiket 16px / 24px, değer 14px / 20px, aralarında boşluk yok; çizgi yanları 24px */
@media (min-width: 1200px) {
  .spec-grid {
    --spec-grid-space-x: var(--space-6);
  }

  .spec-grid--cols-3 {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }

  .spec-grid--cols-4 {
    grid-template-columns: repeat(4, minmax(0, 1fr));
  }

  .spec-grid__item {
    gap: 0;
  }

  .spec-grid__label {
    font-size: var(--fs-md);
    line-height: 1.5rem;
  }

  .spec-grid__value {
    font-size: var(--fs-sm);
    line-height: 1.25rem;
  }
}
</style>
