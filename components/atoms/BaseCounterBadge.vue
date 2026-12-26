<script setup lang="ts">
/**
 * BaseCounterBadge — ikon üzerindeki sayaç (sepet, favori, karşılaştırma).
 * 0 veya altında hiç çizilmez; `max` aşılırsa "99+" gösterilir. Ekran okuyucu: "N ürün".
 */
import { computed } from 'vue'

const props = withDefaults(
  defineProps<{
    count: number
    max?: number
    variant?: 'orange' | 'blue'
  }>(),
  { max: 99, variant: 'orange' },
)

const safeCount = computed(() => (Number.isFinite(props.count) ? Math.max(0, Math.floor(props.count)) : 0))
const display = computed(() => (safeCount.value > props.max ? `${props.max}+` : String(safeCount.value)))
</script>

<template>
  <span
    v-if="safeCount > 0"
    class="base-counter-badge"
    :class="`base-counter-badge--${variant}`"
    role="img"
    :aria-label="`${safeCount} ürün`"
  >
    {{ display }}
  </span>
</template>

<style scoped>
.base-counter-badge {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 1.125rem;
  height: 1.125rem;
  padding: 0 0.3125rem;
  border-radius: var(--radius-pill);
  color: var(--color-text-inverse);
  font-size: var(--fs-2xs);
  font-weight: var(--fw-bold);
  line-height: 1;
  white-space: nowrap;
  font-variant-numeric: tabular-nums;
  pointer-events: none;
}

/* Beyaz 11px sayı, Profilo turuncusu dolgu (--color-primary-fill): 3.11:1, bilinçli tercih (bkz. main.css) */
.base-counter-badge--orange {
  background: var(--color-primary-fill);
}

.base-counter-badge--blue {
  background: var(--color-brand);
}
</style>
