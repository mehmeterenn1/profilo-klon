/**
 * Satın alma rehberleri (GET /api/guides, GET /api/guides/:slug) — kaynak: server-api/data/guides.json.
 * Rehber içeriği özgün eğitim metnidir; sayısal örnekler katalogdaki (products.json) değerlerle tutarlıdır.
 */

/** Bölüm içi karşılaştırma tablosu (`<table>` + `<caption>` + `th scope` olarak çizilir) */
export interface GuideTable {
  /** Tablonun ne gösterdiğini anlatan başlık (ekran okuyucular için `<caption>`) */
  caption: string
  /** Sütun başlıkları; ilk sütun satır başlığıdır (`th scope="row"`) */
  columns: string[]
  /** Her satır `columns` ile aynı uzunluktadır */
  rows: string[][]
}

/** Bölüm sonundaki ilgili sayfa bağlantısı (yalnız site içi yol: /category/..., /brand/...) */
export interface GuideLink {
  label: string
  to: string
}

/** Rehberin bir bölümü — `id` sayfa içi çapa (TOC) olarak kullanılır, rehber içinde benzersizdir */
export interface GuideSection {
  id: string
  title: string
  paragraphs: string[]
  /** "İpucu" kutusunda listelenen kısa öneriler */
  tips?: string[]
  table?: GuideTable
  links?: GuideLink[]
}

export interface BuyingGuide {
  slug: string
  /** Sayfadaki h1 */
  title: string
  /** <title> için kısa başlık (site adı eki useSeo'da eklenir) */
  seoTitle: string
  /** Kart ve meta açıklaması (≤ 160 karakter) */
  summary: string
  /** Rehberin ilgili olduğu kategori (categories.json'da bulunur; ilgili ürünler bu kategoriden gelir) */
  categorySlug: string
  /** public/ altındaki görsel yolu (/images/...) */
  image: string
  imageAlt: string
  imageWidth: number
  imageHeight: number
  /** Tahmini okuma süresi (dakika) — veriden gelir, istemcide hesaplanmaz (SSG deterministik kalsın) */
  readingMinutes: number
  /** Son güncelleme tarihi (YYYY-MM-DD) */
  updatedAt: string
  /** Liste sırası (artan, benzersiz) */
  order: number
  sections: GuideSection[]
  /** Satın almadan önce kontrol listesi */
  checklist: string[]
}

/** Liste yanıtındaki özet: bölümler ve kontrol listesi çıkarılır */
export type BuyingGuideSummary = Omit<BuyingGuide, 'sections' | 'checklist'>

/** "Bu rehberde" içindekiler öğesi (bölüm çapası) */
export interface GuideTocItem {
  id: string
  title: string
}
