/**
 * Kullanıcı profili servisi — Firestore `users/{uid}` (belge kimliği = Auth uid, alanlar AppUser − uid).
 */
import type { User } from 'firebase/auth'
import { doc, getDoc, runTransaction, setDoc } from 'firebase/firestore'
import type { AppUser, ProfileUpdateInput } from '../types'
import { isRecord, readBoolean, readIsoDate, readString } from '../utils/guards'
import { requireFirebase } from './firebase'
import { toPlainData, withTimeout } from './firebase-shared'

const USERS = 'users'

type StoredUser = Omit<AppUser, 'uid'>

function joinName(firstName: string, lastName: string): string {
  return `${firstName.trim()} ${lastName.trim()}`.trim()
}

/** Firestore'a erişilemediğinde veya belge yokken Firebase Auth bilgilerinden profil üretir */
export function profileFromAuthUser(user: User): AppUser {
  const displayName = (user.displayName ?? '').trim()
  const [firstName = '', ...rest] = displayName.split(/\s+/).filter(Boolean)
  const created = user.metadata.creationTime ? new Date(user.metadata.creationTime) : new Date()
  return {
    uid: user.uid,
    email: user.email ?? '',
    firstName,
    lastName: rest.join(' '),
    displayName,
    phone: user.phoneNumber ?? '',
    emailVerified: user.emailVerified,
    marketingConsent: false,
    createdAt: Number.isNaN(created.getTime()) ? new Date().toISOString() : created.toISOString(),
  }
}

/** Firestore belgesini AppUser'a dönüştürür; e-posta ve doğrulama bilgisi Auth'tan (varsa) alınır */
function toAppUser(uid: string, data: unknown, authUser?: User): AppUser {
  const source: Record<string, unknown> = isRecord(data) ? data : {}
  const firstName = readString(source.firstName)
  const lastName = readString(source.lastName)
  return {
    uid,
    email: authUser?.email ?? readString(source.email),
    firstName,
    lastName,
    displayName: readString(source.displayName) || joinName(firstName, lastName),
    phone: readString(source.phone),
    emailVerified: authUser ? authUser.emailVerified : readBoolean(source.emailVerified),
    marketingConsent: readBoolean(source.marketingConsent),
    createdAt: readIsoDate(source.createdAt),
  }
}

function toStoredUser(user: AppUser): StoredUser {
  return {
    email: user.email,
    firstName: user.firstName,
    lastName: user.lastName,
    displayName: user.displayName,
    phone: user.phone,
    emailVerified: user.emailVerified,
    marketingConsent: user.marketingConsent,
    createdAt: user.createdAt,
  }
}

/** `extra` içinden yalnızca profil alanlarını alır (uid yazılamaz), metinleri kırpar */
function pickProfileFields(extra: Partial<AppUser> | undefined): Partial<StoredUser> {
  const patch: Partial<StoredUser> = {}
  if (!extra) return patch
  if (extra.email !== undefined) patch.email = extra.email.trim()
  if (extra.firstName !== undefined) patch.firstName = extra.firstName.trim()
  if (extra.lastName !== undefined) patch.lastName = extra.lastName.trim()
  if (extra.displayName !== undefined) patch.displayName = extra.displayName.trim()
  if (extra.phone !== undefined) patch.phone = extra.phone.trim()
  if (extra.emailVerified !== undefined) patch.emailVerified = extra.emailVerified
  if (extra.marketingConsent !== undefined) patch.marketingConsent = extra.marketingConsent
  if (extra.createdAt !== undefined) patch.createdAt = extra.createdAt
  return patch
}

function applyPatch(base: AppUser, patch: Partial<StoredUser>): AppUser {
  const merged: AppUser = { ...base, ...patch }
  const namesChanged = patch.firstName !== undefined || patch.lastName !== undefined
  if (patch.displayName === undefined && namesChanged) {
    merged.displayName = joinName(merged.firstName, merged.lastName) || merged.displayName
  }
  return merged
}

export async function getUserProfile(uid: string): Promise<AppUser | null> {
  const { db } = requireFirebase()
  const snapshot = await withTimeout(getDoc(doc(db, USERS, uid)))
  return snapshot.exists() ? toAppUser(uid, snapshot.data()) : null
}

/**
 * Kullanıcının `users/{uid}` belgesini garanti eder ve AppUser döndürür.
 * - Belge yoksa Auth bilgileri + `extra` ile oluşturur (kayıt, ilk Google girişi).
 * - Belge varsa ve `extra` verilmişse alanları günceller (kayıt formundaki ad/telefon/izin bilgileri).
 * Yazma gerekiyorsa işlem (transaction) içinde çalışır: oturum dinleyicisi ile kayıt akışı aynı anda çalışsa bile
 * kayıt formundaki bilgiler varsayılan profil tarafından ezilmez. `extra` yoksa ve belge varsa yalnız getDoc yapılır.
 * Aynı kullanıcı için gelen çağrılar SIRAYA alınır: kayıtta oturum dinleyicisi ve signUp aynı anda "belge yok → oluştur"
 * işlemi başlatınca ikinci commit 409 (already-exists) alıp yeniden deneniyor ve tarayıcı konsoluna hata düşüyordu.
 */
const profileQueue = new Map<string, Promise<AppUser>>()

export async function ensureUserProfile(user: User, extra?: Partial<AppUser>): Promise<AppUser> {
  const previous = profileQueue.get(user.uid)
  const run = (previous ? previous.catch(() => undefined) : Promise.resolve()).then(() => runEnsureUserProfile(user, extra))
  profileQueue.set(user.uid, run)
  try {
    return await run
  } finally {
    if (profileQueue.get(user.uid) === run) profileQueue.delete(user.uid)
  }
}

async function runEnsureUserProfile(user: User, extra?: Partial<AppUser>): Promise<AppUser> {
  const { db } = requireFirebase()
  const ref = doc(db, USERS, user.uid)
  const patch = pickProfileFields(extra)
  const hasPatch = Object.keys(patch).length > 0

  // Hızlı yol (Faz 3, UYUM-02): her sayfa yüklemesindeki oturum dinleyicisi çağrısı (`extra` yok) yalnız OKUR —
  // belge varsa tek getDoc yeter; transaction (okuma + commit turu, çakışmada yeniden deneme) yalnız belge yokken
  // veya yazılacak alan varken (kayıt / ilk Google girişi) çalışır. Kuyruk (profileQueue) sıralamayı yine korur.
  if (!hasPatch) {
    const snapshot = await withTimeout(getDoc(ref))
    if (snapshot.exists()) return toAppUser(user.uid, snapshot.data(), user)
  }

  return withTimeout(
    runTransaction(db, async (transaction) => {
      const snapshot = await transaction.get(ref)
      if (snapshot.exists()) {
        const current = toAppUser(user.uid, snapshot.data(), user)
        if (!hasPatch) return current
        const merged = applyPatch(current, patch)
        transaction.set(ref, toPlainData(toStoredUser(merged)), { merge: true })
        return merged
      }
      const profile = applyPatch(profileFromAuthUser(user), patch)
      transaction.set(ref, toPlainData(toStoredUser(profile)))
      return profile
    }),
  )
}

/** Profil sayfasındaki düzenlenebilir alanları günceller (belge yoksa oluşturur) */
export async function updateUserProfile(uid: string, input: ProfileUpdateInput): Promise<void> {
  const { db } = requireFirebase()
  const firstName = input.firstName.trim()
  const lastName = input.lastName.trim()
  await withTimeout(
    setDoc(
      doc(db, USERS, uid),
      {
        firstName,
        lastName,
        displayName: joinName(firstName, lastName),
        phone: input.phone.trim(),
        marketingConsent: input.marketingConsent,
      },
      { merge: true },
    ),
  )
}
