/**
 * Katalog sorgu mantığı — filtre, sıralama, sayfalama, facet sayımı, fiyat aralığı ve arama.
 * Tümü SAF fonksiyonlardır (girdi dizilerini değiştirmez, yeni dizi döndürür) → tests/unit/query.test.ts.
 */
import type {
  Category,
  CategoryNode,
  FacetKey,
  FacetOption,
  PaginationMeta,
  PriceRange,
  Product,
  ProductColorOption,
  ProductFacet,
  ProductSort,
  ProductSummary,
} from '../../types'
import { getFacetLabel, getFacetValueLabel, sortFacetOptions } from './facets'

/** API'nin kabul ettiği sıralamalar: Profilo menüsündeki yedi seçenek + eski bağlantılar için `discount` ve `name-asc` */
export const PRODUCT_SORTS: readonly ProductSort[] = [
  'recommended',
  'price-asc',
  'price-desc',
  'best-selling',
  'most-reviewed',
  'rating',
  'newest',
  'discount',
  'name-asc',
]
export const ALL_FACET_KEYS: readonly FacetKey[] = ['energyClass', 'capacity', 'spinSpeed', 'color', 'size', 'type', 'feature']

// ─────────────────────────────────────────────────────────────────────────────
// Metin normalizasyonu (Türkçe karakter duyarsız)
// ─────────────────────────────────────────────────────────────────────────────

const TR_FOLD: Record<string, string> = {
  ı: 'i',
  İ: 'i',
  I: 'i',
  ş: 's',
  Ş: 's',
  ğ: 'g',
  Ğ: 'g',
  ü: 'u',
  Ü: 'u',
  ö: 'o',
  Ö: 'o',
  ç: 'c',
  Ç: 'c',
  â: 'a',
  Â: 'a',
  î: 'i',
  Î: 'i',
  û: 'u',
  Û: 'u',
}

/**
 * Arama/karşılaştırma için metni sadeleştirir:
 * Türkçe harfler katlanır (İ/ı → i, ş → s, ğ → g, ü → u, ö → o, ç → c), küçük harfe çevrilir, diğer aksanlar atılır,
 * binlik ayırıcı noktalar birleştirilir ("12.000" → "12000"), harf/rakam dışı karakterler tek boşluğa indirgenir.
 *   normalizeText('  Çamaşır MAKİNESİ ') === 'camasir makinesi'
 */
export function normalizeText(input: string): string {
  return input
    .replace(/[ıİIşŞğĞüÜöÖçÇâÂîÎûÛ]/g, (char) => TR_FOLD[char] ?? char)
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/(\d)[.](?=\d{3}(?!\d))/g, '$1')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
}

const STOP_WORDS = new Set(['ve', 'ile', 'icin', 'bir', 'de', 'da'])

/** Normalize edilmiş sorgu kelimeleri (bağlaçlar atılır; sorgu yalnız bağlaçsa korunur) */
export function tokenize(query: string): string[] {
  const words = normalizeText(query).split(' ').filter((word) => word !== '')
  const meaningful = words.filter((word) => !STOP_WORDS.has(word))
  return [...new Set(meaningful.length > 0 ? meaningful : words)]
}

// ─────────────────────────────────────────────────────────────────────────────
// Ürün özeti
// ─────────────────────────────────────────────────────────────────────────────

/** Kart renk satırının kaynağı: ürünün 'Renk' varyant grubu */
const COLOR_VARIANT_GROUP = 'Renk'
/** Onaltılık CSS rengi (#rgb, #rgba, #rrggbb, #rrggbbaa) — kartın satır içi stiline yalnız bunlar yazılır */
const HEX_COLOR = /^#(?:[0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/i
/** CE işareti taşımayan sarf ürünü kategorileri (Profilo aksesuar/bakım ürünü kartlarında ödül satırı yoktur) */
const NO_CE_MARK_CATEGORIES: ReadonlySet<string> = new Set(['temizlik-bakim'])

/** 'Renk' varyant grubundan kart renk seçenekleri; ikiden az geçerli renk varsa seçim yoktur → boş dizi */
function toColorOptions(product: Product): ProductColorOption[] {
  const group = product.variants.find((variant) => variant.name === COLOR_VARIANT_GROUP)
  if (!group) return []
  const options = group.options.flatMap((option): ProductColorOption[] =>
    option.swatch !== undefined && HEX_COLOR.test(option.swatch)
      ? [{ productId: option.productId, label: option.label, swatch: option.swatch }]
      : [],
  )
  return options.length > 1 ? options : []
}

/**
 * Product → ProductSummary (liste uçlarının döndürdüğü hafif model). Kart alanları `colorOptions` (her zaman dizi) ve
 * `ceMark` (her zaman boolean) da burada türetilir — yanıtta `undefined` değer olmaz.
 */
export function toSummary(product: Product): ProductSummary {
  return {
    id: product.id,
    name: product.name,
    nameParts: product.nameParts,
    categorySlug: product.categorySlug,
    brandSlug: product.brandSlug,
    price: product.price,
    oldPrice: product.oldPrice,
    discountRate: product.discountRate,
    rating: product.rating,
    reviewCount: product.reviewCount,
    stock: product.stock,
    stockStatus: product.stockStatus,
    energyClass: product.energyClass,
    badges: product.badges,
    isNew: product.isNew,
    homeConnect: product.homeConnect,
    color: product.color,
    keySpec: product.keySpec,
    image: product.image,
    facets: product.facets,
    createdAt: product.createdAt,
    popularity: product.popularity,
    colorOptions: toColorOptions(product),
    ceMark: !NO_CE_MARK_CATEGORIES.has(product.categorySlug),
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// Filtreleme
// ─────────────────────────────────────────────────────────────────────────────

export interface ProductFilters {
  minPrice?: number
  maxPrice?: number
  /** true → stokta olmayanlar (out_of_stock) çıkarılır */
  inStock?: boolean
  /** true → yalnız indirimli ürünler */
  onSale?: boolean
  /** Aynı facet içindeki değerler VEYA, farklı facet'ler VE ile birleşir */
  facets?: Partial<Record<FacetKey, readonly string[]>>
}

export function isOnSale(product: Pick<ProductSummary, 'discountRate' | 'oldPrice' | 'price'>): boolean {
  return product.discountRate !== null && product.discountRate > 0 && product.oldPrice !== null && product.oldPrice > product.price
}

export function isInStock(product: Pick<ProductSummary, 'stock' | 'stockStatus'>): boolean {
  return product.stock > 0 && product.stockStatus !== 'out_of_stock'
}

/** Tek ürün filtre koşullarını sağlıyor mu? `ignoreFacet` verilirse o facet'in seçimi yok sayılır (facet sayımı için). */
export function matchesFilters(product: ProductSummary, filters: ProductFilters, ignoreFacet?: FacetKey): boolean {
  if (filters.minPrice !== undefined && product.price < filters.minPrice) return false
  if (filters.maxPrice !== undefined && product.price > filters.maxPrice) return false
  if (filters.inStock && !isInStock(product)) return false
  if (filters.onSale && !isOnSale(product)) return false
  const selections = filters.facets
  if (selections) {
    for (const key of ALL_FACET_KEYS) {
      if (key === ignoreFacet) continue
      const selected = selections[key]
      if (!selected || selected.length === 0) continue
      const value = product.facets[key]
      if (value === undefined) return false
      const normalized = value.toLowerCase()
      if (!selected.some((candidate) => candidate.toLowerCase() === normalized)) return false
    }
  }
  return true
}

export function filterProducts<T extends ProductSummary>(products: readonly T[], filters: ProductFilters): T[] {
  return products.filter((product) => matchesFilters(product, filters))
}

// ─────────────────────────────────────────────────────────────────────────────
// Sıralama
// ─────────────────────────────────────────────────────────────────────────────

const nameCollator = new Intl.Collator('tr', { sensitivity: 'base', numeric: true })

type Comparator = (a: ProductSummary, b: ProductSummary) => number

const byPopularity: Comparator = (a, b) => b.popularity - a.popularity

const COMPARATORS: Record<ProductSort, Comparator> = {
  recommended: byPopularity,
  'price-asc': (a, b) => a.price - b.price,
  'price-desc': (a, b) => b.price - a.price,
  // "En çok satanlar": gerçek satış verisi yok — products.json'daki `popularity` sentetik bir satış/ilgi puanıdır
  'best-selling': byPopularity,
  // "En çok incelenenler": değerlendirme sayısı azalan, eşitlikte puan
  'most-reviewed': (a, b) => b.reviewCount - a.reviewCount || b.rating - a.rating,
  rating: (a, b) => b.rating - a.rating || b.reviewCount - a.reviewCount,
  newest: (a, b) => (a.createdAt < b.createdAt ? 1 : a.createdAt > b.createdAt ? -1 : 0),
  discount: (a, b) => (b.discountRate ?? 0) - (a.discountRate ?? 0),
  'name-asc': (a, b) => nameCollator.compare(a.name, b.name),
}

/**
 * Kararlı sıralama; eşitlikte popülerlik (azalan), sonra ürün kodu.
 * `recommended` ve `best-selling` → popularity azalan; `most-reviewed` → reviewCount azalan.
 */
export function sortProducts<T extends ProductSummary>(products: readonly T[], sort: ProductSort): T[] {
  const compare = COMPARATORS[sort]
  return [...products].sort((a, b) => compare(a, b) || byPopularity(a, b) || nameCollator.compare(a.id, b.id))
}

// ─────────────────────────────────────────────────────────────────────────────
// Sayfalama
// ─────────────────────────────────────────────────────────────────────────────

export function paginate<T>(items: readonly T[], page: number, limit: number): { items: T[]; meta: PaginationMeta } {
  const safeLimit = Math.max(1, Math.floor(limit))
  const safePage = Math.max(1, Math.floor(page))
  const total = items.length
  const totalPages = Math.ceil(total / safeLimit)
  const start = (safePage - 1) * safeLimit
  return {
    items: items.slice(start, start + safeLimit),
    meta: {
      page: safePage,
      limit: safeLimit,
      total,
      totalPages,
      hasNext: safePage < totalPages,
      hasPrev: safePage > 1,
    },
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// Facet'ler ve fiyat aralığı
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Facet seçenekleri ve sayıları.
 *  - Seçenekler `base` kümesinde (kategori/seri/kampanya/arama bağlamı) geçen değerlerdir; seçili ama bağlamda olmayan
 *    değerler de (sayı 0) eklenir ki etiketleri gösterilebilsin.
 *  - Bir facet'in sayıları, O FACET HARİÇ tüm filtreler (fiyat, stok, indirim, diğer facet'ler) uygulanarak hesaplanır.
 *  - Bağlamda hiç değeri olmayan (ve seçimi olmayan) facet döndürülmez.
 */
export function computeFacets(
  base: readonly ProductSummary[],
  filters: ProductFilters,
  keys: readonly FacetKey[],
  categorySlug: string | null = null,
): ProductFacet[] {
  const facets: ProductFacet[] = []
  for (const key of keys) {
    const present = new Set<string>()
    for (const product of base) {
      const value = product.facets[key]
      if (value !== undefined) present.add(value)
    }
    const selected = filters.facets?.[key] ?? []
    for (const value of selected) {
      const known = [...present].some((candidate) => candidate.toLowerCase() === value.toLowerCase())
      if (!known) present.add(value)
    }
    if (present.size === 0) continue

    const counts = new Map<string, number>()
    for (const product of base) {
      const value = product.facets[key]
      if (value === undefined || !matchesFilters(product, filters, key)) continue
      counts.set(value, (counts.get(value) ?? 0) + 1)
    }

    const options: FacetOption[] = [...present].map((value) => ({
      value,
      label: getFacetValueLabel(key, value),
      count: counts.get(value) ?? 0,
    }))
    facets.push({ key, label: getFacetLabel(key, categorySlug, [...present]), options: sortFacetOptions(key, options) })
  }
  return facets
}

/** Kümedeki en düşük / en yüksek fiyat (boş kümede { min: 0, max: 0 }) */
export function computePriceRange(products: readonly Pick<ProductSummary, 'price'>[]): PriceRange {
  if (products.length === 0) return { min: 0, max: 0 }
  let min = Number.POSITIVE_INFINITY
  let max = Number.NEGATIVE_INFINITY
  for (const product of products) {
    if (product.price < min) min = product.price
    if (product.price > max) max = product.price
  }
  return { min: Math.floor(min), max: Math.ceil(max) }
}

// ─────────────────────────────────────────────────────────────────────────────
// Arama
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Arama kelimesi. `raw`: yazıldığı gibi, Türkçe küçük harf; I / ı / İ / i tek harf "i" sayılır ("INOX", "Inox", "ınox"
 * ve "inox" aynı kelimedir), diğer Türkçe harfler (ç, ğ, ö, ş, ü) korunur. `folded`: tüm Türkçe harfleri katlanmış hali
 * (normalizeText). `rawForms` / `foldedForms`: iki biçimin çekim eki atılmış halleri (kelimenin kendisi dahil, stemForms).
 */
export interface SearchWord {
  raw: string
  folded: string
  rawForms: readonly string[]
  foldedForms: readonly string[]
}

interface SearchField {
  words: SearchWord[]
  weight: number
}

interface SearchDocument {
  code: string
  phrase: string
  /** `phrase` kelimelerinin kökleri ("çamaşır makinesi" → "camasir makine") — çoğul / ekli sorgunun ifade bonusu için */
  stemPhrase: string
  fields: SearchField[]
  /** Kategori yolu kelimeleri: sorgu bir cihaz kategorisinin adı mı (kategori benzeri sorgu) */
  categoryWords: SearchWord[]
  consumable: boolean
}

const documentCache = new WeakMap<Product, SearchDocument>()

/** Marka adı aramada yok sayılır: katalogdaki her ürün Profilo'dur ("profilo buzdolabı" = "buzdolabı") */
const BRAND_WORDS: ReadonlySet<string> = new Set(['profilo'])
/**
 * Sarf ürünü (temizlik / bakım) kategorileri. Adları cihaz adlarıyla aynı kelimeleri taşır ("Buzdolapları için Özel
 * Temizleyici"); kategori benzeri sorgularda ("buzdolapları", "ocaklar") puanları yarıya iner → cihazların altında kalır.
 */
const CONSUMABLE_CATEGORIES: ReadonlySet<string> = new Set(['temizlik-bakim'])
const CONSUMABLE_FACTOR = 0.5
/** "X için Y" adlarında X kelimelerinin (ürünün ne için olduğu) ağırlığı; asıl ad (Y) ×4 kalır */
const PURPOSE_WEIGHT = 1
/** Ek atılınca ünsüz yumuşaması geri alınır: buzdolab(ı) → buzdolap, ocağ(ı) → ocak, ağac(ı) → ağaç, kanad(ı) → kanat */
const UNSOFTENED: Readonly<Record<string, string>> = { b: 'p', c: 'ç', d: 't', ğ: 'k', g: 'k' }

/** Aramada büyük/küçük harf birliği: I, ı, İ ve i tek harf "i"dir; diğer harfler Türkçe kurallarla küçülür */
function foldCase(text: string): string {
  return text.replace(/[Iıİ]/g, 'i').toLocaleLowerCase('tr-TR').replace(/\u0307/g, '')
}

/**
 * Kelimenin Türkçe çekim eki atılmış biçimleri; ilk eleman kelimenin kendisidir (ham ya da katlanmış biçimde çalışır):
 * - çoğul (+ iyelik) -lar / -ler / -ları / -leri: ocaklar → ocak, buzdolapları → buzdolap, setleri → set
 * - ünlüden sonra iyelik -sı / -si / -su / -sü: makinesi → makine, kahvesi → kahve
 * - ünsüzden sonra iyelik -ı / -i / -u / -ü, yumuşama geri alınarak: buzdolabı → buzdolab, buzdolap; seti → set
 * Kök en az 3 harftir ("gri", "ısı" olduğu gibi kalır). Biçimlerinden biri ortak iki kelime aynı kelime sayılır.
 */
export function stemForms(word: string): string[] {
  const forms = [word]
  const plural = /^(.{3,}?)l[ae]ri?$/.exec(word)
  if (plural?.[1]) {
    forms.push(plural[1])
    return forms
  }
  const afterVowel = /^(.{2,}[aeiouöüâîû])s[iuü]$/.exec(word)
  if (afterVowel?.[1]) {
    forms.push(afterVowel[1])
    return forms
  }
  const afterConsonant = /^(.{2,}[^aeiouöüâîû])[iuü]$/.exec(word)
  if (afterConsonant?.[1]) {
    const stem = afterConsonant[1]
    forms.push(stem)
    const unsoftened = UNSOFTENED[stem.slice(-1)]
    if (unsoftened) forms.push(stem.slice(0, -1) + unsoftened)
  }
  return forms
}

/** Kelimenin en kısa kökü (stemForms'un son elemanı) */
function rootOf(word: string): string {
  const forms = stemForms(word)
  return forms[forms.length - 1] ?? word
}

/** Metni (Türkçe harfleri koruyarak) arama kelimelerine böler; her kelimenin katlanmış hali ve kökleriyle birlikte */
function splitWords(text: string): SearchWord[] {
  const words: SearchWord[] = []
  const seen = new Set<string>()
  const lowered = foldCase(text).replace(/(\d)[.](?=\d{3}(?!\d))/g, '$1')
  for (const raw of lowered.split(/[^0-9a-zçğöşüâîû]+/)) {
    if (raw === '' || seen.has(raw)) continue
    seen.add(raw)
    const folded = normalizeText(raw)
    if (folded !== '') words.push({ raw, folded, rawForms: stemForms(raw), foldedForms: stemForms(folded) })
  }
  return words
}

/** Arama kelimeleri (searchProducts ile aynı kurallar) — öneri terimlerini sorguyla eşleştirmek için */
export function splitSearchWords(text: string): SearchWord[] {
  return splitWords(text)
}

function field(texts: readonly string[], weight: number): SearchField {
  return { words: splitWords(texts.join(' ')), weight }
}

/** "X için Y" adı (ör. "Buzdolapları için Özel Temizleyici"): asıl ad Y, X ürünün ne için olduğudur */
function splitPurpose(texts: readonly string[]): { names: string[]; purposes: string[] } {
  const names: string[] = []
  const purposes: string[] = []
  for (const text of texts) {
    const parts = foldCase(text).split(/\s+için\s+/)
    names.push(parts.pop() ?? '')
    purposes.push(...parts)
  }
  return { names, purposes }
}

function searchDocument(product: Product): SearchDocument {
  const cached = documentCache.get(product)
  if (cached) return cached
  const { names, purposes } = splitPurpose([product.name, ...product.nameParts])
  const phrase = normalizeText([product.name, ...product.categoryPath].join(' '))
  const category = field(product.categoryPath, 3)
  const doc: SearchDocument = {
    code: normalizeText(product.id).replace(/ /g, ''),
    phrase,
    stemPhrase: phrase.split(' ').map(rootOf).join(' '),
    fields: [field(names, 4), field(purposes, PURPOSE_WEIGHT), category, field(product.tags, 2)],
    categoryWords: category.words,
    consumable: CONSUMABLE_CATEGORIES.has(product.categorySlug),
  }
  documentCache.set(product, doc)
  return doc
}

/** Sorgu kelimeleri: bağlaçlar ve marka adı atılır (sorgu yalnız bunlardansa korunur), katlanmış hale göre tekil */
function searchTokens(query: string): SearchWord[] {
  const words = splitWords(query)
  const meaningful = words.filter((word) => !STOP_WORDS.has(word.folded) && !BRAND_WORDS.has(word.folded))
  const unique = new Map<string, SearchWord>()
  for (const word of meaningful.length > 0 ? meaningful : words) if (!unique.has(word.folded)) unique.set(word.folded, word)
  return [...unique.values()]
}

/** Arama sorgusunun kelimeleri (searchProducts ile aynı: bağlaç / marka atılmış, tekil) */
export function searchQueryTokens(query: string): SearchWord[] {
  return searchTokens(query)
}

function commonPrefixLength(a: string, b: string): number {
  const max = Math.min(a.length, b.length)
  let index = 0
  while (index < max && a.charCodeAt(index) === b.charCodeAt(index)) index++
  return index
}

/**
 * Kelime eşleşme düzeyi: 3 tam, 2 önek, 1 gevşek (Türkçe ek toleransı / alt dize), 0 yok.
 * Gevşek eşleşme: ortak önek ≥ max(5, kısa kelime − 3) — "buzdolapları" ↔ "buzdolabı", "makineleri" ↔ "makinesi".
 */
export function wordMatchLevel(word: string, token: string): number {
  if (word === token) return 3
  if (token.length >= 2 && word.startsWith(token)) return 2
  if (token.length >= 4) {
    const shared = commonPrefixLength(word, token)
    if (shared >= Math.max(5, Math.min(word.length, token.length) - 3)) return 1
    if (token.length >= 5 && word.includes(token)) return 1
  }
  return 0
}

/**
 * Arama kelimesi eşleşme düzeyi: wordMatchLevel + çekim eki toleransı — kökleri ortak iki kelime tam eşleşir (3):
 * "makineleri" ↔ "makinesi", "buzdolapları" ↔ "buzdolabı", "ocaklar" ↔ "ocak", "setleri" ↔ "seti".
 * `raw`: yazıldığı gibi (Türkçe harfler korunur), `folded`: harfler katlanmış.
 */
export function searchWordLevel(word: SearchWord, token: SearchWord, spelling: 'raw' | 'folded' = 'folded'): number {
  const raw = spelling === 'raw'
  const level = raw ? wordMatchLevel(word.raw, token.raw) : wordMatchLevel(word.folded, token.folded)
  if (level === 3) return 3
  const wordForms = raw ? word.rawForms : word.foldedForms
  const tokenForms = raw ? token.rawForms : token.foldedForms
  return tokenForms.some((form) => wordForms.includes(form)) ? 3 : level
}

/**
 * Kelime puanı = düzey × alan ağırlığı. Eşleşme yalnızca Türkçe harfler katlanınca oluşuyorsa (ör. "çam" ↔ "cam")
 * puan yarıya iner: yazıldığı gibi eşleşen sonuçlar önce gelir, katlanmış eşleşmeler yine de bulunur.
 */
function tokenScore(doc: SearchDocument, token: SearchWord): number {
  const folded = token.folded
  if (doc.code === folded) return 100
  if (folded.length >= 3 && doc.code.startsWith(folded)) return 40
  let best = folded.length >= 3 && /\d/.test(folded) && doc.code.includes(folded) ? 15 : 0
  for (const entry of doc.fields) {
    for (const word of entry.words) {
      const level = searchWordLevel(word, token)
      if (level === 0) continue
      const asTyped = searchWordLevel(word, token, 'raw') >= level
      best = Math.max(best, level * entry.weight * (asTyped ? 1 : 0.5))
    }
  }
  return best
}

export interface SearchHit<T> {
  item: T
  score: number
}

/**
 * Ürün araması: ad, ad parçaları, ürün kodu, kategori adları ve etiketlerde; Türkçe karakter ve çekim eki duyarsız
 * ("ocaklar" = "ocak", "buzdolapları" = "buzdolabı"; I / ı / İ / i aynı harf). Marka adı ("profilo") yok sayılır.
 * Her sorgu kelimesi en az bir alanda eşleşmelidir (VE). Puan: kod tam eşleşme 100, kod öneki 40; ad ×4, kategori ×3,
 * etiket ×2, "X için Y" adında X ×1 (tam / aynı kök 3, önek 2, gevşek 1; yalnız katlanınca eşleşen ×0,5); tüm sorgu
 * (ya da kökleri) adda geçiyorsa +5. Sorgu bir cihaz kategorisinin adıysa (kategori benzeri: "buzdolapları",
 * "ocaklar") sarf ürünlerinin puanı yarıya iner. Sonuç puana göre azalan, eşitlikte popülerliğe göre sıralıdır.
 */
export function searchProducts<T extends Product>(products: readonly T[], query: string): SearchHit<T>[] {
  const tokens = searchTokens(query)
  if (tokens.length === 0) return []
  const phrase = tokens.map((token) => token.folded).join(' ')
  const stemPhrase = tokens.map((token) => rootOf(token.folded)).join(' ')
  const matched: { item: T; doc: SearchDocument; score: number }[] = []
  for (const product of products) {
    const doc = searchDocument(product)
    let score = 0
    let matchedAll = true
    for (const token of tokens) {
      const value = tokenScore(doc, token)
      if (value === 0) {
        matchedAll = false
        break
      }
      score += value
    }
    if (!matchedAll) continue
    if (tokens.length > 1 && (doc.phrase.includes(phrase) || doc.stemPhrase.includes(stemPhrase))) score += 5
    matched.push({ item: product, doc, score })
  }
  const categoryLike = matched.some(
    ({ doc }) => !doc.consumable && tokens.every((token) => doc.categoryWords.some((word) => searchWordLevel(word, token) >= 2)),
  )
  return matched
    .map(({ item, doc, score }): SearchHit<T> => ({ item, score: categoryLike && doc.consumable ? score * CONSUMABLE_FACTOR : score }))
    .sort((a, b) => b.score - a.score || b.item.popularity - a.item.popularity || nameCollator.compare(a.item.id, b.item.id))
}

/** Adı sorgunun tüm kelimeleriyle eşleşen kategoriler (order sırasıyla; çekim eki duyarsız, marka adı yok sayılır) */
export function matchCategories(categories: readonly Category[], query: string): Category[] {
  const tokens = searchTokens(query)
  if (tokens.length === 0) return []
  return categories
    .filter((category) => {
      const words = splitWords(category.name)
      return tokens.every((token) => words.some((word) => searchWordLevel(word, token) > 0))
    })
    .sort((a, b) => a.order - b.order)
}

// ─────────────────────────────────────────────────────────────────────────────
// Kategori ağacı
// ─────────────────────────────────────────────────────────────────────────────

/** Düz kategori listesinden (parentSlug) iç içe ağaç; her düzey `order`'a göre sıralı. Üstü bulunamayan kategori köke eklenir. */
export function buildCategoryTree(categories: readonly Category[]): CategoryNode[] {
  const sorted = [...categories].sort((a, b) => a.order - b.order)
  const nodes = new Map<string, CategoryNode>()
  for (const category of sorted) nodes.set(category.slug, { ...category, children: [] })
  const roots: CategoryNode[] = []
  for (const category of sorted) {
    const node = nodes.get(category.slug)
    if (!node) continue
    const parent = category.parentSlug === null ? undefined : nodes.get(category.parentSlug)
    if (parent && parent !== node) parent.children.push(node)
    else roots.push(node)
  }
  return roots
}
