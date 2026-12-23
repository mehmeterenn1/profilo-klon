import { describe, expect, it } from 'vitest'
import type { DealerStore } from '../../types'
import { getError, getPage } from './helpers'

type StoreMeta = { cities: string[] }

describe('GET /api/stores', () => {
  it('sayfalı liste + tüm şehirler (Türkçe alfabetik)', async () => {
    const page = await getPage<DealerStore, StoreMeta>('/api/stores')
    expect(page.meta.total).toBeGreaterThanOrEqual(12)
    expect(page.meta.cities).toEqual([...page.meta.cities].sort((a, b) => a.localeCompare(b, 'tr')))
    expect(page.meta.cities).toContain('İstanbul')
    expect(page.meta.cities.indexOf('İstanbul')).toBeLessThan(page.meta.cities.indexOf('İzmir'))
  })

  it('şehir filtresi büyük/küçük harf ve Türkçe karakter duyarsızdır', async () => {
    const a = await getPage<DealerStore, StoreMeta>('/api/stores', { city: 'İstanbul' })
    const b = await getPage<DealerStore, StoreMeta>('/api/stores', { city: 'istanbul' })
    expect(a.meta.total).toBeGreaterThan(0)
    expect(a.data.every((store) => store.city === 'İstanbul')).toBe(true)
    expect(b.data.map((store) => store.slug)).toEqual(a.data.map((store) => store.slug))
    expect(a.meta.cities.length).toBeGreaterThan(1)
  })

  it('q ile ad/ilçe/adres araması', async () => {
    const page = await getPage<DealerStore, StoreMeta>('/api/stores', { q: 'kadikoy' })
    expect(page.data).toHaveLength(1)
    expect(page.data[0]?.district).toBe('Kadıköy')
    const none = await getPage<DealerStore, StoreMeta>('/api/stores', { q: 'olmayan bayi' })
    expect(none.data).toEqual([])
  })

  it('sayfalama ve geçersiz limit', async () => {
    const page = await getPage<DealerStore, StoreMeta>('/api/stores', { limit: 5, page: 3 })
    expect(page.meta).toMatchObject({ page: 3, limit: 5, totalPages: 3, hasNext: false, hasPrev: true })
    expect((await getError('/api/stores', 400, { limit: 49 })).code).toBe('BAD_REQUEST')
  })
})
