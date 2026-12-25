/**
 * GET /api/stores?service=&city=&q=&page=&limit= → PaginatedResponse<DealerStore, { cities: string[] }>
 * `service`: yalnız o hizmeti veren satıcılar (ör. "Teknik Servis" → /service-centers sayfası). `cities` şehir ve arama
 * süzgecinden bağımsız tüm şehirlerdir (Türkçe alfabetik). Hizmet, şehir ve arama Türkçe karakter duyarsızdır.
 */
import express from 'express'
import type { Router } from 'express'
import type { DealerStore } from '../../types'
import { catalog } from '../lib/data'
import { badRequest, cacheCatalog, methodNotAllowed, parsePositiveInt, parseString, readQuery, sendPaginated } from '../lib/http'
import { normalizeText, paginate, tokenize } from '../lib/query'

const collator = new Intl.Collator('tr', { sensitivity: 'base' })

export function storesRouter(): Router {
  const router = express.Router()

  router
    .route('/stores')
    .get(cacheCatalog, (req, res) => {
      const query = readQuery(req)
      const service = parseString(query.service, 'service')
      const city = parseString(query.city, 'city')
      const q = parseString(query.q, 'q')
      if (q !== undefined && q.length > 100) throw badRequest('"q" en fazla 100 karakter olabilir.')
      const page = parsePositiveInt(query.page, 'page', { fallback: 1 })
      const limit = parsePositiveInt(query.limit, 'limit', { fallback: 12, max: 48 })

      let stores: DealerStore[] = [...catalog.stores]
      if (service !== undefined) {
        const wanted = normalizeText(service)
        stores = stores.filter((store) => store.services.some((item) => normalizeText(item) === wanted))
      }
      const cities = [...new Set(stores.map((store) => store.city))].sort(collator.compare)
      if (city !== undefined) {
        const wanted = normalizeText(city)
        stores = stores.filter((store) => normalizeText(store.city) === wanted)
      }
      if (q !== undefined) {
        const tokens = tokenize(q)
        stores = stores.filter((store) => {
          const haystack = normalizeText([store.name, store.city, store.district, store.address, ...store.services].join(' '))
          return tokens.every((token) => haystack.includes(token))
        })
      }
      stores.sort(
        (a, b) => collator.compare(a.city, b.city) || collator.compare(a.district, b.district) || collator.compare(a.name, b.name),
      )

      const { items, meta } = paginate(stores, page, limit)
      sendPaginated<DealerStore, { cities: string[] }>(res, items, { ...meta, cities })
    })
    .all(methodNotAllowed('GET'))

  return router
}
