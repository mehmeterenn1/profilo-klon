<script setup lang="ts">
/**
 * VariantSelector — ürün varyant grubu ("Renk: Beyaz", "Kapasite: 9 kg" ...).
 * - Renk grubunda (seçeneklerde `swatch` varsa) yuvarlak renk örnekleri, diğer gruplarda etiket düğmeleri.
 * - Mevcut ürün seçili görünür ve `aria-current="true"` taşır (bağlantı değildir); diğer seçenekler
 *   NuxtLink ile o varyantın ürün sayfasına (/product/<productId>) gider.
 * - Stokta olmayan seçenek üstü çizili gösterilir (yine de incelenebilir).
 */
import { computed, useId } from 'vue'
import type { ProductVariantGroup, ProductVariantOption } from '~/types'

const props = defineProps<{
  group: ProductVariantGroup
  currentId: string
}>()

const labelId = useId()

const isColorGroup = computed(() => props.group.options.some((option) => Boolean(option.swatch)))
const currentOption = computed(() => props.group.options.find((option) => option.productId === props.currentId))

function optionUrl(option: ProductVariantOption): string {
  return `/product/${encodeURIComponent(option.productId)}`
}

function optionLabel(option: ProductVariantOption): string {
  return option.inStock ? option.label : `${option.label} (stokta yok)`
}
</script>

<template>
  <div class="variant-selector" role="group" :aria-labelledby="labelId">
    <p :id="labelId" class="variant-selector__label">
      {{ group.name }}<template v-if="currentOption">: <strong class="variant-selector__current">{{ currentOption.label }}</strong></template>
    </p>

    <ul class="variant-selector__options" :class="{ 'variant-selector__options--swatches': isColorGroup }">
      <li v-for="option in group.options" :key="option.productId" class="variant-selector__item">
        <!-- Renk örneği -->
        <template v-if="isColorGroup">
          <span
            v-if="option.productId === currentId"
            class="variant-selector__swatch variant-selector__swatch--current"
            :class="{ 'variant-selector__swatch--unavailable': !option.inStock }"
            aria-current="true"
            :title="optionLabel(option)"
          >
            <span class="variant-selector__dot" :style="option.swatch ? { backgroundColor: option.swatch } : undefined" />
            <span class="visually-hidden">{{ optionLabel(option) }}</span>
          </span>
          <NuxtLink
            v-else
            :to="optionUrl(option)"
            class="variant-selector__swatch"
            :class="{ 'variant-selector__swatch--unavailable': !option.inStock }"
            :title="optionLabel(option)"
          >
            <span class="variant-selector__dot" :style="option.swatch ? { backgroundColor: option.swatch } : undefined" />
            <span class="visually-hidden">{{ optionLabel(option) }}</span>
          </NuxtLink>
        </template>

        <!-- Etiket düğmesi -->
        <template v-else>
          <span
            v-if="option.productId === currentId"
            class="variant-selector__chip variant-selector__chip--current"
            :class="{ 'variant-selector__chip--unavailable': !option.inStock }"
            aria-current="true"
          >
            {{ option.label }}<span v-if="!option.inStock" class="visually-hidden"> (stokta yok)</span>
          </span>
          <NuxtLink
            v-else
            :to="optionUrl(option)"
            class="variant-selector__chip"
            :class="{ 'variant-selector__chip--unavailable': !option.inStock }"
          >
            {{ option.label }}<span v-if="!option.inStock" class="visually-hidden"> (stokta yok)</span>
          </NuxtLink>
        </template>
      </li>
    </ul>
  </div>
</template>

<style scoped>
.variant-selector {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
  min-width: 0;
}

.variant-selector__label {
  color: var(--color-text-secondary);
  font-size: var(--fs-sm);
  line-height: var(--lh-tight);
}

.variant-selector__current {
  color: var(--color-text);
  font-weight: var(--fw-semibold);
}

.variant-selector__options {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-2);
}

.variant-selector__options--swatches {
  gap: var(--space-1);
}

.variant-selector__item {
  display: flex;
}

/* ---- Renk örnekleri (44px dokunma alanı, 32px daire) ---- */
.variant-selector__swatch {
  position: relative;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 2.75rem;
  height: 2.75rem;
  border-radius: 50%;
}

.variant-selector__dot {
  display: block;
  width: 2rem;
  height: 2rem;
  border: 1px solid var(--color-border-strong);
  border-radius: 50%;
  background: var(--color-surface-alt);
  transition: box-shadow var(--transition-fast);
}

.variant-selector__swatch--current .variant-selector__dot {
  box-shadow:
    0 0 0 2px var(--color-surface),
    0 0 0 4px var(--color-brand);
}

.variant-selector__swatch:focus-visible {
  border-radius: 50%;
}

/*
 * Zorlanmış renk modu (Windows yüksek karşıtlık): renk örneğinin kendisi bilgidir, sistem paleti onu silmesin;
 * box-shadow bu modda çizilmediğinden seçili örnek sistem vurgu rengiyle çerçevelenir.
 */
@media (forced-colors: active) {
  .variant-selector__dot {
    forced-color-adjust: none;
  }

  .variant-selector__swatch--current .variant-selector__dot {
    outline: 2px solid Highlight;
    outline-offset: 2px;
  }

  .variant-selector__chip--current {
    outline: 2px solid Highlight;
    outline-offset: -4px;
  }
}

@media (hover: hover) {
  a.variant-selector__swatch:hover .variant-selector__dot {
    box-shadow:
      0 0 0 2px var(--color-surface),
      0 0 0 4px var(--color-accent-light);
  }
}

/* Stokta yok: çapraz çizgi + soluk */
.variant-selector__swatch--unavailable .variant-selector__dot {
  opacity: 0.55;
}

.variant-selector__swatch--unavailable::after {
  content: '';
  position: absolute;
  top: 50%;
  left: 50%;
  width: 2.25rem;
  height: 2px;
  border-radius: 1px;
  background: var(--color-text-secondary);
  transform: translate(-50%, -50%) rotate(-45deg);
}

/* ---- Etiket düğmeleri ---- */
.variant-selector__chip {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 3.5rem;
  min-height: 2.75rem;
  padding: 0 var(--space-4);
  border: 1px solid var(--color-border-strong);
  border-radius: var(--radius-sm);
  background: var(--color-surface);
  color: var(--color-text);
  font-size: var(--fs-sm);
  line-height: var(--lh-tight);
  text-align: center;
  transition:
    border-color var(--transition-fast),
    color var(--transition-fast);
}

.variant-selector__chip--current {
  border-color: var(--color-brand);
  box-shadow: inset 0 0 0 1px var(--color-brand);
  color: var(--color-brand);
  font-weight: var(--fw-semibold);
}

@media (hover: hover) {
  a.variant-selector__chip:hover {
    border-color: var(--color-brand);
    color: var(--color-brand);
  }
}

.variant-selector__chip--unavailable {
  border-style: dashed;
  color: var(--color-text-secondary);
  text-decoration: line-through;
}

.variant-selector__chip--unavailable.variant-selector__chip--current {
  border-style: solid;
  color: var(--color-brand);
}
</style>
