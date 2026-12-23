import { describe, expect, it } from 'vitest'
import { COMPRESSION_MIN_BYTES, pickResponseEncoding, type CompressionContext } from '../../utils/compression'

const HTML_PAGE: CompressionContext = {
  path: '/category/camasir-makinesi',
  acceptEncoding: 'gzip, deflate, br, zstd',
  contentType: 'text/html;charset=utf-8',
  bodyLength: 190_000,
}

describe('pickResponseEncoding', () => {
  it('tarayıcı ikisini de kabul ediyorsa br, yalnız gzip kabul ediyorsa gzip seçer', () => {
    expect(pickResponseEncoding(HTML_PAGE)).toBe('br')
    expect(pickResponseEncoding({ ...HTML_PAGE, acceptEncoding: 'gzip, deflate' })).toBe('gzip')
    expect(pickResponseEncoding({ ...HTML_PAGE, path: '/faq/_payload.json', contentType: 'application/json' })).toBe('br')
  })

  it('kodlama istenmediyse, desteklenmiyorsa veya ;q=0 ile reddedildiyse sıkıştırmaz', () => {
    expect(pickResponseEncoding({ ...HTML_PAGE, acceptEncoding: undefined })).toBeNull()
    expect(pickResponseEncoding({ ...HTML_PAGE, acceptEncoding: 'identity' })).toBeNull()
    expect(pickResponseEncoding({ ...HTML_PAGE, acceptEncoding: 'zstd, deflate' })).toBeNull()
    expect(pickResponseEncoding({ ...HTML_PAGE, acceptEncoding: 'br;q=0, gzip;q=0.8' })).toBe('gzip')
    expect(pickResponseEncoding({ ...HTML_PAGE, acceptEncoding: 'BR;Q=0' })).toBeNull()
  })

  it('küçük gövdeyi, sıkıştırılamayan türü ve zaten kodlanmış yanıtı olduğu gibi bırakır', () => {
    expect(pickResponseEncoding({ ...HTML_PAGE, bodyLength: COMPRESSION_MIN_BYTES - 1 })).toBeNull()
    expect(pickResponseEncoding({ ...HTML_PAGE, bodyLength: COMPRESSION_MIN_BYTES })).toBe('br')
    expect(pickResponseEncoding({ ...HTML_PAGE, contentType: 'application/xml' })).toBeNull()
    expect(pickResponseEncoding({ ...HTML_PAGE, contentType: undefined })).toBeNull()
    expect(pickResponseEncoding({ ...HTML_PAGE, contentEncoding: 'gzip' })).toBeNull()
  })

  it("Nuxt'ın hata sayfasını çizen iç isteği sıkıştırmaz (bozuk br gövdesi → boş 404 sayfası gerilemesi)", () => {
    const internal = { ...HTML_PAGE, path: '/__nuxt_error?url=/product/YOK&statusCode=404&statusMessage=Not+Found' }
    expect(pickResponseEncoding({ ...internal, nuxtErrorHeader: 'true' })).toBeNull()
    expect(pickResponseEncoding(internal)).toBeNull()
    expect(pickResponseEncoding({ ...HTML_PAGE, nuxtErrorHeader: 'true' })).toBeNull()
  })
})
