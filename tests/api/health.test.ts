import { describe, expect, it } from 'vitest'
import type { HealthStatus } from '../../types'
import { get, getData } from './helpers'

describe('GET /api/health', () => {
  it('durum, çalışma süresi ve kayıt sayılarını döndürür', async () => {
    const health = await getData<HealthStatus>('/api/health')
    expect(health.status).toBe('ok')
    expect(health.uptime).toBeGreaterThanOrEqual(0)
    expect(health.counts.products).toBeGreaterThanOrEqual(100)
    expect(health.counts.categories).toBeGreaterThanOrEqual(10)
    expect(health.counts.brands).toBeGreaterThanOrEqual(8)
    expect(health.counts.campaigns).toBe(13)
    expect(health.counts.stores).toBeGreaterThanOrEqual(10)
    expect(health.counts.coupons).toBe(3)
    expect(health.counts.shippingMethods).toBe(3)
  })

  it('önbelleğe alınmaz', async () => {
    const res = await get('/api/health').expect(200)
    expect(res.headers['cache-control']).toBe('no-store')
  })
})
