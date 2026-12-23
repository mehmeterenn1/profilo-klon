<script setup lang="ts">
/**
 * StatusTimeline — durum akışı zaman çizelgesi (yalnız props; servis/onarım takibi kullanır).
 *
 * - Erişilebilir `<ol>`: her adım `done` / `current` / `upcoming`; geçerli adım `aria-current="step"`,
 *   tamamlanan adımlara ekran okuyucu için "(tamamlandı)" eklenir. Tarih yoksa `pendingLabel` ("Bekleniyor").
 * - Görünüm sipariş detayındaki (OrderDetail) durum çizelgesiyle aynı dil: tamamlanan adım mavi dolu daire,
 *   geçerli adım turuncu daire + yumuşak halka; `tone="success"` yeşil, `tone="cancelled"` gri; aradaki çizgi
 *   tamamlanan adımlarda mavi.
 * - `orientation="vertical"` (varsayılan) adım notlarını gösterir; `"responsive"` ≥720px'te yatay diziliştir
 *   (notlar o dizilişte gizlenmez, ortalanır — kısa notlarla kullanın).
 */
import type { StatusTimelineStep } from '~/types'

withDefaults(
  defineProps<{
    steps: StatusTimelineStep[]
    /** `<ol>` erişilebilir adı */
    label?: string
    orientation?: 'vertical' | 'responsive'
    pendingLabel?: string
  }>(),
  { label: 'Durum adımları', orientation: 'vertical', pendingLabel: 'Bekleniyor' },
)
</script>

<template>
  <ol class="status-timeline" :class="`status-timeline--${orientation}`" :aria-label="label">
    <li
      v-for="step in steps"
      :key="step.key"
      class="status-timeline__step"
      :class="[`status-timeline__step--${step.state}`, `status-timeline__step--tone-${step.tone ?? 'default'}`]"
      :aria-current="step.state === 'current' ? 'step' : undefined"
    >
      <span class="status-timeline__marker" aria-hidden="true">
        <BaseIcon :name="step.icon" :size="18" :stroke-width="2" />
      </span>
      <span class="status-timeline__body">
        <span class="status-timeline__label">
          {{ step.label }}<span v-if="step.state === 'done'" class="visually-hidden"> (tamamlandı)</span>
        </span>
        <time v-if="step.dateTime && step.dateLabel" class="status-timeline__date" :datetime="step.dateTime">
          {{ step.dateLabel }}
        </time>
        <span v-else-if="step.state === 'upcoming'" class="status-timeline__date">{{ pendingLabel }}</span>
        <span v-if="step.note" class="status-timeline__note">{{ step.note }}</span>
      </span>
    </li>
  </ol>
</template>

<style scoped>
.status-timeline {
  display: flex;
  flex-direction: column;
  margin: 0;
  padding: var(--space-4);
  border-radius: var(--radius-sm);
  background: var(--color-surface-alt);
  list-style: none;
}

.status-timeline__step {
  position: relative;
  display: flex;
  align-items: flex-start;
  gap: var(--space-3);
  min-width: 0;
  margin: 0;
  padding-bottom: var(--space-5);
}

.status-timeline__step:last-child {
  padding-bottom: 0;
}

/* Adımları birleştiren çizgi */
.status-timeline__step:not(:last-child)::after {
  content: '';
  position: absolute;
  top: 2.25rem;
  bottom: 0.25rem;
  left: calc(1rem - 1px);
  width: 2px;
  border-radius: 2px;
  background: var(--color-border-strong);
}

.status-timeline__step--done:not(:last-child)::after {
  background: var(--color-brand);
}

.status-timeline__marker {
  display: inline-flex;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
  width: 2rem;
  height: 2rem;
  border: 2px solid var(--color-border-strong);
  border-radius: 50%;
  background: var(--color-surface);
  color: var(--color-text-muted);
}

.status-timeline__step--done .status-timeline__marker {
  border-color: var(--color-brand);
  background: var(--color-brand);
  color: var(--color-text-inverse);
}

.status-timeline__step--current .status-timeline__marker {
  border-color: var(--color-primary);
  background: var(--color-primary);
  color: var(--color-text-inverse);
  box-shadow: 0 0 0 4px var(--color-primary-soft-2);
}

.status-timeline__step--current.status-timeline__step--tone-success .status-timeline__marker {
  border-color: var(--color-success-text);
  background: var(--color-success-text);
  box-shadow: 0 0 0 4px color-mix(in srgb, var(--color-success) 35%, transparent);
}

.status-timeline__step--current.status-timeline__step--tone-cancelled .status-timeline__marker {
  border-color: var(--color-text-secondary);
  background: var(--color-text-secondary);
  box-shadow: none;
}

.status-timeline__body {
  display: flex;
  flex-direction: column;
  gap: 0.125rem;
  min-width: 0;
  padding-top: 0.3125rem;
}

.status-timeline__label {
  font-size: var(--fs-sm);
  font-weight: var(--fw-semibold);
  line-height: var(--lh-tight);
}

.status-timeline__step--upcoming .status-timeline__label {
  color: var(--color-text-secondary);
}

.status-timeline__date {
  color: var(--color-text-secondary);
  font-size: var(--fs-xs);
  font-variant-numeric: tabular-nums;
}

.status-timeline__note {
  margin-top: var(--space-1);
  color: var(--color-text);
  font-size: var(--fs-sm);
  line-height: var(--lh-normal);
  overflow-wrap: anywhere;
}

@media (min-width: 720px) {
  .status-timeline--responsive {
    flex-direction: row;
    padding: var(--space-5) var(--space-4);
  }

  .status-timeline--responsive .status-timeline__step {
    flex: 1 1 0;
    flex-direction: column;
    align-items: center;
    gap: var(--space-2);
    padding-bottom: 0;
    text-align: center;
  }

  .status-timeline--responsive .status-timeline__step:not(:last-child)::after {
    top: calc(1rem - 1px);
    right: calc(-50% + 1.5rem);
    bottom: auto;
    left: calc(50% + 1.5rem);
    width: auto;
    height: 2px;
  }

  .status-timeline--responsive .status-timeline__body {
    align-items: center;
    padding-top: 0;
  }

  .status-timeline--vertical {
    padding: var(--space-5);
  }
}
</style>
