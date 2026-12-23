import { describe, expect, it } from 'vitest'
import { catalog } from '../../server-api/lib/data'
import type { Campaign, CampaignDetail } from '../../types'
import { getData, getError, getPage } from './helpers'

describe('GET /api/campaigns', () => {
  it('sayfalı liste; aktif kampanyalar önce', async () => {
    const page = await getPage<Campaign>('/api/campaigns')
    expect(page.meta).toMatchObject({ page: 1, limit: 12, total: 12, totalPages: 1 })
    const flags = page.data.map((campaign) => campaign.isActive)
    expect(flags.slice(-2)).toEqual([false, false])
    expect(flags.slice(0, 10).every(Boolean)).toBe(true)
    expect(page.data.every((campaign) => campaign.productIds.length > 0)).toBe(true)
  })

  it('active=true yalnız aktifleri, active=false sona erenleri döndürür', async () => {
    const active = await getPage<Campaign>('/api/campaigns', { active: 'true' })
    expect(active.meta.total).toBe(10)
    expect(active.data.every((campaign) => campaign.isActive)).toBe(true)
    const ended = await getPage<Campaign>('/api/campaigns', { active: 'false' })
    expect(ended.data.map((campaign) => campaign.slug).sort()).toEqual(['davlumbaz-hediye', 'tv-kahve-hediye'])
  })

  it('sort=endDate bitişi en yakın olanı, sort=newest en yeni başlayanı önce getirir', async () => {
    const byEnd = await getPage<Campaign>('/api/campaigns', { active: 'true', sort: 'endDate' })
    const ends = byEnd.data.map((campaign) => campaign.endDate)
    expect(ends).toEqual([...ends].sort())
    const newest = await getPage<Campaign>('/api/campaigns', { active: 'true', sort: 'newest' })
    const starts = newest.data.map((campaign) => campaign.startDate)
    expect(starts).toEqual([...starts].sort().reverse())
  })

  it('page/limit ile sayfalama', async () => {
    const page = await getPage<Campaign>('/api/campaigns', { page: 2, limit: 5 })
    expect(page.data).toHaveLength(5)
    expect(page.meta).toMatchObject({ page: 2, limit: 5, total: 12, totalPages: 3, hasNext: true, hasPrev: true })
  })

  it('geçersiz sort / active → 400', async () => {
    expect((await getError('/api/campaigns', 400, { sort: 'popular' })).code).toBe('BAD_REQUEST')
    expect((await getError('/api/campaigns', 400, { active: 'bazen' })).code).toBe('BAD_REQUEST')
    expect((await getError('/api/campaigns', 400, { limit: 100 })).code).toBe('BAD_REQUEST')
  })
})

describe('GET /api/campaigns/:slug', () => {
  it('kampanya ayrıntısı ve ürünleri (productIds sırasıyla, özet model)', async () => {
    const detail = await getData<CampaignDetail>('/api/campaigns/camasir-kurutma-15000')
    const campaign = catalog.campaignBySlug.get('camasir-kurutma-15000')
    expect(detail.title.length).toBeGreaterThan(0)
    expect(detail.terms.length).toBeGreaterThan(0)
    expect(detail.products.map((product) => product.id)).toEqual(campaign?.productIds)
    expect(detail.products[0]).not.toHaveProperty('description')
  })

  it('sona eren kampanya da görüntülenebilir', async () => {
    const detail = await getData<CampaignDetail>('/api/campaigns/davlumbaz-hediye')
    expect(detail.isActive).toBe(false)
  })

  it('bilinmeyen kampanya → 404', async () => {
    const error = await getError('/api/campaigns/yok-kampanya', 404)
    expect(error).toMatchObject({ status: 404, code: 'NOT_FOUND' })
  })
})
