<script setup lang="ts">
/**
 * ErrorState — veri yüklenemediğinde gösterilen hata durumu (+ "Tekrar dene").
 *
 * - Ortalanmış kırmızı ikon dairesi + başlık + mesaj; metin bloğu `role="alert"` ile duyurulur.
 * - "Tekrar dene" düğmesi `retry` yayar; üst bileşen `@retry` dinlemiyorsa düğme çizilmez
 *   (işe yaramayan düğme gösterilmesin diye). `loading`: deneme sürüyor → düğme meşgul görünür ve tıklanamaz.
 * - Deneme başarılı olunca kutu, odaktaki düğmesiyle birlikte ekrandan kalkar. Odak boşa düşmesin diye kutuyu saran en
 *   yakın `tabindex="-1"` bölüme geçer (liste bölümü, pencere ya da şablonun `<main>`'i).
 */
import { getCurrentInstance, onBeforeUnmount, onUnmounted, useTemplateRef } from 'vue'

withDefaults(
  defineProps<{
    title?: string
    message?: string
    /** Yeniden deneme sürüyor */
    loading?: boolean
  }>(),
  {
    title: 'Bir sorun oluştu',
    message: 'İçerik yüklenirken bir hata oluştu. Lütfen bağlantınızı kontrol edip tekrar deneyin.',
  },
)

const emit = defineEmits<{ retry: [] }>()

/** Bildirilen emit'ler attrs'a düşmez; dinleyici varlığı vnode props'undan okunur */
const hasRetryListener = Boolean(getCurrentInstance()?.vnode.props?.onRetry)

const rootEl = useTemplateRef<HTMLElement>('root')
/** Odak kutudayken onu saran bölümler, içten dışa: kutuyla birlikte kalkan varsa bir sonrakine geçilir */
const focusTargets: HTMLElement[] = []

onBeforeUnmount(() => {
  if (!rootEl.value?.contains(document.activeElement)) return
  for (let parent = rootEl.value.parentElement; parent; parent = parent.parentElement) {
    if (parent.getAttribute('tabindex') === '-1') focusTargets.push(parent)
  }
})

onUnmounted(() => focusTargets.find((element) => element.isConnected)?.focus({ preventScroll: true }))
</script>

<template>
  <section ref="root" class="error-state">
    <span class="error-state__icon" aria-hidden="true">
      <BaseIcon name="alert-triangle" :size="34" :stroke-width="1.75" />
    </span>
    <div class="error-state__text" role="alert">
      <BaseHeading :level="2" size="lg" class="error-state__title">{{ title }}</BaseHeading>
      <p v-if="message" class="error-state__message">{{ message }}</p>
    </div>
    <BaseButton
      v-if="hasRetryListener"
      variant="outline"
      icon-left="refresh"
      :loading="loading"
      class="error-state__retry"
      @click="emit('retry')"
    >
      Tekrar dene
    </BaseButton>
  </section>
</template>

<style scoped>
.error-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--space-3);
  max-width: 32rem;
  margin-inline: auto;
  padding: var(--space-10) var(--space-4);
  text-align: center;
}

.error-state__icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 4.5rem;
  height: 4.5rem;
  margin-bottom: var(--space-2);
  border-radius: 50%;
  background: var(--color-danger-soft);
  color: var(--color-danger);
}

.error-state__text {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
}

.error-state__message {
  color: var(--color-text-secondary);
  font-size: var(--fs-md);
  line-height: var(--lh-normal);
}

.error-state .error-state__retry {
  width: 100%;
  margin-top: var(--space-3);
}

@media (min-width: 720px) {
  .error-state {
    padding: var(--space-12) var(--space-6);
  }

  .error-state__icon {
    width: 5rem;
    height: 5rem;
  }

  .error-state .error-state__retry {
    width: auto;
    min-width: 12rem;
  }
}

@media (min-width: 1200px) {
  .error-state {
    padding-block: var(--space-16);
  }
}
</style>
