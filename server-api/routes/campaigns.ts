/**
 * Kampanya uçları:
 *  GET /api/campaigns?active=true&list=home|campaigns&page=&limit=&sort=endDate|newest → PaginatedResponse<Campaign>
 *  GET /api/campaigns/:slug → ApiResponse<CampaignDetail> (products: productIds sırasıyla) / 404
 *
 * Sıralama: aktif kampanyalar her zaman önce. Varsayılan dosya sırası; `endDate` → bitişi en yakın önce;
 * `newest` → başlangıcı en yeni önce. `list` verilirse yalnız o listedeki kampanyalar (`listing[list]` dolu) döner ve
 * varsayılan sıra o listenin sırasıdır (Profilo ana sayfa slider'ı ile kampanyalar sayfası ayrı düzenlenir).
 *
 * `isActive` yanıtta hesaplanır: veri dosyasında kapatılmamış ve bitiş günü (Türkiye saati, dahil) geçmemiş kampanya aktiftir.
 */
import express from 'express'
import type { Router } from 'express'
import type { Campaign, CampaignDetail, CampaignListKey, Product } from '../../types'
import { CAMPAIGN_LISTS, catalog } from '../lib/data'
import { cacheCatalog, methodNotAllowed, notFound, parseBoolean, parseEnum, parsePositiveInt, readQuery, sendData, sendPaginated } from '../lib/http'
import { paginate, toSummary } from '../lib/query'
import { istanbulIsoDate } from '../lib/service-requests'

const CAMPAIGN_SORTS = ['endDate', 'newest'] as const
type CampaignSort = (typeof CAMPAIGN_SORTS)[number]

/** Bitiş günü geçen kampanya kendiliğinden kapanır; `today` = Türkiye takvim günü (YYYY-MM-DD, testler sabit gün verir) */
export function withCampaignStatus(campaign: Campaign, today: string): Campaign {
  return { ...campaign, isActive: campaign.isActive && campaign.endDate >= today }
}

export function sortCampaigns(
  campaigns: readonly Campaign[],
  sort: CampaignSort | undefined,
  list?: CampaignListKey,
): Campaign[] {
  const indexed = campaigns.map((campaign, index) => ({ campaign, index }))
  indexed.sort((a, b) => {
    const activeFirst = Number(b.campaign.isActive) - Number(a.campaign.isActive)
    if (activeFirst !== 0) return activeFirst
    if (sort === 'endDate' && a.campaign.endDate !== b.campaign.endDate) return a.campaign.endDate < b.campaign.endDate ? -1 : 1
    if (sort === 'newest' && a.campaign.startDate !== b.campaign.startDate) return a.campaign.startDate < b.campaign.startDate ? 1 : -1
    if (list !== undefined) {
      const left = a.campaign.listing[list]
      const right = b.campaign.listing[list]
      // Listede olmayanlar (null) sona; liste sorgusunda zaten süzülürler
      if (left !== right) {
        if (left === null) return 1
        if (right === null) return -1
        return left - right
      }
    }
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
      const list = parseEnum(query.list, 'list', CAMPAIGN_LISTS)
      const sort = parseEnum(query.sort, 'sort', CAMPAIGN_SORTS)
      const page = parsePositiveInt(query.page, 'page', { fallback: 1 })
      const limit = parsePositiveInt(query.limit, 'limit', { fallback: 12, max: 48 })
      const today = istanbulIsoDate(new Date())
      const filtered = catalog.campaigns
        .map((campaign) => withCampaignStatus(campaign, today))
        .filter(
          (campaign) =>
            (active === undefined || campaign.isActive === active) &&
            (list === undefined || campaign.listing[list] !== null),
        )
      const { items, meta } = paginate(sortCampaigns(filtered, sort, list), page, limit)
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
      const detail: CampaignDetail = { ...withCampaignStatus(campaign, istanbulIsoDate(new Date())), products }
      sendData(res, detail)
    })
    .all(methodNotAllowed('GET'))

  return router
}
