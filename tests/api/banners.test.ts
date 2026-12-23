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

  it('geçersiz placement → 400', async () => {
    const error = await getError('/api/banners', 400, { placement: 'sidebar' })
    expect(error.code).toBe('BAD_REQUEST')
    expect(error.message).toContain('placement')
  })
})
