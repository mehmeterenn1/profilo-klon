import { describe, expect, it } from 'vitest'
import type { ProductListMeta, ProductSummary, SearchMeta, SearchSuggestions } from '../../types'
import { getData, getError, getPage } from './helpers'

type SearchPageMeta = ProductListMeta & SearchMeta

describe('GET /api/search', () => {
  it('q zorunludur ve en az 2 karakter olmalıdır', async () => {
    expect((await getError('/api/search', 400)).message).toContain('en az 2 karakter')
    expect((await getError('/api/search', 400, { q: 'a' })).code).toBe('BAD_REQUEST')
    expect((await getError('/api/search', 400, { q: ' b ' })).code).toBe('BAD_REQUEST')
    expect((await getError('/api/search', 400, { q: 'x'.repeat(101) })).code).toBe('BAD_REQUEST')
  })

  it('Türkçe karakter duyarsız: "buzdolabı" = "BUZDOLABI" = "buzdolabi"', async () => {
    const a = await getPage<ProductSummary, SearchPageMeta>('/api/search', { q: 'buzdolabı', limit: 48 })
    const b = await getPage<ProductSummary, SearchPageMeta>('/api/search', { q: 'BUZDOLABI', limit: 48 })
    const c = await getPage<ProductSummary, SearchPageMeta>('/api/search', { q: 'buzdolabi', limit: 48 })
    expect(a.meta.total).toBeGreaterThanOrEqual(12)
    expect(b.data.map((product) => product.id)).toEqual(a.data.map((product) => product.id))
    expect(c.data.map((product) => product.id)).toEqual(a.data.map((product) => product.id))
    expect(a.meta.query).toBe('buzdolabı')
    expect(a.meta.matchedCategories).toEqual([{ slug: 'buzdolabi', name: 'Buzdolabı' }])
    // en alakalı sonuçlar gerçek buzdolapları
    expect(a.data.slice(0, 5).every((product) => product.categorySlug === 'buzdolabi')).toBe(true)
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
})

describe('GET /api/search/suggestions', () => {
  it('≤ 5 ürün, ≤ 4 kategori, ≤ 5 anahtar kelime', async () => {
    const suggestions = await getData<SearchSuggestions>('/api/search/suggestions', { q: 'çam' })
    expect(suggestions.query).toBe('çam')
    expect(suggestions.products.length).toBeGreaterThan(0)
    expect(suggestions.products.length).toBeLessThanOrEqual(5)
    expect(suggestions.categories.length).toBeLessThanOrEqual(4)
    expect(suggestions.keywords.length).toBeLessThanOrEqual(5)
    expect(Object.keys(suggestions.products[0] ?? {}).sort()).toEqual(['categorySlug', 'id', 'image', 'name', 'price'])
    // yazıldığı gibi eşleşenler (çamaşır) katlanarak eşleşenlerden (cam) önce gelir
    expect(suggestions.products[0]?.categorySlug).toBe('camasir-makinesi')
    expect(suggestions.categories).toContainEqual({ slug: 'camasir-makinesi', name: 'Çamaşır Makinesi' })
    expect(suggestions.keywords[0]).toBe('çamaşır makinesi')
  })

  it('Türkçe ekleri tolere eder ("buzdolapları")', async () => {
    const suggestions = await getData<SearchSuggestions>('/api/search/suggestions', { q: 'buzdolapları' })
    expect(suggestions.products.length).toBeGreaterThan(0)
    expect(suggestions.categories).toContainEqual({ slug: 'buzdolabi', name: 'Buzdolabı' })
  })

  it('2 karakterden kısa sorguda boş öneriler', async () => {
    const suggestions = await getData<SearchSuggestions>('/api/search/suggestions', { q: 'k' })
    expect(suggestions).toEqual({ query: 'k', products: [], categories: [], keywords: [] })
    const empty = await getData<SearchSuggestions>('/api/search/suggestions')
    expect(empty.products).toEqual([])
  })
})
