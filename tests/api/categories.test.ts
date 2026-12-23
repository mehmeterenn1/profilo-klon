import { describe, expect, it } from 'vitest'
import type { Category, CategoryDetail, CategoryNode, PaginatedResponse, ProductSummary } from '../../types'
import { getData, getError, getPage } from './helpers'

describe('GET /api/categories', () => {
  it('düz liste, order sırasıyla, ürün sayılarıyla', async () => {
    const categories = await getData<Category[]>('/api/categories')
    expect(categories.length).toBeGreaterThanOrEqual(10)
    const orders = categories.map((category) => category.order)
    expect(orders).toEqual([...orders].sort((a, b) => a - b))
    const washers = categories.find((category) => category.slug === 'camasir-makinesi')
    expect(washers).toMatchObject({ name: 'Çamaşır Makinesi', parentSlug: 'beyaz-esya', showOnHome: true })
    expect(washers?.facetKeys).toContain('capacity')
  })

  it('productCount, /api/products?category= toplamıyla aynıdır (alt kategoriler dahil)', async () => {
    const categories = await getData<Category[]>('/api/categories')
    for (const slug of ['beyaz-esya', 'camasir-makinesi', 'kucuk-ev-aletleri', 'klima']) {
      const category = categories.find((item) => item.slug === slug)
      const page: PaginatedResponse<ProductSummary> = await getPage<ProductSummary>('/api/products', { category: slug, limit: 1 })
      expect(category?.productCount).toBe(page.meta.total)
    }
  })

  it('tree=true → iç içe CategoryNode[] (5 kök)', async () => {
    const tree = await getData<CategoryNode[]>('/api/categories', { tree: 'true' })
    expect(tree.map((node) => node.slug)).toEqual(['beyaz-esya', 'ankastre', 'kucuk-ev-aletleri', 'klima', 'temizlik-bakim'])
    const whiteGoods = tree[0]
    expect(whiteGoods?.children.map((node) => node.slug).sort()).toEqual(
      ['buzdolabi', 'derin-dondurucu', 'camasir-makinesi', 'kurutma-makinesi', 'bulasik-makinesi', 'firin', 'set-ustu-ocak'].sort(),
    )
    expect(tree.find((node) => node.slug === 'ankastre')?.children.map((node) => node.slug).sort()).toEqual(
      ['ankastre-bulasik', 'ankastre-firin', 'ankastre-ocak'],
    )
    expect(tree.find((node) => node.slug === 'klima')?.children).toEqual([])
  })

  it('home=true → ana sayfa vitrini, sözleşmedeki sırayla', async () => {
    const home = await getData<Category[]>('/api/categories', { home: 'true' })
    expect(home.map((category) => category.slug)).toEqual([
      'buzdolabi', 'camasir-makinesi', 'kurutma-makinesi', 'bulasik-makinesi', 'derin-dondurucu', 'ankastre-firin', 'ankastre',
      'turk-kahve-makinesi', 'elektrikli-supurge', 'klima', 'temizlik-bakim',
    ])
    expect(home.every((category) => category.showOnHome)).toBe(true)
  })

  it('kutucuk görseli (tileImage) isteğe bağlıdır; verilmişse /images/ altındadır, alt kategoriler taşır', async () => {
    const categories = await getData<Category[]>('/api/categories')
    for (const category of categories) {
      if (category.tileImage !== undefined) expect(category.tileImage.startsWith('/images/')).toBe(true)
    }
    const detail = await getData<CategoryDetail>('/api/categories/beyaz-esya')
    expect(detail.children.find((child) => child.slug === 'camasir-makinesi')?.tileImage).toBe(
      '/images/subcategories/camasir-makinesi.webp',
    )
  })

  it('geçersiz bayrak veya tree+home birlikte → 400', async () => {
    expect((await getError('/api/categories', 400, { tree: 'evet' })).code).toBe('BAD_REQUEST')
    expect((await getError('/api/categories', 400, { tree: 'true', home: 'true' })).code).toBe('BAD_REQUEST')
  })
})

describe('GET /api/categories/:slug', () => {
  it('ana kategori: alt kategoriler + breadcrumb', async () => {
    const detail = await getData<CategoryDetail>('/api/categories/kucuk-ev-aletleri')
    expect(detail.name).toBe('Küçük Ev Aletleri')
    expect(detail.children.map((child) => child.slug)).toEqual([
      'turk-kahve-makinesi', 'cay-makinesi', 'tost-makinesi', 'elektrikli-supurge',
    ])
    expect(detail.breadcrumb).toEqual([{ label: 'Ana Sayfa', to: '/' }, { label: 'Küçük Ev Aletleri' }])
  })

  it('alt kategori: üst kategori bağlantılı breadcrumb, son eleman bağlantısız', async () => {
    const detail = await getData<CategoryDetail>('/api/categories/camasir-makinesi')
    expect(detail.children).toEqual([])
    expect(detail.seoTitle).toContain('Profilo')
    expect(detail.breadcrumb).toEqual([
      { label: 'Ana Sayfa', to: '/' },
      { label: 'Beyaz Eşya', to: '/category/beyaz-esya' },
      { label: 'Çamaşır Makinesi' },
    ])
  })

  it('bilinmeyen kategori → 404', async () => {
    const error = await getError('/api/categories/uzay-gemisi', 404)
    expect(error).toMatchObject({ status: 404, code: 'NOT_FOUND' })
  })
})
