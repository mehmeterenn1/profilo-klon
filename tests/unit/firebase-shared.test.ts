import { describe, expect, it } from 'vitest'
import {
  ServiceError,
  TIMEOUT_MESSAGE,
  configureFirebase,
  getErrorCode,
  isFirebaseConfigured,
  mapAuthError,
  mapFirestoreError,
  toPlainData,
  withTimeout,
} from '../../services/firebase-shared'

const EMPTY_CONFIG = { apiKey: '', authDomain: '', projectId: '', storageBucket: '', messagingSenderId: '', appId: '' }

describe('Firebase yapılandırma kaydı (SDK yüklemeden)', () => {
  it('yapılandırma yokken veya apiKey/projectId boşken yapılandırılmamış sayılır', () => {
    expect(isFirebaseConfigured()).toBe(false)
    configureFirebase({ config: { ...EMPTY_CONFIG, apiKey: '  ', projectId: 'demo-profilo' }, useEmulator: true, emulatorHost: '127.0.0.1' })
    expect(isFirebaseConfigured()).toBe(false)
  })

  it('apiKey ve projectId doluysa yapılandırılmış sayılır', () => {
    configureFirebase({ config: { ...EMPTY_CONFIG, apiKey: 'demo-key', projectId: 'demo-profilo' }, useEmulator: true, emulatorHost: '127.0.0.1' })
    expect(isFirebaseConfigured()).toBe(true)
  })
})

describe('hata eşleme', () => {
  it('getErrorCode yalnız metin kodları okur', () => {
    expect(getErrorCode({ code: 'auth/wrong-password' })).toBe('auth/wrong-password')
    expect(getErrorCode({ code: 404 })).toBeNull()
    expect(getErrorCode('hata')).toBeNull()
  })

  it('ServiceError mesajı olduğu gibi gösterilir', () => {
    const error = new ServiceError('app/not-found', 'Adres bulunamadı.')
    expect(mapAuthError(error)).toBe('Adres bulunamadı.')
    expect(mapFirestoreError(error)).toBe('Adres bulunamadı.')
  })

  it('Auth kodları Türkçe mesaja çevrilir; bilinmeyen kodda genel mesaj döner', () => {
    expect(mapAuthError({ code: 'auth/wrong-password' })).toBe('E-posta adresi veya şifre hatalı.')
    expect(mapAuthError({ code: 'auth/invalid-credential' })).toBe('E-posta adresi veya şifre hatalı.')
    expect(mapAuthError({ code: 'auth/email-already-in-use' })).toMatch(/kayıtlı bir hesap/)
    expect(mapAuthError({ code: 'auth/bilinmeyen' })).toMatch(/hata oluştu/)
    expect(mapAuthError(new Error('ağ'))).toMatch(/hata oluştu/)
  })

  it('auth/ dışındaki kodlar Firestore eşlemesine düşer', () => {
    expect(mapAuthError({ code: 'permission-denied' })).toMatch(/yetkiniz bulunmuyor/)
  })

  it('Firestore kodundaki firestore/ öneki yok sayılır; bilinmeyen kodda verilen varsayılan döner', () => {
    expect(mapFirestoreError({ code: 'firestore/unavailable' })).toBe(TIMEOUT_MESSAGE)
    expect(mapFirestoreError({ code: 'unauthenticated' })).toMatch(/tekrar giriş/)
    expect(mapFirestoreError({ code: 'aborted' }, 'Varsayılan')).toBe('Varsayılan')
  })
})

describe('withTimeout', () => {
  it('süresi içinde çözülen sözü geçirir', async () => {
    await expect(withTimeout(Promise.resolve('tamam'), 50)).resolves.toBe('tamam')
  })

  it("süre dolunca ServiceError('app/timeout') ile reddeder", async () => {
    const never = new Promise<string>(() => {})
    const result = withTimeout(never, 5, 'Zaman aşımı')
    await expect(result).rejects.toBeInstanceOf(ServiceError)
    await expect(result).rejects.toMatchObject({ code: 'app/timeout', message: 'Zaman aşımı' })
  })
})

describe('toPlainData', () => {
  it("undefined alanları atar (Firestore undefined kabul etmez)", () => {
    expect(toPlainData({ a: 1, b: undefined, c: { d: undefined, e: 'x' } })).toEqual({ a: 1, c: { e: 'x' } })
  })
})
