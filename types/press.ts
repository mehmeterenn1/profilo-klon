/** Basın bültenleri (GET /api/press) — kaynak: server-api/data/press.json; metinler eğitim amaçlı örnek içeriktir. */
import type { GuideLink } from './guide'

export interface PressRelease {
  slug: string
  /** Yayın tarihi (YYYY-MM-DD) */
  date: string
  title: string
  paragraphs: string[]
  /** İlgili sayfa bağlantısı (yalnız site içi yol) */
  link?: GuideLink
}

/** Bülten arama aralığı (URL: /press?from=YYYY-MM&to=YYYY-MM); boş metin sınır yok demektir */
export interface PressFilters {
  from: string
  to: string
}

/** GET /api/press yanıtındaki ek meta */
export interface PressMeta {
  /** Bülten bulunan yıllar (yeniden eskiye): yıl seçim kutuları için */
  years: number[]
}
