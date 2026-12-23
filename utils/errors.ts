/**
 * API hata yardımcıları — saf fonksiyonlar (Nuxt auto-import'una güvenmez).
 *
 * Express API tüm hataları `ApiErrorBody` ({ error: { status, code, message, details? } }) biçiminde döndürür.
 * ofetch bu gövdeyi `FetchError.data` alanına koyar; useAsyncData hatayı NuxtError'a sarar (data korunur,
 * özgün hata `cause` olur, SSR yükünden canlanan hatada yalnız statusCode/message/data kalır).
 * Bu yüzden hata zinciri (error → cause → …) yapısal olarak taranır; `instanceof` kullanılmaz.
 */
import type { ApiErrorBody, ApiErrorCode } from '../types'

const DEFAULT_MESSAGE = 'Bir hata oluştu. Lütfen tekrar deneyin.'
/** API'ye hiç ulaşılamadığında kullanıcıya gösterilen metin; geliştirme modunda (import.meta.dev) API'yi başlatma ipucu eklenir. */
const NETWORK_MESSAGE = 'Sunucuya şu anda ulaşılamıyor. Bağlantınızı kontrol edip biraz sonra tekrar deneyin.'
const NETWORK_DEV_HINT = ' (Geliştirici notu: Express API çalışmıyor olabilir — npm run api)'

/** Sunucuya hiç ulaşılamadığını gösteren hata metinleri (Node fetch, tarayıcılar, ofetch) */
const NETWORK_PATTERN =
  /<no response>|fetch failed|failed to fetch|networkerror|network request failed|load failed|econnrefused|econnreset|enotfound|etimedout|timeout/i

const API_ERROR_CODES: readonly ApiErrorCode[] = [
  'BAD_REQUEST',
  'VALIDATION_ERROR',
  'NOT_FOUND',
  'METHOD_NOT_ALLOWED',
  'INTERNAL_ERROR',
]

type ApiErrorPayload = ApiErrorBody['error']
type ErrorLike = Record<string, unknown>

function isRecord(value: unknown): value is ErrorLike {
  return typeof value === 'object' && value !== null
}

function isApiErrorCode(value: unknown): value is ApiErrorCode {
  return API_ERROR_CODES.some((code) => code === value)
}

function isStringRecord(value: unknown): value is Record<string, string> {
  return isRecord(value) && Object.values(value).every((entry) => typeof entry === 'string')
}

/** error, error.cause, error.cause.cause … (en fazla 5 halka, döngüye karşı korumalı) */
function errorChain(error: unknown): ErrorLike[] {
  const chain: ErrorLike[] = []
  let current: unknown = error
  while (isRecord(current) && chain.length < 5 && !chain.includes(current)) {
    chain.push(current)
    current = current.cause
  }
  return chain
}

/** Hata halkasındaki ApiErrorBody gövdesini okur (FetchError.data veya NuxtError.data) */
function readApiError(candidate: ErrorLike): ApiErrorPayload | null {
  const data = candidate.data
  if (!isRecord(data) || !isRecord(data.error)) return null
  const { status, code, message, details } = data.error
  if (typeof message !== 'string' || message.trim() === '') return null
  return {
    status: typeof status === 'number' ? status : 0,
    code: isApiErrorCode(code) ? code : 'INTERNAL_ERROR',
    message,
    details: isStringRecord(details) ? details : undefined,
  }
}

function isAborted(candidate: ErrorLike): boolean {
  if (candidate.name === 'AbortError') return true
  return typeof candidate.message === 'string' && /\baborted\b/i.test(candidate.message) && !/timeout/i.test(candidate.message)
}

/** Yanıt alınamayan (bağlantı reddi, DNS, zaman aşımı) hata mı? */
function isNetworkFailure(chain: readonly ErrorLike[]): boolean {
  if (chain.some(isAborted)) return false
  return chain.some((candidate) => {
    if (candidate.name === 'FetchError' && candidate.response === undefined && typeof candidate.status !== 'number') {
      return true
    }
    return typeof candidate.message === 'string' && NETWORK_PATTERN.test(candidate.message)
  })
}

/**
 * Kullanıcıya gösterilecek Türkçe hata mesajı:
 * 1) API'nin döndürdüğü `error.message` (Türkçe), 2) API'ye ulaşılamadıysa bağlantı mesajı, 3) `fallback`.
 */
export function getApiErrorMessage(error: unknown, fallback: string = DEFAULT_MESSAGE): string {
  const chain = errorChain(error)
  for (const candidate of chain) {
    const apiError = readApiError(candidate)
    if (apiError) return apiError.message
  }
  if (isNetworkFailure(chain)) return import.meta.dev ? NETWORK_MESSAGE + NETWORK_DEV_HINT : NETWORK_MESSAGE
  return fallback
}

/** HTTP durum kodu (404, 422 …); sunucuya ulaşılamadıysa veya belirlenemiyorsa null */
export function getApiErrorStatus(error: unknown): number | null {
  const chain = errorChain(error)
  for (const candidate of chain) {
    const apiError = readApiError(candidate)
    if (apiError && apiError.status > 0) return apiError.status
  }
  if (isNetworkFailure(chain)) return null
  for (const candidate of chain) {
    if (typeof candidate.statusCode === 'number' && candidate.statusCode > 0) return candidate.statusCode
    if (typeof candidate.status === 'number' && candidate.status > 0) return candidate.status
  }
  return null
}

/** 422 VALIDATION_ERROR yanıtındaki alan bazlı hatalar (ör. { email: 'Geçerli bir e-posta girin' }); yoksa null */
export function getApiErrorDetails(error: unknown): Record<string, string> | null {
  for (const candidate of errorChain(error)) {
    const apiError = readApiError(candidate)
    if (apiError?.details) return apiError.details
  }
  return null
}
