import { computed, onBeforeUnmount, toRaw, toValue, watch, type ComputedRef, type MaybeRefOrGetter, type Ref } from 'vue'
import type { BreadcrumbItem } from '~/types'

/**
 * Footer breadcrumb'ı — Profilo listeleme sayfalarında sayfa yolu üstte değil footer'ın içinde çizilir
 * (ölçüm: 375 ve 1440 px'te `<footer>` içinde; mobilde yalnız bir üst seviyeye dönüş bağlantısı, masaüstünde tam yol).
 *
 * - Sayfa: `useFooterBreadcrumb(() => category.value?.breadcrumb)`; AppFooter: `useFooterBreadcrumbItems()`.
 * - Durum istek başına `useState`'tedir. AppFooter yolu yalnız istemcide çizer (`<ClientOnly>`): sunucuda layout'taki
 *   footer, sayfanın async setup'ı (veri çekme) bitmeden çizilir; yol o an henüz yazılmamış olabilir.
 * - Yazan sayfa ayrılırken (unmount) yalnız kendi yazdığı yolu temizler; yeni sayfa önce yazdıysa ona dokunmaz.
 * - JSON-LD (BreadcrumbList) sayfada kalır; bu yalnız görünür gezinme içindir.
 */
const STATE_KEY = 'footer-breadcrumb'

function useFooterBreadcrumbState(): Ref<BreadcrumbItem[]> {
  return useState<BreadcrumbItem[]>(STATE_KEY, () => [])
}

/** Sayfa tarafı: verilen yol (boş/yoksa hiçbir şey) footer'da gösterilir. */
export function useFooterBreadcrumb(items: MaybeRefOrGetter<BreadcrumbItem[] | null | undefined>): void {
  const state = useFooterBreadcrumbState()
  let written: BreadcrumbItem[] | null = null

  watch(
    () => toValue(items) ?? [],
    (value) => {
      written = value
      state.value = value
    },
    { immediate: true },
  )

  onBeforeUnmount(() => {
    if (written !== null && toRaw(state.value) === toRaw(written)) state.value = []
  })
}

/** AppFooter tarafı: o an gösterilecek yol (salt okunur). */
export function useFooterBreadcrumbItems(): ComputedRef<BreadcrumbItem[]> {
  const state = useFooterBreadcrumbState()
  return computed(() => state.value)
}
