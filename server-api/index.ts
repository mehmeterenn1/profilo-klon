/**
 * Express katalog API'sini başlatır: `npm run api` (tsx watch) / `npm run api:start`.
 * .env varsa process.loadEnvFile() ile okunur (API_PORT, API_DELAY_MS, API_CORS_ORIGIN).
 * createApp() ortam değişkenlerini çağrıldığı anda okuduğu için statik import güvenlidir.
 */
import { createApp, parseCorsOrigins, parseDelay } from './app'
import { getDataCounts } from './lib/data'

try {
  process.loadEnvFile()
} catch {
  // .env yoksa varsayılanlarla devam edilir
}

const port = Number(process.env.API_PORT) || 3001

// Express 5 dinleme hatasını da (ör. port kullanımda) bu geri çağrıya verir
const server = createApp().listen(port, (error?: NodeJS.ErrnoException) => {
  if (error) {
    if (error.code === 'EADDRINUSE') console.error(`[api] ${port} portu kullanımda. API_PORT ile başka bir port seçin.`)
    else console.error('[api] Sunucu başlatılamadı:', error)
    process.exit(1)
  }
  const summary = Object.entries(getDataCounts())
    .map(([name, count]) => `${name}: ${count}`)
    .join(', ')
  console.log(`[api] Veri yüklendi → ${summary}`)
  console.log(`[api] Profilo katalog API'si hazır: http://localhost:${port}/api`)
  console.log(`[api] CORS: ${parseCorsOrigins(process.env.API_CORS_ORIGIN).join(', ')}`)
  const delay = parseDelay(process.env.API_DELAY_MS)
  if (delay > 0) console.log(`[api] Yapay gecikme etkin: ${delay} ms`)
})

function shutdown(signal: string): void {
  console.log(`[api] ${signal} alındı, kapatılıyor...`)
  server.close(() => process.exit(0))
  setTimeout(() => process.exit(0), 2000).unref()
}

process.on('SIGINT', () => shutdown('SIGINT'))
process.on('SIGTERM', () => shutdown('SIGTERM'))
