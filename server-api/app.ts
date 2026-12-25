/**
 * Express uygulama fabrikası — dinleme yapmaz (index.ts başlatır), böylece supertest ile doğrudan test edilir.
 *
 * Ortam değişkenleri (createApp çağrıldığı anda okunur):
 *  - API_CORS_ORIGIN : virgüllü izinli kaynaklar (vars. http://localhost:*,http://127.0.0.1:* → bu bilgisayarın bütün portları)
 *  - API_DELAY_MS    : > 0 ise her yanıta yapay gecikme (skeleton durumlarını göstermek için; /api/health hariç)
 *
 * `options.delayMs` verilirse API_DELAY_MS okunmaz (modules/build-api.ts derlemeyi gecikmesiz çalıştırır).
 */
import cors from 'cors'
import express from 'express'
import type { Express, NextFunction, Request, Response } from 'express'
import type { ApiErrorBody } from '../types'
import { ApiError, isRecord, notFound } from './lib/http'
import { applicationsRouter } from './routes/applications'
import { bannersRouter } from './routes/banners'
import { brandsRouter } from './routes/brands'
import { campaignsRouter } from './routes/campaigns'
import { categoriesRouter } from './routes/categories'
import { commerceRouter } from './routes/commerce'
import type { StoredContactMessage } from './routes/contact'
import { contactRouter } from './routes/contact'
import { faqRouter } from './routes/faq'
import { guidesRouter } from './routes/guides'
import { healthRouter } from './routes/health'
import { navigationRouter } from './routes/navigation'
import { pressRouter } from './routes/press'
import { productsRouter } from './routes/products'
import { searchRouter } from './routes/search'
import { createServiceRequestStore } from './lib/service-requests'
import { serviceRequestsRouter } from './routes/service-requests'
import { spotlightsRouter } from './routes/spotlights'
import { storesRouter } from './routes/stores'

/** 3000 doluysa Nuxt başka bir porta geçer; `:*` sayesinde site o adresten de API'ye ulaşır */
export const DEFAULT_CORS_ORIGINS = ['http://localhost:*', 'http://127.0.0.1:*']
const MAX_DELAY_MS = 10_000

export function parseCorsOrigins(value: string | undefined): string[] {
  const origins = (value ?? '')
    .split(',')
    .map((origin) => origin.trim().replace(/\/+$/, ''))
    .filter((origin) => origin !== '')
  return origins.length > 0 ? origins : DEFAULT_CORS_ORIGINS
}

/** Kaynak listede mi? `http://localhost:*` girdisi o adresin bütün portlarını kapsar. */
export function isAllowedOrigin(origin: string, allowed: string[]): boolean {
  const withoutPort = origin.replace(/:\d+$/, '')
  return allowed.some((entry) => entry === origin || entry === `${withoutPort}:*`)
}

export function parseDelay(value: string | undefined): number {
  const parsed = Number(value)
  if (!Number.isFinite(parsed) || parsed <= 0) return 0
  return Math.min(Math.round(parsed), MAX_DELAY_MS)
}

/** body-parser hataları (`type` alanı) ve diğer 4xx hatalarını tanır */
function toClientError(error: unknown): ApiError | null {
  if (!isRecord(error)) return null
  const type = typeof error.type === 'string' ? error.type : ''
  const status = typeof error.status === 'number' ? error.status : typeof error.statusCode === 'number' ? error.statusCode : 0
  if (type === 'entity.parse.failed') return new ApiError(400, 'BAD_REQUEST', 'Geçersiz JSON gövdesi. Lütfen isteği kontrol edin.')
  if (type === 'entity.too.large') return new ApiError(400, 'BAD_REQUEST', 'İstek gövdesi çok büyük (en fazla 100 KB).')
  if (status >= 400 && status < 500) return new ApiError(400, 'BAD_REQUEST', 'Geçersiz istek.')
  return null
}

export function createApp(options: { delayMs?: number } = {}): Express {
  const app = express()
  const allowedOrigins = parseCorsOrigins(process.env.API_CORS_ORIGIN)
  const delayMs = options.delayMs ?? parseDelay(process.env.API_DELAY_MS)
  const contactInbox: StoredContactMessage[] = []
  const serviceRequests = createServiceRequestStore()

  app.disable('x-powered-by')
  app.set('query parser', 'simple')

  app.use(
    cors({
      // Origin başlığı olmayan istekler (curl, SSR, testler) serbest; tarayıcı kaynakları listeye göre
      origin: (origin, callback) => callback(null, origin === undefined || isAllowedOrigin(origin, allowedOrigins)),
      methods: ['GET', 'HEAD', 'POST', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Accept'],
      maxAge: 600,
    }),
  )
  app.use(express.json({ limit: '100kb' }))

  if (delayMs > 0) {
    app.use((req: Request, _res: Response, next: NextFunction) => {
      if (req.path === '/api/health') {
        next()
        return
      }
      setTimeout(next, delayMs)
    })
  }

  const routers = [
    healthRouter(),
    productsRouter(),
    categoriesRouter(),
    brandsRouter(),
    campaignsRouter(),
    bannersRouter(),
    searchRouter(),
    navigationRouter(),
    storesRouter(),
    faqRouter(),
    guidesRouter(),
    spotlightsRouter(),
    pressRouter(),
    commerceRouter(),
    contactRouter(contactInbox),
    serviceRequestsRouter(serviceRequests),
    applicationsRouter(),
  ]
  for (const router of routers) app.use('/api', router)

  // Bilinmeyen rota → 404 JSON
  app.use((req: Request, _res: Response, next: NextFunction) => {
    next(notFound(`İstenen kaynak bulunamadı: ${req.method} ${req.path}`))
  })

  // Merkezi hata işleyici (4 parametre zorunlu — Express hata ara katmanını böyle tanır)
  app.use((error: unknown, _req: Request, res: Response, next: NextFunction) => {
    if (res.headersSent) {
      next(error)
      return
    }
    let apiError: ApiError
    if (error instanceof ApiError) apiError = error
    else {
      const clientError = toClientError(error)
      if (clientError) apiError = clientError
      else {
        console.error('[api] Beklenmeyen hata:', error instanceof Error ? (error.stack ?? error.message) : error)
        apiError = new ApiError(500, 'INTERNAL_ERROR', 'Sunucuda beklenmeyen bir hata oluştu. Lütfen daha sonra tekrar deneyin.')
      }
    }
    if (apiError.allow) res.set('Allow', apiError.allow.join(', '))
    res.set('Cache-Control', 'no-store')
    const body: ApiErrorBody = apiError.toBody()
    res.status(apiError.status).json(body)
  })

  return app
}
