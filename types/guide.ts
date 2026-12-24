/**
 * Satın alma rehberleri (GET /api/guides, GET /api/guides/:slug) — kaynak: server-api/data/guides.json.
 * Rehber içeriği özgün eğitim metnidir; sayısal örnekler katalogdaki (products.json) değerlerle tutarlıdır.
 * Liste sırası ve satır başlıkları Profilo "Satın Alma Rehberleri" sayfasındaki 13 satırı izler.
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

/** Bölüm sonundaki ilgili sayfa bağlantısı (yalnız site içi yol: /category/..., /brand/..., /buying-guides/..., /faq ...) */
export interface GuideLink {
  label: string
  to: string
}

/**
 * Rehber görseli (bölüm görselleri ve detay bannerı): public/ altındaki yol + dosyanın gerçek piksel boyutu.
 * `alt` bilgi taşıyan görselde açıklamadır; yalnız süs amaçlı görselde boş metin ("") olabilir.
 */
export interface GuideImage {
  src: string
  alt: string
  width: number
  height: number
}

/** Görselli bölümde görselin tarafı (≥720 iki sütunlu satır): 'start' sol, 'end' sağ */
export type GuideMediaSide = 'start' | 'end'

/** Rehberin bir bölümü — `id` sayfa içi çapa (TOC) olarak kullanılır, rehber içinde benzersizdir */
export interface GuideSection {
  id: string
  title: string
  paragraphs: string[]
  /** "İpucu" kutusunda listelenen kısa öneriler */
  tips?: string[]
  table?: GuideTable
  links?: GuideLink[]
  /**
   * Bölüm görselleri: varsa bölüm Profilo'nun metin + görsel satırı olarak çizilir (tek görsel düz, birden çok görsel
   * önceki / sonraki düğmeli kaydırıcı); yoksa yalnız metin.
   */
  images?: GuideImage[]
}

export interface BuyingGuide {
  slug: string
  /** Sayfadaki h1 */
  title: string
  /** <title> için kısa başlık (site adı eki useSeo'da eklenir) */
  seoTitle: string
  /** Meta açıklaması (≤ 160 karakter); `intro` yoksa liste satırında ve detayın giriş paragrafında da kullanılır */
  summary: string
  /** Liste satırının başlığı (Profilo listesindeki kısa ad, ör. "Buzdolapları"); yoksa `title` */
  cardTitle?: string
  /** Liste satırının metni ve detay sayfasının giriş paragrafı; yoksa `summary` */
  intro?: string
  /** Liste satırının bağlantı metni (ör. "Buzdolabı rehberi için tıklayın"); yoksa bileşenin varsayılanı */
  cardCta?: string
  /**
   * Rehberin ilgili olduğu kategori (categories.json'da bulunur; ilgili ürünler bu kategoriden gelir).
   * Klonda karşılığı olmayan konular (davlumbaz, su sebili, televizyon, sıkça sorulan sorular) için `null`:
   * detay sayfası ilgili ürünler bölümünü ve kategori bağlantısını göstermez.
   */
  categorySlug: string | null
  /** Liste satırı görseli: public/ altındaki yol (/images/...) */
  image: string
  imageAlt: string
  imageWidth: number
  imageHeight: number
  /** Detay sayfasında başlığın altındaki tam genişlik banner; yoksa sayfanın varsayılan bannerı */
  banner?: GuideImage
  /**
   * İçindekiler listesinin görünür başlığı (Profilo'da yalnız bazı rehberlerde, ör. bulaşık makinesi ve ocak). Yoksa
   * liste başlıksız çizilir; erişilebilir adı "Bu rehberde" olur.
   */
  tocTitle?: string
  /**
   * Görselli ilk bölümde görselin tarafı (yoksa 'end' = sağ); sonraki görselli bölümler dönüşümlüdür. Profilo'da
   * rehbere göre değişir (ör. çamaşır makinesi rehberi görselle soldan başlar).
   */
  firstMediaSide?: GuideMediaSide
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

/** Liste yanıtındaki özet: bölümler, kontrol listesi, detay bannerı, içindekiler başlığı ve görsel yerleşimi çıkarılır */
export type BuyingGuideSummary = Omit<BuyingGuide, 'sections' | 'checklist' | 'banner' | 'tocTitle' | 'firstMediaSide'>

/** "Bu rehberde" içindekiler öğesi (bölüm çapası) */
export interface GuideTocItem {
  id: string
  title: string
}
