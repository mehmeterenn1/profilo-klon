/**
 * Arama uçları:
 *  GET /api/search?q=&page=&limit=&sort= (+ facet/fiyat/stok filtreleri)
 *      → PaginatedResponse<ProductSummary, ProductListMeta & SearchMeta>; q zorunlu (1–100 karakter, aksi 400 —
 *      Profilo arama sayfası tek harfli terimle de arar)
 *  GET /api/search/suggestions?q= → ApiResponse<SearchSuggestions> (≤ 5 ürün, ≤ 3 kategori, ≤ 10 anahtar kelime —
 *      Profilo arama katmanı gibi; sorgunun kendisi anahtar kelimelerde yer almaz); 2 karakterden kısa sorguda boş listeler
 */
import express from 'express'
import type { Router } from 'express'
import type { Category, Product, ProductListMeta, ProductSummary, SearchMeta, SearchSuggestions } from '../../types'
import { catalog } from '../lib/data'
import { badRequest, cacheCatalog, methodNotAllowed, parseString, readQuery, sendData, sendPaginated } from '../lib/http'
import { buildListing, parseListingParams, resolveFacetContext } from '../lib/listing'
import type { SearchWord } from '../lib/query'
import { matchCategories, normalizeText, searchProducts, searchQueryTokens, searchWordLevel, splitSearchWords } from '../lib/query'

/** Arama sayfası: Profilo tek harfle de arar */
const MIN_QUERY_LENGTH = 1
/** Arama katmanı önerileri 2 karakterden başlar (Profilo: "En az 2 karakter girin...") */
const MIN_SUGGESTION_LENGTH = 2
const MAX_QUERY_LENGTH = 100
/** Profilo arama katmanı en çok 5 ürün önerisi alır (katman 3'ünü gösterir) ve 3 kategori listeler */
const SUGGESTED_PRODUCT_LIMIT = 5
const SUGGESTED_CATEGORY_LIMIT = 3
/** Arama sayfası meta.matchedCategories üst sınırı */
const MATCHED_CATEGORY_LIMIT = 6

/**
 * Adı sorguyla eşleşen kategoriler — sonuçlarda doğrudan en çok ürünü olan önce (Profilo: "ankastre" → Ankastre Fırın,
 * Ankastre Ocak, …; ürünü alt kategorilerde olan üst kategori sona düşer), eşitlikte kategori sırası. Adı eşleşen yoksa
 * sonuçların en çok bulunduğu kategoriler. En fazla `limit`.
 */
export function findMatchedCategories(query: string, results: readonly Product[], limit: number): Pick<Category, 'slug' | 'name'>[] {
  const counts = new Map<string, number>()
  for (const product of results) counts.set(product.categorySlug, (counts.get(product.categorySlug) ?? 0) + 1)
  const countOf = (category: Category): number => counts.get(category.slug) ?? 0
  const byName = matchCategories(catalog.categories, query).sort((a, b) => countOf(b) - countOf(a) || a.order - b.order)
  let picked: Category[] = byName
  if (picked.length === 0) {
    picked = [...counts.keys()]
      .map((slug) => catalog.categoryBySlug.get(slug))
      .filter((category): category is Category => category !== undefined)
      .sort((a, b) => countOf(b) - countOf(a) || a.order - b.order)
  }
  return picked.slice(0, limit).map((category) => ({ slug: category.slug, name: category.name }))
}

// ─────────────────────────────────────────────────────────────────────────────
// Anahtar kelime önerileri ("Öneriler")
// ─────────────────────────────────────────────────────────────────────────────

/** Profilo arama katmanındaki "Öneriler" listesi en çok 10 satırdır */
export const KEYWORD_SUGGESTION_LIMIT = 10
/** Bundan uzun öneri listeye alınmaz (Profilo'daki en uzun öneriler ~50 karakter: kod + tip + özellik) */
const KEYWORD_MAX_LENGTH = 50
/** "Kod + ürün tipi" önerisi (ör. "bd3186icfp alttan donduruculu buzdolabı") her kategorinin en popüler kaç ürünü için */
const CODE_KEYWORDS_PER_CATEGORY = 2
/** Uzun adlı aksesuarlar renk/kapasite birleşimi ve kod önerisi üretmez; ürün tipleri listenin en sonuna düşer */
const KEYWORD_SKIP_CATEGORIES: ReadonlySet<string> = new Set(['temizlik-bakim'])

/**
 * Sık aranan terimler — Profilo'nun arama kayıtlarına dayanan "Öneriler" listesinin klondaki karşılığı. Liste TEK bir
 * popülerlik sırasıdır: bir sorgu için eşleşen terimler bu sırayla gelir. Sıra Profilo'da ölçülen listelerden kuruldu
 * ("buzdolabı", "çamaşır", "ankastre", "fırın", "kahve"); klon kataloğunda karşılığı olmayan terimler (ankastre setleri,
 * mikrodalga / filtre kahve makinesi, L / XL buzdolabı) yerine en yakın klon terimi kondu. Hiç sonuç vermeyen terim
 * havuza alınmaz (her öneri en az bir ürün listeler); "profilo" marka adı aramada yok sayılır.
 */
const FREQUENT_SEARCHES: readonly string[] = [
  // Buzdolabı (Profilo: kod + özellik, tip, boyut ve renk çeşitleri)
  'profilo bd3186icfp no frost buzdolabı',
  'üstten donduruculu buzdolabı',
  'alttan donduruculu buzdolabı',
  'xxl buzdolabı',
  'bd3076wecn alttan donduruculu no frost buzdolabı',
  'profilo bd2186iexn buzdolabı',
  'no frost buzdolabı',
  'beyaz buzdolabı',
  'paslanmaz çelik buzdolabı',
  'bd3086 xxl buzdolabı',
  'home connect buzdolabı',
  // Çamaşır makinesi
  'çamaşır makineleri',
  'kurutma&çamaşır makinesi',
  'cga25203tr 10 kg çamaşır',
  'çamaşır makinesi kurutma makinesi',
  'kurutma&çamaşır makinesi 10 kg',
  '10 kg çamaşır kurutma makinesi',
  'çamaşır makinesi 10 kg cgk252z0tr',
  'profilo cga25203tr 10 kg çamaşır makinesi',
  'leke uzmanı çamaşır makinesi',
  '9 kg çamaşır makinesi',
  'home connect çamaşır makinesi',
  'çamaşır makinesi temizleyici',
  // Fırın ve ankastre (iki listenin ortak sırası)
  'fırınlar',
  'ankastre ocaklar',
  'ankastre fırınlar',
  'ankastre ocaklar sert cam',
  'ocaklar ankastre',
  'solo fırın',
  'gri ankastre',
  'profilo ankastre fırın fxsa243s',
  'frma234g ankastre fırın',
  'midi fırın',
  'profilo frma234b beyaz ankastre fırın',
  'profilo ankastre fırın',
  'buhar destekli fırın',
  'siyah ankastre fırın',
  'ocaklı fırın',
  'gazlı ankastre ocak',
  'indüksiyonlu ocak',
  'set üstü ocak',
  'gazlı ocak',
  // Kurutma makinesi
  'kurutma makineleri',
  'ısı pompalı kurutma makinesi',
  'km9611ctr kurutma makinesi',
  '9 kg kurutma makinesi',
  '10 kg kurutma makinesi',
  'home connect kurutma makinesi',
  // Bulaşık makinesi
  'bulaşık makineleri',
  'bms682v7 bulaşık makinesi',
  '14 kişilik bulaşık makinesi',
  '13 kişilik bulaşık makinesi',
  'inox bulaşık makinesi',
  'beyaz bulaşık makinesi',
  'ankastre bulaşık makinesi',
  'solo bulaşık makinesi',
  'home connect bulaşık makinesi',
  'bulaşık makinesi temizleyici',
  // Derin dondurucu
  'dikey derin dondurucu',
  'no frost derin dondurucu',
  // Küçük ev aletleri
  'kahve makineleri',
  'kahve',
  'türk kahve makinesi',
  'türk kahve',
  'türk kahve makinesi sohbet comfort plus gümüş',
  'sohbet kahve makinesi',
  '5 fincan türk kahve makinesi',
  '10 fincan türk kahve makinesi',
  'tek cezveli kahve makinesi',
  'türk kahvesi',
  'çay makineleri',
  'cam gövdeli çay makinesi',
  'tost makinesi',
  'şarjlı dikey süpürge',
  'toz torbasız süpürge',
  'toz torbalı süpürge',
  // Klima
  'inverter klima',
  'split klima',
  '9.000 btu klima',
  '12.000 btu klima',
  '18.000 btu klima',
  '24.000 btu klima',
]

/** Öneri kaynağı; küçük değer önce listelenir (sık aranan terimler en başta, kod önerileri ve aksesuarlar en sonda) */
const KEYWORD_GROUP = { frequent: 0, category: 1, type: 2, variant: 3, code: 4, accessory: 5 } as const
type KeywordGroup = (typeof KEYWORD_GROUP)[keyof typeof KEYWORD_GROUP]

interface KeywordEntry {
  text: string
  /** normalizeText(text): tekilleştirme anahtarı ve "sorgunun kendisi mi" karşılaştırması */
  key: string
  /** Arama kelimeleri (katlanmış + yazıldığı gibi + kökler; sorgu eşleşmesi için) */
  words: SearchWord[]
  group: KeywordGroup
  /** Grup içi sıra (liste sırası, kategori sırası, ürün sayısı / popülerlik) */
  rank: number
}

/**
 * Öneri metni: Türkçe küçük harf; "I" ile başlayan Latince sözcük (Inox) "ı" ile yazılmaz, "Ad, Nitelik" biçimi
 * ("Klima, Ev Tipi") "nitelik ad" sırasına çevrilir, parantezli ek atılır, boşluklar sadeleşir.
 */
export function keywordText(raw: string): string {
  const flipped = raw.replace(/^([^,]+),\s*([^,]+)$/, '$2 $1')
  return flipped
    .replace(/\([^)]*\)/g, ' ')
    .toLocaleLowerCase('tr-TR')
    .replace(/(^|[^a-zçğıöşü])ınox/g, '$1inox')
    .replace(/\s+/g, ' ')
    .trim()
}

const keywordPoolCache = new WeakMap<readonly Product[], KeywordEntry[]>()

/**
 * Öneri havuzu (katalog başına bir kez): sık aranan terimler, kategori adları, ürün tipleri (ad ilk parçası),
 * renk / kapasite + kategori adı birleşimleri, "kod + tip" ve aksesuar tipleri. Aynı metin ilk (öncelikli) grubunda
 * kalır; arandığında hiç ürün bulmayan aday atılır.
 */
function keywordPool(products: readonly Product[], categories: readonly Category[]): KeywordEntry[] {
  const cached = keywordPoolCache.get(products)
  if (cached) return cached

  const entries = new Map<string, KeywordEntry>()
  const add = (raw: string, group: KeywordGroup, rank: number): void => {
    const text = keywordText(raw)
    const key = normalizeText(text)
    if (key === '' || text.length > KEYWORD_MAX_LENGTH || entries.has(key)) return
    if (searchProducts(products, text).length === 0) return
    entries.set(key, { text, key, words: splitSearchWords(text), group, rank })
  }
  const counted = (items: readonly string[]): [string, number][] => {
    const counts = new Map<string, number>()
    for (const item of items) counts.set(item, (counts.get(item) ?? 0) + 1)
    return [...counts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'tr'))
  }

  FREQUENT_SEARCHES.forEach((term, index) => add(term, KEYWORD_GROUP.frequent, index))
  const categoryName = new Map(categories.map((category) => [category.slug, keywordText(category.name)]))
  const ordered = [...categories].sort((a, b) => a.order - b.order)
  ordered.forEach((category, index) => add(category.name, KEYWORD_GROUP.category, index))
  const typesOf = (accessory: boolean): string[] =>
    products
      .filter((product) => KEYWORD_SKIP_CATEGORIES.has(product.categorySlug) === accessory)
      .map((product) => product.nameParts[0] ?? '')
  counted(typesOf(false)).forEach(([type], index) => add(type, KEYWORD_GROUP.type, index))

  const variants: string[] = []
  for (const product of products) {
    const noun = categoryName.get(product.categorySlug)
    if (!noun || KEYWORD_SKIP_CATEGORIES.has(product.categorySlug)) continue
    if (product.color && !product.color.includes(',')) variants.push(`${product.color} ${noun}`)
    for (const tag of product.tags) if (/^\d+ (?:kg|kişilik|fincan)$/.test(tag)) variants.push(`${tag} ${noun}`)
  }
  counted(variants).forEach(([variant], index) => add(variant, KEYWORD_GROUP.variant, index))

  const byCategory = new Map<string, Product[]>()
  for (const product of products) {
    if (KEYWORD_SKIP_CATEGORIES.has(product.categorySlug)) continue
    byCategory.set(product.categorySlug, [...(byCategory.get(product.categorySlug) ?? []), product])
  }
  const coded = [...byCategory.values()]
    .flatMap((items) => [...items].sort((a, b) => b.popularity - a.popularity).slice(0, CODE_KEYWORDS_PER_CATEGORY))
    .sort((a, b) => b.popularity - a.popularity)
  coded.forEach((product, index) =>
    add(`${product.id.toLowerCase()} ${keywordText(product.nameParts[0] ?? '')}`, KEYWORD_GROUP.code, index),
  )

  counted(typesOf(true)).forEach(([type], index) => add(type, KEYWORD_GROUP.accessory, index))

  const pool = [...entries.values()]
  keywordPoolCache.set(products, pool)
  return pool
}

/**
 * Sorgunun her kelimesi aday terimin bir kelimesiyle eşleşir: önek / tam / aynı kök ("buzdolapları" ↔ "buzdolabı");
 * 5+ harfli sorgu kelimesinde gevşek eşleşme de.
 */
function keywordMatches(entry: KeywordEntry, tokens: readonly SearchWord[]): boolean {
  return tokens.every((token) =>
    entry.words.some((word) => {
      const level = searchWordLevel(word, token)
      return level >= 2 || (level === 1 && token.folded.length >= 5)
    }),
  )
}

/**
 * Arama katmanının "Öneriler" listesi (en çok `limit`): sorgunun tüm kelimeleriyle eşleşen havuz terimleri.
 * Sıra: yazıldığı gibi eşleşenler katlanınca eşleşenlerden ("çam" → "… sert cam") önce; sonra kaynak sırası — sık aranan
 * terimler (kendi popülerlik sırasıyla), kategori adları, ürün tipleri, renk / kapasite birleşimleri, "kod + tip",
 * aksesuarlar. Sorgunun kendisi (ör. "kahve") listelenmez.
 */
export function suggestSearchKeywords(query: string, limit = KEYWORD_SUGGESTION_LIMIT): string[] {
  const tokens = searchQueryTokens(query)
  if (tokens.length === 0 || limit <= 0) return []
  const own = normalizeText(query)
  return keywordPool(catalog.products, catalog.categories)
    .filter((entry) => entry.key !== own && keywordMatches(entry, tokens))
    .map((entry) => ({
      entry,
      asTyped: tokens.every((token) => entry.words.some((word) => searchWordLevel(word, token, 'raw') >= 2)),
    }))
    .sort(
      (a, b) => Number(b.asTyped) - Number(a.asTyped) || a.entry.group - b.entry.group || a.entry.rank - b.entry.rank,
    )
    .slice(0, limit)
    .map(({ entry }) => entry.text)
}

function readSearchQuery(value: unknown): string {
  const q = parseString(value, 'q') ?? ''
  if (q.length > MAX_QUERY_LENGTH) throw badRequest(`Arama terimi en fazla ${MAX_QUERY_LENGTH} karakter olabilir.`)
  return q
}

export function searchRouter(): Router {
  const router = express.Router()

  router
    .route('/search')
    .get(cacheCatalog, (req, res) => {
      const query = readQuery(req)
      const q = readSearchQuery(query.q)
      if (q.length < MIN_QUERY_LENGTH) throw badRequest(`Arama terimi en az ${MIN_QUERY_LENGTH} karakter olmalıdır.`)
      const params = parseListingParams(query)
      const base = searchProducts(catalog.products, q).map((hit) => hit.item)
      const { data, meta } = buildListing({ base, naturalOrder: 'relevance', ...resolveFacetContext(base, undefined) }, params)
      sendPaginated<ProductSummary, ProductListMeta & SearchMeta>(res, data, {
        ...meta,
        query: q,
        matchedCategories: findMatchedCategories(q, base, MATCHED_CATEGORY_LIMIT),
      })
    })
    .all(methodNotAllowed('GET'))

  router
    .route('/search/suggestions')
    .get(cacheCatalog, (req, res) => {
      const q = readSearchQuery(readQuery(req).q)
      if (q.length < MIN_SUGGESTION_LENGTH) {
        const empty: SearchSuggestions = { query: q, products: [], categories: [], keywords: [] }
        sendData(res, empty)
        return
      }
      const results = searchProducts(catalog.products, q).map((hit) => hit.item)
      const suggestions: SearchSuggestions = {
        query: q,
        products: results.slice(0, SUGGESTED_PRODUCT_LIMIT).map((product) => ({
          id: product.id,
          name: product.name,
          image: product.image,
          price: product.price,
          categorySlug: product.categorySlug,
        })),
        categories: findMatchedCategories(q, results, SUGGESTED_CATEGORY_LIMIT),
        keywords: suggestSearchKeywords(q),
      }
      sendData(res, suggestions)
    })
    .all(methodNotAllowed('GET'))

  return router
}
