import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'
import { catalog } from '../../server-api/lib/data'
import { withCampaignStatus } from '../../server-api/routes/campaigns'
import type { Campaign, CampaignDetail } from '../../types'
import { getData, getError, getPage } from './helpers'

/** Profilo ana sayfa "Öne Çıkan Yenilikler" slider'ının 11 slaytı (sırasıyla) */
const HOME_SLIDER = [
  'aralik-beyaz-esya', 'aralik-kahve-cay', 'aralik-supurge', 'secili-2li-5000', 'ankastre-set-5000', 'camasir-kurutma-15000',
  'davlumbaz-hediye', 'tv-kahve-hediye', 'klima-btu', 'aile-genclik-fonu', 'kadin-isi-girisim',
]

/** Profilo kampanyalar sayfasının satırları (9. satır "ücretsiz teslimat ve koşulsuz iade" katalogda yok) */
const CAMPAIGNS_PAGE = [
  'aralik-beyaz-esya', 'aralik-supurge', 'aralik-kahve-cay', 'secili-2li-5000', 'ankastre-set-5000', 'camasir-kurutma-15000',
  'davlumbaz-hediye', 'tv-kahve-hediye', 'ucretsiz-teslimat-iade',
]

// Kampanyalar bitiş gününden sonra kapanır: testler hangi gün çalışırsa çalışsın aynı sonucu versin diye gün sabitlenir
beforeAll(() => {
  vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-12-25T12:00:00+03:00') })
})

afterAll(() => {
  vi.useRealTimers()
})

describe('GET /api/campaigns', () => {
  it('sayfalı liste; aktif kampanyalar önce', async () => {
    const page = await getPage<Campaign>('/api/campaigns')
    expect(page.meta).toMatchObject({ page: 1, limit: 12, total: 13, totalPages: 2 })
    expect(page.data.every((campaign) => campaign.isActive)).toBe(true)
    const all = await getPage<Campaign>('/api/campaigns', { limit: 24 })
    const flags = all.data.map((campaign) => campaign.isActive)
    expect(flags.slice(-1)).toEqual([false])
    expect(flags.slice(0, 12).every(Boolean)).toBe(true)
    expect(all.data.every((campaign) => campaign.productIds.length > 0)).toBe(true)
  })

  it('active=true yalnız aktifleri, active=false sona erenleri döndürür', async () => {
    const active = await getPage<Campaign>('/api/campaigns', { active: 'true' })
    expect(active.meta.total).toBe(12)
    expect(active.data.every((campaign) => campaign.isActive)).toBe(true)
    const ended = await getPage<Campaign>('/api/campaigns', { active: 'false' })
    expect(ended.data.map((campaign) => campaign.slug)).toEqual(['oh-be-profilo'])
  })

  it("list=home Profilo ana sayfa slider'ını, list=campaigns kampanyalar sayfası satırlarını sırasıyla döndürür", async () => {
    const home = await getPage<Campaign>('/api/campaigns', { active: 'true', list: 'home' })
    expect(home.data.map((campaign) => campaign.slug)).toEqual(HOME_SLIDER)
    const rows = await getPage<Campaign>('/api/campaigns', { active: 'true', list: 'campaigns', limit: 48 })
    expect(rows.meta.total).toBe(CAMPAIGNS_PAGE.length)
    expect(rows.data.map((campaign) => campaign.slug)).toEqual(CAMPAIGNS_PAGE)
    // sort verilirse liste sırasından önce uygulanır; süzme yine listeye göredir
    const byEnd = await getPage<Campaign>('/api/campaigns', { list: 'campaigns', sort: 'endDate' })
    const ends = byEnd.data.map((campaign) => campaign.endDate)
    expect(byEnd.meta.total).toBe(CAMPAIGNS_PAGE.length)
    expect(ends).toEqual([...ends].sort())
  })

  it('ctaLabel: düğmesiz kampanyalarda null, diğerlerinde boş olmayan etiket', async () => {
    const page = await getPage<Campaign>('/api/campaigns')
    const withoutButton = page.data.filter((campaign) => campaign.ctaLabel === null).map((campaign) => campaign.slug)
    expect(withoutButton.sort()).toEqual(
      [
        'ankastre-set-5000', 'camasir-kurutma-15000', 'davlumbaz-hediye', 'secili-2li-5000', 'tv-kahve-hediye',
        'ucretsiz-teslimat-iade',
      ].sort(),
    )
    for (const campaign of page.data) {
      if (campaign.ctaLabel !== null) expect(campaign.ctaLabel.trim()).not.toBe('')
    }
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
    expect(page.meta).toMatchObject({ page: 2, limit: 5, total: 13, totalPages: 3, hasNext: true, hasPrev: true })
  })

  it('bitiş günü geçen kampanya listeden kendiliğinden çıkar', async () => {
    try {
      vi.setSystemTime(new Date('2026-12-31T23:59:00+03:00'))
      const lastDay = await getPage<Campaign>('/api/campaigns', { active: 'true', list: 'home' })
      expect(lastDay.data.map((campaign) => campaign.slug)).toEqual(HOME_SLIDER)

      vi.setSystemTime(new Date('2027-01-01T00:01:00+03:00'))
      const newYear = await getPage<Campaign>('/api/campaigns', { active: 'true', list: 'home' })
      expect(newYear.data.map((campaign) => campaign.slug)).toEqual(HOME_SLIDER.slice(3))
      const ended = await getData<CampaignDetail>('/api/campaigns/aralik-supurge')
      expect(ended.isActive).toBe(false)
    } finally {
      vi.setSystemTime(new Date('2026-12-25T12:00:00+03:00'))
    }
  })

  it('geçersiz sort / active / limit / list → 400', async () => {
    expect((await getError('/api/campaigns', 400, { sort: 'popular' })).code).toBe('BAD_REQUEST')
    expect((await getError('/api/campaigns', 400, { active: 'bazen' })).code).toBe('BAD_REQUEST')
    expect((await getError('/api/campaigns', 400, { limit: 100 })).code).toBe('BAD_REQUEST')
    expect((await getError('/api/campaigns', 400, { list: 'footer' })).code).toBe('BAD_REQUEST')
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

  it('sona eren kampanya listelerde yer almaz ama bağlantısıyla görüntülenebilir', async () => {
    const detail = await getData<CampaignDetail>('/api/campaigns/oh-be-profilo')
    expect(detail.isActive).toBe(false)
    expect(detail.listing).toEqual({ home: null, campaigns: null })
    expect(detail.products.length).toBeGreaterThan(0)
  })

  it('bilinmeyen kampanya → 404', async () => {
    const error = await getError('/api/campaigns/yok-kampanya', 404)
    expect(error).toMatchObject({ status: 404, code: 'NOT_FOUND' })
  })
})

describe('withCampaignStatus', () => {
  const campaign = catalog.campaignBySlug.get('aralik-supurge')

  it('bitiş günü dahil aktiftir, ertesi gün kapanır; elle kapatılan her gün kapalıdır', () => {
    if (!campaign) throw new Error('aralik-supurge kampanyası yok')
    expect(withCampaignStatus(campaign, campaign.endDate).isActive).toBe(true)
    expect(withCampaignStatus(campaign, '2027-01-01').isActive).toBe(false)
    expect(withCampaignStatus({ ...campaign, isActive: false }, '2026-12-10').isActive).toBe(false)
    // Katalogdaki kayıt değişmez
    expect(campaign.isActive).toBe(true)
  })
})
