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

/**
 * Detay sayfasının Profilo şablonu: 'classic' eski şablon (mavi başlık, altında tam genişlik banner, 1050px sütun),
 * 'spotlight' yeni şablon (tam genişlik kahraman görseli, üstünde beyaz başlık kutusu, 1304px içerik).
 */
export type GuideTemplate = 'classic' | 'spotlight'

/**
 * Bölümün düzeyi (yalnız 'spotlight' şablonda; yoksa kendi başına bir bölüm — h2, sekme çubuğunda bir sekme):
 * 'group' altındaki satırları toplayan büyük başlık (sayfa başlığı ölçüsünde h2; metni olmayabilir), 'sub' üstündeki
 * bölümün alt satırı (h3; sekme çubuğunda yer almaz).
 */
export type GuideSectionLevel = 'group' | 'sub'

/** Rehberin bir bölümü — `id` sayfa içi çapa (TOC) olarak kullanılır, rehber içinde benzersizdir */
export interface GuideSection {
  id: string
  title: string
  level?: GuideSectionLevel
  /** Yalnız `level: 'group'` bölümünde boş olabilir */
  paragraphs: string[]
  /** Paragrafların altındaki maddeler (turuncu noktalı liste) */
  bullets?: string[]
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

/** Yeni şablonda rehberin sonundaki yönlendirme kartı (FeatureSlider'da çizilir); `to` yalnız site içi yol */
export interface GuideTeaser {
  title: string
  text: string
  image: string
  to: string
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
  /** Liste satırının metni ve (giriş bölümü varsa) detay sayfasının giriş paragrafı; yoksa `summary` */
  intro?: string
  /**
   * Detaydaki giriş bölümünün başlığı; yoksa bütün rehberlerin ortak başlığı kullanılır. `null`: detayda giriş bölümü
   * ve içindekiler yoktur, sayfa doğrudan satırlarla başlar (Profilo'da ankastre / solo farkı ve SSS sayfaları).
   */
  introTitle?: string | null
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
  /** Detay sayfasının Profilo şablonu; yoksa 'classic' */
  template?: GuideTemplate
  /**
   * Detay sayfasının başlık görseli: 'classic' şablonda başlığın altındaki tam genişlik banner (doğal oranında; yoksa
   * sayfanın varsayılan bannerı), 'spotlight' şablonda kahraman görseli (zorunlu).
   */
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
  /** Satın almadan önce kontrol listesi (boş dizi: bölüm çizilmez) */
  checklist: string[]
  /** Yeni şablonda rehberin sonundaki yönlendirme kartları (Profilo'da buzdolabı, derin dondurucu ve kurutma makinesi) */
  teasers?: GuideTeaser[]
}

/** Liste yanıtındaki özet: bölümler, kontrol listesi ve yalnız detay sayfasını ilgilendiren alanlar çıkarılır */
export type BuyingGuideSummary = Omit<
  BuyingGuide,
  'sections' | 'checklist' | 'teasers' | 'introTitle' | 'template' | 'banner' | 'tocTitle' | 'firstMediaSide'
>

/** "Bu rehberde" içindekiler öğesi (bölüm çapası) */
export interface GuideTocItem {
  id: string
  title: string
}
