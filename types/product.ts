/**
 * Katalog (ürün) tipleri — veri kaynağı: Express API (server-api/data/products.json)
 */

/** AB enerji sınıfı (2021 ölçeği) */
export type EnergyClass = 'A' | 'B' | 'C' | 'D' | 'E' | 'F' | 'G'

export type StockStatus = 'in_stock' | 'low_stock' | 'out_of_stock'

/** Ürün kartındaki renkli rozet varyantları (Profilo: turuncu, mavi, mor, yeşil) */
export type BadgeVariant = 'orange' | 'blue' | 'purple' | 'green' | 'grey'

export interface ProductBadge {
  label: string
  variant: BadgeVariant
  /** Rozet yerine ikon gösterilecekse (örn. Home Connect → 'wifi') */
  icon?: string
}

export interface ProductImage {
  src: string
  alt: string
}

/** "Özet Teknik Bilgi" ızgarasındaki tek satır */
export interface ProductSpec {
  label: string
  value: string
}

/** "Ek Ürün Bilgileri" akordeonundaki grup (Genel özellikler, Boyutlar ...) */
export interface SpecGroup {
  title: string
  specs: ProductSpec[]
}

/** "Öne Çıkanlar" kartı — + ikonuna tıklanınca `detail` gösterilir */
export interface ProductHighlight {
  title: string
  description: string
  detail: string
}

/** Varyant seçeneği (aynı modelin farklı rengi/kapasitesi — başka bir ürüne bağlanır) */
export interface ProductVariantOption {
  productId: string
  label: string
  /** Renk varyantlarında CSS renk değeri (örn. '#ffffff') */
  swatch?: string
  inStock: boolean
}

export interface ProductVariantGroup {
  /** 'Renk' | 'Kapasite' | 'Genişlik' ... */
  name: string
  options: ProductVariantOption[]
}

export interface ProductDocument {
  title: string
  kind: 'pdf' | 'link'
}

/** Filtrelenebilir özellik anahtarları (kategori sayfasındaki filtre çubuğu) */
export type FacetKey = 'energyClass' | 'capacity' | 'spinSpeed' | 'color' | 'size' | 'type' | 'feature'

/**
 * Ürün kartındaki renk seçeneği (Profilo kartının 32px renk satırı): ürünün 'Renk' varyant grubundan türetilir.
 * Kartın kendi ürünü de listededir (kart onu "seçili" çizer); her seçenek o rengin ürün sayfasına bağlanır.
 */
export interface ProductColorOption {
  /** Bu rengin ürün kodu → /product/:id */
  productId: string
  /** Renk adı: 'Beyaz', 'Paslanmaz çelik' */
  label: string
  /** Onaltılık CSS rengi (örn. '#ffffff'); toSummary yalnız geçerli değerleri taşır */
  swatch: string
}

/** Ürün listeleme yanıtlarında dönen hafif ürün modeli (kartlar için) */
export interface ProductSummary {
  /** Ürün kodu — URL parametresi olarak kullanılır: /product/CGK264Z0TR */
  id: string
  name: string
  /** ["Çamaşır Makinesi", "11 kg", "maks. 1400 dev./dak."] */
  nameParts: string[]
  categorySlug: string
  brandSlug: string
  /** KDV dahil güncel fiyat (TL) */
  price: number
  /** İndirim öncesi fiyat; indirim yoksa null */
  oldPrice: number | null
  /** 0–100 arası indirim yüzdesi; indirim yoksa null */
  discountRate: number | null
  rating: number
  reviewCount: number
  stock: number
  stockStatus: StockStatus
  energyClass: EnergyClass | null
  badges: ProductBadge[]
  isNew: boolean
  homeConnect: boolean
  color: string | null
  /** Kart üzerindeki gri bilgi etiketi: { label: 'En yüksek sıkma sayısı', value: '1400 rpm' } */
  keySpec: ProductSpec | null
  /** Ana görsel (ilk görsel) */
  image: string
  facets: Partial<Record<FacetKey, string>>
  createdAt: string
  popularity: number
  /**
   * Kartın renk satırı. Liste uçları (toSummary) her zaman verir: ürünün en az iki renk seçeneği yoksa boş dizi.
   * İsteğe bağlıdır — başka yoldan kurulan özetlerde (ör. toProductSummary, sepet) yoktur; kart yokluğu boş dizi sayar.
   * Ürün detayında (GET /api/products/:id) bu alan yoktur, renkler `variants` içindedir.
   */
  colorOptions?: ProductColorOption[]
  /**
   * Kartın ödül satırındaki CE uygunluk işareti. toSummary elektrikli ürünlerde true, temizlik/bakım (sarf) ürünlerinde
   * false verir (Profilo aksesuar/bakım kartlarında ödül satırı yoktur). Alan yoksa kart işareti gösterir.
   */
  ceMark?: boolean
}

/** Ürün detay modeli: GET /api/products/:id */
export interface Product extends ProductSummary {
  description: string
  categoryPath: string[]
  images: ProductImage[]
  summarySpecs: ProductSpec[]
  specGroups: SpecGroup[]
  highlights: ProductHighlight[]
  variants: ProductVariantGroup[]
  documents: ProductDocument[]
  campaignSlugs: string[]
  tags: string[]
  /** "2-20 gün" */
  deliveryDays: string
  /** "2 yıl garanti" / "10 yıl motor garantisi" */
  warranty: string
}

/**
 * Listeleme sıralaması (API `sort` parametresi). Profilo'nun "Sıralama" menüsündeki seçenekler: recommended (varsayılan),
 * price-asc, price-desc, best-selling, most-reviewed, rating, newest. `discount` ve `name-asc` menüde yoktur; API eski
 * bağlantılar için kabul etmeye devam eder.
 */
export type ProductSort =
  | 'recommended'
  | 'price-asc'
  | 'price-desc'
  | 'best-selling'
  | 'most-reviewed'
  | 'rating'
  | 'newest'
  | 'discount'
  | 'name-asc'

export interface FacetOption {
  value: string
  label: string
  count: number
}

export interface ProductFacet {
  key: FacetKey
  label: string
  options: FacetOption[]
}

export interface PriceRange {
  min: number
  max: number
}

/** GET /api/products sorgu parametreleri (ön yüzde route.query ile senkron tutulur) */
export interface ProductQuery {
  category?: string
  brand?: string
  campaign?: string
  q?: string
  ids?: string[]
  sort?: ProductSort
  page?: number
  limit?: number
  minPrice?: number
  maxPrice?: number
  inStock?: boolean
  onSale?: boolean
  /** Facet filtreleri: { capacity: ['11 kg', '10 kg'], energyClass: ['A'] } */
  filters?: Partial<Record<FacetKey, string[]>>
}

/** GET /api/products yanıtındaki ek meta alanları */
export interface ProductListMeta {
  sort: ProductSort
  facets: ProductFacet[]
  priceRange: PriceRange
}

// ── Ürün detayı yardımcılarının tipleri (utils/product-detail.ts) ─────────────

/** Ürün detayı bölüm sekmesi (yapışkan çubuk / TabNav) */
export interface ProductSectionLink {
  id: string
  label: string
}

/** "Ürün bilgisi ara": eşleşen özellik grubu */
export interface SpecGroupMatch {
  /** specGroups içindeki sıra */
  index: number
  /** Grup başlığı tüm kelimeleri içeriyor mu */
  titleMatch: boolean
  /** Eşleşen satırların (specs) sırası */
  rows: number[]
}

export interface SpecSearchResult {
  query: string
  /** Yalnız eşleşen gruplar (başlığı veya en az bir satırı eşleşen) */
  groups: SpecGroupMatch[]
  /** Eşleşen satır sayısı */
  rowCount: number
}

/** Vurgulama için metin parçası (`<mark>` çizimi) */
export interface HighlightPart {
  text: string
  match: boolean
}

/** Karşılaştırma tablosu satırı */
export interface CompareRow {
  /** Benzersiz satır anahtarı (grup + etiket) */
  key: string
  label: string
  /** Ürün sırasıyla değerler; üründe yoksa COMPARE_EMPTY_VALUE */
  values: string[]
  /** Ürünler arasında fark var mı (2+ ürün) */
  isDifferent: boolean
}

export interface CompareSection {
  title: string
  rows: CompareRow[]
}
