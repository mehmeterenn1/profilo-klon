/**
 * HTTP yardımcıları: tek tip hata sınıfı, yanıt gönderimi ve sorgu parametresi ayrıştırıcıları.
 * Sorgu değerleri `unknown` kabul edilip daraltılır; geçersiz değerler 400 BAD_REQUEST üretir.
 */
import type { NextFunction, Request, RequestHandler, Response } from 'express'
import type { ApiErrorBody, ApiErrorCode, ApiResponse, PaginatedResponse, PaginationMeta } from '../../types'

export class ApiError extends Error {
  readonly status: number
  readonly code: ApiErrorCode
  readonly details?: Record<string, string>
  /** 405 yanıtlarında `Allow` başlığına yazılacak yöntemler */
  readonly allow?: readonly string[]

  constructor(status: number, code: ApiErrorCode, message: string, details?: Record<string, string>, allow?: readonly string[]) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.code = code
    if (details) this.details = details
    if (allow) this.allow = allow
  }

  toBody(): ApiErrorBody {
    return {
      error: {
        status: this.status,
        code: this.code,
        message: this.message,
        ...(this.details ? { details: this.details } : {}),
      },
    }
  }
}

export const badRequest = (message: string, details?: Record<string, string>): ApiError =>
  new ApiError(400, 'BAD_REQUEST', message, details)

export const notFound = (message: string): ApiError => new ApiError(404, 'NOT_FOUND', message)

export const validationError = (details: Record<string, string>, message = 'Lütfen form alanlarını kontrol edin.'): ApiError =>
  new ApiError(422, 'VALIDATION_ERROR', message, details)

/** Rota için desteklenmeyen yöntemlere 405 döndüren işleyici (`router.route(p).get(h).all(methodNotAllowed('GET'))`) */
export function methodNotAllowed(...allowed: string[]): RequestHandler {
  return (req: Request, _res: Response, next: NextFunction) => {
    next(new ApiError(405, 'METHOD_NOT_ALLOWED', `${req.method} yöntemi bu uç için desteklenmiyor. İzin verilenler: ${allowed.join(', ')}.`, undefined, allowed))
  }
}

export function sendData<T>(res: Response, data: T, status = 200): void {
  const body: ApiResponse<T> = { data }
  res.status(status).json(body)
}

export function sendPaginated<T, M extends object = Record<never, never>>(res: Response, data: T[], meta: PaginationMeta & M): void {
  const body: PaginatedResponse<T, M> = { data, meta }
  res.status(200).json(body)
}

/** Katalog GET uçları için önbellek başlığı (hata yanıtlarında hata işleyici `no-store` yazar) */
export const cacheCatalog: RequestHandler = (_req, res, next) => {
  res.set('Cache-Control', 'public, max-age=60')
  next()
}

/** Kişiye/isteğe özel yanıtlar için önbelleği kapatır */
export const noStore: RequestHandler = (_req, res, next) => {
  res.set('Cache-Control', 'no-store')
  next()
}

// ─────────────────────────────────────────────────────────────────────────────
// Sorgu parametreleri
// ─────────────────────────────────────────────────────────────────────────────

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

/** `req.query` değerini (Express 5 "simple" ayrıştırıcı: string | string[]) güvenli bir kayda çevirir */
export function readQuery(req: Request): Record<string, unknown> {
  const query: unknown = req.query
  return isRecord(query) ? query : {}
}

/**
 * Tek değerli metin parametresi. Yoksa / boşsa `undefined`.
 * Aynı parametre birden çok kez gönderilirse (dizi) 400.
 */
export function parseString(value: unknown, name: string): string | undefined {
  if (value === undefined) return undefined
  if (typeof value !== 'string') throw badRequest(`"${name}" parametresi yalnızca bir kez ve metin olarak gönderilmelidir.`)
  const trimmed = value.trim()
  return trimmed === '' ? undefined : trimmed
}

/** Pozitif tam sayı (1..max). Yoksa `fallback`; geçersizse 400. */
export function parsePositiveInt(value: unknown, name: string, options: { fallback: number; max?: number }): number {
  const raw = parseString(value, name)
  if (raw === undefined) return options.fallback
  const max = options.max ?? Number.MAX_SAFE_INTEGER
  const parsed = /^\d+$/.test(raw) ? Number(raw) : Number.NaN
  if (!Number.isSafeInteger(parsed) || parsed < 1 || parsed > max) {
    const range = options.max === undefined ? '1 veya daha büyük' : `1 ile ${options.max} arasında`
    throw badRequest(`"${name}" parametresi ${range} bir tam sayı olmalıdır.`)
  }
  return parsed
}

/** Sayı (ondalık ayırıcı olarak nokta ya da virgül). Yoksa `undefined`; geçersizse 400. */
export function parseNumber(value: unknown, name: string, options: { min?: number; max?: number } = {}): number | undefined {
  const raw = parseString(value, name)
  if (raw === undefined) return undefined
  const normalized = raw.replace(',', '.')
  const parsed = /^-?\d+(\.\d+)?$/.test(normalized) ? Number(normalized) : Number.NaN
  if (!Number.isFinite(parsed)) throw badRequest(`"${name}" parametresi geçerli bir sayı olmalıdır.`)
  if (options.min !== undefined && parsed < options.min) throw badRequest(`"${name}" parametresi en az ${options.min} olmalıdır.`)
  if (options.max !== undefined && parsed > options.max) throw badRequest(`"${name}" parametresi en fazla ${options.max} olabilir.`)
  return parsed
}

/** `true/false` (ve `1/0`). Yoksa `undefined`; başka bir değer 400. */
export function parseBoolean(value: unknown, name: string): boolean | undefined {
  const raw = parseString(value, name)
  if (raw === undefined) return undefined
  const lowered = raw.toLowerCase()
  if (lowered === 'true' || lowered === '1') return true
  if (lowered === 'false' || lowered === '0') return false
  throw badRequest(`"${name}" parametresi "true" ya da "false" olmalıdır.`)
}

/**
 * Virgülle ayrılmış liste (`a,b`) ya da tekrarlanan parametre (`?x=a&x=b`).
 * Değerler kırpılır, boşlar atılır, tekrarlar ayıklanır.
 */
export function parseList(value: unknown, name: string): string[] {
  if (value === undefined) return []
  const parts: unknown[] = Array.isArray(value) ? value : [value]
  const out: string[] = []
  for (const part of parts) {
    if (typeof part !== 'string') throw badRequest(`"${name}" parametresi virgülle ayrılmış metin değerleri içermelidir.`)
    for (const item of part.split(',')) {
      const trimmed = item.trim()
      if (trimmed !== '' && !out.includes(trimmed)) out.push(trimmed)
    }
  }
  return out
}

/** Değerin izin verilen kümede olup olmadığını denetler; değilse 400 */
export function parseEnum<T extends string>(value: unknown, name: string, allowed: readonly T[]): T | undefined {
  const raw = parseString(value, name)
  if (raw === undefined) return undefined
  const match = allowed.find((item) => item === raw)
  if (match === undefined) throw badRequest(`"${name}" için geçersiz değer: "${raw}". Geçerli değerler: ${allowed.join(', ')}.`)
  return match
}
