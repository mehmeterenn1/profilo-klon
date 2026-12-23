<script setup lang="ts">
/**
 * FilterChips — uygulanmış filtrelerin kaldırılabilir çipleri + "Tümünü temizle".
 *
 * - Her çip `BaseTag removable`'dır; "×" düğmesi (aria-label "Kaldır" + çip etiketi) `remove(chip)` yayar.
 * - Çipler beyaz zemin + mavi kenarlıkla çizilir (kategori sayfasının #eff3f9 zemininde seçilebilir olsun diye).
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
        <BaseTag :label="chip.label" removable class="filter-chips__tag" @remove="emit('remove', chip)" />
      </li>
    </ul>
    <BaseButton variant="link" size="sm" class="filter-chips__clear" @click="emit('clear-all')">
      Tümünü temizle
    </BaseButton>
  </div>
</template>

<style scoped>
.filter-chips {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-2) var(--space-4);
  min-width: 0;
}

.filter-chips__list {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-2);
  min-width: 0;
}

.filter-chips__item {
  display: flex;
  max-width: 100%;
}

.filter-chips .filter-chips__tag {
  border-color: var(--color-border-blue);
  background: var(--color-surface);
  color: var(--color-brand);
  font-weight: var(--fw-semibold);
}

.filter-chips .filter-chips__clear {
  min-height: 2.75rem;
  white-space: nowrap;
}

@media (min-width: 1200px) {
  .filter-chips .filter-chips__tag {
    --tag-height: 2rem;
  }

  .filter-chips .filter-chips__clear {
    min-height: 2rem;
  }
}
</style>
