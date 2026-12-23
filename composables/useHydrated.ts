import { getCurrentInstance, onMounted, readonly, ref, type Ref } from 'vue'
import { tryUseNuxtApp } from '#app'

/**
 * Bileşen istemcide hidrasyonunu tamamladı mı?
 *
 * - Sunucuda ve hidrasyon sırasında `false` döner (SSR çıktısıyla birebir aynı ilk çizim → hidrasyon uyumsuzluğu yok).
 * - İlk `onMounted` ile `true` olur.
 * - Uygulama hidrasyonu zaten bittikten sonra oluşturulan bileşenlerde (ör. sonradan açılan modal) baştan `true`'dur.
 *
 * Kullanım: yalnızca tarayıcıda anlamlı içerik (localStorage'a bağlı rozet, ekran genişliğine göre düzen)
 * `v-if="hydrated"` ile korunur.
 */
export function useHydrated(): Readonly<Ref<boolean>> {
  if (!import.meta.client) return readonly(ref(false))

  const nuxtApp = tryUseNuxtApp()
  const hydrated = ref(!nuxtApp?.isHydrating)

  if (!hydrated.value) {
    if (getCurrentInstance()) {
      onMounted(() => {
        hydrated.value = true
      })
    } else {
      // Bileşen dışı kullanım (ör. eklenti): uygulama hidrasyonu bitince işaretle
      nuxtApp?.hooks.hookOnce('app:suspense:resolve', () => {
        hydrated.value = true
      })
    }
  }

  return readonly(hydrated)
}
