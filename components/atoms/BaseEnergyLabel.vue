<script setup lang="ts">
/**
 * BaseEnergyLabel — AB enerji etiketi oku (Profilo çevrimiçi gösterim biçimi).
 * Solda sınıf renginde sola bakan ok ve içinde beyaz harf, sağda beyaz "A ↑ G" ölçek kutusu.
 * Renkler --energy-a … --energy-g tokenlarından gelir. Yanında isteğe bağlı turuncu, açık turuncu alt çizgili
 * "AB Ürün Bilgi Formu": `infoTo` verilirse bağlantı, `showInfoLink` verilirse düğme (`info-click`).
 */
import { computed } from 'vue'
import type { EnergyClass } from '~/types'

const props = withDefaults(
  defineProps<{
    energyClass: EnergyClass
    size?: 'sm' | 'md' | 'lg'
    showInfoLink?: boolean
    /** Bilgi formunun bulunduğu sayfa (verilirse düğme yerine bağlantı çizilir) */
    infoTo?: string
  }>(),
  { size: 'md', infoTo: undefined },
)

const emit = defineEmits<{ 'info-click': [event: MouseEvent] }>()

/** viewBox 0 0 44 24 — ok x: 0.5–35 (uç solda), ölçek kutusu x: 35.5–43.5 */
const classKey = computed(() => props.energyClass.toLowerCase())
</script>

<template>
  <span class="base-energy-label" :class="`base-energy-label--${size}`">
    <span class="base-energy-label__badge" role="img" :aria-label="`Enerji sınıfı ${energyClass}`">
      <svg class="base-energy-label__svg" viewBox="0 0 44 24" aria-hidden="true" focusable="false">
        <path
          class="base-energy-label__arrow"
          :class="`base-energy-label__fill--${classKey}`"
          d="M0.5 12L8 0.5H35V23.5H8Z"
        />
        <!-- prettier-ignore -->
        <text class="base-energy-label__letter" x="21.5" y="12" text-anchor="middle" dominant-baseline="central">{{ energyClass }}</text>
        <rect class="base-energy-label__scale" x="35.5" y="0.5" width="8" height="23" />
        <text class="base-energy-label__scale-text" x="39.5" y="4.8" text-anchor="middle" dominant-baseline="central">A</text>
        <path class="base-energy-label__scale-arrow" d="M39.5 15V9M37.9 10.6L39.5 9L41.1 10.6" />
        <text class="base-energy-label__scale-text" x="39.5" y="19.4" text-anchor="middle" dominant-baseline="central">G</text>
      </svg>
    </span>
    <NuxtLink v-if="infoTo" :to="infoTo" class="base-energy-label__info">AB Ürün Bilgi Formu</NuxtLink>
    <button v-else-if="showInfoLink" type="button" class="base-energy-label__info" @click="emit('info-click', $event)">
      AB Ürün Bilgi Formu
    </button>
  </span>
</template>

<style scoped>
.base-energy-label {
  --energy-height: 1.5rem;

  display: inline-flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-1) var(--space-2);
  vertical-align: middle;
}

.base-energy-label--sm {
  --energy-height: 1.25rem;
}

.base-energy-label--lg {
  --energy-height: 2rem;
}

.base-energy-label__badge {
  display: inline-block;
  flex-shrink: 0;
  line-height: 0;
}

.base-energy-label__svg {
  display: block;
  width: auto;
  height: var(--energy-height);
  aspect-ratio: 44 / 24;
  overflow: visible;
}

.base-energy-label__arrow {
  stroke: none;
}

.base-energy-label__letter {
  fill: var(--color-text-inverse);
  stroke: var(--color-text);
  stroke-width: 0.8;
  stroke-linejoin: round;
  paint-order: stroke fill;
  font-family: var(--font-sans);
  font-size: 17px;
  font-weight: var(--fw-bold);
}

.base-energy-label__scale {
  fill: var(--color-surface);
  stroke: var(--color-text);
  stroke-width: 1;
}

.base-energy-label__scale-text {
  fill: var(--color-text);
  font-family: var(--font-sans);
  font-size: 6.5px;
  font-weight: var(--fw-bold);
}

.base-energy-label__scale-arrow {
  fill: none;
  stroke: var(--color-text);
  stroke-width: 0.9;
  stroke-linecap: round;
  stroke-linejoin: round;
}

.base-energy-label__fill--a {
  fill: var(--energy-a);
}

.base-energy-label__fill--b {
  fill: var(--energy-b);
}

.base-energy-label__fill--c {
  fill: var(--energy-c);
}

.base-energy-label__fill--d {
  fill: var(--energy-d);
}

.base-energy-label__fill--e {
  fill: var(--energy-e);
}

.base-energy-label__fill--f {
  fill: var(--energy-f);
}

.base-energy-label__fill--g {
  fill: var(--energy-g);
}

/* Profilo: turuncu metin + açık turuncu alt çizgi (tüm kullanım yerlerinde aynı) */
.base-energy-label__info {
  position: relative;
  display: inline-flex;
  align-items: center;
  min-block-size: 1.5rem; /* kutunun kendisi de 24px (etiket yüksekliği); ::after dokunma alanını ayrıca büyütür */
  padding: 0;
  color: var(--color-primary-strong);
  font-size: var(--fs-xs);
  line-height: var(--lh-tight);
  text-decoration: underline;
  text-decoration-color: var(--color-primary-underline);
  text-decoration-thickness: 1px;
  text-underline-offset: 0.35em;
  white-space: nowrap;
}

/* Küçük metin düğmesi: dokunma alanı görünümü bozmadan büyür */
.base-energy-label__info::after {
  position: absolute;
  inset: -0.625rem -0.25rem;
  content: '';
}

.base-energy-label--lg .base-energy-label__info {
  font-size: var(--fs-sm);
}

@media (hover: hover) {
  .base-energy-label__info:hover {
    color: var(--color-primary-dark);
    text-decoration-color: currentColor;
  }
}
</style>
