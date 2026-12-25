import { describe, expect, it } from 'vitest'
import type { Category, CategoryDetail, CategoryNode, PaginatedResponse, ProductSummary } from '../../types'
import { catalog } from '../../server-api/lib/data'
import { guideCatalog } from '../../server-api/lib/guides'
import { spotlightCatalog } from '../../server-api/lib/spotlights'
import { getData, getError, getPage } from './helpers'

/** Klima sayfasındaki BTU hesaplama asistanı (pages/btu-calculator.vue) */
const BTU_CALCULATOR_PATH = '/btu-calculator'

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

describe('Kategori sayfası içeriği (links + features)', () => {
  /** Profilo'nun kategori sayfalarındaki tanıtım satırı sayıları */
  const FEATURE_COUNTS = {
    'beyaz-esya': 6,
    buzdolabi: 4,
    'camasir-makinesi': 5,
    'kurutma-makinesi': 7,
    'bulasik-makinesi': 4,
    'derin-dondurucu': 5,
    firin: 4,
    'set-ustu-ocak': 5,
    ankastre: 4,
    'ankastre-firin': 7,
    'ankastre-ocak': 3,
    'ankastre-bulasik': 5,
    'elektrikli-supurge': 7,
    klima: 4,
  }

  it('yalnız ayrıntı ucunda döner; liste, ağaç ve ana sayfa yanıtları küçük kalır', async () => {
    const lists = await Promise.all([
      getData<object[]>('/api/categories'),
      getData<object[]>('/api/categories', { tree: 'true' }),
      getData<object[]>('/api/categories', { home: 'true' }),
    ])
    for (const entry of lists.flat()) {
      expect(entry).not.toHaveProperty('links')
      expect(entry).not.toHaveProperty('features')
    }
    const detail = await getData<CategoryDetail>('/api/categories/camasir-makinesi')
    expect(detail.links.map((link) => link.label)).toEqual([
      'Çamaşır Makineleri Hakkında Bilgi', 'Satın Alma Rehberi', 'Sıkça Sorulan Sorular', 'Kurutma Makinesi',
    ])
    expect(detail.features[0]).toMatchObject({ image: '/images/lifestyle/camasir-2.webp' })
    expect(detail).not.toHaveProperty('categorySlug')
  })

  it('satır sayıları Profilo ile aynıdır; içeriği olmayan kategori boş listeler döndürür', async () => {
    const counts = Object.fromEntries(
      [...catalog.categoryContentBySlug].map(([slug, content]) => [slug, content.features.length]),
    )
    expect(counts).toEqual(FEATURE_COUNTS)
    const tea = await getData<CategoryDetail>('/api/categories/cay-makinesi')
    expect(tea.links).toEqual([])
    expect(tea.features).toEqual([])
  })

  it('ızgaradaki tanıtım kartı yalnız klima sayfasındadır ve BTU hesaplama asistanına götürür', async () => {
    const withPromo = [...catalog.categoryContentBySlug].filter(([, content]) => content.promo !== undefined)
    expect(withPromo.map(([slug]) => slug)).toEqual(['klima'])
    const detail = await getData<CategoryDetail>('/api/categories/klima')
    expect(detail.promo?.link).toBe(BTU_CALCULATOR_PATH)
    expect(detail.promo?.linkLabel).toBeTruthy()
    expect(detail.links[0]).toMatchObject({ label: 'Kaç BTU Gerekir?', to: BTU_CALCULATOR_PATH })
  })

  it('"… Hakkında Bilgi" kutucuğu Profilo\'daki 8 kategoridedir ve ilk sıradadır', () => {
    const withAbout = [...catalog.categoryContentBySlug]
      .filter(([, { links }]) => links.some((link) => link.label.endsWith('Hakkında Bilgi')))
    expect(withAbout.map(([slug]) => slug).sort()).toEqual([
      'ankastre', 'bulasik-makinesi', 'buzdolabi', 'camasir-makinesi', 'derin-dondurucu', 'firin', 'kurutma-makinesi', 'set-ustu-ocak',
    ])
    for (const [slug, { links }] of withAbout) expect(links[0]?.label, slug).toMatch(/Hakkında Bilgi$/)
  })

  it('alt kategorisi olan sayfanın kutucukları alt kategorilerdir; yalnız ankastre sayfasında önlerinde iki bilgi kutucuğu vardır', () => {
    for (const [slug, { links }] of catalog.categoryContentBySlug) {
      const hasChildren = catalog.categories.some((category) => category.parentSlug === slug)
      if (!hasChildren) continue
      const labels = slug === 'ankastre' ? ['Ankastre Ürünler Hakkında Bilgi', 'Ankastre Set'] : []
      expect(links.map((link) => link.label), slug).toEqual(labels)
    }
  })

  it('satırlar: sayfa içinde başlık ve görsel yinelenmez, her fotoğrafın alternatif metni vardır', () => {
    for (const [slug, { features }] of catalog.categoryContentBySlug) {
      expect(new Set(features.map((feature) => feature.title)).size, slug).toBe(features.length)
      expect(new Set(features.map((feature) => feature.image)).size, slug).toBe(features.length)
      for (const feature of features) {
        expect(feature.imageAlt?.trim(), `${slug}: ${feature.title}`).toBeTruthy()
        expect(feature.text.length, `${slug}: ${feature.title}`).toBeGreaterThan(120)
      }
    }
  })

  it('kutucuklar var olan bir bilgi sayfasına, rehber bölümüne ya da ürünü olan bir listeye gider, sayfa kendine bağlanmaz', async () => {
    for (const [slug, { links }] of catalog.categoryContentBySlug) {
      expect(new Set(links.map((link) => link.to)).size, slug).toBe(links.length)
      for (const link of links) {
        if (slug === 'klima' && link.to === BTU_CALCULATOR_PATH) continue
        const where = `${slug} → ${link.to}`
        const [, kind, target = '', search = '', hash = ''] =
          /^\/(buying-guides|category|spotlight)\/([a-z0-9-]+)(?:\?([^#]+))?(?:#([a-z0-9-]+))?$/.exec(link.to) ?? []
        if (kind === 'spotlight') {
          expect(spotlightCatalog.pageBySlug.has(target), where).toBe(true)
          continue
        }
        if (kind === 'buying-guides') {
          const guide = guideCatalog.guideBySlug.get(target)
          expect(guide, where).toBeDefined()
          if (hash) expect(guide?.sections.map((section) => section.id), where).toContain(hash)
          continue
        }
        expect(kind, where).toBe('category')
        // Kendi kategorisine yalnız hazır filtreyle bağlanabilir (ör. alttan donduruculu buzdolapları)
        expect(target !== slug || search !== '', where).toBe(true)
        const query = Object.fromEntries(new URLSearchParams(search))
        const page = await getPage<ProductSummary>('/api/products', { category: target, ...query, limit: 1 })
        expect(page.meta.total, where).toBeGreaterThan(0)
        // Uç, tanımadığı sorgu anahtarını yok sayar: yazım hatalı filtre bütün kategoriyi döndürürdü
        if (search) {
          const all = await getPage<ProductSummary>('/api/products', { category: target, limit: 1 })
          expect(page.meta.total, where).toBeLessThan(all.meta.total)
        }
      }
    }
  })
})
