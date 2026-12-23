/**
 * Kampanya uçları:
 *  GET /api/campaigns?active=true&page=&limit=&sort=endDate|newest → PaginatedResponse<Campaign>
 *  GET /api/campaigns/:slug → ApiResponse<CampaignDetail> (products: productIds sırasıyla) / 404
 *
 * Sıralama: aktif kampanyalar her zaman önce. Varsayılan dosya sırası; `endDate` → bitişi en yakın önce;
 * `newest` → başlangıcı en yeni önce.
 */
import express from 'express'
import type { Router } from 'express'
import type { Campaign, CampaignDetail, Product } from '../../types'
import { catalog } from '../lib/data'
import { cacheCatalog, methodNotAllowed, notFound, parseBoolean, parseEnum, parsePositiveInt, readQuery, sendData, sendPaginated } from '../lib/http'
import { paginate, toSummary } from '../lib/query'

const CAMPAIGN_SORTS = ['endDate', 'newest'] as const
type CampaignSort = (typeof CAMPAIGN_SORTS)[number]

export function sortCampaigns(campaigns: readonly Campaign[], sort: CampaignSort | undefined): Campaign[] {
  const indexed = campaigns.map((campaign, index) => ({ campaign, index }))
  indexed.sort((a, b) => {
    const activeFirst = Number(b.campaign.isActive) - Number(a.campaign.isActive)
    if (activeFirst !== 0) return activeFirst
    if (sort === 'endDate' && a.campaign.endDate !== b.campaign.endDate) return a.campaign.endDate < b.campaign.endDate ? -1 : 1
    if (sort === 'newest' && a.campaign.startDate !== b.campaign.startDate) return a.campaign.startDate < b.campaign.startDate ? 1 : -1
    return a.index - b.index
  })
  return indexed.map((entry) => entry.campaign)
}

export function campaignsRouter(): Router {
  const router = express.Router()

  router
    .route('/campaigns')
    .get(cacheCatalog, (req, res) => {
      const query = readQuery(req)
      const active = parseBoolean(query.active, 'active')
      const sort = parseEnum(query.sort, 'sort', CAMPAIGN_SORTS)
      const page = parsePositiveInt(query.page, 'page', { fallback: 1 })
      const limit = parsePositiveInt(query.limit, 'limit', { fallback: 12, max: 48 })
      const filtered = active === undefined ? catalog.campaigns : catalog.campaigns.filter((campaign) => campaign.isActive === active)
      const { items, meta } = paginate(sortCampaigns(filtered, sort), page, limit)
      sendPaginated(res, items, meta)
    })
    .all(methodNotAllowed('GET'))

  router
    .route('/campaigns/:slug')
    .get(cacheCatalog, (req, res) => {
      const campaign = catalog.campaignBySlug.get(req.params.slug)
      if (!campaign) throw notFound(`"${req.params.slug}" kampanyası bulunamadı.`)
      const products = campaign.productIds
        .map((id) => catalog.productById.get(id))
        .filter((product): product is Product => product !== undefined)
        .map(toSummary)
      const detail: CampaignDetail = { ...campaign, products }
      sendData(res, detail)
    })
    .all(methodNotAllowed('GET'))

  return router
}
