<script setup lang="ts">
/**
 * PageLoading — site içi gezinmenin "yükleniyor" ekranı: yeni sayfanın verisi 400 ms'den uzun sürerse eski sayfa
 * soluklaşır ve ekranın ortasında spinner belirir. Uygulama genelindedir (app.vue, error.vue) → veri çeken her sayfayı
 * kapsar.
 *
 * - Nuxt yeni sayfayı `await useAsyncData` bitince çizer; o ana kadar eski sayfa ekranda kalır. Üstteki 3px çubuk
 *   (NuxtLoadingIndicator) yavaş bağlantıda tek başına kolay gözden kaçıyordu.
 * - Sayfalar bu beklemeyi bilerek korur: sayfa tam yüksekliğiyle açılır, geri dönüşte okunan yere kaydırılabilir.
 *   Ürün listelerinin kendi iskeletleri ayrıdır (useProducts `lazy`).
 * - Katman tıklamayı engellemez: ziyaretçi beklerken başka bir bağlantıya gidebilir.
 */
import { onBeforeUnmount, onMounted, ref } from 'vue'

/** Hızlı geçişlerde spinner yanıp sönmesin */
const SHOW_DELAY_MS = 400

const nuxtApp = useNuxtApp()
const visible = ref(false)
let timer: ReturnType<typeof setTimeout> | undefined
let detach: Array<() => void> = []

function start(): void {
  clearTimeout(timer)
  timer = setTimeout(() => {
    visible.value = true
  }, SHOW_DELAY_MS)
}

function stop(): void {
  clearTimeout(timer)
  visible.value = false
}

onMounted(() => {
  detach = [nuxtApp.hook('page:loading:start', start), nuxtApp.hook('page:loading:end', stop)]
})

onBeforeUnmount(() => {
  for (const off of detach) off()
  stop()
})
</script>

<template>
  <Transition name="page-loading">
    <div v-if="visible" class="page-loading">
      <BaseSpinner size="lg" label="Sayfa yükleniyor" />
    </div>
  </Transition>
</template>

<style scoped>
/* Header'ın altında kalır: menü ve arama beklerken de kullanılabilir */
.page-loading {
  position: fixed;
  inset: 0;
  z-index: calc(var(--z-header) - 1);
  display: flex;
  align-items: center;
  justify-content: center;
  background: color-mix(in srgb, var(--color-surface) 65%, transparent);
  pointer-events: none;
}

.page-loading-enter-active,
.page-loading-leave-active {
  transition: opacity var(--transition-fast);
}

.page-loading-enter-from,
.page-loading-leave-to {
  opacity: 0;
}
</style>
