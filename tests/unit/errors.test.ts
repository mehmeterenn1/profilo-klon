import { describe, expect, it } from 'vitest'
import { getApiErrorDetails, getApiErrorMessage, getApiErrorStatus } from '../../utils/errors'

/** ofetch'in FetchError'ına benzeyen sade nesne: API gövdesi `data` alanında */
function fetchError(status: number, body: unknown): Record<string, unknown> {
  return { name: 'FetchError', message: `[GET] "/api/x": ${status}`, status, statusCode: status, response: {}, data: body }
}

/** useAsyncData'nın sardığı NuxtError: özgün hata `cause` alanında */
function nuxtWrapped(cause: unknown): Record<string, unknown> {
  return { name: 'NuxtError', message: 'Hata', statusCode: 500, cause }
}

const VALIDATION_BODY = {
  error: { status: 422, code: 'VALIDATION_ERROR', message: 'Formda hatalı alanlar var.', details: { email: 'Geçerli bir e-posta girin' } },
}

describe('getApiErrorMessage', () => {
  it("API'nin Türkçe hata mesajını döndürür (zincirin derinindeki FetchError dahil)", () => {
    expect(getApiErrorMessage(fetchError(422, VALIDATION_BODY))).toBe('Formda hatalı alanlar var.')
    expect(getApiErrorMessage(nuxtWrapped(fetchError(404, { error: { status: 404, code: 'NOT_FOUND', message: 'Ürün bulunamadı' } })))).toBe(
      'Ürün bulunamadı',
    )
  })

  it("sunucuya hiç ulaşılamadıysa kullanıcıya dönük bağlantı mesajını verir (test ortamında geliştirici ipucu yok)", () => {
    const refused = { name: 'FetchError', message: '[GET] "http://localhost:3001/api/products": <no response> fetch failed', cause: { message: 'connect ECONNREFUSED 127.0.0.1:3001' } }
    const message = getApiErrorMessage(refused)
    expect(message).toBe('Sunucuya şu anda ulaşılamıyor. Bağlantınızı kontrol edip biraz sonra tekrar deneyin.')
    expect(message).not.toContain('npm run api')
  })

  it('iptal edilen isteği bağlantı hatası saymaz, verilen yedek metni döndürür', () => {
    expect(getApiErrorMessage({ name: 'AbortError', message: 'The operation was aborted' }, 'İstek iptal edildi')).toBe('İstek iptal edildi')
  })

  it('tanınmayan hatada varsayılan metne döner; boş API mesajını yok sayar', () => {
    expect(getApiErrorMessage(new Error('beklenmeyen'))).toBe('Bir hata oluştu. Lütfen tekrar deneyin.')
    expect(getApiErrorMessage(fetchError(500, { error: { status: 500, message: '   ' } }), 'Yedek')).toBe('Yedek')
    expect(getApiErrorMessage(null)).toBe('Bir hata oluştu. Lütfen tekrar deneyin.')
  })

  it('kendine dönen cause zincirinde takılmaz', () => {
    const loop: Record<string, unknown> = { name: 'Error', message: 'döngü' }
    loop.cause = loop
    expect(getApiErrorMessage(loop, 'Yedek')).toBe('Yedek')
  })
})

describe('getApiErrorStatus', () => {
  it('API gövdesindeki durumu, yoksa statusCode/status alanını döndürür', () => {
    expect(getApiErrorStatus(fetchError(422, VALIDATION_BODY))).toBe(422)
    expect(getApiErrorStatus({ name: 'NuxtError', statusCode: 404, message: 'Bulunamadı' })).toBe(404)
  })

  it('bağlantı hatasında ve belirlenemeyen durumda null döndürür', () => {
    expect(getApiErrorStatus({ name: 'FetchError', message: 'fetch failed' })).toBeNull()
    expect(getApiErrorStatus('metin')).toBeNull()
  })
})

describe('getApiErrorDetails', () => {
  it('422 yanıtındaki alan hatalarını döndürür; metin olmayan ayrıntıları kabul etmez', () => {
    expect(getApiErrorDetails(nuxtWrapped(fetchError(422, VALIDATION_BODY)))).toEqual({ email: 'Geçerli bir e-posta girin' })
    expect(getApiErrorDetails(fetchError(422, { error: { status: 422, message: 'Hatalı', details: { email: 3 } } }))).toBeNull()
    expect(getApiErrorDetails(new Error('yok'))).toBeNull()
  })
})
