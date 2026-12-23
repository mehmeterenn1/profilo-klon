/**
 * Oturum durumu (Firebase Auth + Firestore users/{uid} profili).
 *
 * Yaşam döngüsü: plugins/firebase.client.ts → init() → status 'loading' → onAuthStateChanged
 *   → kullanıcı varsa Auth bilgilerinden AppUser ile HEMEN 'authenticated' (Firestore profili arka planda
 *   ensureUserProfile ile okunur: `profileLoading`, gelince `user` güncellenir), yoksa 'guest'.
 *   login/register/loginWithGoogle profil okuması da bitince çözülür; waitForInit() profili beklemez, waitForProfile() bekler.
 * Firebase yapılandırılmamışsa status 'unavailable' olur; giriş/kayıt çağrıları anlaşılır Türkçe hata verir,
 * site gezinmeye devam eder. Sunucuda (SSR) Firebase çağrısı yapılmaz, durum 'idle' kalır.
 *
 * Firebase SDK'sı ilk sayfa paketinde değildir: auth/user servisleri ilk ihtiyaçta loadAuthService() /
 * loadUserService() ile dinamik yüklenir (services/firebase-shared.ts). init() eklentiden hidrasyon sonrası
 * (onNuxtReady) veya korumalı sayfalarda middleware'in waitForInit() çağrısıyla daha erken tetiklenir.
 */
import type { User } from 'firebase/auth'
import type { AppUser, AuthStatus, LoginInput, ProfileUpdateInput, RegisterInput } from '~/types'
import {
  getErrorCode,
  isFirebaseConfigured,
  loadAuthService,
  loadUserService,
  mapAuthError,
  mapFirestoreError,
} from '~/services/firebase-shared'

type AuthService = Awaited<ReturnType<typeof loadAuthService>>

const UNAVAILABLE_MESSAGE = 'Kimlik doğrulama servisi yapılandırılmamış. README > Firebase kurulumu bölümüne bakın.'
const LOGIN_REQUIRED_MESSAGE = 'Bu işlem için giriş yapmalısınız.'

export const useAuthStore = defineStore('auth', () => {
  // ── state ────────────────────────────────────────────────────────────────
  const user = ref<AppUser | null>(null)
  const status = ref<AuthStatus>('idle')
  const error = ref<string | null>(null)
  /** Oturum açık ama Firestore profili (telefon, ileti izni …) henüz okunuyor; `user` şimdilik Auth bilgilerinden */
  const profileLoading = ref(false)
  /** Firestore profili okunamadı; `user` yalnız Auth bilgilerinden (telefon / ileti izni eksik olabilir) */
  const profileStale = ref(false)

  // ── getters ──────────────────────────────────────────────────────────────
  const isLoggedIn = computed(() => status.value === 'authenticated' && user.value !== null)
  const isAvailable = computed(() => status.value !== 'unavailable')

  const displayName = computed(() => {
    const current = user.value
    if (!current) return ''
    const fullName = `${current.firstName} ${current.lastName}`.trim()
    return current.displayName.trim() || fullName || current.email.split('@')[0] || ''
  })

  /** Avatar baş harfleri: "Ayşe Yılmaz" → "AY" */
  const initials = computed(() => {
    const current = user.value
    if (!current) return ''
    const names = [current.firstName, current.lastName].map((part) => part.trim()).filter(Boolean)
    const parts = names.length > 0 ? names : displayName.value.split(/\s+/).filter(Boolean)
    return parts
      .slice(0, 2)
      .map((part) => part.charAt(0).toLocaleUpperCase('tr-TR'))
      .join('')
  })

  // ── başlatma ─────────────────────────────────────────────────────────────
  let initialized = false
  /**
   * Yüklenmiş kimlik doğrulama servisi. Saklanır ki Google ile girişte açılır pencere, tıklamayla aynı görevde
   * (araya await girmeden) açılabilsin — Safari, beklemeden sonra açılan pencereyi engeller.
   */
  let authService: AuthService | null = null

  async function getAuthService(): Promise<AuthService> {
    authService ??= await loadAuthService()
    return authService
  }
  let resolveReady: () => void = () => {}
  /** İlk oturum durumu belirlendiğinde çözülür (tek sefer oluşturulur) */
  const ready = new Promise<void>((resolve) => {
    resolveReady = resolve
  })

  function settle(next: AuthStatus): void {
    status.value = next
    if (next !== 'idle' && next !== 'loading') resolveReady()
  }

  /*
   * Oturum değişikliklerini sırayla uygular. Aynı uid için süren işlem yeniden kullanılır;
   * daha yeni bir değişiklik geldiyse eski işlemin sonucu yazılmaz (yarış durumlarına karşı).
   */
  let applyToken = 0
  let appliedUid: string | null | undefined
  let applying: Promise<void> = Promise.resolve()

  function applyUser(firebaseUser: User | null, force = false): Promise<void> {
    const uid = firebaseUser?.uid ?? null
    if (!force && uid === appliedUid) return applying
    appliedUid = uid
    const token = ++applyToken
    applying = (async () => {
      if (!firebaseUser) {
        if (token !== applyToken) return
        user.value = null
        profileLoading.value = false
        profileStale.value = false
        settle('guest')
        return
      }
      // auth.service user.service'i zaten içe aktardığından bu yükleme beklemeden çözülür.
      const userService = await loadUserService()
      if (token !== applyToken) return
      // Oturum Auth bilgileriyle HEMEN açılır: korumalı sayfalar (middleware → waitForInit) Firestore'u beklemez
      // (Faz 3 UYUM-02: profil okunana dek 8-16 sn boş ekran). Profil arka planda okunur, gelince `user` güncellenir;
      // aynı kullanıcı yeniden uygulanıyorsa (kayıt sonrası `force`) eldeki profil korunur.
      if (user.value?.uid !== firebaseUser.uid) user.value = userService.profileFromAuthUser(firebaseUser)
      profileLoading.value = true
      profileStale.value = false
      settle('authenticated')
      try {
        const profile = await userService.ensureUserProfile(firebaseUser)
        if (token === applyToken) user.value = profile
      } catch (cause) {
        // Firestore'a ulaşılamasa da kullanıcı oturum açmış sayılır (Auth bilgileriyle devam edilir).
        if (token === applyToken) profileStale.value = true
        console.warn('[auth] Profil Firestore\'dan alınamadı, oturum bilgileri kullanılıyor:', cause)
      } finally {
        if (token === applyToken) profileLoading.value = false
      }
    })()
    return applying
  }

  /** Verilen görevi ve arada başlayan daha yeni oturum değişikliklerini bitene kadar bekler */
  async function drain(task: Promise<void>): Promise<void> {
    await task
    while (task !== applying) {
      task = applying
      await task
    }
  }

  /** Verilen değişikliği uygular ve (profil okuması dahil) her şey bitene kadar bekler */
  async function applyAndWait(firebaseUser: User | null, force = false): Promise<void> {
    await drain(applyUser(firebaseUser, force))
  }

  /** Firebase oturum dinleyicisini başlatır (yalnızca istemcide, tek sefer; SDK burada yüklenir) */
  function init(): void {
    if (initialized || import.meta.server) return
    initialized = true
    if (!isFirebaseConfigured()) {
      user.value = null
      settle('unavailable')
      return
    }
    status.value = 'loading'
    getAuthService()
      .then((service) => {
        service.subscribeToAuth((firebaseUser) => {
          void applyUser(firebaseUser)
        })
      })
      .catch((cause: unknown) => {
        // SDK parçası indirilemedi (ağ) veya Firebase başlatılamadı.
        console.warn('[auth] Oturum dinleyicisi başlatılamadı:', cause)
        user.value = null
        settle('unavailable')
      })
  }

  /** İlk oturum durumu belirlenene kadar bekler ('idle'/'loading' değilse hemen çözülür) */
  function waitForInit(): Promise<void> {
    if (import.meta.server) return Promise.resolve()
    if (status.value === 'idle') init()
    if (status.value !== 'idle' && status.value !== 'loading') return Promise.resolve()
    return ready
  }

  /**
   * İlk oturum durumu ve (oturum açıksa) Firestore profilinin okunması bitene kadar bekler; hiç hata fırlatmaz.
   * Profil verisiyle form dolduran yerler içindir (ör. ödeme adımındaki ilk adres formu).
   */
  async function waitForProfile(): Promise<void> {
    await waitForInit()
    try {
      await drain(applying)
    } catch {
      // Profil okunamadıysa Auth bilgileriyle devam edilir (applyUser uyarıyı yazdı).
    }
  }

  // ── actions ──────────────────────────────────────────────────────────────
  function fail(message: string): Error {
    error.value = message
    return new Error(message)
  }

  function assertAvailable(): void {
    if (status.value === 'idle') init()
    if (status.value === 'unavailable' || !isFirebaseConfigured()) throw fail(UNAVAILABLE_MESSAGE)
  }

  async function login(input: LoginInput): Promise<void> {
    assertAvailable()
    error.value = null
    try {
      const { signIn } = await getAuthService()
      const firebaseUser = await signIn(input.email, input.password, input.remember)
      await applyAndWait(firebaseUser)
    } catch (cause) {
      throw fail(mapAuthError(cause))
    }
  }

  async function register(input: RegisterInput): Promise<void> {
    assertAvailable()
    error.value = null
    if (input.password !== input.passwordConfirm) throw fail('Şifreler eşleşmiyor.')
    if (!input.kvkkAccepted) throw fail('Devam etmek için KVKK Aydınlatma Metni\'ni onaylamanız gerekir.')
    try {
      const { signUp } = await getAuthService()
      const firebaseUser = await signUp(input)
      // Kayıt formundaki bilgiler (ad, telefon …) yazıldıktan sonra profil yeniden okunur.
      await applyAndWait(firebaseUser, true)
    } catch (cause) {
      throw fail(mapAuthError(cause))
    }
  }

  async function loginWithGoogle(): Promise<void> {
    assertAvailable()
    error.value = null
    try {
      // Servis yüklüyse açılır pencere hemen (aynı görevde) açılır; değilse önce yüklenir.
      const service = authService ?? (await getAuthService())
      const firebaseUser = await service.signInWithGoogle()
      await applyAndWait(firebaseUser)
    } catch (cause) {
      throw fail(mapAuthError(cause))
    }
  }

  async function logout(): Promise<void> {
    error.value = null
    if (!isFirebaseConfigured()) {
      user.value = null
      return
    }
    try {
      const { signOutUser } = await getAuthService()
      await signOutUser()
      await applyAndWait(null)
    } catch (cause) {
      throw fail(mapAuthError(cause))
    }
  }

  async function sendPasswordReset(email: string): Promise<void> {
    assertAvailable()
    error.value = null
    try {
      const { sendResetEmail } = await getAuthService()
      await sendResetEmail(email)
    } catch (cause) {
      // Hesabın var olup olmadığı açığa çıkarılmaz (e-posta numaralandırma koruması; gerçek Firebase de böyle davranır):
      // kayıtlı olmayan adres için de istek başarılı sayılır. Emülatör bu durumda 'auth/user-not-found' döndürür.
      if (getErrorCode(cause) === 'auth/user-not-found') return
      throw fail(mapAuthError(cause))
    }
  }

  async function updateProfile(input: ProfileUpdateInput): Promise<void> {
    const current = user.value
    if (!current) throw fail(LOGIN_REQUIRED_MESSAGE)
    error.value = null
    try {
      const { updateUserProfile } = await loadUserService()
      await updateUserProfile(current.uid, input)
    } catch (cause) {
      throw fail(mapFirestoreError(cause, 'Profil bilgileriniz güncellenemedi. Lütfen tekrar deneyin.'))
    }
    const firstName = input.firstName.trim()
    const lastName = input.lastName.trim()
    user.value = {
      ...current,
      firstName,
      lastName,
      displayName: `${firstName} ${lastName}`.trim(),
      phone: input.phone.trim(),
      marketingConsent: input.marketingConsent,
    }
  }

  return {
    user,
    status,
    error,
    profileLoading,
    profileStale,
    isLoggedIn,
    isAvailable,
    displayName,
    initials,
    init,
    waitForInit,
    waitForProfile,
    login,
    register,
    loginWithGoogle,
    logout,
    sendPasswordReset,
    updateProfile,
  }
})
