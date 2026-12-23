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
  ProductFacet,
  ProductSort,
  ProductSummary,
} from '../../types'
import { getFacetLabel, getFacetValueLabel, sortFacetOptions } from './facets'

export const PRODUCT_SORTS: readonly ProductSort[] = ['recommended', 'price-asc', 'price-desc', 'rating', 'newest', 'discount', 'name-asc']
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

/** Product → ProductSummary (liste uçlarının döndürdüğü hafif model) */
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
  rating: (a, b) => b.rating - a.rating || b.reviewCount - a.reviewCount,
  newest: (a, b) => (a.createdAt < b.createdAt ? 1 : a.createdAt > b.createdAt ? -1 : 0),
  discount: (a, b) => (b.discountRate ?? 0) - (a.discountRate ?? 0),
  'name-asc': (a, b) => nameCollator.compare(a.name, b.name),
}

/**
 * Kararlı sıralama; eşitlikte popülerlik (azalan), sonra ürün kodu.
 * `recommended` → popularity azalan.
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

/** Arama kelimesi: `raw` yazıldığı gibi (Türkçe küçük harf), `folded` Türkçe karakterleri katlanmış hali */
interface SearchWord {
  raw: string
  folded: string
}

interface SearchField {
  words: SearchWord[]
  weight: number
}

interface SearchDocument {
  code: string
  phrase: string
  fields: SearchField[]
}

const documentCache = new WeakMap<Product, SearchDocument>()

/** Metni (Türkçe harfleri koruyarak) kelimelere böler; her kelimenin katlanmış karşılığıyla birlikte */
function splitWords(text: string): SearchWord[] {
  const words: SearchWord[] = []
  const seen = new Set<string>()
  const lowered = text.toLocaleLowerCase('tr-TR').replace(/(\d)[.](?=\d{3}(?!\d))/g, '$1')
  for (const raw of lowered.split(/[^0-9a-zçğıöşüâîû]+/)) {
    if (raw === '' || seen.has(raw)) continue
    seen.add(raw)
    const folded = normalizeText(raw)
    if (folded !== '') words.push({ raw, folded })
  }
  return words
}

function field(texts: readonly string[], weight: number): SearchField {
  return { words: splitWords(texts.join(' ')), weight }
}

function searchDocument(product: Product): SearchDocument {
  const cached = documentCache.get(product)
  if (cached) return cached
  const doc: SearchDocument = {
    code: normalizeText(product.id).replace(/ /g, ''),
    phrase: normalizeText([product.name, ...product.categoryPath].join(' ')),
    fields: [
      field([product.name, ...product.nameParts], 4),
      field(product.categoryPath, 3),
      field(product.tags, 2),
    ],
  }
  documentCache.set(product, doc)
  return doc
}

/** Sorgu kelimeleri (bağlaçlar atılır; sorgu yalnız bağlaçsa korunur), katlanmış hale göre tekil */
function searchTokens(query: string): SearchWord[] {
  const words = splitWords(query)
  const meaningful = words.filter((word) => !STOP_WORDS.has(word.folded))
  const unique = new Map<string, SearchWord>()
  for (const word of meaningful.length > 0 ? meaningful : words) if (!unique.has(word.folded)) unique.set(word.folded, word)
  return [...unique.values()]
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
 * Kelime puanı = düzey × alan ağırlığı. Eşleşme yalnızca Türkçe karakterler katlanınca oluşuyorsa (ör. "çam" ↔ "cam")
 * puan yarıya iner: yazıldığı gibi eşleşen sonuçlar önce gelir, katlanmış eşleşmeler yine de bulunur.
 */
function tokenScore(doc: SearchDocument, token: SearchWord): number {
  const folded = token.folded
  if (doc.code === folded) return 100
  if (folded.length >= 3 && doc.code.startsWith(folded)) return 40
  let best = folded.length >= 3 && /\d/.test(folded) && doc.code.includes(folded) ? 15 : 0
  for (const entry of doc.fields) {
    for (const word of entry.words) {
      const level = wordMatchLevel(word.folded, folded)
      if (level === 0) continue
      const asTyped = wordMatchLevel(word.raw, token.raw) >= level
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
 * Ürün araması: ad, ad parçaları, ürün kodu, kategori adları ve etiketlerde; Türkçe karakter duyarsız.
 * Her sorgu kelimesi en az bir alanda eşleşmelidir (VE). Puan: kod tam eşleşme 100, kod öneki 40;
 * ad ×4, kategori ×3, etiket ×2 (tam 3 / önek 2 / gevşek 1; yalnız katlanınca eşleşen ×0,5); tüm sorgu adda geçiyorsa +5.
 * Sonuç puana göre azalan, eşitlikte popülerliğe göre sıralıdır.
 */
export function searchProducts<T extends Product>(products: readonly T[], query: string): SearchHit<T>[] {
  const tokens = searchTokens(query)
  if (tokens.length === 0) return []
  const phrase = tokens.map((token) => token.folded).join(' ')
  const hits: SearchHit<T>[] = []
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
    if (tokens.length > 1 && doc.phrase.includes(phrase)) score += 5
    hits.push({ item: product, score })
  }
  return hits.sort(
    (a, b) => b.score - a.score || b.item.popularity - a.item.popularity || nameCollator.compare(a.item.id, b.item.id),
  )
}

/** Adı sorgunun tüm kelimeleriyle eşleşen kategoriler (order sırasıyla) */
export function matchCategories(categories: readonly Category[], query: string): Category[] {
  const tokens = tokenize(query)
  if (tokens.length === 0) return []
  return categories
    .filter((category) => {
      const words = normalizeText(category.name).split(' ')
      return tokens.every((token) => words.some((word) => wordMatchLevel(word, token) > 0))
    })
    .sort((a, b) => a.order - b.order)
}

/**
 * Arama önerisi anahtar kelimeleri: kategori adları, ürün tipleri (ad ilk parçası) ve etiketler arasından
 * tüm sorgu kelimeleriyle eşleşenler. Sorguyla başlayanlar önce, sonra daha çok ürüne ait olanlar, sonra kısa olanlar.
 */
export function suggestKeywords(products: readonly Product[], categories: readonly Category[], query: string, limit = 5): string[] {
  const tokens = tokenize(query)
  if (tokens.length === 0) return []
  const phrase = tokens.join(' ')
  const pool = new Map<string, { text: string; weight: number }>()
  const add = (raw: string, weight: number): void => {
    const text = raw.replace(/\s+/g, ' ').trim().toLocaleLowerCase('tr-TR')
    const key = normalizeText(text)
    if (key === '' || text.length > 40) return
    const entry = pool.get(key)
    if (entry) entry.weight += weight
    else pool.set(key, { text, weight })
  }
  for (const category of categories) add(category.name, 3)
  for (const product of products) {
    const [type] = product.nameParts
    if (type) add(type, 2)
    for (const tag of product.tags) add(tag, 1)
  }
  const candidates: { text: string; weight: number; starts: boolean; length: number }[] = []
  for (const [key, entry] of pool) {
    const words = key.split(' ')
    if (!tokens.every((token) => words.some((word) => wordMatchLevel(word, token) >= 2))) continue
    candidates.push({ text: entry.text, weight: entry.weight, starts: key.startsWith(phrase), length: key.length })
  }
  candidates.sort(
    (a, b) => Number(b.starts) - Number(a.starts) || b.weight - a.weight || a.length - b.length || nameCollator.compare(a.text, b.text),
  )
  return candidates.slice(0, limit).map((candidate) => candidate.text)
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
