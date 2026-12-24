/**
 * Çerez tercihleri (CookieBanner organizması).
 * localStorage anahtarı: STORAGE_KEYS.cookieConsent ('profilo:cookie-consent').
 * Değer `null` (ya da kayıt yok) → karar verilmemiş, çerez bandı gösterilir.
 * Footer'da Profilo'daki gibi ayrı bir "Çerez Ayarları" bağlantısı yoktur; /privacy#cerez-politikasi bölümündeki
 * "Çerez tercihlerimi değiştir" düğmesi aynı anahtarı `null` yaparak bandı yeniden açar.
 */

/** Çerez kategorileri; `necessary` her zaman açıktır */
export type CookieCategory = 'necessary' | 'functional' | 'performance' | 'marketing'

/** Kullanıcının isteğe bağlı olarak açıp kapatabildiği kategoriler */
export type OptionalCookieCategory = Exclude<CookieCategory, 'necessary'>

/** Kaydedilen karar — biçim sabittir: { necessary: true, functional, performance, marketing, decidedAt (ISO) } */
export interface CookieConsent {
  necessary: true
  functional: boolean
  performance: boolean
  marketing: boolean
  /** Kararın verildiği an (ISO 8601) */
  decidedAt: string
}
