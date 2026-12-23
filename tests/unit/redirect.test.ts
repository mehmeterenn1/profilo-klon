import { describe, expect, it } from 'vitest'
import { resolveSafeRedirect } from '../../utils/redirect'

describe('resolveSafeRedirect', () => {
  it('site içi yolları (sorgu ve çapa dahil) olduğu gibi döndürür', () => {
    expect(resolveSafeRedirect('/account')).toBe('/account')
    expect(resolveSafeRedirect('/account/orders')).toBe('/account/orders')
    expect(resolveSafeRedirect('/product/CGK264Y0TR?tab=yorumlar#reviews')).toBe('/product/CGK264Y0TR?tab=yorumlar#reviews')
    expect(resolveSafeRedirect('/')).toBe('/')
  })

  it('dizi gelirse (tekrarlanan sorgu parametresi) ilk değeri kullanır', () => {
    expect(resolveSafeRedirect(['/cart', '/account'])).toBe('/cart')
    expect(resolveSafeRedirect([])).toBeNull()
  })

  it('metin olmayan ve boş değerleri reddeder', () => {
    expect(resolveSafeRedirect(undefined)).toBeNull()
    expect(resolveSafeRedirect(null)).toBeNull()
    expect(resolveSafeRedirect('')).toBeNull()
    expect(resolveSafeRedirect(42)).toBeNull()
    expect(resolveSafeRedirect({ path: '/account' })).toBeNull()
  })

  it('dış ve protokol göreli adresleri reddeder (açık yönlendirme)', () => {
    expect(resolveSafeRedirect('https://evil.example')).toBeNull()
    expect(resolveSafeRedirect('//evil.example')).toBeNull()
    expect(resolveSafeRedirect('/\\evil.example')).toBeNull()
    expect(resolveSafeRedirect('javascript:alert(1)')).toBeNull()
    expect(resolveSafeRedirect('account')).toBeNull()
  })

  it('boşluk, kontrol karakteri veya ters bölü içeren yolları reddeder', () => {
    expect(resolveSafeRedirect('/\t/evil.example')).toBeNull()
    expect(resolveSafeRedirect('/\n/evil.example')).toBeNull()
    expect(resolveSafeRedirect('/account orders')).toBeNull()
    expect(resolveSafeRedirect('/account\\orders')).toBeNull()
  })

  it('misafir sayfalarına geri dönüşü (harf duyarsız) reddeder', () => {
    expect(resolveSafeRedirect('/login')).toBeNull()
    expect(resolveSafeRedirect('/login?redirect=/account')).toBeNull()
    expect(resolveSafeRedirect('/register')).toBeNull()
    expect(resolveSafeRedirect('/forgot-password')).toBeNull()
    expect(resolveSafeRedirect('/LOGIN')).toBeNull()
    expect(resolveSafeRedirect('/register/extra')).toBeNull()
  })

  it('misafir sayfasıyla yalnızca öneki aynı olan yolları kabul eder', () => {
    expect(resolveSafeRedirect('/login-help')).toBe('/login-help')
    expect(resolveSafeRedirect('/registered')).toBe('/registered')
  })
})
