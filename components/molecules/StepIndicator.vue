<script setup lang="ts">
/**
 * StepIndicator — ödeme akışı adım göstergesi (1 Adres · 2 Kargo · 3 Ödeme).
 *
 * - Numaralı daireler + aralarında çizgi; tamamlanan adım mavi daire + onay ikonu,
 *   geçerli adım turuncu, sıradaki adımlar boş daire. Tamamlanan / geçerli adıma giden çizgi mavidir.
 * - Geçerli adım `aria-current="step"`; tamamlanan adımlara ekran okuyucu için "(tamamlandı)" eklenir.
 * - Bilerek bağlantı içermez: adımlar arası geçişi sayfa (checkout) yönetir.
 */
import { computed } from 'vue'

type StepState = 'completed' | 'current' | 'upcoming'

const props = defineProps<{
  steps: { key: string; label: string }[]
  current: string
  completed: string[]
}>()

const completedSet = computed(() => new Set(props.completed))

const items = computed(() =>
  props.steps.map((step, index) => {
    const state: StepState =
      step.key === props.current ? 'current' : completedSet.value.has(step.key) ? 'completed' : 'upcoming'
    return { ...step, number: index + 1, state }
  }),
)

const currentNumber = computed(() => items.value.find((item) => item.state === 'current')?.number ?? 0)
</script>

<template>
  <div class="step-indicator">
    <ol class="step-indicator__list" aria-label="Sipariş adımları">
      <li
        v-for="item in items"
        :key="item.key"
        class="step-indicator__step"
        :class="`step-indicator__step--${item.state}`"
        :aria-current="item.state === 'current' ? 'step' : undefined"
      >
        <span class="step-indicator__marker" aria-hidden="true">
          <BaseIcon v-if="item.state === 'completed'" name="check" :size="16" :stroke-width="3" />
          <template v-else>{{ item.number }}</template>
        </span>
        <span class="step-indicator__label">
          {{ item.label }}<span v-if="item.state === 'completed'" class="visually-hidden"> (tamamlandı)</span>
        </span>
      </li>
    </ol>
    <p v-if="currentNumber > 0" class="step-indicator__summary" aria-hidden="true">
      Adım {{ currentNumber }} / {{ items.length }}
    </p>
  </div>
</template>

<style scoped>
.step-indicator {
  --marker-size: 2rem;
  --line-gap: var(--space-2);

  display: flex;
  flex-direction: column;
  gap: var(--space-2);
  min-width: 0;
}

.step-indicator__list {
  display: flex;
  align-items: flex-start;
}

.step-indicator__step {
  position: relative;
  display: flex;
  flex: 1 1 0;
  flex-direction: column;
  align-items: center;
  gap: var(--space-2);
  min-width: 0;
  text-align: center;
}

/* Önceki adımın merkezinden bu adımın merkezine uzanan çizgi */
.step-indicator__step:not(:first-child)::before {
  content: '';
  position: absolute;
  top: calc(var(--marker-size) / 2 - 1px);
  right: calc(50% + var(--marker-size) / 2 + var(--line-gap));
  left: calc(-50% + var(--marker-size) / 2 + var(--line-gap));
  height: 2px;
  border-radius: 2px;
  background: var(--color-border-strong);
  transition: background-color var(--transition);
}

.step-indicator__step--completed:not(:first-child)::before,
.step-indicator__step--current:not(:first-child)::before {
  background: var(--color-brand);
}

.step-indicator__marker {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  width: var(--marker-size);
  height: var(--marker-size);
  border: 2px solid var(--color-border-strong);
  border-radius: 50%;
  background: var(--color-surface);
  color: var(--color-text-muted);
  font-size: var(--fs-sm);
  font-weight: var(--fw-bold);
  line-height: 1;
  font-variant-numeric: tabular-nums;
  transition:
    background-color var(--transition),
    border-color var(--transition),
    color var(--transition);
}

.step-indicator__step--completed .step-indicator__marker {
  border-color: var(--color-brand);
  background: var(--color-brand);
  color: var(--color-text-inverse);
}

/* Beyaz numara, Profilo turuncusu dolgu (--color-primary-fill): 3.11:1, bilinçli tercih (bkz. main.css) */
.step-indicator__step--current .step-indicator__marker {
  border-color: var(--color-primary-fill);
  background: var(--color-primary-fill);
  color: var(--color-text-inverse);
  box-shadow: 0 0 0 4px var(--color-primary-soft);
}

.step-indicator__label {
  max-width: 100%;
  color: var(--color-text-muted);
  font-size: var(--fs-xs);
  font-weight: var(--fw-semibold);
  line-height: var(--lh-tight);
  overflow-wrap: anywhere;
}

.step-indicator__step--completed .step-indicator__label {
  color: var(--color-text-secondary);
}

.step-indicator__step--current .step-indicator__label {
  color: var(--color-text);
}

.step-indicator__summary {
  color: var(--color-text-secondary);
  font-size: var(--fs-xs);
  text-align: center;
}

@media (min-width: 720px) {
  .step-indicator {
    --marker-size: 2.25rem;
    --line-gap: var(--space-3);
  }

  .step-indicator__label {
    font-size: var(--fs-sm);
  }

  /* Tablet ve üstünde etiketler okunaklı olduğundan özet satırı gereksiz */
  .step-indicator__summary {
    display: none;
  }
}

@media (min-width: 1200px) {
  .step-indicator {
    --marker-size: 2.5rem;
  }

  .step-indicator__marker {
    font-size: var(--fs-md);
  }

  .step-indicator__label {
    font-size: var(--fs-md);
  }
}
</style>
