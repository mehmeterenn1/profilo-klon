/**
 * Yönlendirici kaydırma davranışı.
 *
 * Nuxt'ın varsayılanının (nuxt/dist/pages/runtime/router.options) aynısıdır; tek fark, SAYFA DEĞİŞİMİNDE başa dönüşün ve
 * geri/ileri ile konum geri yüklemesinin `behavior: 'instant'` ile yapılmasıdır. `assets/css/main.css` içindeki
 * `html { scroll-behavior: smooth }` yalnız sayfa içi çapa geçişlerini yumuşatsın diye; aksi hâlde yeni sayfa açılırken
 * tarayıcı eski kaydırma konumundan başa doğru animasyonla kayıyordu.
 *
 * - Aynı sayfada yalnız sorgu değişirse (filtre, sıralama, sayfalama) kaydırma yapılmaz — listeleme sayfaları kendi odak
 *   ve kaydırma yönetimini yapar.
 * - Aynı sayfadaki çapa geçişleri (#bolum) CSS'teki yumuşak kaydırmayı kullanır; `scroll-padding-top` + `scroll-margin-top`
 *   kadar boşluk bırakılır (yapışkan header altında kalmasın).
 */
import type { RouterConfig } from '@nuxt/schema'
import { START_LOCATION, type RouteLocationNormalized, type RouterScrollBehavior } from 'vue-router'

type ScrollResult = Awaited<ReturnType<RouterScrollBehavior>>
type SavedPosition = Parameters<RouterScrollBehavior>[2]

/** Çapa hedefinin üstünde bırakılacak boşluk (Nuxt varsayılanıyla aynı hesap). */
function hashOffset(selector: string): number {
  try {
    const element = document.querySelector(selector)
    if (element) {
      const marginTop = Number.parseFloat(getComputedStyle(element).scrollMarginTop) || 0
      const paddingTop = Number.parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0
      return marginTop + paddingTop
    }
  } catch {
    // Geçersiz CSS seçicisi (ör. rakamla başlayan kimlik) — boşluksuz kaydır.
  }
  return 0
}

/** Yeni sayfaya geçildiğinde hedef konum: kayıtlı konum → çapa → sayfa başı (hepsi animasyonsuz). */
function pagePosition(to: RouteLocationNormalized, savedPosition: SavedPosition): ScrollResult {
  if (savedPosition) return { ...savedPosition, behavior: 'instant' }
  if (to.hash) return { el: to.hash, top: hashOffset(to.hash), behavior: 'instant' }
  return { left: 0, top: 0, behavior: 'instant' }
}

/** Sayfa geçiş animasyonu sürüyorsa bitmesini bekleyen söz (Nuxt iç alanı; tip tanımında yok). */
function pendingTransition(nuxtApp: object): Promise<unknown> | null {
  const value: unknown = Reflect.get(nuxtApp, '~transitionPromise')
  return value instanceof Promise ? value : null
}

export default {
  scrollBehavior(to, from, savedPosition) {
    const nuxtApp = useNuxtApp()
    const router = useRouter()

    if (to.path.replace(/\/$/, '') === from.path.replace(/\/$/, '')) {
      if (from.hash && !to.hash) return { left: 0, top: 0 }
      if (to.hash) return { el: to.hash, top: hashOffset(to.hash) }
      return false
    }

    const allowScrollToTop = typeof to.meta.scrollToTop === 'function' ? to.meta.scrollToTop(to, from) : to.meta.scrollToTop
    if (allowScrollToTop === false) return false

    if (from === START_LOCATION) return pagePosition(to, savedPosition)

    return new Promise<ScrollResult>((resolve) => {
      const scroll = (): void => {
        requestAnimationFrame(() => {
          // Bu arada başka bir gezinme başladıysa eski hedefe kaydırma.
          if (router.currentRoute.value.fullPath !== to.fullPath) {
            resolve(false)
            return
          }
          resolve(pagePosition(to, savedPosition))
        })
      }
      nuxtApp.hooks.hookOnce('page:loading:end', () => {
        const transition = pendingTransition(nuxtApp)
        if (transition) void transition.then(scroll)
        else scroll()
      })
    })
  },
} satisfies RouterConfig
