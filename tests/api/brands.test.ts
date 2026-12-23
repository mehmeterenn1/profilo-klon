import { describe, expect, it } from 'vitest'
import type { Brand, ProductSummary } from '../../types'
import { getData, getError, getPage } from './helpers'

describe('GET /api/brands', () => {
  it('en az 8 seri döndürür', async () => {
    const brands = await getData<Brand[]>('/api/brands')
    expect(brands.length).toBeGreaterThanOrEqual(8)
    expect(brands[0]?.slug).toBe('home-connect')
    for (const brand of brands) {
      expect(brand.name.trim()).not.toBe('')
      expect(brand.heroImage.startsWith('/images/')).toBe(true)
      expect(brand.highlights.length).toBeGreaterThan(0)
      expect(brand.productCount).toBeGreaterThan(0)
    }
  })

  it('productCount, /api/products?brand= toplamıyla aynıdır', async () => {
    const brands = await getData<Brand[]>('/api/brands')
    for (const brand of brands) {
      const page = await getPage<ProductSummary>('/api/products', { brand: brand.slug, limit: 1 })
      expect(page.meta.total).toBe(brand.productCount)
    }
  })
})

describe('GET /api/brands/:slug', () => {
  it('seri ayrıntısı', async () => {
    const brand = await getData<Brand>('/api/brands/xxl-seri')
    expect(brand).toMatchObject({ slug: 'xxl-seri', name: 'XXL Seri' })
  })

  it('bilinmeyen seri → 404', async () => {
    const error = await getError('/api/brands/olmayan-seri', 404)
    expect(error).toMatchObject({ status: 404, code: 'NOT_FOUND' })
  })

  it('Home Connect tanıtım satırları (features): görsel /images/ altında, bağlantılar Home Connect filtreli kategoriye gider', async () => {
    const brand = await getData<Brand>('/api/brands/home-connect')
    const features = brand.features ?? []
    expect(features.length).toBe(4)
    for (const feature of features) {
      expect(feature.title.trim()).not.toBe('')
      expect(feature.text.trim()).not.toBe('')
      expect(feature.image.startsWith('/images/')).toBe(true)
      expect(feature.imageAlt?.trim()).not.toBe('')
      expect(feature.link).toMatch(/^\/category\/[a-z0-9-]+\?feature=home-connect$/)
      expect(feature.linkLabel?.trim()).not.toBe('')
    }
    // Bağlantıların hedefindeki liste boş değildir
    for (const feature of features) {
      const [path = '', search = ''] = (feature.link ?? '').split('?')
      const category = path.replace('/category/', '')
      const params = Object.fromEntries(new URLSearchParams(search))
      const page = await getPage<ProductSummary>('/api/products', { category, ...params, limit: 1 })
      expect(page.meta.total).toBeGreaterThan(0)
    }
  })
})
