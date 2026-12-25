/**
 * Firebase servis katmanının SDK İÇERMEYEN ortak parçası. Store, composable, eklenti ve sayfalar Firebase'e
 * yalnızca bu dosya üzerinden bağlanır.
 *
 * Neden ayrı: Firebase SDK'sı (Auth + Firestore, ~160 KB sıkıştırılmış JS) ilk sayfa yükünde indirilmez.
 * Servis modülleri (`*.service.ts` ve onların kullandığı `firebase.ts`) yalnızca aşağıdaki `loadXxxService()`
 * yükleyicileriyle, ilk ihtiyaç anında dinamik içe aktarılır; Vite bunları ayrı JS parçalarına böler
 * (Lighthouse: ilk boyama ve "kullanılmayan JavaScript" iyileşir). Bu dosya SDK içe aktarmadığından her yerden
 * statik olarak içe aktarılabilir:
 *  - yapılandırma kaydı: plugins/firebase.client.ts → configureFirebase(); services/firebase.ts ilk kullanımda okur
 *  - tembel yükleyiciler: loadAuthService(), loadOrderService() …
 *  - Türkçe hata eşleme (Auth + Firestore), ServiceError ve zaman aşımı yardımcıları
 * Kural: services/ dışındaki dosyalar `services/*.service.ts` veya `services/firebase.ts`'i statik içe aktarmaz
 * (yalnız `import type` serbesttir — derlemede silinir).
 */
import { isRecord } from '../utils/guards'

// ── Yapılandırma ────────────────────────────────────────────────────────────

export interface PublicFirebaseConfig {
  apiKey: string
  authDomain: string
  projectId: string
  storageBucket: string
  messagingSenderId: string
  appId: string
}

export interface FirebaseOptions {
  config: PublicFirebaseConfig
  useEmulator: boolean
  emulatorHost: string
}

let firebaseOptions: FirebaseOptions | null = null

/** Yapılandırmayı kaydeder (yalnız istemci eklentisi çağırır; SDK burada yüklenmez) */
export function configureFirebase(options: FirebaseOptions): void {
  firebaseOptions = options
}

export function getFirebaseOptions(): FirebaseOptions | null {
  return firebaseOptions
}

/** apiKey ve projectId tanımlı mı? Değilse site Firebase olmadan çalışır (auth store 'unavailable'). */
export function isFirebaseConfigured(): boolean {
  const config = firebaseOptions?.config
  if (!config) return false
  return String(config.apiKey ?? '').trim() !== '' && String(config.projectId ?? '').trim() !== ''
}

// ── Tembel yükleyiciler (her biri ayrı JS parçası; SDK ortak parçada, ilk çağrıda bir kez indirilir) ──

export function loadAuthService(): Promise<typeof import('./auth.service')> {
  return import('./auth.service')
}

export function loadUserService(): Promise<typeof import('./user.service')> {
  return import('./user.service')
}

export function loadAddressService(): Promise<typeof import('./address.service')> {
  return import('./address.service')
}

export function loadRegisteredProductService(): Promise<typeof import('./registered-product.service')> {
  return import('./registered-product.service')
}

export function loadCartService(): Promise<typeof import('./cart.service')> {
  return import('./cart.service')
}

export function loadFavoritesService(): Promise<typeof import('./favorites.service')> {
  return import('./favorites.service')
}

export function loadOrderService(): Promise<typeof import('./order.service')> {
  return import('./order.service')
}

export function loadReviewService(): Promise<typeof import('./review.service')> {
  return import('./review.service')
}

// ── Hatalar ve zaman aşımı ──────────────────────────────────────────────────

/** Firestore çağrılarının varsayılan zaman aşımı (emülatör kapalıysa sonsuz beklenmesin) */
export const DEFAULT_TIMEOUT_MS = 8000
export const TIMEOUT_MESSAGE = 'Sunucuya ulaşılamadı. Lütfen daha sonra tekrar deneyin.'
/** Kimlik doğrulama sunucusuna (Auth emülatörü / Firebase) ulaşılamadığında */
export const AUTH_NETWORK_MESSAGE =
  'Kimlik doğrulama sunucusuna ulaşılamadı. Firebase emülatörünün (npm run emulators) çalıştığından veya .env yapılandırmasının doğru olduğundan emin olun.'

/**
 * Kullanıcıya doğrudan gösterilebilecek (Türkçe mesajlı) servis hatası.
 * `code` önekleri: app/not-configured, app/timeout, app/not-found, app/invalid
 */
export class ServiceError extends Error {
  readonly code: string

  constructor(code: string, message: string) {
    super(message)
    this.name = 'ServiceError'
    this.code = code
  }
}

/** Promise'i süre sınırıyla sarar; süre dolarsa ServiceError('app/timeout') ile reddedilir */
export function withTimeout<T>(promise: Promise<T>, ms: number = DEFAULT_TIMEOUT_MS, message: string = TIMEOUT_MESSAGE): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined
  const timeout = new Promise<never>((_resolve, reject) => {
    timer = setTimeout(() => reject(new ServiceError('app/timeout', message)), ms)
  })
  return Promise.race([promise, timeout]).finally(() => {
    if (timer !== undefined) clearTimeout(timer)
  })
}

/** FirebaseError / ServiceError kodunu okur ('auth/wrong-password', 'permission-denied' …) */
export function getErrorCode(error: unknown): string | null {
  return isRecord(error) && typeof error.code === 'string' ? error.code : null
}

const FIRESTORE_MESSAGES: Record<string, string> = {
  'permission-denied': 'Bu işlem için yetkiniz bulunmuyor. Lütfen oturumunuzu kontrol edip tekrar deneyin.',
  unauthenticated: 'Oturumunuzun süresi doldu. Lütfen tekrar giriş yapın.',
  unavailable: TIMEOUT_MESSAGE,
  'deadline-exceeded': TIMEOUT_MESSAGE,
  'resource-exhausted': 'Çok fazla istek gönderildi. Lütfen biraz sonra tekrar deneyin.',
  'invalid-argument': 'Gönderilen bilgiler geçersiz. Lütfen formu kontrol edin.',
}

/** Firestore / servis hatasını Türkçe kullanıcı mesajına çevirir */
export function mapFirestoreError(error: unknown, fallback = 'İşlem tamamlanamadı. Lütfen tekrar deneyin.'): string {
  if (error instanceof ServiceError) return error.message
  const code = getErrorCode(error)
  if (!code) return fallback
  return FIRESTORE_MESSAGES[code.replace(/^firestore\//, '')] ?? fallback
}

const DEFAULT_AUTH_MESSAGE = 'İşlem sırasında bir hata oluştu. Lütfen tekrar deneyin.'
const INVALID_CREDENTIALS_MESSAGE = 'E-posta adresi veya şifre hatalı.'

const AUTH_ERROR_MESSAGES: Record<string, string> = {
  'auth/invalid-credential': INVALID_CREDENTIALS_MESSAGE,
  'auth/invalid-login-credentials': INVALID_CREDENTIALS_MESSAGE,
  'auth/user-not-found': INVALID_CREDENTIALS_MESSAGE,
  'auth/wrong-password': INVALID_CREDENTIALS_MESSAGE,
  'auth/email-already-in-use': 'Bu e-posta adresiyle kayıtlı bir hesap zaten var. Giriş yapmayı deneyin.',
  'auth/weak-password': 'Şifre çok zayıf. En az 8 karakter kullanın; harf ve rakam içermelidir.',
  'auth/too-many-requests': 'Çok fazla deneme yapıldı. Lütfen bir süre bekleyip tekrar deneyin.',
  'auth/invalid-email': 'Geçerli bir e-posta adresi girin.',
  'auth/missing-email': 'Lütfen e-posta adresinizi girin.',
  'auth/missing-password': 'Lütfen şifrenizi girin.',
  'auth/popup-closed-by-user': 'Google ile giriş penceresi kapatıldı. Tekrar deneyebilirsiniz.',
  'auth/cancelled-popup-request': 'Google ile giriş penceresi kapatıldı. Tekrar deneyebilirsiniz.',
  'auth/popup-blocked': 'Açılır pencere tarayıcınız tarafından engellendi. Lütfen açılır pencerelere izin verip tekrar deneyin.',
  'auth/network-request-failed': AUTH_NETWORK_MESSAGE,
  'auth/operation-not-allowed': 'Bu giriş yöntemi şu anda kullanılamıyor (Firebase konsolunda etkin değil).',
  'auth/user-disabled': 'Bu hesap devre dışı bırakılmış. Müşteri hizmetleriyle iletişime geçin.',
  'auth/requires-recent-login': 'Güvenliğiniz için lütfen tekrar giriş yapın.',
  'auth/invalid-api-key': 'Firebase API anahtarı geçersiz. .env yapılandırmasını kontrol edin.',
  'auth/configuration-not-found': 'Firebase Authentication yapılandırması bulunamadı. Firebase konsolunu kontrol edin.',
}

/** Firebase Auth hata kodu → Türkçe mesaj (auth/ dışındaki kodlar Firestore eşlemesine düşer) */
export function mapAuthError(error: unknown): string {
  if (error instanceof ServiceError) return error.message
  const code = getErrorCode(error)
  if (!code) return DEFAULT_AUTH_MESSAGE
  if (code.startsWith('auth/')) return AUTH_ERROR_MESSAGES[code] ?? DEFAULT_AUTH_MESSAGE
  return mapFirestoreError(error, DEFAULT_AUTH_MESSAGE)
}

/**
 * Firestore'a yazılacak veriyi düz JSON nesnesine çevirir: Vue reaktif vekilleri (proxy) çözülür,
 * `undefined` alanlar atılır (Firestore `undefined` kabul etmez).
 */
export function toPlainData<T>(value: T): T {
  const plain: T = JSON.parse(JSON.stringify(value))
  return plain
}
