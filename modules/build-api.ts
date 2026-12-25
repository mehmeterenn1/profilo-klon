/**
 * build-api — `nuxt build` ve `nuxt generate` sırasında Express katalog API'sini ayakta tutan yerel Nuxt modülü
 * (Nuxt `modules/` klasörünü kendiliğinden yükler).
 *
 * Neden? Statik sayfalar (SSG) verilerini derleme sırasında API'den çeker. API kapalıyken bu sayfalar "yüklenemedi"
 * görünümüyle donar, komut da hata vermeden biter.
 *
 * - API açıksa ona dokunulmaz. Kapalıysa ve adresi bu bilgisayardaysa aynı süreçte başlatılır, derleme bitince kapatılır;
 *   ayrı süreç açılmadığı için yarıda kesilen derlemenin ardında çalışan API kalmaz.
 * - Adres başka bir sunucudaysa ve yanıt vermiyorsa derleme açıklayıcı bir hatayla durur.
 * - `nuxt dev`, `nuxt prepare` ve `nuxt preview` bu modülden etkilenmez: orada API ayrı başlatılır (package.json).
 */
import type { Server } from 'node:http'
import { defineNuxtModule, useLogger } from 'nuxt/kit'

const LOCAL_HOSTS = ['localhost', '127.0.0.1', '[::1]']
const HEALTH_TIMEOUT_MS = 3000

async function isApiUp(base: string): Promise<boolean> {
  try {
    const response = await fetch(`${base}/health`, { signal: AbortSignal.timeout(HEALTH_TIMEOUT_MS) })
    return response.ok
  } catch {
    return false
  }
}

async function startApi(port: number): Promise<Server> {
  const { createApp } = await import('../server-api/app')
  return await new Promise<Server>((resolve, reject) => {
    // Express 5 dinleme hatasını da (ör. port kullanımda) bu geri çağrıya verir
    const server = createApp({ delayMs: 0 }).listen(port, (error?: NodeJS.ErrnoException) => {
      if (!error) resolve(server)
      else if (error.code === 'EADDRINUSE') reject(new Error(`${port} portunu başka bir program kullanıyor; katalog API'si başlatılamadı.`))
      else reject(error)
    })
  })
}

export default defineNuxtModule({
  meta: { name: 'build-api' },
  setup(_options, nuxt) {
    if (nuxt.options.dev || nuxt.options._prepare) return

    const logger = useLogger('build-api')
    const base = String(process.env.NUXT_PUBLIC_API_BASE || nuxt.options.runtimeConfig.public.apiBase).replace(/\/+$/, '')

    nuxt.hook('build:before', async () => {
      if (await isApiUp(base)) {
        logger.info(`Katalog API'si açık: ${base}`)
        return
      }
      const { hostname, port } = new URL(base)
      if (!LOCAL_HOSTS.includes(hostname)) {
        throw new Error(`Katalog API'si yanıt vermiyor: ${base}. Statik sayfalar verisiz üretilmesin diye derleme durduruldu.`)
      }

      const server = await startApi(Number(port) || 80)
      // Nuxt `close` kancasını statik sayfalar üretildikten sonra çağırır
      nuxt.hook('close', () => {
        server.close()
        server.closeAllConnections()
      })
      if (!(await isApiUp(base))) throw new Error(`Katalog API'si başlatıldı ama ${base}/health yanıt vermiyor.`)
      logger.info(`Katalog API'si derleme için başlatıldı: ${base}`)
    })
  },
})
