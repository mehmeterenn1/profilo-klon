import { describe, expect, it } from 'vitest'
import type { ProductListMeta, ProductSummary, SearchMeta, SearchSuggestions } from '../../types'
import { POPULAR_SEARCHES } from '../../utils/constants'
import { getData, getError, getPage } from './helpers'

type SearchPageMeta = ProductListMeta & SearchMeta

/** Sorgunun tüm sonuçları (tek sayfa, en çok 48) */
async function searchAll(q: string): Promise<ProductSummary[]> {
  const page = await getPage<ProductSummary, SearchPageMeta>('/api/search', { q, limit: 48 })
  return page.data
}

const idsOf = (products: readonly ProductSummary[]): string[] => products.map((product) => product.id)
const sortedIds = (products: readonly ProductSummary[]): string[] => idsOf(products).sort()

describe('GET /api/search', () => {
  it('q zorunludur (1–100 karakter); Profilo gibi tek harfle de arar', async () => {
    expect((await getError('/api/search', 400)).message).toContain('en az 1 karakter')
    expect((await getError('/api/search', 400, { q: '   ' })).code).toBe('BAD_REQUEST')
    expect((await getError('/api/search', 400, { q: 'x'.repeat(101) })).code).toBe('BAD_REQUEST')
    const single = await getPage<ProductSummary, SearchPageMeta>('/api/search', { q: 'a' })
    expect(single.meta.query).toBe('a')
    const trimmed = await getPage<ProductSummary, SearchPageMeta>('/api/search', { q: ' b ' })
    expect(trimmed.meta.query).toBe('b')
  })

  it('Türkçe karakter duyarsız: "buzdolabı" = "BUZDOLABI" = "buzdolabi"', async () => {
    const a = await getPage<ProductSummary, SearchPageMeta>('/api/search', { q: 'buzdolabı', limit: 48 })
    const b = await getPage<ProductSummary, SearchPageMeta>('/api/search', { q: 'BUZDOLABI', limit: 48 })
    const c = await getPage<ProductSummary, SearchPageMeta>('/api/search', { q: 'buzdolabi', limit: 48 })
    expect(a.meta.total).toBeGreaterThanOrEqual(12)
    expect(idsOf(b.data)).toEqual(idsOf(a.data))
    expect(idsOf(c.data)).toEqual(idsOf(a.data))
    expect(a.meta.query).toBe('buzdolabı')
    expect(a.meta.matchedCategories).toEqual([{ slug: 'buzdolabi', name: 'Buzdolabı' }])
    // en alakalı sonuçlar gerçek buzdolapları
    expect(a.data.slice(0, 5).every((product) => product.categorySlug === 'buzdolabi')).toBe(true)
  })

  it('I / ı / İ / i tek harftir: "INOX" = "inox" = "ınox" = "İnox"', async () => {
    const inox = await searchAll('inox')
    expect(inox.length).toBeGreaterThan(0)
    for (const q of ['INOX', 'ınox', 'İnox', 'Inox']) expect(idsOf(await searchAll(q)), q).toEqual(idsOf(inox))
  })

  it('Türkçe çoğul ve iyelik ekleri: ocaklar = ocak, buzdolapları = buzdolabı, makineleri = makinesi, setleri = set', async () => {
    for (const [inflected, base] of [
      ['buzdolapları', 'buzdolabı'],
      ['buzdolaplari', 'buzdolabı'],
      ['fırınlar', 'fırın'],
      ['firinlar', 'fırın'],
      ['setleri', 'set'],
      ['çamaşır makineleri', 'çamaşır makinesi'],
      ['bulaşık makineleri', 'bulaşık makinesi'],
      ['kurutma makineleri', 'kurutma makinesi'],
    ] as const) {
      expect(idsOf(await searchAll(inflected)), inflected).toEqual(idsOf(await searchAll(base)))
    }
    // "ocaklar" aynı ürünleri bulur; ilk sıralar ocaklardır (ad + kategori), "Ocaklar için …" temizleyicisi onlardan sonra
    const hobs = await searchAll('ocaklar')
    const hob = await searchAll('ocak')
    expect(hobs.length).toBeGreaterThanOrEqual(9)
    expect(sortedIds(hobs)).toEqual(sortedIds(hob))
    for (const results of [hobs, hob]) {
      expect(results.slice(0, 9).every((product) => ['ankastre-ocak', 'set-ustu-ocak'].includes(product.categorySlug))).toBe(true)
    }
  })

  it('kategori benzeri sorguda cihazlar sarf ürünlerinden (temizlik / bakım) önce gelir', async () => {
    for (const q of ['buzdolapları', 'buzdolabı', 'çamaşır makinesi']) {
      const results = await searchAll(q)
      const firstConsumable = results.findIndex((product) => product.categorySlug === 'temizlik-bakim')
      expect(firstConsumable, q).toBeGreaterThan(0)
      expect(results.slice(firstConsumable).every((product) => product.categorySlug === 'temizlik-bakim'), q).toBe(true)
    }
  })

  it('"profilo" marka adı yok sayılır: "profilo buzdolabı" = "buzdolabı"', async () => {
    expect(idsOf(await searchAll('profilo buzdolabı'))).toEqual(idsOf(await searchAll('buzdolabı')))
    // yalnız marka adı aranırsa kelime korunur (boş sorgu sayılmaz)
    expect((await getPage<ProductSummary, SearchPageMeta>('/api/search', { q: 'profilo' })).meta.query).toBe('profilo')
  })

  it('ürün kodu tam eşleşmesi ilk sıradadır', async () => {
    const page = await getPage<ProductSummary, SearchPageMeta>('/api/search', { q: 'cgk264y0tr' })
    expect(page.data[0]?.id).toBe('CGK264Y0TR')
  })

  it('çok kelimeli sorguda tüm kelimeler eşleşmelidir (VE)', async () => {
    const page = await getPage<ProductSummary, SearchPageMeta>('/api/search', { q: 'çamaşır makinesi 11 kg', limit: 48 })
    expect(page.meta.total).toBeGreaterThan(0)
    expect(page.data.every((product) => product.nameParts.includes('11 kg'))).toBe(true)
  })

  it('ProductListMeta alanları + sort, sayfalama ve facet filtreleri', async () => {
    const page = await getPage<ProductSummary, SearchPageMeta>('/api/search', { q: 'makinesi', sort: 'price-asc', limit: 5, page: 2 })
    expect(page.meta).toMatchObject({ page: 2, limit: 5, sort: 'price-asc', hasPrev: true })
    expect(page.meta.facets.length).toBeGreaterThan(0)
    const prices = page.data.map((product) => product.price)
    expect(prices).toEqual([...prices].sort((x, y) => x - y))
    const filtered = await getPage<ProductSummary, SearchPageMeta>('/api/search', { q: 'kahve', capacity: '5-fincan' })
    expect(filtered.meta.total).toBeGreaterThan(0)
    expect(filtered.data.every((product) => product.facets.capacity === '5-fincan')).toBe(true)
  })

  it('sonuç yoksa boş liste (200)', async () => {
    const page = await getPage<ProductSummary, SearchPageMeta>('/api/search', { q: 'zzqqxx' })
    expect(page.data).toEqual([])
    expect(page.meta).toMatchObject({ total: 0, totalPages: 0, matchedCategories: [], priceRange: { min: 0, max: 0 } })
  })

  it('"En çok arananlar" (POPULAR_SEARCHES): her sorgu sonuç verir; Profilo yazımı da aynı ürünleri bulur', async () => {
    expect(POPULAR_SEARCHES).toHaveLength(10)
    for (const item of POPULAR_SEARCHES) {
      const results = await searchAll(item.query)
      expect(results.length, item.label).toBeGreaterThan(0)
      // klonda set ürünü yok: "ankastre setleri" sonuç vermez, sorgusu bu yüzden "ankastre"dir
      if (item.label === 'ankastre setleri') continue
      expect(sortedIds(await searchAll(item.label)), item.label).toEqual(sortedIds(results))
    }
    expect(POPULAR_SEARCHES.find((item) => item.label === 'ankastre setleri')?.query).toBe('ankastre')
    expect(await searchAll('ankastre setleri')).toEqual([])
  })
})

describe('GET /api/search/suggestions', () => {
  it('≤ 5 ürün, ≤ 3 kategori, ≤ 10 anahtar kelime', async () => {
    const suggestions = await getData<SearchSuggestions>('/api/search/suggestions', { q: 'çam' })
    expect(suggestions.query).toBe('çam')
    expect(suggestions.products.length).toBeGreaterThan(0)
    expect(suggestions.products.length).toBeLessThanOrEqual(5)
    expect(suggestions.categories.length).toBeLessThanOrEqual(3)
    expect(suggestions.keywords.length).toBeLessThanOrEqual(10)
    expect(Object.keys(suggestions.products[0] ?? {}).sort()).toEqual(['categorySlug', 'id', 'image', 'name', 'price'])
    // yazıldığı gibi eşleşenler (çamaşır) katlanarak eşleşenlerden (cam) önce gelir
    expect(suggestions.products[0]?.categorySlug).toBe('camasir-makinesi')
    expect(suggestions.categories).toContainEqual({ slug: 'camasir-makinesi', name: 'Çamaşır Makinesi' })
    expect(suggestions.keywords[0]).toBe('çamaşır makineleri')
    // yazıldığı gibi eşleşen öneriler ("çamaşır …") katlanınca eşleşenlerden ("… sert cam") önce gelir
    expect(suggestions.keywords.every((keyword) => keyword.includes('çam'))).toBe(true)
  })

  it('sık aramalarda 10 öneri: tekil, sorgunun kendisi yok, her biri sonuç listeler', async () => {
    for (const q of ['buzdolabı', 'çamaşır', 'bulaşık', 'ankastre', 'fırın', 'kahve']) {
      const { keywords } = await getData<SearchSuggestions>('/api/search/suggestions', { q })
      expect(keywords, q).toHaveLength(10)
      expect(new Set(keywords).size, q).toBe(keywords.length)
      expect(keywords, q).not.toContain(q)
      for (const keyword of keywords) {
        expect(keyword, q).toBe(keyword.toLocaleLowerCase('tr-TR'))
        const page = await getPage<ProductSummary, SearchPageMeta>('/api/search', { q: keyword, limit: 1 })
        expect(page.meta.total, keyword).toBeGreaterThan(0)
      }
    }
  })

  it('öneri sırası Profilo gibi: kod + özellik, tip, çeşit; en çok 3 kategori; Latince sözcükler "i" ile', async () => {
    const fridge = await getData<SearchSuggestions>('/api/search/suggestions', { q: 'buzdolabı' })
    expect(fridge.keywords.slice(0, 3)).toEqual([
      'profilo bd3186icfp no frost buzdolabı',
      'üstten donduruculu buzdolabı',
      'alttan donduruculu buzdolabı',
    ])
    expect(fridge.keywords.filter((keyword) => /\bbd\d/.test(keyword)).length).toBeGreaterThanOrEqual(2)
    const builtIn = await getData<SearchSuggestions>('/api/search/suggestions', { q: 'ankastre' })
    expect(builtIn.keywords.slice(0, 3)).toEqual(['ankastre ocaklar', 'ankastre fırınlar', 'ankastre ocaklar sert cam'])
    expect(builtIn.categories.map((category) => category.name)).toEqual(['Ankastre Fırın', 'Ankastre Ocak', 'Ankastre Bulaşık Makinesi'])
    const inox = await getData<SearchSuggestions>('/api/search/suggestions', { q: 'inox' })
    expect(inox.keywords).toContain('inox bulaşık makinesi')
    expect(inox.keywords.some((keyword) => keyword.includes('ınox'))).toBe(false)
    const upper = await getData<SearchSuggestions>('/api/search/suggestions', { q: 'INOX' })
    expect(upper.keywords).toEqual(inox.keywords)
    expect(upper.products).toEqual(inox.products)
  })

  it('Türkçe ekleri tolere eder ("buzdolapları"): ürün önerileri cihazlardır', async () => {
    const suggestions = await getData<SearchSuggestions>('/api/search/suggestions', { q: 'buzdolapları' })
    expect(suggestions.products.length).toBeGreaterThan(0)
    expect(suggestions.products.every((product) => product.categorySlug === 'buzdolabi')).toBe(true)
    expect(suggestions.categories).toContainEqual({ slug: 'buzdolabi', name: 'Buzdolabı' })
    expect(suggestions.keywords).not.toContain('buzdolapları')
  })

  it('2 karakterden kısa sorguda boş öneriler', async () => {
    const suggestions = await getData<SearchSuggestions>('/api/search/suggestions', { q: 'k' })
    expect(suggestions).toEqual({ query: 'k', products: [], categories: [], keywords: [] })
    const empty = await getData<SearchSuggestions>('/api/search/suggestions')
    expect(empty.products).toEqual([])
  })
})
