/**
 * Profilo'nun içerik ("spotlight") sayfaları (GET /api/spotlights, GET /api/spotlights/:slug) — kaynak:
 * server-api/data/spotlights.json. Bütün sayfalar tek şablonla çizilir (pages/spotlight/[slug].vue): kahraman görseli ya
 * da düz başlık → giriş → sırayla içerik blokları. Yeni bir sayfa eklemek için yalnız veri dosyasına kayıt eklenir.
 */
import type { GuideImage, GuideLink } from './guide'

/** Sayfanın menüdeki yeri: 'highlights' Öne Çıkanlar, 'support' Müşteri Hizmetleri, 'world' Profilo Dünyası */
export type SpotlightArea = 'highlights' | 'support' | 'world'

/** Satırdaki "etiket: değer" bilgisi (ör. "Kapsam: Yedek parça ve işçilik") */
export interface SpotlightFact {
  label: string
  value: string
}

/** Metin + görsel satırı; görselli satırlarda görselin tarafı dönüşümlüdür (ilki sağda), görselsiz satır tam genişliktedir */
export interface SpotlightRow {
  title: string
  paragraphs: string[]
  bullets?: string[]
  facts?: SpotlightFact[]
  /** Metnin altındaki bağlantı listesi (yalnız site içi yol) */
  links?: GuideLink[]
  /** Satırın düğmesi (yalnız site içi yol) */
  cta?: GuideLink
  image?: GuideImage
}

/** Dikey (4:5) görselli tanıtım kartı: başlık ve düğme görselin üstündedir */
export interface SpotlightCard {
  title: string
  image: GuideImage
  /** Dikey kırpmada görselin odak noktası (CSS object-position, ör. "20% 50%"); yoksa orta */
  imagePosition?: string
  to: string
}

export interface SpotlightQuestion {
  question: string
  answer: string
}

/** Metin + görsel satırları; `title` verilirse satırları toplayan bölüm başlığıdır */
export interface SpotlightRowsBlock {
  type: 'rows'
  title?: string
  rows: SpotlightRow[]
}

/** Dikey kart kaydırıcısı (mobil 1, tablet 2, masaüstü 3 kart) */
export interface SpotlightCardsBlock {
  type: 'cards'
  title: string
  cards: SpotlightCard[]
}

/** Düz zengin metin bölümü */
export interface SpotlightTextBlock {
  type: 'text'
  title?: string
  paragraphs: string[]
  bullets?: string[]
  links?: GuideLink[]
}

/** Soru-cevap akordeonu */
export interface SpotlightFaqBlock {
  type: 'faq'
  title?: string
  items: SpotlightQuestion[]
}

export type SpotlightBlock = SpotlightRowsBlock | SpotlightCardsBlock | SpotlightTextBlock | SpotlightFaqBlock

export interface SpotlightPage {
  slug: string
  area: SpotlightArea
  /** Sayfadaki h1 (Profilo sayfasının konusu; slogan olan başlıklar yeniden yazılmıştır) */
  title: string
  /** <title> için kısa başlık (site adı eki useSeo'da eklenir) */
  seoTitle: string
  /** Meta açıklaması (≤ 160 karakter) */
  summary: string
  /** Tam genişlik kahraman görseli; yoksa sayfa düz başlıkla başlar */
  hero?: GuideImage
  /** Dar ekranda kırpılan kahraman görselinin odak noktası (CSS object-position, ör. "15% 50%"); yoksa orta */
  heroPosition?: string
  /** Başlığın altındaki giriş paragrafları */
  intro?: string[]
  blocks: SpotlightBlock[]
  /** Sayfa sonundaki küçük açıklama (ör. "örnek içerik", "güncel koşullar için ...") */
  note?: string
  /** Liste sırası (artan, benzersiz) */
  order: number
}

/** Liste yanıtındaki özet (site haritası, prerender listesi ve testler kullanır) */
export type SpotlightSummary = Pick<SpotlightPage, 'slug' | 'area' | 'title' | 'summary' | 'order'>
