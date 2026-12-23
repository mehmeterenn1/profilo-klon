/**
 * Veri dosyalarının (server-api/data/*.json) bütünlüğü: asgari sayılar, tekil anahtarlar, çapraz referanslar
 * ve tüm görsel yollarının public/ altında var olması.
 */
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { catalog } from '../../server-api/lib/data'
import type { NavItem } from '../../types'

const PUBLIC_DIR = fileURLToPath(new URL('../../public/', import.meta.url))
const DATA_DIR = fileURLToPath(new URL('../../server-api/data/', import.meta.url))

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
    expect(catalog.campaigns).toHaveLength(12)
    expect(catalog.campaigns.filter((campaign) => !campaign.isActive)).toHaveLength(2)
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
        'davlumbaz-hediye', 'tv-kahve-hediye', 'klima-btu', 'aile-genclik-fonu', 'kadin-isi-girisim', 'oh-be-profilo',
      ].sort(),
    )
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
