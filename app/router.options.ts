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
 * - Aynı sayfadaki çapa geçişleri (#bolum) CSS'teki yumuşak kaydırmayı kullanır; hedefin üstünde html `scroll-padding-top`
 *   + hedefin `scroll-margin-top` değeri kadar boşluk bırakılır (yapışkan header altında kalmasın).
 * - `scroll-padding-top` header'ın o anki yüksekliğini izler (main.css): tam boy AppHeader varken tam yükseklik + 1rem,
 *   kompaktken ve AppHeader'sız düzenlerde kompakt yükseklik + 1rem. `hashOffset` değeri kaydırma anındaki hesaplanmış
 *   stilden okur. Header kaydırma sırasında küçülürse içerik de o kadar yukarı kayar ve hedef kompakt header'ın altına
 *   oturur; pay ve hedefin belge konumu birlikte değiştiğinden hedef konum küçülmeden önce ya da sonra hesaplansa aynıdır.
 * - Anlık atlamalarda (yeni sayfa, geri/ileri, azaltılmış harekette sayfa içi çapa) tarayıcının kaydırma sabitlemesi birkaç
 *   kare kapatılır (`holdDocumentScrollAnchoring`, `<html>` + `<body>`): atlamadan sonra header küçülünce içerik de yumuşak kaydırmadaki gibi yukarı
 *   kayar. Çapa hedefi kompakt header'ın altına oturur, geri dönülen sayfa kaydedildiği görünümle açılır.
 */
import type { RouterConfig } from '@nuxt/schema'
import { START_LOCATION, type RouteLocationNormalized, type RouterScrollBehavior } from 'vue-router'
import { holdDocumentScrollAnchoring } from '~/utils/scroll-anchoring'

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
  holdDocumentScrollAnchoring()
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
      if (to.hash) {
        // Azaltılmış harekette (main.css: scroll-behavior auto) kaydırma anlıktır → yeni sayfadaki gibi sabitleme kapatılır
        if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) holdDocumentScrollAnchoring()
        return { el: to.hash, top: hashOffset(to.hash) }
      }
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
