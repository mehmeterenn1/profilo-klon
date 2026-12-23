<script setup lang="ts">
/**
 * BaseDivider — yatay (<hr>) veya dikey (role="separator") ayırıcı çizgi.
 * `spacing` çizginin iki yanındaki boşluğu belirler.
 */
withDefaults(
  defineProps<{
    orientation?: 'horizontal' | 'vertical'
    spacing?: 'none' | 'sm' | 'md' | 'lg'
  }>(),
  { orientation: 'horizontal', spacing: 'md' },
)
</script>

<template>
  <hr v-if="orientation === 'horizontal'" class="base-divider" :class="`base-divider--${spacing}`" />
  <span
    v-else
    class="base-divider base-divider--vertical"
    :class="`base-divider--${spacing}`"
    role="separator"
    aria-orientation="vertical"
  />
</template>

<style scoped>
.base-divider {
  --divider-space: var(--space-4);

  display: block;
  width: 100%;
  height: 0;
  margin: var(--divider-space) 0;
  border: 0;
  border-top: 1px solid var(--color-border);
}

.base-divider--none {
  --divider-space: 0;
}

.base-divider--sm {
  --divider-space: var(--space-2);
}

.base-divider--lg {
  --divider-space: var(--space-6);
}

.base-divider--vertical {
  display: inline-block;
  flex-shrink: 0;
  align-self: stretch;
  width: 0;
  height: auto;
  min-height: 1em;
  margin: 0 var(--divider-space);
  border-top: 0;
  border-left: 1px solid var(--color-border);
  vertical-align: middle;
}
</style>
