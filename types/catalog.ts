/**
 * Kategori, marka (seri), kampanya, banner, navigasyon, mağaza ve içerik tipleri
 * — veri kaynağı: Express API
 */
import type { FacetKey, ProductSummary } from './product'

export interface BreadcrumbItem {
  label: string
  /** Son eleman (aktif sayfa) için tanımsız bırakılır */
  to?: string
}

export interface Category {
  slug: string
  name: string
  /** Üst kategori; ana kategorilerde null */
  parentSlug: string | null
  description: string
  seoTitle: string
  seoDescription: string
  /** "Hangi ürünü arıyorsunuz?" kutucuğu / alt kategori görseli */
  image: string
  /**
   * Kategori sayfasındaki "Kategoriler" kutucuğu için beyaz zeminli ürün görseli (Profilo: dekupe ürün fotoğrafı).
   * Yoksa `image` kullanılır.
   */
  tileImage?: string
  order: number
  /** Ana sayfa vitrininde gösterilsin mi */
  showOnHome: boolean
  /** Bu kategoride (alt kategoriler dahil) ürün sayısı */
  productCount: number
  /** Listeleme sayfasında gösterilecek filtreler */
  facetKeys: FacetKey[]
}

export interface CategoryNode extends Category {
  children: CategoryNode[]
}

/** Görsel + metin satırı (MediaTextRow): kategori ve seri sayfalarının tanıtım satırları; görsel sırayla sola / sağa geçer */
export interface FeatureRow {
  title: string
  text: string
  /** `/images/...` altında görsel */
  image: string
  /** Görselin alternatif metni; verilmezse görsel dekoratif sayılır (alt="") */
  imageAlt?: string
  /** Satırın altındaki bağlantı metni ve hedefi (ikisi birlikte verilirse çizilir) */
  linkLabel?: string
  link?: string
}

/** "Kategoriler" kutucuğu: "… Hakkında Bilgi" sayfası, satın alma rehberi, SSS bölümü, hazır filtreli liste ya da komşu kategori */
export interface CategoryLink {
  label: string
  /** Site içi yol ("/spotlight/…", "/buying-guides/…", "/category/…?type=…") */
  to: string
  /** `/images/...` altında görsel (16:9 alana kırpılarak yerleşir) */
  image: string
}

/** Kategori sayfasına özgü içerik (category-content.json); yalnız ayrıntı ucunda döner, listeler küçük kalır */
export interface CategoryContent {
  /** Sayfanın kendi "Kategoriler" kutucukları; alt kategorisi olan sayfada (ankastre) alt kategorilerin önünde çizilir */
  links: CategoryLink[]
  /** Ürün listesinin altındaki tanıtım satırları */
  features: FeatureRow[]
  /** Ürün ızgarasının dördüncü hücresindeki tanıtım kartı (Profilo'da yalnız klima sayfasında) */
  promo?: FeatureRow
}

/** GET /api/categories/:slug */
export interface CategoryDetail extends Category, CategoryContent {
  children: Category[]
  breadcrumb: BreadcrumbItem[]
}

/**
 * Marka = Profilo'nun "Öne Çıkanlar" serileri (Home Connect, XXL, SilentPlus ...).
 * Profilo tek markalı bir üretici sitesi olduğundan gereksinimdeki "marka/mağaza" sayfası
 * bu seri sayfalarıyla karşılanır (bkz. README).
 */
export interface Brand {
  slug: string
  name: string
  tagline: string
  description: string
  heroImage: string
  logoText: string
  highlights: string[]
  productCount: number
  /** İsteğe bağlı tanıtım satırları (BrandHero ile ürün listesi arasında gösterilir) */
  features?: FeatureRow[]
}

export type CampaignChannel = 'online' | 'store' | 'all'

/**
 * Kampanyanın listelendiği yerlerdeki sırası (1'den başlar); null → o listede yer almaz. Profilo'da ana sayfa
 * slider'ı ile kampanyalar sayfası ayrı düzenlenir: üyelikleri de sıraları da farklıdır.
 */
export interface CampaignListing {
  /** Ana sayfa "Öne Çıkan Yenilikler" slider'ı */
  home: number | null
  /** /campaigns sayfasındaki satırlar */
  campaigns: number | null
}

/** GET /api/campaigns?list=… değerleri */
export type CampaignListKey = keyof CampaignListing

export interface Campaign {
  slug: string
  title: string
  summary: string
  description: string
  terms: string[]
  image: string
  heroImage: string
  /** ISO tarih (YYYY-MM-DD) */
  startDate: string
  endDate: string
  channel: CampaignChannel
  /** "Online'a Özel", "5.000 TL İndirim" ... */
  badge: string | null
  /**
   * Kart düğmesinin etiketi ("Hemen Keşfet"). null → kartta düğme çizilmez (Profilo ana sayfa slider'ındaki ve
   * kampanyalar sayfasındaki düğmesiz kartlar); kart yine başlığındaki bağlantıyla kampanya sayfasına gider.
   */
  ctaLabel: string | null
  productIds: string[]
  /** API yanıtında: kapatılmamış ve bitiş günü (dahil) geçmemiş; veri dosyasında yalnız elle kapatma bayrağı */
  isActive: boolean
  /** Ana sayfa slider'ı ve /campaigns sayfasındaki sıra (`?list=home|campaigns`) */
  listing: CampaignListing
}

/** GET /api/campaigns/:slug */
export interface CampaignDetail extends Campaign {
  products: ProductSummary[]
}

export type BannerPlacement = 'home-hero' | 'home-feature' | 'home-promo' | 'campaigns-hero'

export interface Banner {
  id: string
  placement: BannerPlacement
  title: string
  text: string
  image: string
  /** Dar ekran (<720px) görseli; yoksa masaüstü görseli kırpılır */
  mobileImage: string | null
  /** Tablet (720–1199px) görseli — Profilo hero'su bu aralıkta ayrı, kişileri ortalayan bir kırpım kullanır */
  tabletImage: string | null
  ctaLabel: string | null
  link: string
  order: number
}

/** FeatureSlider kartı: bannerın kartta çizilen alanları (ana sayfa bannerı ya da rehber sonundaki yönlendirme kartı) */
export type FeatureSlide = Pick<Banner, 'id' | 'title' | 'text' | 'image' | 'link' | 'ctaLabel'>

/** Header çekmece menüsünün (3 seviyeli) düğümü */
export interface NavItem {
  label: string
  to?: string
  icon?: string
  children?: NavItem[]
}

/** Yetkili satıcı (mağaza) */
export interface DealerStore {
  slug: string
  name: string
  city: string
  district: string
  address: string
  phone: string
  hours: string
  services: string[]
}

export interface FaqItem {
  question: string
  answer: string
}

export interface FaqGroup {
  slug: string
  title: string
  items: FaqItem[]
}

/** Yetkili satıcı filtreleri (URL: /stores?city=&q=) — StoreLocator `update:filters` olayının yükü */
export interface StoreFilters {
  city: string
  q: string
}

/** SSS sayfasında gösterilen soru: API'deki soru/cevap + derin bağlantı kimliği (#kimlik) — utils/faq.ts */
export interface FaqEntry {
  id: string
  question: string
  answer: string
}

/** Başlıklı soru grubu (bölüm kimliği `sss-<grup-slug>`) — utils/faq.ts */
export interface FaqSection {
  id: string
  slug: string
  title: string
  items: FaqEntry[]
}

/** Vurgulama için metin parçası (FaqAccordion `<mark>` çizimi) — utils/faq.ts */
export interface FaqTextSegment {
  text: string
  match: boolean
}

/** GET /api/search/suggestions?q= */
export interface SearchSuggestions {
  query: string
  products: Pick<ProductSummary, 'id' | 'name' | 'image' | 'price' | 'categorySlug'>[]
  categories: Pick<Category, 'slug' | 'name'>[]
  keywords: string[]
}

/** GET /api/search yanıtındaki ek meta */
export interface SearchMeta {
  query: string
  matchedCategories: Pick<Category, 'slug' | 'name'>[]
}

/** POST /api/contact */
export interface ContactInput {
  name: string
  email: string
  phone: string
  subject: string
  message: string
  kvkkAccepted: boolean
}

export interface ContactResult {
  ticketNumber: string
  receivedAt: string
}
