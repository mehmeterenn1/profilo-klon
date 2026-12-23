/**
 * Üretim sunucusunda (nuxt build → node .output/server, `npm run preview`) SSR HTML ve `_payload.json` yanıtlarını sıkıştırır.
 *
 * - Statik dosyalar (`/_nuxt/*.js`, `*.css`, prerender edilmiş HTML) build sırasında `nitro.compressPublicAssets` ile .br/.gz
 *   olarak üretilir ve Nitro'nun statik dosya sunucusu bunları doğrudan gönderir; bu eklenti yalnız dinamik yanıtları kapsar.
 * - Gerçek bir dağıtımda bu iş genellikle ters vekil sunucuya / CDN'e bırakılır; yerel önizleme ve Lighthouse ölçümünün
 *   gerçekçi olması için burada yapılır. Geliştirme modunda ve prerender sırasında devre dışıdır.
 * - Karar (hangi yanıt, hangi kodlama) utils/compression.ts → pickResponseEncoding'dedir. Nuxt'ın hata sayfasını çizen
 *   iç istek bilerek sıkıştırılmaz; nedeni orada açıklanır. Hata sayfaları bu yüzden sıkıştırmasız gider.
 * - Express katalog API'si (`server-api/`, port 3001) bu eklentiden etkilenmez.
 */
import { brotliCompressSync, constants, gzipSync } from 'node:zlib'
import {
  appendResponseHeader,
  getRequestHeader,
  getResponseHeader,
  removeResponseHeader,
  setResponseHeader,
} from 'h3'
import { defineNitroPlugin } from 'nitropack/runtime'
import { pickResponseEncoding } from '../../utils/compression'

/** Node başlık değeri (string | string[] | number) → tek metin */
function headerText(value: string | string[] | number | undefined): string | undefined {
  if (value === undefined) return undefined
  return Array.isArray(value) ? value.join(', ') : String(value)
}

export default defineNitroPlugin((nitroApp) => {
  if (import.meta.dev || import.meta.prerender) return

  nitroApp.hooks.hook('beforeResponse', (event, response) => {
    const body = response.body
    if (typeof body !== 'string') return

    const encoding = pickResponseEncoding({
      path: event.path,
      acceptEncoding: getRequestHeader(event, 'accept-encoding'),
      nuxtErrorHeader: getRequestHeader(event, 'x-nuxt-error'),
      contentType: headerText(getResponseHeader(event, 'content-type')),
      contentEncoding: headerText(getResponseHeader(event, 'content-encoding')),
      bodyLength: body.length,
    })
    if (!encoding) return

    response.body =
      encoding === 'br'
        ? // Kalite 5: dinamik yanıt için hız/oran dengesi (11 çok yavaş)
          brotliCompressSync(body, { params: { [constants.BROTLI_PARAM_QUALITY]: 5 } })
        : gzipSync(body, { level: 6 })
    setResponseHeader(event, 'content-encoding', encoding)
    appendResponseHeader(event, 'vary', 'Accept-Encoding')
    removeResponseHeader(event, 'content-length')
  })
})
