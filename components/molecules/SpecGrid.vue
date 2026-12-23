<script setup lang="ts">
/**
 * SpecGrid — Profilo "Özet Teknik Bilgi" ızgarası (<dl>: her hücrede kalın koyu etiket + altında gri değer).
 * `columns` (2 | 3 | 4, vars. 4): mobilde her zaman 2 sütun; tablette en fazla 3; masaüstünde istenen sütun sayısı.
 * Satırlar arasında tam genişlik ince çizgi (ilk satırın üstünde yok); ≥720px sütunlar arasında dikey ayırıcı
 * (Profilo referansı). Çizgiler hücrelerin sözde öğeleridir: ilk satırın üst çizgisi ve ilk sütunun dikey çizgisi
 * kapsayıcının dışına düşer ve `overflow: hidden` ile kırpılır (sütun sayısına göre :nth-child hesabı gerekmez).
 * Hücreler <div> ile gruplanır (HTML'de <dl> içinde dt/dd gruplaması için geçerli).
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
  --spec-grid-gap: var(--space-4);
  --spec-grid-pad: var(--space-4);

  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  column-gap: var(--spec-grid-gap);
  margin: 0;
  /* İlk satırın üst çizgisi ve ilk/son sütunun taşan çizgi parçaları kırpılır */
  overflow: hidden;
}

.spec-grid__item {
  position: relative;
  display: flex;
  flex-direction: column;
  gap: var(--space-1);
  min-width: 0;
  padding-block: var(--spec-grid-pad);
}

/* Satırlar arası yatay çizgi: sütun aralığını da kaplar → kesintisiz görünür */
.spec-grid__item::before {
  content: '';
  position: absolute;
  top: -1px;
  right: calc(var(--spec-grid-gap) / -2);
  left: calc(var(--spec-grid-gap) / -2);
  border-top: 1px solid var(--color-border);
  pointer-events: none;
}

.spec-grid__label {
  color: var(--color-text);
  font-size: var(--fs-sm);
  font-weight: var(--fw-bold);
  line-height: var(--lh-normal);
  overflow-wrap: break-word;
}

.spec-grid__value {
  margin: 0;
  color: var(--color-text-secondary);
  font-size: 0.8125rem;
  font-weight: var(--fw-regular);
  line-height: var(--lh-normal);
  overflow-wrap: break-word;
}

@media (min-width: 720px) {
  .spec-grid {
    /* Referans: sütunlar arası 48px, dikey çizgi aralığın ortasında */
    --spec-grid-gap: var(--space-12);
    --spec-grid-pad: var(--space-6);
  }

  .spec-grid--cols-3,
  .spec-grid--cols-4 {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }

  /* Sütunlar arası dikey ayırıcı (metin yüksekliğinde); ilk sütununki kapsayıcının dışında kalıp kırpılır */
  .spec-grid__item::after {
    content: '';
    position: absolute;
    top: var(--spec-grid-pad);
    bottom: var(--spec-grid-pad);
    left: calc(var(--spec-grid-gap) / -2);
    border-left: 1px solid var(--color-border);
    pointer-events: none;
  }
}

@media (min-width: 1200px) {
  .spec-grid--cols-4 {
    grid-template-columns: repeat(4, minmax(0, 1fr));
  }
}
</style>
