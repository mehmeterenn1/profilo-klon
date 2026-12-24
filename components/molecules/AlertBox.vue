<script setup lang="ts">
/**
 * AlertBox — sayfa içi bilgilendirme kutusu (bilgi / başarı / uyarı / hata).
 *
 * - Sol kenarda renkli şerit + ikon + (isteğe bağlı) kalın başlık + slot içeriği.
 * - `icon` verilirse türün varsayılan ikonu yerine o çizilir (ör. uyarıda üçgen yerine 'alert-circle').
 *   Görünüm ayarı CSS değişkenleriyle: --alert-accent (şerit), --alert-bg (zemin), --alert-icon-color (varsayılan:
 *   şerit rengi), --alert-icon-size (varsayılan: 1.25rem), --alert-title-weight (varsayılan: kalın),
 *   --alert-title-color (varsayılan: metin rengi).
 * - `error` → `role="alert"` (hemen okunur), diğerleri → `role="status"` (kibar duyuru).
 * - `live: false` → sayfayla birlikte gelen sabit not: `role="note"` (canlı bölge değildir, değişiklik duyurulmaz).
 * - `dismissible` → "Kapat" düğmesi: `dismiss` yayar ve kutuyu kendisi de gizler
 *   (üst bileşen ayrıca `v-if` ile yönetebilir; yeniden oluşturulan kutu tekrar görünür).
 */
import { computed, ref } from 'vue'
import type { IconName } from '~/utils/icons'

type AlertVariant = 'info' | 'success' | 'warning' | 'error'

const props = withDefaults(
  defineProps<{
    variant: AlertVariant
    title?: string
    dismissible?: boolean
    icon?: IconName
    live?: boolean
  }>(),
  { title: undefined, dismissible: false, icon: undefined, live: true },
)

const emit = defineEmits<{ dismiss: [] }>()

const ICONS: Record<AlertVariant, IconName> = {
  info: 'info',
  success: 'check-circle',
  warning: 'alert-triangle',
  error: 'alert-circle',
}

const visible = ref(true)
const iconName = computed<IconName>(() => props.icon ?? ICONS[props.variant])
const role = computed(() => {
  if (!props.live) return 'note'
  return props.variant === 'error' ? 'alert' : 'status'
})

function dismiss(): void {
  visible.value = false
  emit('dismiss')
}
</script>

<template>
  <Transition name="fade">
    <div v-if="visible" class="alert-box" :class="`alert-box--${variant}`" :role="role">
      <!-- BaseIcon boyutu satır içi stil olduğundan değişkenle verilir (sayfalar --alert-icon-size ile büyütebilir) -->
      <BaseIcon :name="iconName" size="var(--alert-icon-size, 1.25rem)" class="alert-box__icon" />
      <div class="alert-box__body">
        <p v-if="title" class="alert-box__title">{{ title }}</p>
        <div class="alert-box__content">
          <slot />
        </div>
      </div>
      <BaseIconButton
        v-if="dismissible"
        icon="close"
        label="Uyarıyı kapat"
        size="sm"
        class="alert-box__close"
        @click="dismiss"
      />
    </div>
  </Transition>
</template>

<style scoped>
.alert-box {
  --alert-accent: var(--color-info);
  --alert-bg: var(--color-surface-alt);

  display: flex;
  align-items: flex-start;
  gap: var(--space-3);
  padding: var(--space-3) var(--space-3) var(--space-3) var(--space-4);
  border-left: 4px solid var(--alert-accent);
  border-radius: var(--radius-sm);
  background: var(--alert-bg);
  color: var(--color-text);
  font-size: var(--fs-sm);
  line-height: var(--lh-normal);
}

.alert-box--success {
  --alert-accent: var(--color-success-text);
  --alert-bg: color-mix(in srgb, var(--color-success) 14%, var(--color-surface));
}

.alert-box--warning {
  --alert-accent: var(--color-primary-strong);
  --alert-bg: var(--color-primary-soft);
}

.alert-box--error {
  --alert-accent: var(--color-danger);
  --alert-bg: var(--color-danger-soft);
}

.alert-box__icon {
  flex-shrink: 0;
  margin-top: 0.125rem;
  color: var(--alert-icon-color, var(--alert-accent));
}

.alert-box__body {
  display: flex;
  flex: 1 1 auto;
  flex-direction: column;
  gap: var(--space-1);
  min-width: 0;
  overflow-wrap: anywhere;
}

.alert-box__title {
  color: var(--alert-title-color, inherit);
  font-weight: var(--alert-title-weight, var(--fw-bold));
}

.alert-box__content :deep(a) {
  color: var(--color-brand);
  font-weight: var(--fw-semibold);
  text-decoration: underline;
}

.alert-box .alert-box__close {
  flex-shrink: 0;
  margin: calc(-1 * var(--space-2)) calc(-1 * var(--space-1)) calc(-1 * var(--space-2)) 0;
  color: var(--color-text-secondary);
}

@media (min-width: 720px) {
  .alert-box {
    padding: var(--space-4) var(--space-4) var(--space-4) var(--space-5);
    font-size: var(--fs-md);
  }

  .alert-box__icon {
    margin-top: 0.1875rem;
  }
}

@media (min-width: 1200px) {
  .alert-box {
    gap: var(--space-4);
  }
}
</style>
