/**
 * Yönlendirici kaydırma davranışı.
 *
 * Nuxt'ın varsayılanından (nuxt/dist/pages/runtime/router.options) üç noktada ayrılır:
 * 1. SAYFA DEĞİŞİMİNDE başa dönüş ve geri/ileri ile konum geri yüklemesi `behavior: 'instant'` ile yapılır.
 *    `assets/css/main.css` içindeki yumuşak kaydırma (`html.smooth-scroll`) yalnız sayfa içi çapa geçişleri içindir;
 *    aksi hâlde yeni sayfa açılırken tarayıcı eski kaydırma konumundan başa doğru animasyonla kayıyordu.
 * 2. Aynı sayfadaki çapalar arasında geri/ileri okurun kaldığı yere döner (varsayılan: sayfa başı ya da bölümün başı).
 *    Rehberin yapışkan bölüm çubuğundan çapaya sayfanın her yerinden gidilebilir. Çapa bağlantısına tıklamak geri/ileri
 *    değildir: bölüm daha önce açılmış olsa da başına gidilir (`historyTraversal`).
 * 3. Yenilemede (F5) okunan yerde kalınır (varsayılan: sayfa başı ya da çapanın bölümü): konumu tarayıcı geri getirir,
 *    açılışta kaydırılmaz (`restoring`).
 *
 * - Aynı sayfada sorgu değişirse (filtre, sıralama, sayfalama) kaydırma yapılmaz — listeleme sayfaları kendi odak ve
 *   kaydırma yönetimini yapar. Adreste çapa varken de öyle: listeleme sorguyu `replace` ile yazar, çapa adresten düşer.
 *   Çapalı adresten aynı sayfanın çapasız bağlantısına tıklanınca (push) sayfa başına gidilir.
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
import { prefersReducedMotion } from '~/utils/dom'
import { holdDocumentScrollAnchoring } from '~/utils/scroll-anchoring'

type ScrollResult = Awaited<ReturnType<RouterScrollBehavior>>
type SavedPosition = Parameters<RouterScrollBehavior>[2]

/**
 * Son `popstate` geri/ileri miydi? Sayfa içi yerel bağlantı (`<a href="#bolum">`) da popstate üretir ama durumu boştur;
 * vue-router onu geri/ileri gibi işler ve o çapadan son ayrılınan konumu `savedPosition` diye verir. Dinleyici yakalama
 * evresindedir: vue-router'ınkinden önce çalışır.
 */
let historyTraversal = false

/**
 * Sayfa yenilendi ya da başka bir siteden geri dönüldü: okunan yeri tarayıcı geri getirir, okur bir yere tıklayana kadar
 * yönlendirici aynı sayfada kaydırmaz (statik sayfada Nuxt çapayı adrese açılıştan sonra ikinci bir gezinmeyle yazar).
 * vue-router'ın kapanırken yazdığı konuma güvenilmez: yenilemede kaybolur, geriye sekme son gizlendiğindeki konum kalır.
 */
let restoring = false

if (import.meta.client) {
  const [entry] = performance.getEntriesByType('navigation')
  restoring = entry instanceof PerformanceNavigationTiming && (entry.type === 'reload' || entry.type === 'back_forward')
  const endRestoring = (): void => {
    restoring = false
  }
  window.addEventListener('click', endRestoring, { capture: true, once: true })
  window.addEventListener(
    'popstate',
    (event) => {
      endRestoring()
      historyTraversal = event.state !== null
    },
    { capture: true },
  )
  // Site içi gezinmeden sonra konumu yönlendirici yönetir ('manual'); sayfa kapanırken iş tarayıcıya bırakılır
  window.addEventListener('pagehide', () => {
    window.history.scrollRestoration = 'auto'
  })
}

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

    const samePath = to.path.replace(/\/$/, '') === from.path.replace(/\/$/, '')
    if (restoring && (samePath || from === START_LOCATION)) return false

    if (samePath) {
      if (!from.hash && !to.hash) return false
      // Azaltılmış harekette (main.css: scroll-behavior auto) kaydırma anlıktır → yeni sayfadaki gibi sabitleme kapatılır
      if (prefersReducedMotion()) holdDocumentScrollAnchoring()
      if (savedPosition && historyTraversal) return savedPosition
      if (to.hash) return { el: to.hash, top: hashOffset(to.hash) }
      const listingUpdate = window.history.state?.replaced === true && JSON.stringify(to.query) !== JSON.stringify(from.query)
      return listingUpdate ? false : { left: 0, top: 0 }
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
