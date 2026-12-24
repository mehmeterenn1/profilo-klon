import { describe, expect, it } from 'vitest'
import type { Banner } from '../../types'
import { getData, getError } from './helpers'

describe('GET /api/banners', () => {
  it('tüm bannerlar (yerleşime, sonra order\'a göre)', async () => {
    const banners = await getData<Banner[]>('/api/banners')
    expect(banners.length).toBeGreaterThanOrEqual(8)
    const placements = new Set(banners.map((banner) => banner.placement))
    expect([...placements]).toEqual(['home-hero', 'home-feature', 'home-promo', 'campaigns-hero'])
  })

  it('placement filtresi, order\'a göre sıralı', async () => {
    const hero = await getData<Banner[]>('/api/banners', { placement: 'home-hero' })
    expect(hero.length).toBeGreaterThanOrEqual(2)
    expect(hero.every((banner) => banner.placement === 'home-hero')).toBe(true)
    const orders = hero.map((banner) => banner.order)
    expect(orders).toEqual([...orders].sort((a, b) => a - b))
    expect(hero[0]?.link.startsWith('/')).toBe(true)
  })

  it('mobil ve tablet görselleri: yanıtta her zaman bulunur (yoksa null)', async () => {
    const banners = await getData<Banner[]>('/api/banners')
    for (const banner of banners) {
      expect(banner).toHaveProperty('mobileImage')
      expect(banner).toHaveProperty('tabletImage')
      if (banner.tabletImage !== null) expect(banner.tabletImage.startsWith('/images/')).toBe(true)
    }
    // Ana sayfa hero'su: Profilo'daki gibi tablette (720–1199) kişileri ortalayan ayrı kırpım
    const [hero] = await getData<Banner[]>('/api/banners', { placement: 'home-hero' })
    expect(hero?.mobileImage).toBe('/images/banners/hero-camasir-mobile.webp')
    expect(hero?.tabletImage).toBe('/images/banners/hero-camasir-tablet.webp')
  })

  it('geçersiz placement → 400', async () => {
    const error = await getError('/api/banners', 400, { placement: 'sidebar' })
    expect(error.code).toBe('BAD_REQUEST')
    expect(error.message).toContain('placement')
  })
})
