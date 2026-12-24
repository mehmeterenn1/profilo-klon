import { describe, expect, it } from 'vitest'
import { catalog } from '../../server-api/lib/data'
import type { Product, ProductListMeta, ProductSummary } from '../../types'
import type { QueryParams } from './helpers'
import { errorOf, get, getData, getError, getPage } from './helpers'

type ListMeta = ProductListMeta

const SUMMARY_KEYS = [
  'id', 'name', 'nameParts', 'categorySlug', 'brandSlug', 'price', 'oldPrice', 'discountRate', 'rating', 'reviewCount', 'stock',
  'stockStatus', 'energyClass', 'badges', 'isNew', 'homeConnect', 'color', 'keySpec', 'image', 'facets', 'createdAt', 'popularity',
  'colorOptions', 'ceMark',
].sort()

const isNonIncreasing = (values: readonly number[]): boolean => values.every((value, index) => index === 0 || values[index - 1]! >= value)
const isNonDecreasing = (values: readonly number[]): boolean => values.every((value, index) => index === 0 || values[index - 1]! <= value)

describe('GET /api/products', () => {
  it('varsayılan: 12 ürünlük ilk sayfa, popülerliğe göre (recommended), özet model', async () => {
    const page = await getPage<ProductSummary, ListMeta>('/api/products')
    expect(page.meta).toMatchObject({ page: 1, limit: 12, total: catalog.products.length, hasPrev: false, hasNext: true, sort: 'recommended' })
    expect(page.meta.totalPages).toBe(Math.ceil(catalog.products.length / 12))
    expect(page.data).toHaveLength(12)
    expect(isNonIncreasing(page.data.map((product) => product.popularity))).toBe(true)
    expect(Object.keys(page.data[0]!).sort()).toEqual(SUMMARY_KEYS)
    expect(page.meta.priceRange.min).toBeLessThanOrEqual(page.meta.priceRange.max)
  })

  it('katalog uçları 60 sn önbelleklenebilir', async () => {
    const res = await get('/api/products').expect(200)
    expect(res.headers['cache-control']).toBe('public, max-age=60')
  })

  it('kart alanları: colorOptions "Renk" varyantlarından (var olan ürünlere bağlanır), ceMark bakım ürünlerinde false', async () => {
    // Veriden bağımsız: "Renk" grubunda en az iki seçeneği olan ilk ürün
    const colorGroup = (item: Product) => item.variants.find((group) => group.name === 'Renk')
    const colored = catalog.products.find((item) => (colorGroup(item)?.options.length ?? 0) > 1)
    expect(colored).toBeDefined()
    const [summary] = (await getPage<ProductSummary, ListMeta>('/api/products', { ids: colored!.id })).data
    expect(summary?.colorOptions).toEqual(
      colorGroup(colored!)!.options.map(({ productId, label, swatch }) => ({ productId, label, swatch })),
    )

    const fridges = await getPage<ProductSummary, ListMeta>('/api/products', { category: 'buzdolabi', limit: 48 })
    expect(fridges.data.every((item) => item.ceMark === true && Array.isArray(item.colorOptions))).toBe(true)
    const linked = fridges.data.flatMap((item) => item.colorOptions ?? []).map((option) => option.productId)
    expect(linked.every((id) => catalog.productById.has(id))).toBe(true)

    const care = await getPage<ProductSummary, ListMeta>('/api/products', { category: 'temizlik-bakim', limit: 48 })
    expect(care.data.length).toBeGreaterThan(0)
    expect(care.data.every((item) => item.ceMark === false)).toBe(true)
  })

  it('kategori filtresi alt kategorileri de kapsar', async () => {
    const page = await getPage<ProductSummary, ListMeta>('/api/products', { category: 'beyaz-esya', limit: 48 })
    const children = catalog.categories.filter((category) => category.parentSlug === 'beyaz-esya').map((category) => category.slug)
    expect(page.meta.total).toBe(catalog.products.filter((product) => children.includes(product.categorySlug)).length)
    expect(page.data.every((product) => children.includes(product.categorySlug))).toBe(true)
  })

  it('sayfalama: page/limit dilimleri ardışıktır, son sayfadan sonrası boştur', async () => {
    const all = await getPage<ProductSummary, ListMeta>('/api/products', { category: 'camasir-makinesi', sort: 'price-asc', limit: 48 })
    const second = await getPage<ProductSummary, ListMeta>('/api/products', { category: 'camasir-makinesi', sort: 'price-asc', limit: 5, page: 2 })
    expect(second.data.map((product) => product.id)).toEqual(all.data.slice(5, 10).map((product) => product.id))
    expect(second.meta).toMatchObject({ page: 2, limit: 5, total: 12, totalPages: 3, hasNext: true, hasPrev: true })
    const beyond = await getPage<ProductSummary, ListMeta>('/api/products', { category: 'camasir-makinesi', limit: 5, page: 9 })
    expect(beyond.data).toEqual([])
    expect(beyond.meta).toMatchObject({ page: 9, total: 12, hasNext: false, hasPrev: true })
  })

  describe('sıralama', () => {
    it('price-asc / price-desc', async () => {
      const asc = await getPage<ProductSummary, ListMeta>('/api/products', { sort: 'price-asc', limit: 48 })
      expect(asc.meta.sort).toBe('price-asc')
      expect(isNonDecreasing(asc.data.map((product) => product.price))).toBe(true)
      const desc = await getPage<ProductSummary, ListMeta>('/api/products', { sort: 'price-desc', limit: 48 })
      expect(isNonIncreasing(desc.data.map((product) => product.price))).toBe(true)
      expect(desc.data[0]!.price).toBe(asc.meta.priceRange.max)
    })

    it('rating, discount, newest, name-asc', async () => {
      const rating = await getPage<ProductSummary, ListMeta>('/api/products', { sort: 'rating', limit: 48 })
      expect(isNonIncreasing(rating.data.map((product) => product.rating))).toBe(true)
      const discount = await getPage<ProductSummary, ListMeta>('/api/products', { sort: 'discount', limit: 48 })
      expect(isNonIncreasing(discount.data.map((product) => product.discountRate ?? 0))).toBe(true)
      const newest = await getPage<ProductSummary, ListMeta>('/api/products', { sort: 'newest', limit: 48 })
      const dates = newest.data.map((product) => Date.parse(product.createdAt))
      expect(isNonIncreasing(dates)).toBe(true)
      const byName = await getPage<ProductSummary, ListMeta>('/api/products', { category: 'klima', sort: 'name-asc' })
      const names = byName.data.map((product) => product.name)
      expect(names).toEqual([...names].sort((a, b) => a.localeCompare(b, 'tr', { numeric: true, sensitivity: 'base' })))
    })

    it('best-selling (sentetik popülerlik) ve most-reviewed (değerlendirme sayısı)', async () => {
      const bestSelling = await getPage<ProductSummary, ListMeta>('/api/products', { sort: 'best-selling', limit: 48 })
      expect(isNonIncreasing(bestSelling.data.map((product) => product.popularity))).toBe(true)
      expect(bestSelling.meta.sort).toBe('best-selling')
      const mostReviewed = await getPage<ProductSummary, ListMeta>('/api/products', { sort: 'most-reviewed', limit: 48 })
      expect(isNonIncreasing(mostReviewed.data.map((product) => product.reviewCount))).toBe(true)
      expect(mostReviewed.meta.sort).toBe('most-reviewed')
    })

    it('limit en fazla 240: "Daha fazla görüntüle" yüklenen sayfaları tek istekte ister', async () => {
      const page = await getPage<ProductSummary, ListMeta>('/api/products', { limit: 240 })
      expect(page.meta).toMatchObject({ page: 1, limit: 240, totalPages: 1 })
      expect(page.data).toHaveLength(Math.min(240, page.meta.total))
    })

    it('geçersiz sort → 400', async () => {
      const error = await getError('/api/products', 400, { sort: 'cheapest' })
      expect(error).toMatchObject({ status: 400, code: 'BAD_REQUEST' })
      expect(error.message).toContain('sort')
    })
  })

  describe('filtreler', () => {
    it('minPrice / maxPrice; priceRange filtreden bağımsız (bağlam kümesi)', async () => {
      const unfiltered = await getPage<ProductSummary, ListMeta>('/api/products', { category: 'buzdolabi' })
      const page = await getPage<ProductSummary, ListMeta>('/api/products', { category: 'buzdolabi', minPrice: 85000, maxPrice: 95000 })
      expect(page.meta.total).toBeGreaterThan(0)
      expect(page.meta.total).toBeLessThan(unfiltered.meta.total)
      expect(page.data.every((product) => product.price >= 85000 && product.price <= 95000)).toBe(true)
      expect(page.meta.priceRange).toEqual(unfiltered.meta.priceRange)
    })

    it('inStock=true stokta olmayanları, onSale=true indirimsizleri çıkarır', async () => {
      const inStock = await getPage<ProductSummary, ListMeta>('/api/products', { inStock: 'true', limit: 48 })
      expect(inStock.meta.total).toBe(catalog.products.filter((product) => product.stockStatus !== 'out_of_stock').length)
      expect(inStock.data.every((product) => product.stock > 0)).toBe(true)
      const onSale = await getPage<ProductSummary, ListMeta>('/api/products', { onSale: 'true', limit: 48 })
      expect(onSale.meta.total).toBeGreaterThan(0)
      expect(onSale.data.every((product) => (product.discountRate ?? 0) > 0 && product.oldPrice !== null)).toBe(true)
    })

    it('facet: aynı facet içinde VEYA, farklı facet\'ler arasında VE', async () => {
      const page = await getPage<ProductSummary, ListMeta>('/api/products', {
        category: 'camasir-makinesi',
        capacity: '10-kg,11-kg',
        spinSpeed: '1400-rpm',
      })
      const expected = catalog.products.filter(
        (product) =>
          product.categorySlug === 'camasir-makinesi' &&
          ['10-kg', '11-kg'].includes(product.facets.capacity ?? '') &&
          product.facets.spinSpeed === '1400-rpm',
      )
      expect(page.meta.total).toBe(expected.length)
      expect(page.data.map((product) => product.id).sort()).toEqual(expected.map((product) => product.id).sort())
    })

    it('facet sayıları kendi seçimi hariç diğer tüm filtrelerle hesaplanır', async () => {
      const page = await getPage<ProductSummary, ListMeta>('/api/products', { category: 'camasir-makinesi', capacity: '11-kg' })
      const capacity = page.meta.facets.find((facet) => facet.key === 'capacity')
      const spin = page.meta.facets.find((facet) => facet.key === 'spinSpeed')
      expect(capacity?.label).toBe('Maksimum kapasite (kg)')
      // capacity sayıları capacity seçimini yok sayar → kategorideki tüm kapasiteli ürünler
      const totalWithCapacity = catalog.products.filter((p) => p.categorySlug === 'camasir-makinesi' && p.facets.capacity).length
      expect(capacity?.options.reduce((sum, option) => sum + option.count, 0)).toBe(totalWithCapacity)
      expect(capacity?.options.find((option) => option.value === '11-kg')).toMatchObject({ label: '11 kg' })
      // diğer facet'ler capacity=11-kg filtresini uygular
      expect(spin?.label).toBe('En yüksek sıkma sayısı')
      expect(spin?.options.reduce((sum, option) => sum + option.count, 0)).toBe(page.meta.total)
    })

    it('facet başlıkları kategoriye göre değişir', async () => {
      const klima = await getPage<ProductSummary, ListMeta>('/api/products', { category: 'klima' })
      expect(klima.meta.facets.find((facet) => facet.key === 'capacity')?.label).toBe('Soğutma kapasitesi (BTU/h)')
      expect(klima.meta.facets.find((facet) => facet.key === 'capacity')?.options[0]).toMatchObject({ value: '9000-btu', label: '9.000 BTU/h' })
      const freezer = await getPage<ProductSummary, ListMeta>('/api/products', { category: 'derin-dondurucu' })
      expect(freezer.meta.facets.find((facet) => facet.key === 'capacity')?.label).toBe('Hacim')
      const fridge = await getPage<ProductSummary, ListMeta>('/api/products', { category: 'buzdolabi' })
      expect(fridge.meta.facets.map((facet) => facet.key)).toEqual(['type', 'size', 'energyClass', 'color'])
      expect(fridge.meta.facets.find((facet) => facet.key === 'energyClass')?.label).toBe('Enerji sınıfı')
      expect(fridge.meta.facets.find((facet) => facet.key === 'color')?.label).toBe('Renk')
      expect(fridge.meta.facets.find((facet) => facet.key === 'size')?.label).toBe('Ürünün boyutları')
      expect(fridge.meta.facets.find((facet) => facet.key === 'type')?.label).toBe('Ürün tipi')
    })

    it('bağlamda olmayan seçili değer 0 sayıyla döner (çip etiketi için)', async () => {
      const page = await getPage<ProductSummary, ListMeta>('/api/products', { category: 'camasir-makinesi', capacity: '99-kg' })
      expect(page.meta.total).toBe(0)
      const option = page.meta.facets.find((facet) => facet.key === 'capacity')?.options.find((item) => item.value === '99-kg')
      expect(option).toEqual({ value: '99-kg', label: '99 kg', count: 0 })
    })

    it('seri (brand) ve kampanya filtreleri', async () => {
      const xxl = await getPage<ProductSummary, ListMeta>('/api/products', { brand: 'xxl-seri', limit: 48 })
      expect(xxl.meta.total).toBeGreaterThan(0)
      expect(xxl.data.every((product) => product.brandSlug === 'xxl-seri')).toBe(true)
      const smart = await getPage<ProductSummary, ListMeta>('/api/products', { brand: 'home-connect', limit: 48 })
      expect(smart.meta.total).toBe(catalog.brandBySlug.get('home-connect')?.productCount)
      expect(smart.data.every((product) => product.homeConnect)).toBe(true)
      const campaign = catalog.campaignBySlug.get('klima-btu')
      const page = await getPage<ProductSummary, ListMeta>('/api/products', { campaign: 'klima-btu', limit: 48 })
      expect(page.meta.total).toBe(campaign?.productIds.length)
      // kampanya sırası: sort verilmezse ya da recommended ise productIds sırası; başka sort verilirse o uygulanır
      expect(page.data.map((product) => product.id)).toEqual(campaign?.productIds)
      const recommended = await getPage<ProductSummary, ListMeta>('/api/products', { campaign: 'klima-btu', sort: 'recommended', limit: 48 })
      expect(recommended.data.map((product) => product.id)).toEqual(campaign?.productIds)
      const cheapest = await getPage<ProductSummary, ListMeta>('/api/products', { campaign: 'klima-btu', sort: 'price-asc', limit: 48 })
      const prices = cheapest.data.map((product) => product.price)
      expect(prices).toEqual([...prices].sort((a, b) => a - b))
    })

    it('ids: verilen sıra korunur, bilinmeyenler atlanır; sort verilirse sıralanır', async () => {
      const page = await getPage<ProductSummary, ListMeta>('/api/products', { ids: 'TKP1003,YOK-BOYLE-URUN,CGK264Y0TR,BD3186ICFP' })
      expect(page.data.map((product) => product.id)).toEqual(['TKP1003', 'CGK264Y0TR', 'BD3186ICFP'])
      const sorted = await getPage<ProductSummary, ListMeta>('/api/products', { ids: 'TKP1003,CGK264Y0TR,BD3186ICFP', sort: 'price-desc' })
      expect(sorted.data.map((product) => product.id)).toEqual(['BD3186ICFP', 'CGK264Y0TR', 'TKP1003'])
    })

    it('q ile ürün içinde arama (Türkçe karakter duyarsız)', async () => {
      const page = await getPage<ProductSummary, ListMeta>('/api/products', { q: 'KLİMA' })
      expect(page.meta.total).toBe(catalog.products.filter((product) => product.categorySlug === 'klima').length)
    })

    it('q çekim eki ve büyük/küçük I duyarsızdır: "ocaklar" = "ocak", "KLIMALAR" = "klima"', async () => {
      const plural = await getPage<ProductSummary, ListMeta>('/api/products', { q: 'ocaklar', limit: 48 })
      const singular = await getPage<ProductSummary, ListMeta>('/api/products', { q: 'ocak', limit: 48 })
      expect(plural.meta.total).toBeGreaterThan(0)
      expect(plural.data.map((product) => product.id).sort()).toEqual(singular.data.map((product) => product.id).sort())
      const upper = await getPage<ProductSummary, ListMeta>('/api/products', { q: 'KLIMALAR' })
      expect(upper.meta.total).toBe(catalog.products.filter((product) => product.categorySlug === 'klima').length)
    })

    it('bilinmeyen kategori boş liste döndürür', async () => {
      const page = await getPage<ProductSummary, ListMeta>('/api/products', { category: 'olmayan-kategori' })
      expect(page.data).toEqual([])
      expect(page.meta).toMatchObject({ total: 0, totalPages: 0, priceRange: { min: 0, max: 0 } })
    })

    const invalidQueries: [QueryParams, string][] = [
      [{ limit: 0 }, 'limit'],
      [{ limit: 241 }, 'limit'],
      [{ limit: 'abc' }, 'limit'],
      [{ page: 0 }, 'page'],
      [{ page: -1 }, 'page'],
      [{ minPrice: 'ucuz' }, 'minPrice'],
      [{ minPrice: 5000, maxPrice: 1000 }, 'minPrice'],
      [{ inStock: 'belki' }, 'inStock'],
      [{ onSale: 'evet' }, 'onSale'],
      [{ capacity: Array.from({ length: 31 }, (_, index) => `${index}-kg`).join(',') }, 'capacity'],
    ]

    it.each(invalidQueries)('geçersiz parametre %j → 400', async (query, field) => {
      const error = await getError('/api/products', 400, query)
      expect(error.code).toBe('BAD_REQUEST')
      expect(error.message).toContain(field)
    })

    it('aynı tekil parametre iki kez gönderilirse 400', async () => {
      const res = await get('/api/products?sort=price-asc&sort=price-desc').expect(400)
      expect(errorOf(res).code).toBe('BAD_REQUEST')
    })
  })
})

describe('GET /api/products/:id', () => {
  it('tam ürün modelini döndürür (büyük/küçük harf duyarsız)', async () => {
    const product = await getData<Product>('/api/products/CGK264Y0TR')
    expect(product.id).toBe('CGK264Y0TR')
    expect(product.description.length).toBeGreaterThan(50)
    expect(product.specGroups.length).toBeGreaterThan(0)
    expect(product.highlights.length).toBeGreaterThanOrEqual(3)
    expect(product.categoryPath).toEqual(['Beyaz Eşya', 'Çamaşır Makinesi'])
    const lower = await getData<Product>('/api/products/cgk264y0tr')
    expect(lower.id).toBe('CGK264Y0TR')
  })

  it('bilinmeyen ürün → 404 NOT_FOUND', async () => {
    const error = await getError('/api/products/YOK123', 404)
    expect(error).toMatchObject({ status: 404, code: 'NOT_FOUND' })
    expect(error.message).toContain('YOK123')
  })
})

describe('GET /api/products/:id/similar', () => {
  it('aynı kategoriden fiyatça yakın ürünler (vars. 8, kendisi hariç)', async () => {
    const product = catalog.productById.get('CGK264Y0TR')
    const similar = await getData<ProductSummary[]>('/api/products/CGK264Y0TR/similar')
    expect(similar.length).toBeLessThanOrEqual(8)
    expect(similar.length).toBeGreaterThan(0)
    expect(similar.map((item) => item.id)).not.toContain('CGK264Y0TR')
    expect(similar.every((item) => item.categorySlug === product?.categorySlug)).toBe(true)
    const distances = similar.map((item) => Math.abs(item.price - (product?.price ?? 0)))
    expect(isNonDecreasing(distances)).toBe(true)
  })

  it('limit parametresi; yetmezse aynı ana kategoriden tamamlanır', async () => {
    expect(await getData<ProductSummary[]>('/api/products/CGK264Y0TR/similar', { limit: 3 })).toHaveLength(3)
    const coffee = await getData<ProductSummary[]>('/api/products/TKP1003/similar', { limit: 12 })
    expect(coffee).toHaveLength(12)
    expect(coffee.some((item) => item.categorySlug !== 'turk-kahve-makinesi')).toBe(true)
  })

  it('bilinmeyen ürün 404, geçersiz limit 400', async () => {
    await getError('/api/products/YOK123/similar', 404)
    await getError('/api/products/CGK264Y0TR/similar', 400, { limit: 100 })
  })
})
