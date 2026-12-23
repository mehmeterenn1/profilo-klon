/**
 * Firebase Authentication servisi (e-posta/şifre + Google).
 * Hatalar `mapAuthError` (services/firebase-shared.ts) ile Türkçe kullanıcı mesajına çevrilir (stores/auth.ts kullanır).
 * Bu modül Firebase SDK'sını içe aktarır: yalnızca loadAuthService() ile dinamik yüklenir.
 */
import {
  GoogleAuthProvider,
  browserLocalPersistence,
  browserPopupRedirectResolver,
  browserSessionPersistence,
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendPasswordResetEmail,
  setPersistence,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  type Unsubscribe,
  type User,
} from 'firebase/auth'
import type { RegisterInput } from '../types'
import { requireFirebase } from './firebase'
import { AUTH_NETWORK_MESSAGE as NETWORK_MESSAGE, withTimeout } from './firebase-shared'
import { ensureUserProfile } from './user.service'

/** Kimlik doğrulama istekleri için üst süre (emülatör/ağ yanıt vermezse) */
const AUTH_TIMEOUT_MS = 20000

/** Oturum durumunu dinler (sayfa yenilense de kalıcı oturum geri yüklenir) */
export function subscribeToAuth(cb: (user: User | null) => void): Unsubscribe {
  const { auth } = requireFirebase()
  return onAuthStateChanged(auth, cb)
}

/** E-posta/şifre ile giriş. `remember` false ise oturum yalnızca tarayıcı sekmesi açıkken sürer. */
export async function signIn(email: string, password: string, remember: boolean): Promise<User> {
  const { auth } = requireFirebase()
  await setPersistence(auth, remember ? browserLocalPersistence : browserSessionPersistence)
  const credential = await withTimeout(
    signInWithEmailAndPassword(auth, email.trim(), password),
    AUTH_TIMEOUT_MS,
    NETWORK_MESSAGE,
  )
  return credential.user
}

/** Yeni hesap: Auth kullanıcısı + displayName + users/{uid} belgesi (ad, soyad, telefon, ileti izni) */
export async function signUp(input: RegisterInput): Promise<User> {
  const { auth } = requireFirebase()
  await setPersistence(auth, browserLocalPersistence)
  const credential = await withTimeout(
    createUserWithEmailAndPassword(auth, input.email.trim(), input.password),
    AUTH_TIMEOUT_MS,
    NETWORK_MESSAGE,
  )
  const user = credential.user
  const firstName = input.firstName.trim()
  const lastName = input.lastName.trim()
  const displayName = `${firstName} ${lastName}`.trim()

  // Hesap oluşturuldu; profil adımları başarısız olsa bile kullanıcı oturum açmış kabul edilir.
  try {
    await withTimeout(updateProfile(user, { displayName }), AUTH_TIMEOUT_MS, NETWORK_MESSAGE)
  } catch (error) {
    console.warn('[auth] Görünen ad güncellenemedi:', error)
  }
  try {
    await ensureUserProfile(user, {
      email: input.email.trim(),
      firstName,
      lastName,
      displayName,
      phone: input.phone,
      marketingConsent: input.marketingConsent,
    })
  } catch (error) {
    console.warn('[auth] Kullanıcı profili Firestore\'a yazılamadı:', error)
  }
  return user
}

/** Google ile giriş (açılır pencere); ilk girişte users/{uid} belgesi oluşturulur */
export async function signInWithGoogle(): Promise<User> {
  const { auth } = requireFirebase()
  const provider = new GoogleAuthProvider()
  provider.setCustomParameters({ prompt: 'select_account' })
  // Açılır pencere kullanıcı etkileşimiyle hemen açılmalı: öncesinde await yapılmaz.
  // Çözümleyici burada verilir; Auth initializeAuth ile çözümleyicisiz başlatıldığı için (services/firebase.ts)
  // gapi betiği yalnız Google ile giriş denendiğinde yüklenir.
  const credential = await signInWithPopup(auth, provider, browserPopupRedirectResolver)
  try {
    await ensureUserProfile(credential.user)
  } catch (error) {
    console.warn('[auth] Google kullanıcısının profili oluşturulamadı:', error)
  }
  return credential.user
}

export async function signOutUser(): Promise<void> {
  const { auth } = requireFirebase()
  await signOut(auth)
}

/** Şifre sıfırlama bağlantısı gönderir (emülatörde bağlantı Emulator UI'da görünür) */
export async function sendResetEmail(email: string): Promise<void> {
  const { auth } = requireFirebase()
  await withTimeout(sendPasswordResetEmail(auth, email.trim()), AUTH_TIMEOUT_MS, NETWORK_MESSAGE)
}
