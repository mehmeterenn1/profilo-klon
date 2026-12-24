<script setup lang="ts">
/**
 * FilterChips — uygulanmış filtrelerin kaldırılabilir çipleri (filtre çubuğunun altında).
 *
 * - Profilo görünümü: üstte 1px açık mavi ayraç çizgisi ve 24px boşluk; her çip filtre düğmeleriyle aynı beyaz,
 *   kenarlıksız kutudur (mobil 32px, ≥720 48px) — "Başlık: Değer" etiketi (en fazla 230px, taşan kısım "…") + sağda
 *   "×". Çipin tamamı bir düğmedir: tıklanınca `remove(chip)` yayar (erişilebilir ad "Filtreyi kaldır: …").
 * - İki ya da daha fazla çip varken sonda "Tüm filtreleri kaldır" metin düğmesi `clear-all` yayar.
 * - Hiç çip yoksa hiçbir şey çizilmez. Çipler satır kırarak dizilir.
 */
import type { ActiveFilterChip } from '~/types'

defineProps<{
  chips: ActiveFilterChip[]
}>()

const emit = defineEmits<{
  remove: [chip: ActiveFilterChip]
  'clear-all': []
}>()
</script>

<template>
  <div v-if="chips.length > 0" class="filter-chips">
    <ul class="filter-chips__list" aria-label="Seçili filtreler">
      <li v-for="chip in chips" :key="`${chip.key}:${chip.value}`" class="filter-chips__item">
        <button
          type="button"
          class="filter-chips__chip"
          :aria-label="`Filtreyi kaldır: ${chip.label}`"
          data-testid="selected-filter-chip"
          @click="emit('remove', chip)"
        >
          <span class="filter-chips__label">{{ chip.label }}</span>
          <BaseIcon name="close" size="var(--filter-chips-icon)" :stroke-width="1.5" class="filter-chips__icon" />
        </button>
      </li>
      <li v-if="chips.length > 1" class="filter-chips__item">
        <button type="button" class="filter-chips__clear" @click="emit('clear-all')">Tüm filtreleri kaldır</button>
      </li>
    </ul>
  </div>
</template>

<style scoped>
.filter-chips {
  /* "×" boyutu (BaseIcon `size` değişkeni okur): mobil 16px, ≥720 24px */
  --filter-chips-icon: 1rem;

  min-width: 0;
  padding-top: var(--space-6);
  border-top: 1px solid var(--color-border-soft);
}

.filter-chips__list {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-3) var(--space-4);
  min-width: 0;
}

.filter-chips__item {
  display: flex;
  max-width: 100%;
}

/* Filtre düğmeleriyle aynı kutu: beyaz, 1px saydam kenarlık, 4px köşe */
.filter-chips__chip {
  display: inline-flex;
  align-items: center;
  gap: var(--space-2);
  max-width: 100%;
  min-height: 2rem;
  padding: 0 var(--space-3);
  border: 1px solid transparent;
  border-radius: var(--radius-sm);
  background: var(--color-surface);
  color: var(--color-text);
  font-size: var(--fs-xs);
  font-weight: var(--fw-semibold);
  line-height: 1rem;
  transition: border-color var(--transition-fast);
}

.filter-chips__label {
  min-width: 0;
  max-width: 14.375rem;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.filter-chips__icon {
  flex-shrink: 0;
  color: currentColor;
}

/* Profilo "Tüm filtreleri kaldır": turuncu, yarı kalın 12/16 metin düğmesi */
.filter-chips__clear {
  min-height: 2rem;
  padding: 0 var(--space-4);
  border-radius: var(--radius-sm);
  color: var(--color-primary-strong);
  font-size: var(--fs-xs);
  font-weight: var(--fw-semibold);
  line-height: 1rem;
  white-space: nowrap;
  transition:
    background-color var(--transition-fast),
    color var(--transition-fast);
}

@media (hover: hover) {
  .filter-chips__chip:hover {
    border-color: var(--color-border-blue);
  }

  .filter-chips__clear:hover {
    background: var(--color-primary-soft);
    color: var(--color-primary-dark);
  }
}

@media (min-width: 720px) {
  .filter-chips {
    --filter-chips-icon: 1.5rem;
  }

  .filter-chips__list {
    gap: var(--space-4) var(--space-6);
  }

  /* Profilo ≥720: 48px, 20px iç boşluk, 14/20 etiket */
  .filter-chips__chip {
    min-height: 3rem;
    padding: 0 var(--space-5);
    font-size: var(--fs-sm);
    line-height: 1.25rem;
  }

  .filter-chips__clear {
    min-height: 3rem;
  }
}
</style>
