/**
 * server-api/lib/query.ts ve facets.ts saf fonksiyonları: Türkçe normalizasyon, filtre, sıralama, sayfalama,
 * facet sayımı/etiketleri, fiyat aralığı, arama ve kategori ağacı.
 */
import { describe, expect, it } from 'vitest'
import { calculateInstallments, normalizeTrMobile, validateContactInput } from '../../server-api/lib/commerce'
import { catalog } from '../../server-api/lib/data'
import { getFacetLabel, getFacetValueLabel, lookupFacetValueLabel, sortFacetOptions } from '../../server-api/lib/facets'
import {
  buildCategoryTree,
  computeFacets,
  computePriceRange,
  filterProducts,
  matchCategories,
  normalizeText,
  paginate,
  searchProducts,
  sortProducts,
  suggestKeywords,
  toSummary,
  tokenize,
  wordMatchLevel,
} from '../../server-api/lib/query'
import type { Category, FacetKey, Product } from '../../types'

let sequence = 0

/** Test ürünü — yalnız ilgili alanlar verilir, diğerleri makul varsayılanlardır */
function product(overrides: Partial<Product> = {}): Product {
  sequence++
  const id = overrides.id ?? `TEST${String(sequence).padStart(3, '0')}`
  const nameParts = overrides.nameParts ?? ['Çamaşır Makinesi', '9 kg']
  return {
    id,
    name: overrides.name ?? nameParts.join(', '),
    nameParts,
    categorySlug: 'camasir-makinesi',
    brandSlug: 'yikama-kurutma',
    price: 10000,
    oldPrice: null,
    discountRate: null,
    rating: 4,
    reviewCount: 10,
    stock: 10,
    stockStatus: 'in_stock',
    energyClass: 'A',
    badges: [],
    isNew: false,
    homeConnect: false,
    color: null,
    keySpec: null,
    image: `/images/products/${id}.webp`,
    facets: {},
    createdAt: '2026-01-01T00:00:00.000Z',
    popularity: 50,
    description: '',
    categoryPath: ['Beyaz Eşya', 'Çamaşır Makinesi'],
    images: [],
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

function category(slug: string, name: string, order: number, parentSlug: string | null = null): Category {
  return {
    slug,
    name,
    parentSlug,
    description: '',
    seoTitle: '',
    seoDescription: '',
    image: `/images/categories/${slug}.webp`,
    order,
    showOnHome: false,
    productCount: 0,
    facetKeys: ['type'],
  }
}

const ids = (items: readonly { id: string }[]): string[] => items.map((item) => item.id)

describe('normalizeText', () => {
  it('Türkçe karakterleri katlar ve küçük harfe çevirir', () => {
    expect(normalizeText('İĞNE ığdır ŞÇÖÜ şçöü')).toBe('igne igdir scou scou')
    expect(normalizeText('Çamaşır MAKİNESİ')).toBe('camasir makinesi')
    expect(normalizeText('ISI POMPALI')).toBe('isi pompali')
    expect(normalizeText('Buzdolabı')).toBe(normalizeText('BUZDOLABI'))
  })

  it('noktalama ve fazla boşlukları sadeleştirir, binlik ayırıcıyı birleştirir', () => {
    expect(normalizeText('  12.000 BTU/h  ')).toBe('12000 btu h')
    expect(normalizeText("4'lü ekonomik-paket")).toBe('4 lu ekonomik paket')
    expect(normalizeText('Crème brûlée')).toBe('creme brulee')
    expect(normalizeText('---')).toBe('')
  })

  it('tokenize bağlaçları atar (sorgu yalnız bağlaçsa korur) ve tekilleştirir', () => {
    expect(tokenize('çamaşır ve bulaşık için')).toEqual(['camasir', 'bulasik'])
    expect(tokenize('ve')).toEqual(['ve'])
    expect(tokenize('Kahve kahve KAHVE')).toEqual(['kahve'])
  })
})

describe('toSummary', () => {
  it('yalnız ProductSummary alanlarını döndürür', () => {
    const summary = toSummary(product({ description: 'uzun açıklama', tags: ['x'] }))
    expect(summary).not.toHaveProperty('description')
    expect(summary).not.toHaveProperty('tags')
    expect(Object.keys(summary)).toHaveLength(22)
  })
})

describe('filterProducts', () => {
  const items = [
    product({ id: 'A', price: 5000, facets: { capacity: '9-kg', energyClass: 'A' } }),
    product({ id: 'B', price: 15000, stock: 0, stockStatus: 'out_of_stock', facets: { capacity: '10-kg', energyClass: 'B' } }),
    product({ id: 'C', price: 25000, oldPrice: 30000, discountRate: 17, facets: { capacity: '11-kg', energyClass: 'A' } }),
    product({ id: 'D', price: 35000, facets: { energyClass: 'A' } }),
  ]

  it('fiyat aralığı (sınırlar dahil)', () => {
    expect(ids(filterProducts(items, { minPrice: 15000, maxPrice: 25000 }))).toEqual(['B', 'C'])
    expect(ids(filterProducts(items, { maxPrice: 4999 }))).toEqual([])
  })

  it('inStock ve onSale', () => {
    expect(ids(filterProducts(items, { inStock: true }))).toEqual(['A', 'C', 'D'])
    expect(ids(filterProducts(items, { onSale: true }))).toEqual(['C'])
  })

  it('facet içinde VEYA, facet\'ler arasında VE; değeri olmayan ürün elenir', () => {
    expect(ids(filterProducts(items, { facets: { capacity: ['9-kg', '11-kg'] } }))).toEqual(['A', 'C'])
    expect(ids(filterProducts(items, { facets: { capacity: ['9-kg', '10-kg'], energyClass: ['A'] } }))).toEqual(['A'])
    expect(ids(filterProducts(items, { facets: { energyClass: ['a'] } }))).toEqual(['A', 'C', 'D'])
    expect(ids(filterProducts(items, { facets: { capacity: [] } }))).toEqual(['A', 'B', 'C', 'D'])
  })

  it('girdi dizisini değiştirmez', () => {
    const copy = [...items]
    filterProducts(items, { minPrice: 20000 })
    expect(items).toEqual(copy)
  })
})

describe('sortProducts', () => {
  const items = [
    product({ id: 'P1', name: 'Çay Makinesi', price: 3000, rating: 4.5, reviewCount: 3, popularity: 40, discountRate: 10, createdAt: '2026-03-01T00:00:00.000Z' }),
    product({ id: 'P2', name: 'Buzdolabı', price: 90000, rating: 4.5, reviewCount: 30, popularity: 90, createdAt: '2026-11-20T00:00:00.000Z' }),
    product({ id: 'P3', name: 'Ankastre Fırın', price: 30000, rating: 3, reviewCount: 8, popularity: 70, discountRate: 25, createdAt: '2025-12-01T00:00:00.000Z' }),
    product({ id: 'P4', name: 'Su Isıtıcı', price: 3000, rating: 0, reviewCount: 0, popularity: 40, createdAt: '2026-06-01T00:00:00.000Z' }),
  ]

  it('recommended → popülerlik azalan (eşitlikte ürün kodu)', () => {
    expect(ids(sortProducts(items, 'recommended'))).toEqual(['P2', 'P3', 'P1', 'P4'])
  })

  it('fiyat, puan, yeni, indirim, ad', () => {
    expect(ids(sortProducts(items, 'price-asc'))).toEqual(['P1', 'P4', 'P3', 'P2'])
    expect(ids(sortProducts(items, 'price-desc'))).toEqual(['P2', 'P3', 'P1', 'P4'])
    expect(ids(sortProducts(items, 'rating'))).toEqual(['P2', 'P1', 'P3', 'P4'])
    expect(ids(sortProducts(items, 'newest'))).toEqual(['P2', 'P4', 'P1', 'P3'])
    expect(ids(sortProducts(items, 'discount'))).toEqual(['P3', 'P1', 'P2', 'P4'])
    expect(ids(sortProducts(items, 'name-asc'))).toEqual(['P3', 'P2', 'P1', 'P4'])
  })

  it('yeni dizi döndürür, girdiyi değiştirmez', () => {
    const before = ids(items)
    const sorted = sortProducts(items, 'price-desc')
    expect(sorted).not.toBe(items)
    expect(ids(items)).toEqual(before)
  })
})

describe('paginate', () => {
  const numbers = Array.from({ length: 25 }, (_, index) => index + 1)

  it('dilim ve meta', () => {
    expect(paginate(numbers, 1, 10)).toEqual({
      items: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
      meta: { page: 1, limit: 10, total: 25, totalPages: 3, hasNext: true, hasPrev: false },
    })
    const last = paginate(numbers, 3, 10)
    expect(last.items).toEqual([21, 22, 23, 24, 25])
    expect(last.meta).toMatchObject({ hasNext: false, hasPrev: true })
  })

  it('sayfa sınırın dışındaysa boş dilim; boş listede totalPages 0', () => {
    expect(paginate(numbers, 4, 10).items).toEqual([])
    expect(paginate([], 1, 12).meta).toEqual({ page: 1, limit: 12, total: 0, totalPages: 0, hasNext: false, hasPrev: false })
  })
})

describe('computePriceRange', () => {
  it('en düşük / en yüksek fiyat; boş kümede 0-0', () => {
    expect(computePriceRange([{ price: 4999.5 }, { price: 1200 }, { price: 87000.2 }])).toEqual({ min: 1200, max: 87001 })
    expect(computePriceRange([])).toEqual({ min: 0, max: 0 })
  })
})

describe('computeFacets', () => {
  const base = [
    product({ id: 'W1', price: 30000, facets: { capacity: '9-kg', spinSpeed: '1200-rpm', energyClass: 'A' } }),
    product({ id: 'W2', price: 40000, facets: { capacity: '10-kg', spinSpeed: '1400-rpm', energyClass: 'A' } }),
    product({ id: 'W3', price: 50000, facets: { capacity: '11-kg', spinSpeed: '1400-rpm', energyClass: 'B' } }),
    product({ id: 'W4', price: 60000, stock: 0, stockStatus: 'out_of_stock', facets: { capacity: '11-kg', spinSpeed: '1400-rpm', energyClass: 'A' } }),
  ]
  const keys: FacetKey[] = ['capacity', 'spinSpeed', 'energyClass', 'color']

  it('filtre yokken her değerin ürün sayısı; değeri olmayan facet döndürülmez', () => {
    const facets = computeFacets(base, {}, keys, 'camasir-makinesi')
    expect(facets.map((facet) => facet.key)).toEqual(['capacity', 'spinSpeed', 'energyClass'])
    expect(facets[0]).toEqual({
      key: 'capacity',
      label: 'Maksimum kapasite (kg)',
      options: [
        { value: '9-kg', label: '9 kg', count: 1 },
        { value: '10-kg', label: '10 kg', count: 1 },
        { value: '11-kg', label: '11 kg', count: 2 },
      ],
    })
  })

  it('bir facet\'in sayıları kendi seçimini yok sayar, diğer tüm filtreleri uygular', () => {
    const facets = computeFacets(base, { facets: { capacity: ['11-kg'] }, inStock: true }, keys, 'camasir-makinesi')
    const capacity = facets.find((facet) => facet.key === 'capacity')
    const energy = facets.find((facet) => facet.key === 'energyClass')
    // capacity: inStock uygulanır (W4 düşer), capacity seçimi uygulanmaz
    expect(capacity?.options.map((option) => [option.value, option.count])).toEqual([['9-kg', 1], ['10-kg', 1], ['11-kg', 1]])
    // energyClass: capacity=11-kg + inStock → yalnız W3 (B); A seçeneği 0 sayıyla kalır
    expect(energy?.options.map((option) => [option.value, option.count])).toEqual([['A', 0], ['B', 1]])
  })

  it('bağlamda olmayan seçili değer 0 sayıyla eklenir', () => {
    const facets = computeFacets(base, { facets: { color: ['beyaz'] } }, keys, null)
    expect(facets.find((facet) => facet.key === 'color')?.options).toEqual([{ value: 'beyaz', label: 'Beyaz', count: 0 }])
  })

  it('başlıklar kategoriye, yoksa kapasite birimine göre seçilir', () => {
    expect(getFacetLabel('capacity', 'klima')).toBe('Soğutma kapasitesi (BTU/h)')
    expect(getFacetLabel('capacity', 'derin-dondurucu')).toBe('Hacim')
    expect(getFacetLabel('capacity', 'kurutma-makinesi')).toBe('Maksimum kapasite (kg)')
    expect(getFacetLabel('capacity', null, ['9000-btu', '12000-btu'])).toBe('Soğutma kapasitesi (BTU/h)')
    expect(getFacetLabel('capacity', null, ['9-kg', '195-l'])).toBe('Kapasite')
    expect(getFacetLabel('spinSpeed')).toBe('En yüksek sıkma sayısı')
    expect(getFacetLabel('energyClass')).toBe('Enerji sınıfı')
    expect(getFacetLabel('color')).toBe('Renk')
    expect(getFacetLabel('size')).toBe('Ürünün boyutları')
    expect(getFacetLabel('type')).toBe('Ürün tipi')
    expect(getFacetLabel('feature')).toBe('Özellikler')
    expect(getFacetLabel('feature', 'temizlik-bakim')).toBe('Uygun cihaz')
  })
})

describe('facet değer etiketleri ve sıralama', () => {
  it('kalıplı değerler', () => {
    expect(getFacetValueLabel('capacity', '11-kg')).toBe('11 kg')
    expect(getFacetValueLabel('capacity', '12000-btu')).toBe('12.000 BTU/h')
    expect(getFacetValueLabel('capacity', '255-l')).toBe('255 l')
    expect(getFacetValueLabel('capacity', '14-kisilik')).toBe('14 kişilik')
    expect(getFacetValueLabel('capacity', '4lu-paket')).toBe("4'lü paket")
    expect(getFacetValueLabel('spinSpeed', '1400-rpm')).toBe('1400 rpm')
    expect(getFacetValueLabel('size', '186-x-60-cm')).toBe('186 x 60 cm')
    expect(getFacetValueLabel('size', '75-cm')).toBe('75 cm')
    expect(getFacetValueLabel('color', 'paslanmaz-celik')).toBe('Paslanmaz çelik')
    expect(getFacetValueLabel('type', 'onden-yuklemeli')).toBe('Önden yüklemeli')
    expect(getFacetValueLabel('feature', 'no-frost')).toBe('No Frost')
    expect(getFacetValueLabel('type', 'bilinmeyen-tip')).toBe('Bilinmeyen tip')
  })

  it('ürün verisindeki her facet değerinin sözlük/kalıp etiketi vardır', () => {
    const missing: string[] = []
    for (const item of catalog.products) {
      for (const [key, value] of Object.entries(item.facets)) {
        const facetKey = (['energyClass', 'capacity', 'spinSpeed', 'color', 'size', 'type', 'feature'] as const).find((k) => k === key)
        if (!facetKey || value === undefined || lookupFacetValueLabel(facetKey, value) === null) missing.push(`${key}=${value}`)
      }
    }
    expect(missing).toEqual([])
  })

  it('sayısal facet\'ler artan, enerji sınıfı A→G, diğerleri sayıya göre azalan', () => {
    const option = (value: string, count = 1) => ({ value, label: getFacetValueLabel('capacity', value), count })
    expect(sortFacetOptions('capacity', [option('11-kg'), option('9-kg'), option('10-kg')]).map((o) => o.value)).toEqual(['9-kg', '10-kg', '11-kg'])
    const energy = ['C', 'A', 'E'].map((value) => ({ value, label: value, count: 1 }))
    expect(sortFacetOptions('energyClass', energy).map((o) => o.value)).toEqual(['A', 'C', 'E'])
    const colors = [
      { value: 'siyah', label: 'Siyah', count: 2 },
      { value: 'beyaz', label: 'Beyaz', count: 5 },
      { value: 'antrasit', label: 'Antrasit', count: 2 },
    ]
    expect(sortFacetOptions('color', colors).map((o) => o.value)).toEqual(['beyaz', 'antrasit', 'siyah'])
  })
})

describe('searchProducts', () => {
  const items = [
    product({ id: 'CGK264Y0TR', nameParts: ['Çamaşır Makinesi', '11 kg'], tags: ['çamaşır makinesi', 'home connect'], popularity: 60 }),
    product({ id: 'CGA242X3TR', nameParts: ['Çamaşır Makinesi', '9 kg'], tags: ['çamaşır makinesi'], popularity: 80 }),
    product({
      id: 'BD3186ICFP',
      nameParts: ['Alttan Donduruculu Buzdolabı', '186 x 86 cm'],
      categorySlug: 'buzdolabi',
      categoryPath: ['Beyaz Eşya', 'Buzdolabı'],
      tags: ['buzdolabı', 'no frost'],
      popularity: 90,
    }),
    product({
      id: 'ON28Q9P11D',
      nameParts: ['Gazlı Ocak', '75 cm', 'Sert cam'],
      categorySlug: 'ankastre-ocak',
      categoryPath: ['Ankastre', 'Ankastre Ocak'],
      popularity: 95,
    }),
  ]

  it('Türkçe karakter duyarsız eşleşir, popülerlikle sıralar', () => {
    expect(ids(searchProducts(items, 'CAMASIR').map((hit) => hit.item))).toEqual(['CGA242X3TR', 'CGK264Y0TR'])
    expect(ids(searchProducts(items, 'buzdolabi').map((hit) => hit.item))).toEqual(['BD3186ICFP'])
  })

  it('tüm kelimeler eşleşmelidir (VE)', () => {
    expect(ids(searchProducts(items, 'çamaşır 11 kg').map((hit) => hit.item))).toEqual(['CGK264Y0TR'])
    expect(searchProducts(items, 'çamaşır buzdolabı')).toEqual([])
  })

  it('ürün kodu tam eşleşmesi en yüksek puanı alır; kod öneki de bulunur', () => {
    const hits = searchProducts(items, 'cgk264y0tr')
    expect(hits[0]?.item.id).toBe('CGK264Y0TR')
    expect(hits[0]?.score).toBeGreaterThanOrEqual(100)
    expect(ids(searchProducts(items, 'BD318').map((hit) => hit.item))).toEqual(['BD3186ICFP'])
  })

  it('Türkçe çekim eklerini tolere eder (buzdolapları → buzdolabı)', () => {
    expect(ids(searchProducts(items, 'buzdolapları').map((hit) => hit.item))).toEqual(['BD3186ICFP'])
    expect(wordMatchLevel('makinesi', 'makineleri')).toBe(1)
    expect(wordMatchLevel('kurutma', 'kurulum')).toBe(0)
  })

  it('yazıldığı gibi eşleşme, yalnız katlanarak eşleşmeden önce gelir ("çam" → çamaşır, sonra cam)', () => {
    const hits = searchProducts(items, 'çam')
    expect(hits.map((hit) => hit.item.id).slice(-1)).toEqual(['ON28Q9P11D'])
    expect(hits[0]?.item.categorySlug).toBe('camasir-makinesi')
    expect(ids(searchProducts(items, 'cam').map((hit) => hit.item))[0]).toBe('ON28Q9P11D')
  })

  it('boş / anlamsız sorgu sonuç döndürmez', () => {
    expect(searchProducts(items, '   ')).toEqual([])
    expect(searchProducts(items, '***')).toEqual([])
  })
})

describe('matchCategories / suggestKeywords', () => {
  const categories = [category('camasir-makinesi', 'Çamaşır Makinesi', 2), category('buzdolabi', 'Buzdolabı', 1), category('klima', 'Klima', 3)]

  it('kategori adını tüm kelimelerle eşleştirir', () => {
    expect(matchCategories(categories, 'camasir').map((item) => item.slug)).toEqual(['camasir-makinesi'])
    expect(matchCategories(categories, 'BUZDOLAPLARI').map((item) => item.slug)).toEqual(['buzdolabi'])
    expect(matchCategories(categories, 'klima buzdolabı')).toEqual([])
  })

  it('anahtar kelime önerileri: sorguyla başlayanlar önce, en fazla `limit`', () => {
    const items = [product({ nameParts: ['Çamaşır Makinesi'], tags: ['çamaşır', 'kurutma'] })]
    const keywords = suggestKeywords(items, categories, 'çam', 5)
    expect(keywords[0]).toBe('çamaşır makinesi')
    expect(keywords).toContain('çamaşır')
    expect(keywords).not.toContain('kurutma')
    expect(suggestKeywords(items, categories, 'çam', 1)).toHaveLength(1)
  })
})

describe('buildCategoryTree', () => {
  it('order sırasıyla iç içe ağaç kurar', () => {
    const tree = buildCategoryTree([
      category('ankastre-firin', 'Ankastre Fırın', 5, 'ankastre'),
      category('beyaz-esya', 'Beyaz Eşya', 1),
      category('ankastre', 'Ankastre', 4),
      category('buzdolabi', 'Buzdolabı', 2, 'beyaz-esya'),
      category('camasir-makinesi', 'Çamaşır Makinesi', 3, 'beyaz-esya'),
    ])
    expect(tree.map((node) => node.slug)).toEqual(['beyaz-esya', 'ankastre'])
    expect(tree[0]?.children.map((node) => node.slug)).toEqual(['buzdolabi', 'camasir-makinesi'])
    expect(tree[1]?.children.map((node) => node.slug)).toEqual(['ankastre-firin'])
  })
})

describe('commerce yardımcıları', () => {
  it('calculateInstallments: 1-3 ay vade farksız, sonrası aylık %1,5', () => {
    const options = calculateInstallments(1200)
    expect(options.map((option) => option.total)).toEqual([1200, 1200, 1200, 1308, 1362, 1416])
    expect(options[1]).toEqual({ months: 2, monthly: 600, total: 1200, label: '2 Taksit' })
  })

  it('normalizeTrMobile', () => {
    expect(normalizeTrMobile('+90 (555) 000-00-00')).toBe('05550000000')
    expect(normalizeTrMobile('905550000000')).toBe('05550000000')
    expect(normalizeTrMobile('555 000 00 00')).toBe('05550000000')
  })

  it('validateContactInput', () => {
    const ok = validateContactInput({
      name: '  Ali Veli ',
      email: 'ali@example.com',
      subject: 'Öneri',
      message: 'Bu bir deneme mesajıdır.',
      kvkkAccepted: true,
    })
    expect(ok).toEqual({
      ok: true,
      value: { name: 'Ali Veli', email: 'ali@example.com', phone: '', subject: 'Öneri', message: 'Bu bir deneme mesajıdır.', kvkkAccepted: true },
    })
    const bad = validateContactInput({ name: 42, email: '', phone: 5550004567, subject: 'x', message: 'kısa', kvkkAccepted: 'evet' })
    expect(bad.ok).toBe(false)
    if (!bad.ok) expect(Object.keys(bad.details).sort()).toEqual(['email', 'kvkkAccepted', 'message', 'name', 'phone'])
  })
})
