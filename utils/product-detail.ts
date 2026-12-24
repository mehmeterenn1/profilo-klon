/**
 * Ürün detayı / karşılaştırma / yorum bölümleri için saf yardımcılar (Faz 2 — urun-detay).
 * Nuxt auto-import'una güvenmez (göreli import) → Vitest ile test edilir: tests/unit/product-detail.test.ts
 *
 * - toProductSummary: tam ürün modelinden kart/sepet için hafif model (sepete eklerken detay alanları taşınmaz)
 * - buildProductBreadcrumb: kategori ağacından (parentSlug zinciri) ürün yolu; ağaç yoksa categoryPath adları
 * - buildProductJsonLd / buildBreadcrumbJsonLd / serializeJsonLd: schema.org yapısal verisi (</script> kaçışlı)
 * - foldSearchText / searchSpecGroups / highlightSearchMatches: "Ürün bilgisi ara" (Türkçe harf ve büyük/küçük harf duyarsız)
 * - buildCompareSections / compareValuesDiffer: karşılaştırma tablosunun hizalanmış özellik satırları
 * - sortReviews / reviewStar: yorum listesi sıralama ve yıldız filtresi
 * - PRODUCT_SECTION_IDS / buildProductSections: ürün detayı bölüm kimlikleri ve yapışkan çubuk sekmeleri
 */
import type {
  BreadcrumbItem,
  Category,
  Product,
  ProductSummary,
  RatingStar,
  Review,
  SpecGroup,
} from '../types'
import { normalizeSearch } from './format'

// ── Bölümler ──────────────────────────────────────────────────────────────────

/** Ürün detayı bölüm kimlikleri (StickyProductBar sekmeleri, ProductInfoSections, sayfa) */
export const PRODUCT_SECTION_IDS = {
  summary: 'ozet-teknik-bilgi',
  highlights: 'one-cikanlar',
  certificates: 'sertifikalar',
  specs: 'ek-urun-bilgileri',
  similar: 'benzer-urunler',
  documents: 'kilavuz-ve-dokumanlar',
  care: 'temizlik-ve-bakim-urunleri',
  reviews: 'yorumlar',
} as const

// Bu dosyanın dışa aktardığı tipler (ProductSectionLink, Spec*, HighlightPart, Compare*, ReviewSort) merkezi types/ altındadır
// (types/product.ts, types/user.ts); eski içe aktarmalar kırılmasın diye burada aynı adla yeniden dışa aktarılır.
export type ProductSectionLink = import('../types').ProductSectionLink

/**
 * Sayfada gerçekten çizilen bölümlerin sekme listesi (boş bölümler atlanır; sıra sayfadaki sırayla aynı).
 * Etiketler Profilo sekme çubuğundakilerle aynıdır ("Benzer ürünler", "Temizlik ve Bakım Ürünleri", "Yorumlar").
 */
export function buildProductSections(
  product: Pick<Product, 'summarySpecs' | 'highlights' | 'specGroups' | 'documents'>,
  options: { similar?: boolean; care?: boolean; reviews?: boolean } = {},
): ProductSectionLink[] {
  const sections: ProductSectionLink[] = []
  if (product.summarySpecs.length) sections.push({ id: PRODUCT_SECTION_IDS.summary, label: 'Özet Teknik Bilgi' })
  if (product.highlights.length) sections.push({ id: PRODUCT_SECTION_IDS.highlights, label: 'Öne Çıkanlar' })
  sections.push({ id: PRODUCT_SECTION_IDS.certificates, label: 'Sertifikalar' })
  if (product.specGroups.length) sections.push({ id: PRODUCT_SECTION_IDS.specs, label: 'Ek Ürün Bilgileri' })
  if (options.similar) sections.push({ id: PRODUCT_SECTION_IDS.similar, label: 'Benzer ürünler' })
  if (product.documents.length) sections.push({ id: PRODUCT_SECTION_IDS.documents, label: 'Kılavuz ve Dokümanlar' })
  if (options.care) sections.push({ id: PRODUCT_SECTION_IDS.care, label: 'Temizlik ve Bakım Ürünleri' })
  if (options.reviews ?? true) sections.push({ id: PRODUCT_SECTION_IDS.reviews, label: 'Yorumlar' })
  return sections
}

// ── Ürün modeli ────────────────────────────────────────────────────────────────

/** Product → ProductSummary (yalnız liste/sepet alanları; diziler/nesneler kopyalanır) */
export function toProductSummary(product: ProductSummary): ProductSummary {
  return {
    id: product.id,
    name: product.name,
    nameParts: [...product.nameParts],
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
    badges: product.badges.map((badge) => ({ ...badge })),
    isNew: product.isNew,
    homeConnect: product.homeConnect,
    color: product.color,
    keySpec: product.keySpec ? { ...product.keySpec } : null,
    image: product.image,
    facets: { ...product.facets },
    createdAt: product.createdAt,
    popularity: product.popularity,
  }
}

// ── Breadcrumb ────────────────────────────────────────────────────────────────

type CategoryRef = Pick<Category, 'slug' | 'name' | 'parentSlug'>

/**
 * Ana Sayfa → üst kategoriler → ürünün kategorisi → ürün kodu (aktif, bağlantısız).
 * Kategori listesi (catalog store) varsa `categorySlug`'dan köke `parentSlug` zinciri izlenir (döngüye karşı korumalı);
 * yoksa / kategori bulunamazsa `categoryPath` adları kullanılır (yalnız sondaki ürün kategorisi bağlantılıdır).
 */
export function buildProductBreadcrumb(
  product: Pick<Product, 'id' | 'categorySlug' | 'categoryPath'>,
  categories: readonly CategoryRef[],
): BreadcrumbItem[] {
  const bySlug = new Map(categories.map((category) => [category.slug, category]))
  const chain: CategoryRef[] = []
  const seen = new Set<string>()
  let current = bySlug.get(product.categorySlug)
  while (current && !seen.has(current.slug)) {
    seen.add(current.slug)
    chain.unshift(current)
    current = current.parentSlug ? bySlug.get(current.parentSlug) : undefined
  }

  const trail: BreadcrumbItem[] =
    chain.length > 0
      ? chain.map((category) => ({ label: category.name, to: `/category/${category.slug}` }))
      : product.categoryPath
          .map((name) => name.trim())
          .filter(Boolean)
          .map((name, index, names) =>
            index === names.length - 1 && product.categorySlug
              ? { label: name, to: `/category/${product.categorySlug}` }
              : { label: name },
          )

  return [{ label: 'Ana Sayfa', to: '/' }, ...trail, { label: product.id }]
}

// ── Yapısal veri (JSON-LD) ──────────────────────────────────────────────────────

function absoluteUrl(siteUrl: string, path: string): string {
  if (/^https?:\/\//i.test(path)) return path
  const base = siteUrl.replace(/\/+$/, '')
  return `${base}${path.startsWith('/') ? path : `/${path}`}`
}

/** schema.org Product (+ Offer, isteğe bağlı AggregateRating) */
export function buildProductJsonLd(product: Product, siteUrl: string): Record<string, unknown> {
  const url = absoluteUrl(siteUrl, `/product/${encodeURIComponent(product.id)}`)
  const images = (product.images.length > 0 ? product.images.map((image) => image.src) : [product.image])
    .filter(Boolean)
    .map((src) => absoluteUrl(siteUrl, src))

  const data: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: product.name,
    sku: product.id,
    mpn: product.id,
    image: images,
    description: product.description,
    brand: { '@type': 'Brand', name: 'Profilo' },
    category: product.categoryPath.join(' > '),
    offers: {
      '@type': 'Offer',
      url,
      price: product.price.toFixed(2),
      priceCurrency: 'TRY',
      availability:
        product.stockStatus === 'out_of_stock' ? 'https://schema.org/OutOfStock' : 'https://schema.org/InStock',
      itemCondition: 'https://schema.org/NewCondition',
    },
  }
  if (product.reviewCount > 0 && product.rating > 0) {
    data.aggregateRating = {
      '@type': 'AggregateRating',
      ratingValue: Math.round(Math.min(Math.max(product.rating, 1), 5) * 10) / 10,
      reviewCount: Math.floor(product.reviewCount),
      bestRating: 5,
      worstRating: 1,
    }
  }
  return data
}

/** schema.org BreadcrumbList (bağlantısız son öğe sayfanın kendi adresini alır) */
export function buildBreadcrumbJsonLd(
  items: readonly BreadcrumbItem[],
  siteUrl: string,
  currentPath: string,
): Record<string, unknown> {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: item.label,
      item: absoluteUrl(siteUrl, item.to ?? currentPath),
    })),
  }
}

/**
 * JSON-LD'yi <script type="application/ld+json"> içine güvenle yazılacak metne çevirir:
 * `<`, `>`, `&` ve U+2028/U+2029 kaçışlanır → "</script>" içeren veri betiği kapatamaz.
 */
export function serializeJsonLd(data: unknown): string {
  return JSON.stringify(data)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029')
}

// ── Ürün bilgisi arama ────────────────────────────────────────────────────────

const FOLD_MAP: Record<string, string> = { ç: 'c', ğ: 'g', ı: 'i', ö: 'o', ş: 's', ü: 'u', â: 'a', î: 'i', û: 'u' }

/**
 * Aramaya uygun metin: Türkçe küçük harf + Türkçe harfler Latin karşılığına (ç→c, ı→i, ş→s ...).
 * Karakter karakter katlanır → çıktı uzunluğu girdiyle aynıdır (eşleşme konumları özgün metne uyar).
 */
export function foldSearchText(text: string): string {
  let out = ''
  for (const char of text) {
    const lower = char.toLocaleLowerCase('tr-TR')
    const single = lower.length === char.length ? lower : char
    out += FOLD_MAP[single] ?? single
  }
  return out
}

/** Sorguyu kelimelere ayırır (normalizeSearch + katlama); boş sorgu → [] */
function searchTokens(query: string): string[] {
  return foldSearchText(normalizeSearch(query))
    .split(/\s+/)
    .filter((token) => token.length > 0)
}

export type SpecGroupMatch = import('../types').SpecGroupMatch
export type SpecSearchResult = import('../types').SpecSearchResult

/**
 * "Ürün bilgisi ara": her kelime satırın etiket + değer metninde geçmeli (sıra önemsiz).
 * Grup başlığı eşleşirse grup da sonuçlara girer (satırları vurgulanmaz).
 */
export function searchSpecGroups(groups: readonly SpecGroup[], query: string): SpecSearchResult {
  const tokens = searchTokens(query)
  const result: SpecSearchResult = { query: query.trim(), groups: [], rowCount: 0 }
  if (tokens.length === 0) return result

  groups.forEach((group, index) => {
    const title = foldSearchText(group.title)
    const titleMatch = tokens.every((token) => title.includes(token))
    const rows: number[] = []
    group.specs.forEach((spec, rowIndex) => {
      const haystack = foldSearchText(`${spec.label} ${spec.value}`)
      if (tokens.every((token) => haystack.includes(token))) rows.push(rowIndex)
    })
    if (titleMatch || rows.length > 0) {
      result.groups.push({ index, titleMatch, rows })
      result.rowCount += rows.length
    }
  })
  return result
}

export type HighlightPart = import('../types').HighlightPart

/** Metni sorgu kelimelerinin geçtiği yerlerden parçalara böler (<mark> çizimi için); eşleşme yoksa tek parça */
export function highlightSearchMatches(text: string, query: string): HighlightPart[] {
  const tokens = searchTokens(query)
  if (!text || tokens.length === 0) return [{ text, match: false }]

  const folded = foldSearchText(text)
  const marked = new Array<boolean>(text.length).fill(false)
  for (const token of tokens) {
    let from = folded.indexOf(token)
    while (from !== -1) {
      marked.fill(true, from, from + token.length)
      from = folded.indexOf(token, from + token.length)
    }
  }

  const parts: HighlightPart[] = []
  let start = 0
  for (let i = 1; i <= text.length; i++) {
    if (i === text.length || marked[i] !== marked[start]) {
      parts.push({ text: text.slice(start, i), match: marked[start] ?? false })
      start = i
    }
  }
  return parts
}

// ── Karşılaştırma ─────────────────────────────────────────────────────────────

export const COMPARE_EMPTY_VALUE = '—'

export type CompareRow = import('../types').CompareRow
export type CompareSection = import('../types').CompareSection

/** Değerler (büyük/küçük harf ve boşluk duyarsız) birbirinden farklı mı? Tek değer → false */
export function compareValuesDiffer(values: readonly string[]): boolean {
  if (values.length < 2) return false
  const normalized = values.map((value) => foldSearchText(value.trim().replace(/\s+/g, ' ')))
  return normalized.some((value) => value !== normalized[0])
}

/**
 * Ürünlerin specGroups'larını hizalı satırlara çevirir: gruplar ve gruptaki etiketler ilk görülme sırasıyla birleştirilir,
 * aynı grup + etiket tek satırdır (etiketler büyük/küçük harf duyarsız eşleşir); ürünün o satırı yoksa "—".
 */
export function buildCompareSections(products: readonly Pick<Product, 'specGroups'>[]): CompareSection[] {
  const sections: { title: string; key: string; rows: { key: string; label: string }[] }[] = []
  const sectionByKey = new Map<string, (typeof sections)[number]>()

  for (const product of products) {
    for (const group of product.specGroups) {
      const sectionKey = foldSearchText(group.title.trim())
      let section = sectionByKey.get(sectionKey)
      if (!section) {
        section = { title: group.title.trim(), key: sectionKey, rows: [] }
        sectionByKey.set(sectionKey, section)
        sections.push(section)
      }
      for (const spec of group.specs) {
        const rowKey = `${sectionKey}::${foldSearchText(spec.label.trim())}`
        if (!section.rows.some((row) => row.key === rowKey)) section.rows.push({ key: rowKey, label: spec.label.trim() })
      }
    }
  }

  return sections.map((section) => ({
    title: section.title,
    rows: section.rows.map((row) => {
      const values = products.map((product) => {
        const group = product.specGroups.find((entry) => foldSearchText(entry.title.trim()) === section.key)
        const spec = group?.specs.find((entry) => `${section.key}::${foldSearchText(entry.label.trim())}` === row.key)
        const value = spec?.value.trim()
        return value ? value : COMPARE_EMPTY_VALUE
      })
      return { key: row.key, label: row.label, values, isDifferent: compareValuesDiffer(values) }
    }),
  }))
}

// ── Yorumlar ──────────────────────────────────────────────────────────────────

export type ReviewSort = import('../types').ReviewSort

function timeOf(review: Pick<Review, 'createdAt'>): number {
  const time = Date.parse(review.createdAt)
  return Number.isNaN(time) ? 0 : time
}

/** En yeni / en yüksek puan / en düşük puan (eşit puanda en yeni önce); girdiyi değiştirmez */
export function sortReviews<T extends Pick<Review, 'rating' | 'createdAt'>>(reviews: readonly T[], sort: ReviewSort): T[] {
  const list = [...reviews]
  if (sort === 'newest') return list.sort((a, b) => timeOf(b) - timeOf(a))
  const direction = sort === 'rating-desc' ? -1 : 1
  return list.sort((a, b) => (a.rating - b.rating) * direction || timeOf(b) - timeOf(a))
}

/** Puan yıldızı (1-5 tam sayı) — yuvarlanmış puan */
export function reviewStar(rating: number): RatingStar {
  const rounded = Math.round(Number.isFinite(rating) ? rating : 1)
  if (rounded >= 5) return 5
  if (rounded <= 1) return 1
  return rounded === 2 ? 2 : rounded === 3 ? 3 : 4
}
