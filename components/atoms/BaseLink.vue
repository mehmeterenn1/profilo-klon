<script setup lang="ts">
/**
 * BaseLink — metin bağlantısı.
 * İç bağlantılar NuxtLink ile (istemci tarafı gezinme + ön yükleme) çizilir;
 * `external` → yeni sekmede açılan <a target="_blank" rel="noopener noreferrer">
 * ve ekran okuyucu için "(yeni sekmede açılır)" notu.
 */
withDefaults(
  defineProps<{
    to: string
    external?: boolean
    variant?: 'default' | 'brand' | 'muted' | 'underline' | 'inverse'
  }>(),
  { variant: 'default' },
)
</script>

<template>
  <a
    v-if="external"
    :href="to"
    class="base-link"
    :class="`base-link--${variant}`"
    target="_blank"
    rel="noopener noreferrer"
  >
    <slot />
    <span class="visually-hidden"> (yeni sekmede açılır)</span>
  </a>
  <NuxtLink v-else :to="to" class="base-link" :class="`base-link--${variant}`">
    <slot />
  </NuxtLink>
</template>

<style scoped>
.base-link {
  color: inherit;
  text-decoration: none;
  text-underline-offset: 0.2em;
  text-decoration-thickness: 1px;
  border-radius: calc(var(--radius-sm) / 2);
  transition: color var(--transition-fast);
}

.base-link--brand {
  color: var(--color-brand);
  font-weight: var(--fw-semibold);
}

.base-link--muted {
  color: var(--color-text-secondary);
}

.base-link--underline {
  text-decoration: underline;
}

.base-link--inverse {
  color: var(--color-text-inverse);
}

@media (hover: hover) {
  .base-link--default:hover,
  .base-link--underline:hover {
    color: var(--color-brand);
  }

  .base-link--brand:hover {
    color: var(--color-brand-dark);
    text-decoration: underline;
  }

  .base-link--muted:hover {
    color: var(--color-text);
  }

  .base-link--inverse:hover {
    text-decoration: underline;
  }
}
</style>
