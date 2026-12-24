/**
 * Uygulama sabitleri (Nuxt tarafından otomatik import edilir; dosyanın kendisi saf TypeScript, yalnız göreli import)
 */
import type { PopularSearch } from '../types'

export const SITE_NAME = 'Profilo'
export const SITE_TAGLINE = 'Profilo Dayanıklı Ev Aletleri'
export const SITE_DESCRIPTION =
  "Profilo'da tüm beyaz eşya ve küçük ev aletlerini avantajlı fiyatlarla görüntüleyerek online satın alabilirsiniz. (Eğitim amaçlı klon)"

/** Bu tutarın üzerindeki siparişlerde standart kargo ücretsiz */
export const FREE_SHIPPING_THRESHOLD = 2000

/** Sepette bir üründen eklenebilecek en fazla adet (Profilo kuralı) */
export const MAX_QUANTITY_PER_ITEM = 5

/** Karşılaştırma listesindeki en fazla ürün */
export const MAX_COMPARE_ITEMS = 3

export const DEFAULT_PAGE_SIZE = 12

export const STORAGE_KEYS = {
  cart: 'profilo:cart',
  favorites: 'profilo:favorites',
  compare: 'profilo:compare',
  recentSearches: 'profilo:recent-searches',
  cookieConsent: 'profilo:cookie-consent',
  coupon: 'profilo:coupon',
} as const

/**
 * Profilo arama katmanındaki "En çok arananlar" (10 terim, Profilo sırası ve yazımıyla — 24.12.2026'da yeniden
 * kontrol edildi; Profilo bu listeyi arama kayıtlarından ürettiği için Türkçe karaktersiz yazımlar ve "cga242x3tr/"
 * olduğu gibi gösterilir). Arama Türkçe karakter, büyük/küçük harf (I/ı/İ/i) ve çoğul / iyelik eki duyarsız olduğundan
 * terimler Profilo'daki gibi kendi yazımlarıyla aranır (`query` = `label`; "buzdolaplari" = "buzdolabı", "ocaklar" =
 * "ocak" sonuçları). Tek istisna "ankastre setleri": klonda set ürünü olmadığından sorgusu "ankastre"dir.
 * SearchOverlay ve /search kısa terim durumu aynı listeyi kullanır (tests/api/search.test.ts her terimi dener).
 */
export const POPULAR_SEARCHES: readonly PopularSearch[] = [
  { label: 'buzdolaplari', query: 'buzdolaplari' },
  { label: 'camasir makineleri', query: 'camasir makineleri' },
  { label: 'bulasiklar makinesi', query: 'bulasiklar makinesi' },
  { label: 'ankastre setleri', query: 'ankastre' },
  { label: 'kurutma&camasir makinesi', query: 'kurutma&camasir makinesi' },
  { label: 'km9611ctr', query: 'km9611ctr' },
  { label: 'bms623v1', query: 'bms623v1' },
  { label: 'cga242x3tr/', query: 'cga242x3tr/' },
  { label: 'ocaklar', query: 'ocaklar' },
  { label: 'firinlar', query: 'firinlar' },
]

/** Örnek (kurgusal) müşteri hizmetleri numarası — eğitim amaçlı klon */
export const CUSTOMER_SERVICE_PHONE = '0850 000 00 00'

/** Demo ödeme için test kartı (gerçek tahsilat yapılmaz) */
export const DEMO_CARD_NUMBER = '4111 1111 1111 1111'

export const TURKISH_CITIES = [
  'Adana', 'Adıyaman', 'Afyonkarahisar', 'Ağrı', 'Aksaray', 'Amasya', 'Ankara', 'Antalya', 'Ardahan', 'Artvin',
  'Aydın', 'Balıkesir', 'Bartın', 'Batman', 'Bayburt', 'Bilecik', 'Bingöl', 'Bitlis', 'Bolu', 'Burdur', 'Bursa',
  'Çanakkale', 'Çankırı', 'Çorum', 'Denizli', 'Diyarbakır', 'Düzce', 'Edirne', 'Elazığ', 'Erzincan', 'Erzurum',
  'Eskişehir', 'Gaziantep', 'Giresun', 'Gümüşhane', 'Hakkari', 'Hatay', 'Iğdır', 'Isparta', 'İstanbul', 'İzmir',
  'Kahramanmaraş', 'Karabük', 'Karaman', 'Kars', 'Kastamonu', 'Kayseri', 'Kilis', 'Kırıkkale', 'Kırklareli',
  'Kırşehir', 'Kocaeli', 'Konya', 'Kütahya', 'Malatya', 'Manisa', 'Mardin', 'Mersin', 'Muğla', 'Muş', 'Nevşehir',
  'Niğde', 'Ordu', 'Osmaniye', 'Rize', 'Sakarya', 'Samsun', 'Şanlıurfa', 'Siirt', 'Sinop', 'Şırnak', 'Sivas',
  'Tekirdağ', 'Tokat', 'Trabzon', 'Tunceli', 'Uşak', 'Van', 'Yalova', 'Yozgat', 'Zonguldak',
] as const

/** Standart kargo ücreti (FREE_SHIPPING_THRESHOLD altındaki siparişlerde) */
export const STANDARD_SHIPPING_FEE = 99.9

/** Demo ödemede "kart reddedildi" senaryosunu tetikleyen test kartı (Luhn geçerli) */
export const DEMO_DECLINED_CARD_NUMBER = '4000 0000 0000 0002'
