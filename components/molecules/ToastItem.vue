<script setup lang="ts">
/**
 * ToastItem — tek bir bildirim (sağ alt / üst köşedeki bildirim yığınının öğesi).
 *
 * - Türüne göre renkli sol şerit + ikon, (isteğe bağlı) kalın başlık + mesaj, (isteğe bağlı) eylem
 *   bağlantısı (ör. "Sepete git"), kapatma düğmesi.
 * - `role="status"` (+ `aria-atomic`): içerik bütün olarak, kibar biçimde duyurulur.
 * - Kapatma düğmesi ve eylem bağlantısı `dismiss(id)` yayar; zamanlayıcıyı `useToast` yönetir.
 */
import { computed } from 'vue'
import type { Toast, ToastType } from '~/types'
import type { IconName } from '~/utils/icons'

const props = defineProps<{
  toast: Toast
}>()

const emit = defineEmits<{ dismiss: [id: number] }>()

const ICONS: Record<ToastType, IconName> = {
  success: 'check-circle',
  error: 'x-circle',
  warning: 'alert-triangle',
  info: 'info',
}

const icon = computed(() => ICONS[props.toast.type])

function dismiss(): void {
  emit('dismiss', props.toast.id)
}
</script>

<template>
  <div class="toast-item" :class="`toast-item--${toast.type}`" role="status" aria-atomic="true">
    <BaseIcon :name="icon" :size="22" class="toast-item__icon" />
    <div class="toast-item__body">
      <p v-if="toast.title" class="toast-item__title">{{ toast.title }}</p>
      <p class="toast-item__message" :class="{ 'toast-item__message--secondary': toast.title }">{{ toast.message }}</p>
      <NuxtLink v-if="toast.action" :to="toast.action.to" class="toast-item__action" @click="dismiss">
        {{ toast.action.label }}
        <BaseIcon name="chevron-right" :size="16" :stroke-width="2" />
      </NuxtLink>
    </div>
    <BaseIconButton icon="close" label="Bildirimi kapat" size="sm" class="toast-item__close" @click="dismiss" />
  </div>
</template>

<style scoped>
.toast-item {
  --toast-accent: var(--color-info);

  display: flex;
  align-items: flex-start;
  gap: var(--space-3);
  width: 100%;
  padding: var(--space-3) var(--space-2) var(--space-3) var(--space-4);
  border: 1px solid var(--color-border);
  border-left: 4px solid var(--toast-accent);
  border-radius: var(--radius-sm);
  background: var(--color-surface);
  color: var(--color-text);
  box-shadow: var(--shadow-md);
  font-size: var(--fs-sm);
  line-height: var(--lh-normal);
  pointer-events: auto;
}

.toast-item--success {
  --toast-accent: var(--color-success-text);
}

.toast-item--error {
  --toast-accent: var(--color-danger);
}

.toast-item--warning {
  --toast-accent: var(--color-primary-strong);
}

.toast-item__icon {
  flex-shrink: 0;
  margin-top: 0.0625rem;
  color: var(--toast-accent);
}

.toast-item__body {
  display: flex;
  flex: 1 1 auto;
  flex-direction: column;
  align-items: flex-start;
  gap: 0.125rem;
  min-width: 0;
  overflow-wrap: anywhere;
}

.toast-item__title {
  font-weight: var(--fw-bold);
}

.toast-item__message--secondary {
  color: var(--color-text-secondary);
}

.toast-item__action {
  display: inline-flex;
  align-items: center;
  gap: 0.125rem;
  min-height: 2rem;
  color: var(--color-brand);
  font-weight: var(--fw-semibold);
  text-decoration: none;
}

.toast-item__action:hover {
  text-decoration: underline;
  text-underline-offset: 0.2em;
}

.toast-item .toast-item__close {
  flex-shrink: 0;
  margin-top: calc(-1 * var(--space-1));
  color: var(--color-text-secondary);
}

@media (min-width: 720px) {
  .toast-item {
    max-width: 25rem;
    padding: var(--space-4) var(--space-2) var(--space-4) var(--space-4);
  }
}

@media (min-width: 1200px) {
  .toast-item {
    font-size: var(--fs-md);
  }
}
</style>
