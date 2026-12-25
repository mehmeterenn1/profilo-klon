/**
 * Firebase SDK başlatma (Auth + Firestore).
 *
 * YALNIZCA servis modülleri (`services/*.service.ts`) içe aktarır; onlar da store/composable/eklentilerden
 * `services/firebase-shared.ts` yükleyicileriyle (dinamik import) yüklenir. Böylece SDK ilk sayfa paketine girmez.
 * SDK'sız yardımcılar (hata eşleme, zaman aşımı, yapılandırma kaydı) services/firebase-shared.ts'tedir.
 *
 * - Yalnızca istemcide çalışır: plugins/firebase.client.ts yapılandırmayı configureFirebase() ile kaydeder,
 *   Firebase ilk servis çağrısında (requireFirebase) başlatılır. Sunucuda hiçbir Firebase çağrısı yapılmaz.
 * - Yapılandırma `runtimeConfig.public.firebase` (NUXT_PUBLIC_FIREBASE_*) üzerinden gelir; apiKey/projectId boşsa
 *   Firebase başlatılmaz, servisler ServiceError('app/not-configured') fırlatır ve site kimlik doğrulamasız çalışır.
 */
import { getApp, getApps, initializeApp, type FirebaseApp } from 'firebase/app'
import {
  browserLocalPersistence,
  browserSessionPersistence,
  connectAuthEmulator,
  getAuth,
  indexedDBLocalPersistence,
  initializeAuth,
  type Auth,
} from 'firebase/auth'
import {
  collection,
  connectFirestoreEmulator,
  disableNetwork,
  doc,
  enableNetwork,
  getFirestore,
  runTransaction,
  type DocumentData,
  type Firestore,
} from 'firebase/firestore'
import {
  ServiceError,
  TIMEOUT_MESSAGE,
  getFirebaseOptions,
  isFirebaseConfigured,
  withTimeout,
  type FirebaseOptions,
} from './firebase-shared'

export interface FirebaseServices {
  app: FirebaseApp
  auth: Auth
  db: Firestore
  usingEmulator: boolean
}

const NOT_CONFIGURED_MESSAGE =
  'Firebase yapılandırılmamış. .env dosyasındaki NUXT_PUBLIC_FIREBASE_* değerlerini kontrol edin (README > Firebase kurulumu).'

let services: FirebaseServices | null = null

/**
 * Auth örneği — `getAuth()` yerine `initializeAuth()`: `getAuth()` açılır pencere/yönlendirme çözümleyicisiyle başlar ve
 * HER SAYFA YÜKLEMESİNDE apis.google.com'dan gapi iframe betiğini indirir (gereksiz dış istek + performans kaybı).
 * Çözümleyici yalnız Google ile girişte verilir (auth.service.ts → signInWithPopup(..., browserPopupRedirectResolver)).
 *
 * Kalıcılık sırası: localStorage İLK sıradadır, çünkü girişte "Beni hatırla" → setPersistence(browserLocalPersistence),
 * Google/kayıt → localStorage kullanılır. IndexedDB ilk sırada olsaydı yeni açılan her sekme oturumu localStorage'dan
 * IndexedDB'ye TAŞIYIP localStorage kaydını siliyordu; girişi yapan sekme localStorage'ı okuduğundan kendini çıkış yapmış
 * sanıyordu (Faz 3 ISLEV-01: 2. sekmede sayfa açınca 1. sekme "misafir" görünüyordu). Eski oturumlarda IndexedDB'deki
 * kayıt açılışta localStorage'a taşınır; "Beni hatırla" kapalıysa oturum sessionStorage'da (yalnız o sekmede) kalır.
 */
function createAuth(app: FirebaseApp): Auth {
  try {
    return initializeAuth(app, {
      persistence: [browserLocalPersistence, indexedDBLocalPersistence, browserSessionPersistence],
    })
  } catch {
    // HMR: Auth bu uygulama için zaten başlatılmış (auth/already-initialized) — mevcut örneği kullan.
    return getAuth(app)
  }
}

/**
 * İleri/geri önbelleği (bfcache): sayfadan ayrılırken Firestore akışlarını (Listen/Write WebChannel) kapatır,
 * sayfaya geri dönülünce yeniden açar.
 * Neden: Chromium tabanlı tarayıcılar açık XHR akışı olan sayfayı da bfcache'e alır ve akış bağlantıları açık kalır.
 * Emülatör HTTP/1.1 olduğundan sunucu başına 6 bağlantı sınırı birkaç tam sayfa yüklemesinde dolar; yeni sayfanın
 * Firestore istekleri kuyrukta bekler (Faz 3: tam yüklemeden sonraki ilk adres/profil yazımı 8 sn zaman aşımına düşüyordu).
 * Bekleyen yazımlar kaybolmaz: SDK kuyruğunda kalır ve ağ yeniden açılınca gönderilir.
 */
function releaseNetworkInBackForwardCache(db: Firestore): void {
  if (typeof window === 'undefined') return
  window.addEventListener('pagehide', (event) => {
    if (event.persisted) disableNetwork(db).catch(() => undefined)
  })
  window.addEventListener('pageshow', (event) => {
    if (event.persisted) enableNetwork(db).catch(() => undefined)
  })
}

/**
 * Firebase uygulamasını, Auth ve Firestore örneklerini oluşturur.
 * Emülatör bayrağı açıksa Auth (9099) ve Firestore (8080) emülatörlerine bağlanır.
 */
function initFirebase(options: FirebaseOptions): FirebaseServices {
  const { config } = options
  const apiKey = String(config.apiKey ?? '').trim()
  const projectId = String(config.projectId ?? '').trim()

  // HMR sonrası modül yeniden yüklenirse mevcut uygulama yeniden kullanılır (getApps).
  const app = getApps().length > 0 ? getApp() : initializeApp({ ...config, apiKey, projectId })
  const auth = createAuth(app)
  const db = getFirestore(app)

  if (options.useEmulator) {
    const host = String(options.emulatorHost ?? '').trim() || '127.0.0.1'
    // Aynı örneğe ikinci kez bağlanmak (HMR) hata fırlatabilir; bağlantı zaten kurulu olduğundan yok sayılır.
    try {
      connectAuthEmulator(auth, `http://${host}:9099`, { disableWarnings: true })
    } catch (error) {
      console.warn('[firebase] Auth emülatörü bağlantısı atlandı:', error)
    }
    try {
      connectFirestoreEmulator(db, host, 8080)
    } catch (error) {
      console.warn('[firebase] Firestore emülatörü bağlantısı atlandı:', error)
    }
  }

  releaseNetworkInBackForwardCache(db)
  return { app, auth, db, usingEmulator: options.useEmulator }
}

/**
 * Firebase servisleri — ilk çağrıda kayıtlı yapılandırmayla başlatılır (tek sefer).
 * Yapılandırma yoksa Türkçe mesajlı ServiceError('app/not-configured') fırlatır.
 */
export function requireFirebase(): FirebaseServices {
  if (services) return services
  const options = getFirebaseOptions()
  if (!options || !isFirebaseConfigured()) throw new ServiceError('app/not-configured', NOT_CONFIGURED_MESSAGE)
  services = initFirebase(options)
  return services
}

/**
 * Koleksiyona yeni belge yazar ve kimliğini döndürür.
 *
 * `addDoc` yerine işlem (transaction) kullanılır: `addDoc` bağlantı yokken yazımı SDK kuyruğunda bekletir. Kullanıcıya
 * "tamamlanamadı" dendikten sonra bağlantı dönünce belge kendiliğinden oluşur, yeniden denemede ikincisi açılırdı.
 * İşlem kuyruğa alınmaz, sunucuya ulaşılamazsa hata verir; süre dolduktan sonraki iç denemeleri `expired` durdurur.
 */
export async function createDocument(path: string, data: DocumentData): Promise<string> {
  const { db } = requireFirebase()
  const ref = doc(collection(db, path))
  let expired = false
  try {
    await withTimeout(
      runTransaction(db, async (transaction) => {
        if (expired) throw new ServiceError('app/timeout', TIMEOUT_MESSAGE)
        transaction.set(ref, data)
      }),
    )
  } finally {
    expired = true
  }
  return ref.id
}
