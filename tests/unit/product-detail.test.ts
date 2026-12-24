import { describe, expect, it } from 'vitest'
import type { Product, SpecGroup } from '../../types'
import {
  COMPARE_EMPTY_VALUE,
  PRODUCT_SECTION_IDS,
  buildProductSections,
  buildBreadcrumbJsonLd,
  buildCompareSections,
  buildProductBreadcrumb,
  buildProductJsonLd,
  compareValuesDiffer,
  foldSearchText,
  highlightSearchMatches,
  reviewStar,
  searchSpecGroups,
  serializeJsonLd,
  sortReviews,
  toProductSummary,
} from '../../utils/product-detail'

function makeProduct(overrides: Partial<Product> = {}): Product {
  return {
    id: 'CGK264Y0TR',
    name: 'Çamaşır Makinesi, 11 kg, maks. 1400 dev./dak.',
    nameParts: ['Çamaşır Makinesi', '11 kg', 'maks. 1400 dev./dak.'],
    categorySlug: 'camasir-makinesi',
    brandSlug: 'home-connect',
    price: 58200,
    oldPrice: 63300,
    discountRate: 8,
    rating: 4.56,
    reviewCount: 12,
    stock: 35,
    stockStatus: 'in_stock',
    energyClass: 'A',
    badges: [{ label: 'Home Connect', variant: 'blue', icon: 'wifi' }],
    isNew: false,
    homeConnect: true,
    color: null,
    keySpec: { label: 'En yüksek sıkma sayısı', value: '1400 rpm' },
    image: '/images/products/CGK264Y0TR.webp',
    facets: { energyClass: 'A' },
    createdAt: '2026-06-02T16:40:00.000Z',
    popularity: 75,
    description: 'Açıklama',
    categoryPath: ['Beyaz Eşya', 'Çamaşır Makinesi'],
    images: [
      { src: '/images/products/CGK264Y0TR.webp', alt: 'Ön' },
      { src: '/images/lifestyle/camasir-1.webp', alt: 'Yaşam' },
    ],
    summarySpecs: [],
    specGroups: [],
    highlights: [],
    variants: [],
    documents: [],
    campaignSlugs: [],
    tags: [],
    deliveryDays: '2-20 gün',
    warranty: '2 yıl garanti',
    ...overrides,
  }
}

const CATEGORIES = [
  { slug: 'beyaz-esya', name: 'Beyaz Eşya', parentSlug: null },
  { slug: 'camasir-makinesi', name: 'Çamaşır Makinesi', parentSlug: 'beyaz-esya' },
  { slug: 'klima', name: 'Klima', parentSlug: null },
]

describe('buildProductSections', () => {
  it('boş bölümleri atlar, benzer ürünleri isteğe bağlı ekler', () => {
    const product = makeProduct({
      summarySpecs: [{ label: 'Kapasite', value: '11 kg' }],
      specGroups: [{ title: 'Genel', specs: [] }],
      documents: [],
      highlights: [],
    })
    expect(buildProductSections(product).map((section) => section.id)).toEqual([
      PRODUCT_SECTION_IDS.summary,
      PRODUCT_SECTION_IDS.certificates,
      PRODUCT_SECTION_IDS.specs,
      PRODUCT_SECTION_IDS.reviews,
    ])
    expect(buildProductSections(product, { similar: true, reviews: false }).map((section) => section.id)).toEqual([
      PRODUCT_SECTION_IDS.summary,
      PRODUCT_SECTION_IDS.certificates,
      PRODUCT_SECTION_IDS.specs,
      PRODUCT_SECTION_IDS.similar,
    ])
  })

  it('Profilo sırası ve sekme etiketleri: benzer ürünler → dokümanlar → temizlik ve bakım → yorumlar', () => {
    const product = makeProduct({
      summarySpecs: [{ label: 'Kapasite', value: '11 kg' }],
      highlights: [{ title: 'Sessiz motor', description: 'Açıklama', detail: '' }],
      specGroups: [{ title: 'Genel', specs: [] }],
      documents: [{ title: 'Kullanım Kılavuzu', kind: 'pdf' }],
    })
    expect(buildProductSections(product, { similar: true, care: true })).toEqual([
      { id: PRODUCT_SECTION_IDS.summary, label: 'Özet Teknik Bilgi' },
      { id: PRODUCT_SECTION_IDS.highlights, label: 'Öne Çıkanlar' },
      { id: PRODUCT_SECTION_IDS.certificates, label: 'Sertifikalar' },
      { id: PRODUCT_SECTION_IDS.specs, label: 'Ek Ürün Bilgileri' },
      { id: PRODUCT_SECTION_IDS.similar, label: 'Benzer ürünler' },
      { id: PRODUCT_SECTION_IDS.documents, label: 'Kılavuz ve Dokümanlar' },
      { id: PRODUCT_SECTION_IDS.care, label: 'Temizlik ve Bakım Ürünleri' },
      { id: PRODUCT_SECTION_IDS.reviews, label: 'Yorumlar' },
    ])
  })
})

describe('toProductSummary', () => {
  it('yalnız ProductSummary alanlarını kopyalar', () => {
    const product = makeProduct()
    const summary = toProductSummary(product)
    expect(summary).not.toHaveProperty('specGroups')
    expect(summary).not.toHaveProperty('description')
    expect(summary.id).toBe('CGK264Y0TR')
    expect(summary.price).toBe(58200)
    expect(summary.keySpec).toEqual(product.keySpec)
    expect(summary.badges).not.toBe(product.badges)
  })
})

describe('buildProductBreadcrumb', () => {
  it('kategori zincirini kökten yaprağa kurar ve ürün koduyla biter', () => {
    expect(buildProductBreadcrumb(makeProduct(), CATEGORIES)).toEqual([
      { label: 'Ana Sayfa', to: '/' },
      { label: 'Beyaz Eşya', to: '/category/beyaz-esya' },
      { label: 'Çamaşır Makinesi', to: '/category/camasir-makinesi' },
      { label: 'CGK264Y0TR' },
    ])
  })

  it('kategori listesi yoksa categoryPath adlarına döner (yalnız son kategori bağlantılı)', () => {
    expect(buildProductBreadcrumb(makeProduct(), [])).toEqual([
      { label: 'Ana Sayfa', to: '/' },
      { label: 'Beyaz Eşya' },
      { label: 'Çamaşır Makinesi', to: '/category/camasir-makinesi' },
      { label: 'CGK264Y0TR' },
    ])
  })

  it('döngülü parentSlug verisinde takılmaz', () => {
    const loop = [
      { slug: 'a', name: 'A', parentSlug: 'b' },
      { slug: 'b', name: 'B', parentSlug: 'a' },
    ]
    const items = buildProductBreadcrumb(makeProduct({ categorySlug: 'a' }), loop)
    expect(items.map((item) => item.label)).toEqual(['Ana Sayfa', 'B', 'A', 'CGK264Y0TR'])
  })
})

describe('JSON-LD', () => {
  it('Product şeması: mutlak görseller, teklif ve puan', () => {
    const data = buildProductJsonLd(makeProduct(), 'http://localhost:3000/')
    expect(data['@type']).toBe('Product')
    expect(data.sku).toBe('CGK264Y0TR')
    expect(data.image).toEqual([
      'http://localhost:3000/images/products/CGK264Y0TR.webp',
      'http://localhost:3000/images/lifestyle/camasir-1.webp',
    ])
    expect(data.brand).toEqual({ '@type': 'Brand', name: 'Profilo' })
    expect(data.offers).toMatchObject({
      price: '58200.00',
      priceCurrency: 'TRY',
      availability: 'https://schema.org/InStock',
      url: 'http://localhost:3000/product/CGK264Y0TR',
    })
    expect(data.aggregateRating).toMatchObject({ ratingValue: 4.6, reviewCount: 12 })
  })

  it('stokta yoksa OutOfStock; değerlendirme yoksa aggregateRating eklenmez', () => {
    const data = buildProductJsonLd(makeProduct({ stockStatus: 'out_of_stock', reviewCount: 0, rating: 0 }), 'https://x.dev')
    expect(data.offers).toMatchObject({ availability: 'https://schema.org/OutOfStock' })
    expect(data).not.toHaveProperty('aggregateRating')
  })

  it('BreadcrumbList son öğeye sayfa adresini verir', () => {
    const data = buildBreadcrumbJsonLd([{ label: 'Ana Sayfa', to: '/' }, { label: 'X' }], 'https://x.dev', '/product/X')
    expect(data.itemListElement).toEqual([
      { '@type': 'ListItem', position: 1, name: 'Ana Sayfa', item: 'https://x.dev/' },
      { '@type': 'ListItem', position: 2, name: 'X', item: 'https://x.dev/product/X' },
    ])
  })

  it('serializeJsonLd betik kapanışını ve HTML özel karakterlerini kaçışlar', () => {
    const text = serializeJsonLd({ name: '</script><b>&\u2028' })
    expect(text).not.toContain('<')
    expect(text).not.toContain('>')
    expect(text).not.toContain('&')
    expect(JSON.parse(text)).toEqual({ name: '</script><b>&\u2028' })
  })
})

describe('ürün bilgisi arama', () => {
  const groups: SpecGroup[] = [
    {
      title: 'Genel özellikler',
      specs: [
        { label: 'Enerji sınıfı', value: 'A' },
        { label: 'Motor', value: 'Inverter fırçasız motor' },
      ],
    },
    { title: 'Güvenlik', specs: [{ label: 'Çocuk kilidi', value: 'Var' }] },
    { title: 'Boyutlar', specs: [{ label: 'Yükseklik', value: '84,8 cm' }] },
  ]

  it('foldSearchText Türkçe harfleri katlar ve uzunluğu korur', () => {
    expect(foldSearchText('IŞIK İçi Çğü')).toBe('isik ici cgu')
    expect(foldSearchText('Sıcaklık').length).toBe('Sıcaklık'.length)
  })

  it('Türkçe karakter ve büyük/küçük harf duyarsız eşleşir', () => {
    const result = searchSpecGroups(groups, 'COCUK')
    expect(result.groups).toEqual([{ index: 1, titleMatch: false, rows: [0] }])
    expect(result.rowCount).toBe(1)
    expect(searchSpecGroups(groups, 'fircasiz').groups).toEqual([{ index: 0, titleMatch: false, rows: [1] }])
  })

  it('tüm kelimeler etiket + değerde geçmeli; grup başlığı da eşleşir', () => {
    expect(searchSpecGroups(groups, 'enerji a').groups).toEqual([{ index: 0, titleMatch: false, rows: [0] }])
    expect(searchSpecGroups(groups, 'boyut').groups).toEqual([{ index: 2, titleMatch: true, rows: [] }])
    expect(searchSpecGroups(groups, 'olmayan').groups).toEqual([])
    expect(searchSpecGroups(groups, '   ').groups).toEqual([])
  })

  it('highlightSearchMatches eşleşen parçaları işaretler', () => {
    expect(highlightSearchMatches('Çocuk kilidi', 'cocuk')).toEqual([
      { text: 'Çocuk', match: true },
      { text: ' kilidi', match: false },
    ])
    expect(highlightSearchMatches('Var', '')).toEqual([{ text: 'Var', match: false }])
    expect(highlightSearchMatches('a-a', 'a')).toEqual([
      { text: 'a', match: true },
      { text: '-', match: false },
      { text: 'a', match: true },
    ])
  })
})

describe('karşılaştırma satırları', () => {
  it('aynı grup + etiketleri hizalar, eksik değer "—" olur', () => {
    const a = makeProduct({
      specGroups: [
        { title: 'Genel özellikler', specs: [{ label: 'Kapasite', value: '11 kg' }, { label: 'Motor', value: 'Inverter' }] },
      ],
    })
    const b = makeProduct({
      specGroups: [
        { title: 'Genel Özellikler', specs: [{ label: 'kapasite', value: '9 kg' }] },
        { title: 'Boyutlar', specs: [{ label: 'Yükseklik', value: '85 cm' }] },
      ],
    })
    const sections = buildCompareSections([a, b])
    expect(sections.map((section) => section.title)).toEqual(['Genel özellikler', 'Boyutlar'])
    expect(sections[0]?.rows).toEqual([
      { key: 'genel ozellikler::kapasite', label: 'Kapasite', values: ['11 kg', '9 kg'], isDifferent: true },
      { key: 'genel ozellikler::motor', label: 'Motor', values: ['Inverter', COMPARE_EMPTY_VALUE], isDifferent: true },
    ])
    expect(sections[1]?.rows[0]?.values).toEqual([COMPARE_EMPTY_VALUE, '85 cm'])
  })

  it('compareValuesDiffer: tek değer veya eşit değerler fark sayılmaz', () => {
    expect(compareValuesDiffer(['Var'])).toBe(false)
    expect(compareValuesDiffer(['Var', 'var ', 'VAR'])).toBe(false)
    expect(compareValuesDiffer(['Var', 'Yok'])).toBe(true)
  })
})

describe('yorum sıralama', () => {
  const reviews = [
    { id: 'a', rating: 3, createdAt: '2026-12-01T10:00:00.000Z' },
    { id: 'b', rating: 5, createdAt: '2026-11-01T10:00:00.000Z' },
    { id: 'c', rating: 5, createdAt: '2026-12-10T10:00:00.000Z' },
    { id: 'd', rating: 1, createdAt: 'bozuk' },
  ]

  it('en yeni, en yüksek ve en düşük puan sıralamaları', () => {
    expect(sortReviews(reviews, 'newest').map((r) => r.id)).toEqual(['c', 'a', 'b', 'd'])
    expect(sortReviews(reviews, 'rating-desc').map((r) => r.id)).toEqual(['c', 'b', 'a', 'd'])
    expect(sortReviews(reviews, 'rating-asc').map((r) => r.id)).toEqual(['d', 'a', 'c', 'b'])
    expect(reviews[0]?.id).toBe('a')
  })

  it('reviewStar puanı 1-5 yıldıza yuvarlar', () => {
    expect([0, 1.4, 2.5, 3.2, 4.6, 9].map(reviewStar)).toEqual([1, 1, 3, 3, 5, 5])
  })
})
