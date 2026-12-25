// https://nuxt.com/docs/api/configuration/nuxt-config
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import type { NitroConfig, NitroRouteConfig } from 'nitropack/types'

// Profilo klonu — Nuxt 3 yapılandırması.
// Render modu dağılımı (SSR / SSG / CSR) aşağıdaki routeRules içinde sayfa bazında tanımlanır.
// Gerekçeler README.md > "Render Stratejisi" bölümündedir.

/** SSG (prerender) — içeriği nadiren değişen bilgilendirme sayfaları */
const STATIC_PAGES = [
  '/about',
  '/faq',
  '/contact',
  '/privacy',
  '/returns',
  '/terms',
  '/shipping',
  '/payment-options',
  '/warranty',
  '/customer-service',
  '/services',
  '/repair',
  '/member-benefits',
  '/after-sales-terms',
  '/customer-satisfaction',
  '/product-security',
  '/buying-guides',
  '/manuals',
  '/product-label',
  '/btu-calculator',
  '/applications/service-center',
  '/applications/dealer',
] as const

/**
 * Satın alma rehberi (/buying-guides/:slug) ve içerik sayfaları (/spotlight/:slug) da SSG'dir. Dinamik rotanın hangi
 * adreslerle üretileceği `nuxt build` sırasında bilinmediği için adresler veri dosyasındaki (server-api/data) `slug`
 * alanlarından okunup prerender listesine eklenir. `nuxt generate` bu sayfaları ayrıca bağlantılardan da bulur.
 */
function slugRoutes(dataFile: string, prefix: string): string[] {
  const file = new URL(`./server-api/data/${dataFile}`, import.meta.url)
  if (!existsSync(file)) return []
  const parsed: unknown = JSON.parse(readFileSync(file, 'utf8'))
  if (!Array.isArray(parsed)) return []
  return parsed.flatMap((item: unknown) => {
    const slug: unknown = typeof item === 'object' && item !== null ? Reflect.get(item, 'slug') : undefined
    return typeof slug === 'string' && slug ? [`${prefix}/${slug}`] : []
  })
}

/**
 * CSR + arama motoru dışı: kullanıcıya özel sayfalar. Sunucu SPA kabuğu gönderdiği için `noindex`, istemcide useSeo'ya
 * ek olarak yanıt başlığıyla da (X-Robots-Tag) bildirilir; robots.txt de bu yolları taramaz.
 */
function privateCsr(): NitroRouteConfig {
  return { ssr: false, headers: { 'X-Robots-Tag': 'noindex, nofollow' } }
}

export default defineNuxtConfig({
  compatibilityDate: '2025-07-15',

  devtools: { enabled: false },

  modules: ['@pinia/nuxt'],

  // Dosya tabanlı yönlendirme (pages/) açıkça etkin.
  pages: true,

  css: [
    '@fontsource/source-sans-3/400.css',
    '@fontsource/source-sans-3/600.css',
    '@fontsource/source-sans-3/700.css',
    '~/assets/css/main.css',
  ],

  // Atomic Design klasörleri: components/atoms | molecules | organisms
  // pathPrefix:false → <BaseButton>, <ProductCard>, <AppHeader> gibi kısa ve benzersiz isimler.
  components: [{ path: '~/components', pathPrefix: false }],

  // stores/ altındaki store'lar (useCartStore, useAuthStore ...) otomatik import edilir.
  // composables/ ve utils/ Nuxt tarafından zaten otomatik import edilir.
  // services/ (Firestore erişim katmanı) bilinçli olarak auto-import EDİLMEZ; açıkça import edilir.
  pinia: { storesDirs: ['./stores/**'] },

  typescript: {
    strict: true,
    typeCheck: false, // `npm run typecheck` ile ayrıca çalıştırılır
  },

  // `nuxt generate` siteyi bağlantıları izleyerek statik üretir. Sorgu dizgili bağlantılar (/contact?subject=…,
  // /search?q=…, …/_payload.json?_b=…) aynı yolun kopyasıdır: statik dosya sunucusu sorguyu yok sayar, sayfalar sorguyu
  // istemcide uygular (ör. ContactForm konuyu onMounted'da seçer). Atlanmazlarsa aynı yolun varyantları eşzamanlı
  // işlenir ve Windows'ta Nitro'nun prerender yük önbelleğine aynı anahtarla yazım EPERM (rename) hatası verir.
  // `routes`: bağlantıyla bulunamayan statik çıktılar — rehber ve içerik sayfaları, robots.txt ve sitemap.xml.
  // Not: Nuxt 3.21'in şeması üst düzey `prerender` anahtarını tanımaz (o, @nuxt/schema 4.x'e özgüdür) ve sessizce yok
  // sayar; ayar bu yüzden `nitro.prerender` altındadır.
  nitro: {
    prerender: {
      routes: [
        ...slugRoutes('guides.json', '/buying-guides'),
        ...slugRoutes('spotlights.json', '/spotlight'),
        '/robots.txt',
        '/sitemap.xml',
      ],
      ignore: [(path: string) => path.includes('?')],
    },
  },

  hooks: {
    // Statik dosyalar (_nuxt/*.js, *.css, prerender HTML) build sırasında .br/.gz olarak da üretilir; dinamik SSR
    // yanıtları server/plugins/compression.ts ile sıkıştırılır (Lighthouse: "metin sıkıştırmasını etkinleştirin").
    // Not: Nuxt 3.21'de nuxt.config'in `nitro` anahtarı ve bu kancanın parametresi yalnız sınırlı bir yedek tiple
    // (NitroConfigFallback) tanımlı ve compressPublicAssets'i içermiyor. Değer, Nitro'nun kendi tipine karşı `satisfies`
    // ile denetlenip Object.assign ile eklenir (tip dönüşümü/any yok).
    // Firebase servis parçaları ve ortak SDK parçası (~155 KB br) için <link rel="prefetch"> üretilmez: SDK zaten
    // oturum dinleyicisiyle sayfa boşa çıkınca (onNuxtReady) yükleniyor; erken prefetch yavaş mobil ağda LCP görseli
    // ve fontlarla bant genişliği için yarışıyordu. Diğer tembel parçaların prefetch'i korunur.
    'build:manifest'(manifest) {
      for (const chunk of Object.values(manifest)) {
        if (!chunk.src?.startsWith('services/')) continue
        chunk.prefetch = false
        for (const key of chunk.imports ?? []) {
          const dependency = manifest[key]
          if (dependency && !dependency.isEntry) dependency.prefetch = false
        }
      }
    },
    // Geliştirme sunucusunun ilk açılışında (temiz klon ya da build sonrası) Nuxt 3.21'in istemci derlemesi
    // `#app-manifest` dosyasını Nitro yazmadan önce arar ve terminale zararsız ama kırmızı "Pre-transform error"
    // blokları basar. Dosya baştan boş oluşturulur; Nitro açılırken üzerine yazar (build'de Nuxt bunu kendisi yapar).
    ready(nuxt) {
      if (!nuxt.options.dev) return
      const directory = join(nuxt.options.buildDir, 'manifest/meta')
      const file = join(directory, `${nuxt.options.buildId}.json`)
      if (existsSync(file)) return
      mkdirSync(directory, { recursive: true })
      writeFileSync(file, '{}')
    },
    'nitro:config'(nitroConfig) {
      Object.assign(nitroConfig, { compressPublicAssets: true } satisfies Pick<NitroConfig, 'compressPublicAssets'>)
    },
  },

  runtimeConfig: {
    public: {
      /** Express katalog API'si (server-api/) — NUXT_PUBLIC_API_BASE */
      apiBase: 'http://localhost:3001/api',
      /** Site adresi (OG etiketleri için) — NUXT_PUBLIC_SITE_URL */
      siteUrl: 'http://localhost:3000',
      /** Firebase web yapılandırması — NUXT_PUBLIC_FIREBASE_* değişkenleriyle doldurulur (.env.example) */
      firebase: {
        apiKey: '',
        authDomain: '',
        projectId: '',
        storageBucket: '',
        messagingSenderId: '',
        appId: '',
      },
      /** true ise Auth (9099) ve Firestore (8080) emülatörlerine bağlanılır — NUXT_PUBLIC_FIREBASE_USE_EMULATOR */
      firebaseUseEmulator: false,
      firebaseEmulatorHost: '127.0.0.1',
    },
  },

  app: {
    head: {
      htmlAttrs: { lang: 'tr' },
      charset: 'utf-8',
      viewport: 'width=device-width, initial-scale=1',
      title: 'Profilo Dayanıklı Ev Aletleri',
      titleTemplate: '%s',
      meta: [
        { name: 'theme-color', content: '#004a93' },
        { name: 'format-detection', content: 'telephone=no' },
      ],
      link: [{ rel: 'icon', type: 'image/svg+xml', href: '/favicon.svg' }],
    },
    // Sayfa geçişi: 180 ms opaklık (assets/css/main.css → .page-enter-active/.page-leave-active; prefers-reduced-motion'da
    // kapanır). Nuxt, eski sayfanın head kayıtlarını ve yeni sayfada başa kaydırmayı bu geçişin bitmesine bağlar; layout
    // değişen gezinmede, hata sayfasından dönüşte ve CSR sayfanın ilk açılışında çıkan eski sayfa olmadığı için bu bekleme
    // asılı kalıyordu. plugins/page-transition.client.ts asılı beklemeyi çözer (ARCHITECTURE §12 ve §17.5 madde 8).
    pageTransition: { name: 'page', mode: 'out-in' },
  },

  routeRules: {
    // ── Varsayılan: aşağıda ayrıca beyan edilmeyen her yol SSR'dır (ör. 404 yakalayıcı pages/[...slug].vue).
    //    Nitro kuralları özelden genele birleştirir: aşağıdaki SSG/CSR kuralları bu varsayılanı ezer.
    '/**': { ssr: true },

    // ── SSR (sunucuda render): SEO + sık değişen katalog içeriği ──────────────
    '/': { ssr: true },
    '/products': { ssr: true },
    '/category/**': { ssr: true },
    '/product/**': { ssr: true },
    '/search': { ssr: true },
    '/brand/**': { ssr: true },
    '/campaigns': { ssr: true },
    '/campaigns/**': { ssr: true },
    '/stores': { ssr: true },
    '/service-centers': { ssr: true },
    '/press': { ssr: true },

    // ── SSG / statik HTML (build sırasında prerender) ────────────────────────
    ...Object.fromEntries(STATIC_PAGES.map((path) => [path, { prerender: true }])),
    '/buying-guides/**': { prerender: true },
    '/spotlight/**': { prerender: true },

    // ── CSR (ssr:false): kullanıcıya özel, giriş gerektiren, SEO gerektirmeyen ─
    '/cart': privateCsr(),
    '/checkout': privateCsr(),
    '/checkout/**': privateCsr(),
    '/order-confirmation/**': privateCsr(),
    '/account': privateCsr(),
    '/account/**': privateCsr(),
    '/login': privateCsr(),
    '/register': privateCsr(),
    '/forgot-password': privateCsr(),
    '/compare': privateCsr(),
  },

  // Not: `nuxt build` yalnızca prerender:true olan sayfaları statik üretir (SSR sayfaları SSR kalır).
  // `nuxt generate` ise '/' sayfasından bağlantıları tarayarak tüm siteyi statik üretir;
  // ssr:false rotaları SPA kabuğu olarak çıkar. API kapalıysa ikisi için de modules/build-api.ts ayağa kaldırır.
})
