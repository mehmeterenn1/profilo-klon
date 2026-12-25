import { describe, expect, it } from 'vitest'
import type { DealerStore, PaginatedResponse } from '../../types'
import type { QueryParams } from './helpers'
import { getError, getPage } from './helpers'

type StoreMeta = { cities: string[] }

/** /service-centers sayfasının kullandığı hizmet */
const SERVICE = 'Teknik Servis'

function getStores(query: QueryParams = {}): Promise<PaginatedResponse<DealerStore, StoreMeta>> {
  return getPage<DealerStore, StoreMeta>('/api/stores', { limit: 48, ...query })
}

function slugsOf(stores: readonly DealerStore[]): string[] {
  return stores.map((store) => store.slug)
}

describe('GET /api/stores?service=', () => {
  it('yalnız o hizmeti veren mağazaları aynı sırayla döndürür', async () => {
    const all = await getStores()
    const page = await getStores({ service: SERVICE })
    const expected = all.data.filter((store) => store.services.includes(SERVICE))
    expect(expected.length).toBeGreaterThan(0)
    expect(expected.length).toBeLessThan(all.data.length)
    expect(slugsOf(page.data)).toEqual(slugsOf(expected))
    expect(page.meta.total).toBe(expected.length)
  })

  it('hizmet adı büyük/küçük harf ve Türkçe karakter duyarsızdır', async () => {
    const technical = await getStores({ service: SERVICE })
    for (const service of ['teknik servis', 'TEKNİK SERVİS', 'TEKNIK SERVIS', '  Teknik   Servis ']) {
      expect(slugsOf((await getStores({ service })).data)).toEqual(slugsOf(technical.data))
    }
    const sales = await getStores({ service: 'Satış' })
    expect(sales.meta.total).toBeGreaterThan(0)
    expect(slugsOf((await getStores({ service: 'SATIS' })).data)).toEqual(slugsOf(sales.data))
  })

  it('cities yalnız süzülmüş mağazaların illeridir (Türkçe alfabetik); il ve aramadan etkilenmez', async () => {
    const all = await getStores()
    const page = await getStores({ service: SERVICE })
    const expected = [...new Set(page.data.map((store) => store.city))].sort((a, b) => a.localeCompare(b, 'tr'))
    expect(page.meta.cities).toEqual(expected)
    expect(page.meta.cities.length).toBeLessThan(all.meta.cities.length)

    const [city] = page.meta.cities
    expect((await getStores({ service: SERVICE, city: String(city) })).meta.cities).toEqual(expected)
    expect((await getStores({ service: SERVICE, q: 'olmayan servis' })).meta.cities).toEqual(expected)
  })

  it('il, arama ve sayfalama ile birlikte çalışır', async () => {
    const page = await getStores({ service: SERVICE })
    const first = page.data[0]
    if (!first) throw new Error('Teknik servis veren mağaza yok')

    const byCity = await getStores({ service: SERVICE, city: first.city })
    expect(slugsOf(byCity.data)).toEqual(slugsOf(page.data.filter((store) => store.city === first.city)))
    expect(slugsOf((await getStores({ service: SERVICE, q: first.name })).data)).toContain(first.slug)

    const paged = await getStores({ service: SERVICE, limit: 1, page: 2 })
    expect(paged.meta).toMatchObject({ page: 2, limit: 1, total: page.meta.total, totalPages: page.meta.total })
    expect(slugsOf(paged.data)).toEqual(slugsOf(page.data.slice(1, 2)))
  })

  it('hizmeti vermeyen bir ildeki mağaza listelenmez', async () => {
    const all = await getStores()
    const { meta } = await getStores({ service: SERVICE })
    const city = all.meta.cities.find((name) => !meta.cities.includes(name))
    if (!city) throw new Error('Her ilde teknik servis var')
    expect((await getStores({ city })).meta.total).toBeGreaterThan(0)
    expect(await getStores({ service: SERVICE, city })).toMatchObject({ data: [], meta: { total: 0 } })
  })

  it('bilinmeyen ya da eksik yazılmış hizmet → boş liste', async () => {
    for (const service of ['Uzay Mekiği', 'Teknik']) {
      const page = await getStores({ service })
      expect(page.data).toEqual([])
      expect(page.meta).toMatchObject({ total: 0, totalPages: 0, cities: [] })
    }
  })

  it('yinelenen service parametresi → 400', async () => {
    expect((await getError('/api/stores?service=Kurulum&service=Teknik%20Servis', 400)).code).toBe('BAD_REQUEST')
  })

  it('service verilmezse bütün mağazalar ve iller gelir', async () => {
    const page = await getStores()
    expect(page.meta.total).toBe(page.data.length)
    expect(page.meta.cities).toEqual(
      [...new Set(page.data.map((store) => store.city))].sort((a, b) => a.localeCompare(b, 'tr')),
    )
    expect(page.data.some((store) => !store.services.includes(SERVICE))).toBe(true)
  })
})
