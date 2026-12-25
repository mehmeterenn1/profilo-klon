/**
 * Veri dosyalarının (server-api/data/*.json) bütünlüğü: asgari sayılar, tekil anahtarlar, çapraz referanslar
 * ve tüm görsel yollarının public/ altında var olması.
 */
import { cpSync, existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { describe, expect, it } from 'vitest'
import { catalog, loadCatalog } from '../../server-api/lib/data'
import type { CampaignListKey, NavItem } from '../../types'

const PUBLIC_DIR = fileURLToPath(new URL('../../public/', import.meta.url))
const DATA_DIR = fileURLToPath(new URL('../../server-api/data/', import.meta.url))

/**
 * Veri klasörünün geçici bir kopyasında tek dosyanın kayıtlarını değiştirip katalogu yükleyen işlev döndürür
 * (doğrulama hatası `expect(...).toThrow()` ile denetlenir; kopya her durumda silinir).
 */
function loadWithEdited(file: string, edit: (items: Record<string, unknown>[]) => void): () => void {
  return () => {
    const dir = mkdtempSync(join(tmpdir(), 'profilo-data-'))
    try {
      cpSync(DATA_DIR, dir, { recursive: true })
      const parsed: unknown = JSON.parse(readFileSync(join(dir, file), 'utf8'))
      if (!Array.isArray(parsed)) throw new Error(`${file} bir dizi değil`)
      const items = parsed.filter(
        (item): item is Record<string, unknown> => typeof item === 'object' && item !== null && !Array.isArray(item),
      )
      edit(items)
      writeFileSync(join(dir, file), JSON.stringify(items))
      loadCatalog(pathToFileURL(`${dir}/`))
    } finally {
      rmSync(dir, { recursive: true, force: true })
    }
  }
}

/** JSON ağacındaki tüm "/images/..." metinleri */
function collectImagePaths(value: unknown, found: Set<string>): void {
  if (typeof value === 'string') {
    if (value.startsWith('/images/')) found.add(value)
  } else if (Array.isArray(value)) {
    for (const item of value) collectImagePaths(item, found)
  } else if (typeof value === 'object' && value !== null) {
    for (const item of Object.values(value)) collectImagePaths(item, found)
  }
}

function flattenNav(items: readonly NavItem[], depth = 1): { item: NavItem; depth: number }[] {
  return items.flatMap((item) => [{ item, depth }, ...flattenNav(item.children ?? [], depth + 1)])
}

describe('veri dosyaları', () => {
  it('asgari kayıt sayılarını karşılar', () => {
    expect(catalog.products.length).toBeGreaterThanOrEqual(100)
    expect(catalog.categories.length).toBeGreaterThanOrEqual(10)
    expect(catalog.brands.length).toBeGreaterThanOrEqual(8)
    expect(catalog.campaigns).toHaveLength(13)
    // Sona eren tek kampanya ("Oh be Profilo Yapmış!") "Kampanya sona erdi" durumunu gösterir
    expect(catalog.campaigns.filter((campaign) => !campaign.isActive).map((campaign) => campaign.slug)).toEqual(['oh-be-profilo'])
    expect(catalog.banners.length).toBeGreaterThanOrEqual(8)
    expect(catalog.stores.length).toBeGreaterThanOrEqual(12)
    expect(catalog.faq.length).toBeGreaterThanOrEqual(5)
    expect(catalog.shippingMethods).toHaveLength(3)
    expect(catalog.coupons).toHaveLength(3)
  })

  it('sözleşmedeki sabit slug\'ları içerir', () => {
    const categorySlugs = catalog.categories.map((category) => category.slug)
    for (const slug of [
      'beyaz-esya', 'buzdolabi', 'derin-dondurucu', 'camasir-makinesi', 'kurutma-makinesi', 'bulasik-makinesi', 'firin',
      'set-ustu-ocak', 'ankastre', 'ankastre-firin', 'ankastre-ocak', 'ankastre-bulasik', 'kucuk-ev-aletleri',
      'turk-kahve-makinesi', 'cay-makinesi', 'tost-makinesi', 'elektrikli-supurge', 'klima', 'temizlik-bakim',
    ]) {
      expect(categorySlugs).toContain(slug)
    }
    expect(catalog.brands.map((brand) => brand.slug)).toEqual([
      'home-connect', 'xxl-seri', 'yikama-kurutma', 'bulasik-serisi', 'ankastre-serisi', 'pisirme-serisi', 'keyif-serisi',
      'temiz-ev-serisi', 'iklimlendirme',
    ])
    expect(catalog.campaigns.map((campaign) => campaign.slug).sort()).toEqual(
      [
        'aralik-beyaz-esya', 'aralik-kahve-cay', 'aralik-supurge', 'secili-2li-5000', 'ankastre-set-5000', 'camasir-kurutma-15000',
        'davlumbaz-hediye', 'tv-kahve-hediye', 'klima-btu', 'aile-genclik-fonu', 'kadin-isi-girisim', 'ucretsiz-teslimat-iade',
        'oh-be-profilo',
      ].sort(),
    )
  })

  it('kampanya düğme etiketi ve banner görsel alanları', () => {
    // Profilo'daki düğmesiz kampanya kartları: ctaLabel null; diğerleri boş olmayan etiket taşır
    const withoutButton = catalog.campaigns.filter((campaign) => campaign.ctaLabel === null).map((c) => c.slug)
    expect(withoutButton.sort()).toEqual(
      [
        'ankastre-set-5000', 'camasir-kurutma-15000', 'davlumbaz-hediye', 'secili-2li-5000', 'tv-kahve-hediye',
        'ucretsiz-teslimat-iade',
      ].sort(),
    )
    for (const campaign of catalog.campaigns) {
      if (campaign.ctaLabel !== null) expect(campaign.ctaLabel.trim()).not.toBe('')
      expect(campaign.title.trim()).not.toBe('')
      expect(campaign.summary.trim()).not.toBe('')
    }
    for (const banner of catalog.banners) {
      expect(banner.mobileImage === null || typeof banner.mobileImage === 'string').toBe(true)
      expect(banner.tabletImage === null || typeof banner.tabletImage === 'string').toBe(true)
    }
    const hero = catalog.banners.find((banner) => banner.id === 'home-hero-1')
    expect(hero?.tabletImage).toBe('/images/banners/hero-camasir-tablet.webp')
  })

  it("kampanya listeleri: ana sayfa slider'ı 11, kampanyalar sayfası 9 aktif kampanya (Profilo sırası)", () => {
    const ordered = (key: CampaignListKey) =>
      catalog.campaigns
        .filter((campaign) => campaign.listing[key] !== null)
        .sort((a, b) => (a.listing[key] ?? 0) - (b.listing[key] ?? 0))
    const home = ordered('home')
    const rows = ordered('campaigns')
    expect(home.map((campaign) => campaign.slug)).toEqual([
      'aralik-beyaz-esya', 'aralik-kahve-cay', 'aralik-supurge', 'secili-2li-5000', 'ankastre-set-5000',
      'camasir-kurutma-15000', 'davlumbaz-hediye', 'tv-kahve-hediye', 'klima-btu', 'aile-genclik-fonu', 'kadin-isi-girisim',
    ])
    expect(rows.map((campaign) => campaign.slug)).toEqual([
      'aralik-beyaz-esya', 'aralik-supurge', 'aralik-kahve-cay', 'secili-2li-5000', 'ankastre-set-5000',
      'camasir-kurutma-15000', 'davlumbaz-hediye', 'tv-kahve-hediye', 'ucretsiz-teslimat-iade',
    ])
    // Sıralar 1'den başlar ve boşluksuz artar; listelenen kampanyalar aktiftir
    expect(home.map((campaign) => campaign.listing.home)).toEqual(home.map((_, index) => index + 1))
    expect(rows.map((campaign) => campaign.listing.campaigns)).toEqual(rows.map((_, index) => index + 1))
    expect([...home, ...rows].every((campaign) => campaign.isActive)).toBe(true)
  })

  it('Aralık beyaz eşya kampanyasındaki her ürün indirimlidir (Profilo kampanya listesi)', () => {
    const december = catalog.campaignBySlug.get('aralik-beyaz-esya')
    expect(december?.productIds).toHaveLength(19)
    for (const id of december?.productIds ?? []) {
      const product = catalog.productById.get(id)
      expect(product?.oldPrice ?? 0, id).toBeGreaterThan(product?.price ?? Number.POSITIVE_INFINITY)
    }
  })

  it('ürünlerin campaignSlugs aynası yalnız aktif kampanyaları, kampanyaların productIds listesiyle aynı içerir', () => {
    for (const product of catalog.products) {
      const expected = catalog.campaigns
        .filter((campaign) => campaign.isActive && campaign.productIds.includes(product.id))
        .map((campaign) => campaign.slug)
        .sort()
      expect([...product.campaignSlugs].sort(), product.id).toEqual(expected)
    }
  })

  it('doğrulama: kampanya listing her liste için 1+ tam sayı ya da null; aynı listede sıra tekrarlanamaz', () => {
    const missing = loadWithEdited('campaigns.json', (items) => {
      delete items[0]?.listing
    })
    expect(missing).toThrow(/campaigns\.json\[0\]\.listing/)
    const zero = loadWithEdited('campaigns.json', (items) => {
      if (items[0]) items[0].listing = { home: 0, campaigns: null }
    })
    expect(zero).toThrow(/campaigns\.json\[0\]\.listing\.home/)
    const fraction = loadWithEdited('campaigns.json', (items) => {
      if (items[0]) items[0].listing = { home: 1, campaigns: 1.5 }
    })
    expect(fraction).toThrow(/campaigns\.json\[0\]\.listing\.campaigns/)
    const duplicate = loadWithEdited('campaigns.json', (items) => {
      if (items[1]) items[1].listing = { home: 1, campaigns: null }
    })
    expect(duplicate).toThrow(/aynı listing\.home sırasını \(1\)/)
    const unlisted = loadWithEdited('campaigns.json', (items) => {
      if (items[0]) items[0].listing = { home: null, campaigns: null }
    })
    expect(unlisted).not.toThrow()
  })

  it('doğrulama: tabletImage zorunlu alan (metin ya da null), ctaLabel null ya da boş olmayan metin', () => {
    const removeTablet = loadWithEdited('banners.json', (items) => {
      delete items[0]?.tabletImage
    })
    expect(removeTablet).toThrow(/banners\.json\[0\]\.tabletImage/)
    const numericTablet = loadWithEdited('banners.json', (items) => {
      if (items[0]) items[0].tabletImage = 720
    })
    expect(numericTablet).toThrow(/tabletImage/)
    const emptyLabel = loadWithEdited('campaigns.json', (items) => {
      if (items[0]) items[0].ctaLabel = '  '
    })
    expect(emptyLabel).toThrow(/campaigns\.json\[0\]\.ctaLabel/)
    const nullLabel = loadWithEdited('campaigns.json', (items) => {
      if (items[0]) items[0].ctaLabel = null
    })
    expect(nullLabel).not.toThrow()
  })

  it('doğrulama: kategori içeriği var olan bir kategoriye aittir; bağlantı site içi, görsel /images/ altındadır', () => {
    const unknown = loadWithEdited('category-content.json', (items) => {
      if (items[0]) items[0].categorySlug = 'uzay-gemisi'
    })
    expect(unknown).toThrow(/category-content\.json "uzay-gemisi" kategorisi bulunamadı/)
    const duplicate = loadWithEdited('category-content.json', (items) => {
      if (items[1]) items[1].categorySlug = items[0]?.categorySlug
    })
    expect(duplicate).toThrow(/category-content\.json/)
    const external = loadWithEdited('category-content.json', (items) => {
      if (items[0]) items[0].links = [{ label: 'Dış site', to: 'https://example.com', image: '/images/guides/klima.webp' }]
    })
    expect(external).toThrow(/category-content\.json\[0\]\.links\[0\]\.to/)
    const wrongImage = loadWithEdited('category-content.json', (items) => {
      if (items[0]) items[0].features = [{ title: 'Başlık', text: 'Metin', image: 'klima.webp' }]
    })
    expect(wrongImage).toThrow(/category-content\.json\[0\]\.features\[0\]\.image/)
    const brandRow = loadWithEdited('brands.json', (items) => {
      if (items[0]) items[0].features = [{ title: '', text: 'Metin', image: '/images/guides/klima.webp' }]
    })
    expect(brandRow).toThrow(/brands\.json\[0\]\.features\[0\]\.title/)
  })

  it('ürün kayıtları tutarlıdır', () => {
    for (const product of catalog.products) {
      expect(product.name).toBe(product.nameParts.join(', '))
      expect(product.image).toBe(product.images[0]?.src)
      expect(product.price).toBeGreaterThan(0)
      if (product.oldPrice !== null) {
        expect(product.oldPrice).toBeGreaterThan(product.price)
        expect(product.discountRate).toBeGreaterThan(0)
      } else {
        expect(product.discountRate).toBeNull()
      }
      expect(product.rating).toBeGreaterThanOrEqual(0)
      expect(product.rating).toBeLessThanOrEqual(5)
      expect(product.highlights.length).toBeGreaterThanOrEqual(3)
      expect(product.summarySpecs.length).toBeGreaterThan(0)
      expect(product.specGroups.length).toBeGreaterThan(0)
      if (product.stock === 0) expect(product.stockStatus).toBe('out_of_stock')
      for (const slug of product.campaignSlugs) expect(catalog.campaignBySlug.has(slug)).toBe(true)
      for (const group of product.variants) {
        for (const option of group.options) expect(catalog.productById.has(option.productId)).toBe(true)
      }
    }
  })

  it('kategori ağacının kökleri ve üst kategori bağlantıları geçerlidir', () => {
    const roots = catalog.categories.filter((category) => category.parentSlug === null).map((category) => category.slug)
    expect(roots).toEqual(['beyaz-esya', 'ankastre', 'kucuk-ev-aletleri', 'klima', 'temizlik-bakim'])
    for (const category of catalog.categories) {
      if (category.parentSlug !== null) expect(catalog.categoryBySlug.has(category.parentSlug)).toBe(true)
      expect(category.facetKeys.length).toBeGreaterThan(0)
    }
  })

  it('navigasyon 3 seviyelidir ve tüm bağlantılar site içidir', () => {
    const flat = flattenNav(catalog.navigation)
    expect(Math.max(...flat.map((entry) => entry.depth))).toBe(3)
    for (const { item } of flat) {
      expect(item.label.trim()).not.toBe('')
      if (item.to !== undefined) expect(item.to.startsWith('/')).toBe(true)
    }
  })

  it('JSON dosyalarındaki tüm görsel yolları public/ altında mevcuttur', () => {
    const files = readdirSync(DATA_DIR).filter((file) => file.endsWith('.json'))
    // Yeni veri dosyaları eklendikçe (guides.json ...) sayı artar; özgün 10 dosyanın hepsi taranmalıdır
    expect(files.length).toBeGreaterThanOrEqual(10)
    expect(files).toContain('guides.json')
    const images = new Set<string>()
    for (const file of files) {
      const parsed: unknown = JSON.parse(readFileSync(`${DATA_DIR}${file}`, 'utf8'))
      collectImagePaths(parsed, images)
    }
    expect(images.size).toBeGreaterThan(100)
    const missing = [...images].filter((src) => !existsSync(`${PUBLIC_DIR}${src.slice(1)}`))
    expect(missing).toEqual([])
  })
})
