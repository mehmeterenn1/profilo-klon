/**
 * Express API (server-api/) ile Nuxt ön yüzü arasındaki ortak yanıt sözleşmesi.
 * Tüm uçlar başarılı yanıtta `ApiResponse<T>` veya `PaginatedResponse<T>`,
 * hata durumunda `ApiErrorBody` döndürür.
 */

/** Tekil kaynak yanıtı: GET /api/products/:id, GET /api/categories/:slug ... */
export interface ApiResponse<T> {
  data: T
}

/** Liste yanıtlarında sayfalama bilgisi */
export interface PaginationMeta {
  page: number
  limit: number
  total: number
  totalPages: number
  hasNext: boolean
  hasPrev: boolean
}

/** Sayfalı liste yanıtı: GET /api/products, GET /api/search ... */
export interface PaginatedResponse<T, M extends object = Record<never, never>> {
  data: T[]
  meta: PaginationMeta & M
}

/** API'nin döndürebileceği hata kodları (HTTP durum kodlarıyla tutarlı) */
export type ApiErrorCode =
  | 'BAD_REQUEST' // 400
  | 'VALIDATION_ERROR' // 422
  | 'NOT_FOUND' // 404
  | 'METHOD_NOT_ALLOWED' // 405
  | 'INTERNAL_ERROR' // 500

/** Hata yanıtı gövdesi — tüm hatalar bu biçimdedir */
export interface ApiErrorBody {
  error: {
    status: number
    code: ApiErrorCode
    message: string
    /** Alan bazlı doğrulama hataları (örn. { email: 'Geçerli bir e-posta girin' }) */
    details?: Record<string, string>
  }
}

/** GET /api/health */
export interface HealthStatus {
  status: 'ok'
  uptime: number
  counts: Record<string, number>
}
