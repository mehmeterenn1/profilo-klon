/**
 * Sayfa geçişi güvenlik ağı (yalnız istemci) — docs/ARCHITECTURE.md §12 ve §17.5 madde 8.
 *
 * 1) Asılı geçiş sözü. `app.pageTransition` açıkken Nuxt 3.21'deki <NuxtPage>, Suspense beklemeye girince
 *    `nuxtApp['~transitionPromise']` sözünü oluşturur ve onu yalnız AYNI NuxtPage'deki eski sayfanın çıkış animasyonu
 *    bitince (onAfterLeave) çözer. Unhead eski sayfanın head kayıtlarını (title, meta, JSON-LD) silmeyi,
 *    `app/router.options.ts` de yeni sayfada başa kaydırmayı bu söze bağlar — animasyon sırasında eski sayfa doğru
 *    başlıkla ve yerinde kalsın diye. NuxtPage TAZE bağlandığında ise çıkan eski sayfa yoktur, söz asılı kalır:
 *     - layout değişen gezinme (default ↔ info / account / checkout / auth): yeni layout yeni bir NuxtPage getirir,
 *     - error.vue'dan dönüş: uygulama kökü yeniden bağlanır,
 *     - CSR sayfanın (sepet, hesap, giriş …) ilk açılışı: sayfa hidrasyonsuz, sıfırdan bağlanır.
 *    Yeni sayfa hazır olduğunda (`page:loading:end`) ya da hata sayfası açılırken (`app:error`) sürmekte olan bir çıkış
 *    animasyonu yoksa söz burada çözülür; animasyon sürüyorsa Nuxt'ın kendi onAfterLeave'i çözer, takılırsa güvenlik
 *    süresinin sonunda çözülür.
 *
 * 2) Kaçırılan head güncellemesi. Söz çözülünce ertelenen silmeler, Nuxt'ın `page:finish`'te başlattığı DOM çizimi
 *    sürerken gelir. Unhead (2.1) çizim bitince `dirty` bayrağını sıfırladığı için çizim sırasında gelen güncelleme DOM'a
 *    hiç yansımıyordu (ör. SSS'nin FAQPage JSON-LD'si ana sayfada kalıyordu). Çizim sürerken bir güncelleme gelirse,
 *    çizim bitince head bir kez daha geçersiz kılınır ve yeniden çizilir.
 *
 * Nuxt'ın iç alanlarına (`~transitionPromise`, `~transitionFinish`) yalnız Reflect ile, tip dönüştürmeden erişilir.
 */
const PROMISE_KEY = '~transitionPromise'
const FINISH_KEY = '~transitionFinish'
/** Sayfa ve layout geçişlerinin çıkış sınıfları (nuxt.config.ts → app.pageTransition.name = 'page') */
const LEAVING_SELECTOR = '.page-leave-active, .layout-leave-active'
/** Gerçek bir çıkış animasyonu en çok 180 ms sürer; bu süre yalnız takılan bir animasyona karşı güvencedir */
const SAFETY_TIMEOUT_MS = 1000

export default defineNuxtPlugin({
  name: 'page-transition-guard',
  setup(nuxtApp) {
    // 1) Asılı geçiş sözü
    /** Söz hâlâ aynıysa Nuxt'ın onAfterLeave'iyle aynı işi yapar: çözer ve iç alanları siler. */
    const settle = (promise: Promise<unknown>): void => {
      if (Reflect.get(nuxtApp, PROMISE_KEY) !== promise) return
      const finish: unknown = Reflect.get(nuxtApp, FINISH_KEY)
      Reflect.deleteProperty(nuxtApp, FINISH_KEY)
      Reflect.deleteProperty(nuxtApp, PROMISE_KEY)
      if (typeof finish === 'function') finish()
    }

    const settleIfStale = (): void => {
      const pending: unknown = Reflect.get(nuxtApp, PROMISE_KEY)
      if (!(pending instanceof Promise)) return
      if (!document.querySelector(LEAVING_SELECTOR)) {
        settle(pending)
        return
      }
      const timer = window.setTimeout(() => settle(pending), SAFETY_TIMEOUT_MS)
      void pending.then(() => window.clearTimeout(timer))
    }

    // Kayıt sırası önemlidir: bu kanca router.options'ın gezinme sırasında eklediği kaydırma kancasından ÖNCE çalışır,
    // böylece kaydırma asılı söz yerine hemen yapılır.
    nuxtApp.hook('page:loading:end', settleIfStale)
    nuxtApp.hook('app:error', settleIfStale)

    // 2) Çizim sürerken gelen head güncellemeleri
    const head = injectHead()
    let rerenderQueued = false
    const rerender = (): void => {
      rerenderQueued = false
      head.invalidate()
    }
    head.hooks.hook('entries:updated', () => {
      // `_domUpdatePromise` unhead'in temizliğinden (dirty = false) SONRA çözülür; yeniden çizim bu yüzden güvenlidir.
      const inFlight = head._domUpdatePromise
      if (!inFlight || rerenderQueued) return
      rerenderQueued = true
      void inFlight.then(rerender, rerender)
    })
  },
})
