/**
 * Firebase yapılandırmasını kaydeder ve oturum dinleyicisini sayfa hazır olunca başlatır (yalnızca istemci).
 *
 * Firebase SDK'sı burada içe aktarılMAZ: yapılandırma services/firebase-shared.ts'e kaydedilir; SDK ilk ihtiyaçta
 * (oturum dinleyicisi, giriş, sepet senkronu, yorumlar …) ayrı bir JS parçası olarak indirilir. Oturum dinleyicisi
 * hidrasyon bitip tarayıcı boşa çıkınca (onNuxtReady) kurulur → SDK ilk boyamayı ve hidrasyonu geciktirmez.
 * Korumalı sayfalarda middleware'in `waitForInit()` çağrısı dinleyiciyi beklemeden hemen başlatır.
 * Oturum korumalı bir sayfa açıkken biterse (auth.status 'authenticated' → 'guest') /login?redirect=… adresine gidilir.
 *
 * Yapılandırma .env → runtimeConfig.public.firebase (NUXT_PUBLIC_FIREBASE_*); boşsa site Firebase olmadan
 * çalışır ve auth store 'unavailable' durumuna geçer (giriş/kayıt anlaşılır bir hata mesajı gösterir).
 */
import { configureFirebase, isFirebaseConfigured } from '~/services/firebase-shared'

export default defineNuxtPlugin({
  name: 'profilo:firebase',
  setup() {
    const { firebase, firebaseUseEmulator, firebaseEmulatorHost } = useRuntimeConfig().public

    configureFirebase({
      config: { ...firebase },
      useEmulator: String(firebaseUseEmulator) === 'true',
      emulatorHost: String(firebaseEmulatorHost || '127.0.0.1'),
    })

    if (!isFirebaseConfigured() && import.meta.dev) {
      console.info(
        '[firebase] Firebase yapılandırılmamış; giriş/kayıt devre dışı. README > Firebase kurulumu bölümüne bakın.',
      )
    }

    const auth = useAuthStore()
    const router = useRouter()

    // Oturum sayfa açıkken biterse (başka sekmede çıkış, oturumun iptali) korumalı sayfada "misafir başlık + hesap
    // içeriği" ara durumu kalmaz: 'auth' middleware'li rotadaysa dönüş adresiyle giriş sayfasına gidilir.
    // Bilinçli çıkış (useLogout) önce ana sayfaya geçtiği için bu yönlendirme orada tetiklenmez.
    watch(
      () => auth.status,
      (status, previous) => {
        if (status !== 'guest' || previous !== 'authenticated') return
        const current = router.currentRoute.value
        const requiresAuth = current.matched.some((record) => [record.meta.middleware ?? []].flat().includes('auth'))
        if (requiresAuth) void navigateTo({ path: '/login', query: { redirect: current.fullPath } }, { replace: true })
      },
    )

    onNuxtReady(() => auth.init())
  },
})
