<script setup lang="ts">
/**
 * BaseLabel — form alanı etiketi.
 * `required` → kırmızı yıldız (görsel; zorunluluk bilgisi alanın kendi `required`/`aria-required`
 * özniteliğiyle ekran okuyucuya iletilir).
 * Not: `for` JS'te ayrılmış sözcük olduğundan şablonda `props.for` kullanılır.
 */
const props = defineProps<{
  for: string
  required?: boolean
}>()
</script>

<template>
  <label class="base-label" :for="props.for">
    <slot />
    <span v-if="required" class="base-label__required" aria-hidden="true">*</span>
  </label>
</template>

<style scoped>
.base-label {
  display: inline-flex;
  align-items: baseline;
  gap: 0.125rem;
  color: var(--color-text);
  font-size: var(--fs-sm);
  font-weight: var(--fw-semibold);
  line-height: var(--lh-normal);
  cursor: pointer;
}

.base-label__required {
  color: var(--color-danger);
}
</style>
