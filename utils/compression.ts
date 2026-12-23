/**
 * Dinamik SSR yanıtlarının sıkıştırma kararı — server/plugins/compression.ts kullanır.
 * Saf fonksiyon: Nitro/h3'e bağımlı değildir, tests/unit/compression.test.ts ile sınanır.
 */

/** Bundan küçük yanıtları sıkıştırmak kazanç sağlamaz */
export const COMPRESSION_MIN_BYTES = 1024

const COMPRESSIBLE_TYPE = /^(?:text\/html|application\/json)/i

export type ResponseEncoding = 'br' | 'gzip'

export interface CompressionContext {
  /** İstek yolu (event.path, sorgu dizgisi dahil) */
  path: string
  /** İsteğin Accept-Encoding başlığı */
  acceptEncoding?: string
  /** İsteğin x-nuxt-error başlığı: Nuxt'ın hata işleyicisinin iç isteğinde dolu gelir */
  nuxtErrorHeader?: string
  /** Yanıtın Content-Type başlığı */
  contentType?: string
  /** Yanıtın Content-Encoding başlığı: doluysa yanıt zaten kodlanmıştır */
  contentEncoding?: string
  /** Yanıt gövdesinin uzunluğu (karakter) */
  bodyLength: number
}

/** Accept-Encoding başlığındaki kabul edilen kodlamalar; `;q=0` ile reddedilenler hariç */
function acceptedEncodings(header: string): Set<string> {
  const accepted = new Set<string>()
  for (const part of header.toLowerCase().split(',')) {
    const [name = '', ...params] = part.split(';').map((piece) => piece.trim())
    const quality = params.find((param) => param.startsWith('q='))
    if (name && !(quality !== undefined && Number(quality.slice(2)) === 0)) accepted.add(name)
  }
  return accepted
}

/**
 * Yanıtın hangi kodlamayla sıkıştırılacağını döndürür (önce br, sonra gzip); sıkıştırılmayacaksa null.
 *
 * Nuxt'ın hata işleyicisi hata sayfasını iç bir istekle çizer: `/__nuxt_error`, `x-nuxt-error` başlığı ve
 * istemcinin Accept-Encoding başlığı ile. Ardından gövdeyi `res.text()` ile metin olarak okur ve iç yanıtın
 * başlıklarını dış yanıta kopyalar. İç yanıt sıkıştırılırsa ikili veri metne çevrilirken bozulur. Dış yanıt
 * "content-encoding: br" ve sıkıştırılmış veriye ait Content-Length ile çözülemeyen bir gövde taşır, tarayıcı da
 * boş sayfada asılı kalır (ör. var olmayan bir ürün için /product/YOK). Bu yüzden iç hata çizimleri sıkıştırılmaz.
 */
export function pickResponseEncoding(context: CompressionContext): ResponseEncoding | null {
  if (context.nuxtErrorHeader || context.path.startsWith('/__nuxt_error')) return null
  if (context.bodyLength < COMPRESSION_MIN_BYTES) return null
  if (context.contentEncoding) return null
  if (!COMPRESSIBLE_TYPE.test(context.contentType ?? '')) return null
  const accepted = acceptedEncodings(context.acceptEncoding ?? '')
  if (accepted.has('br')) return 'br'
  if (accepted.has('gzip')) return 'gzip'
  return null
}
