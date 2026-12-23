import { computed, onScopeDispose, ref, type ComputedRef } from 'vue'
import type { Breakpoint } from '~/types'
import { useHydrated } from './useHydrated'

/**
 * Ekran kırılımı (mobil-öncelikli): mobil < 720px ≤ tablet < 1200px ≤ masaüstü.
 *
 * - SSR ve hidrasyon sırasında masaüstü varsayılır (sunucu çıktısıyla aynı ilk çizim);
 *   bileşen hidrasyonu bitince gerçek değer devreye girer.
 * - Tüm bileşenler tek bir matchMedia dinleyici çiftini paylaşır (abone sayacı); son abone ayrılınca kaldırılır.
 * - Mümkünse görünürlüğü CSS medya sorgularıyla çözün; bu composable yalnızca davranış farkı
 *   gerektiğinde (ör. mobilde drawer, masaüstünde popover) kullanılmalıdır.
 */

const TABLET_QUERY = '(min-width: 720px)'
const DESKTOP_QUERY = '(min-width: 1200px)'

// Modül düzeyi paylaşılan durum — yalnızca istemcide güncellenir (sunucuda sabit "masaüstü" kalır).
const tabletUp = ref(true)
const desktopUp = ref(true)
let subscribers = 0
let detach: (() => void) | null = null

function subscribe(): void {
  subscribers += 1
  if (subscribers > 1) return

  const tabletList = window.matchMedia(TABLET_QUERY)
  const desktopList = window.matchMedia(DESKTOP_QUERY)
  const sync = (): void => {
    tabletUp.value = tabletList.matches
    desktopUp.value = desktopList.matches
  }

  sync()
  tabletList.addEventListener('change', sync)
  desktopList.addEventListener('change', sync)
  detach = () => {
    tabletList.removeEventListener('change', sync)
    desktopList.removeEventListener('change', sync)
  }
}

function unsubscribe(): void {
  if (subscribers === 0) return
  subscribers -= 1
  if (subscribers === 0) {
    detach?.()
    detach = null
  }
}

export interface UseBreakpointReturn {
  isMobile: ComputedRef<boolean>
  isTablet: ComputedRef<boolean>
  isDesktop: ComputedRef<boolean>
  /** Etkin kırılımın adı ('mobile' | 'tablet' | 'desktop') */
  breakpoint: ComputedRef<Breakpoint>
}

export function useBreakpoint(): UseBreakpointReturn {
  const hydrated = useHydrated()

  if (import.meta.client) {
    subscribe()
    onScopeDispose(unsubscribe)
  }

  const isMobile = computed(() => hydrated.value && !tabletUp.value)
  const isTablet = computed(() => hydrated.value && tabletUp.value && !desktopUp.value)
  const isDesktop = computed(() => !hydrated.value || desktopUp.value)
  const breakpoint = computed<Breakpoint>(() => {
    if (isMobile.value) return 'mobile'
    if (isTablet.value) return 'tablet'
    return 'desktop'
  })

  return { isMobile, isTablet, isDesktop, breakpoint }
}
