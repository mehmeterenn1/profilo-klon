/**
 * Uygulama geneli davranışlar: 404/405, CORS, yapay gecikme, merkezi hata işleyici (500), başlıklar.
 */
import request from 'supertest'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { createApp } from '../../server-api/app'
import { catalog } from '../../server-api/lib/data'
import { app, errorOf } from './helpers'

describe('bilinmeyen rota ve yöntem', () => {
  it('bilinmeyen rota → 404 JSON', async () => {
    const res = await request(app).get('/api/olmayan-uc').expect(404).expect('Content-Type', /application\/json/)
    expect(errorOf(res)).toMatchObject({ status: 404, code: 'NOT_FOUND' })
    expect(errorOf(res).message).toContain('/api/olmayan-uc')
    expect(res.headers['cache-control']).toBe('no-store')
  })

  it('kök yol da JSON 404 döndürür', async () => {
    const res = await request(app).get('/').expect(404)
    expect(errorOf(res).code).toBe('NOT_FOUND')
  })

  it('desteklenmeyen yöntem → 405 + Allow başlığı', async () => {
    const del = await request(app).delete('/api/products/CGK264Y0TR').expect(405)
    expect(del.headers.allow).toBe('GET')
    expect(errorOf(del)).toMatchObject({ status: 405, code: 'METHOD_NOT_ALLOWED' })
    const postList = await request(app).post('/api/products').send({}).expect(405)
    expect(errorOf(postList).code).toBe('METHOD_NOT_ALLOWED')
    await request(app).put('/api/health').expect(405)
  })

  it('X-Powered-By başlığı gönderilmez', async () => {
    const res = await request(app).get('/api/health').expect(200)
    expect(res.headers['x-powered-by']).toBeUndefined()
  })
})

describe('CORS', () => {
  it('izinli kaynağa Access-Control-Allow-Origin döner', async () => {
    const res = await request(app).get('/api/brands').set('Origin', 'http://localhost:3000').expect(200)
    expect(res.headers['access-control-allow-origin']).toBe('http://localhost:3000')
  })

  it('bu bilgisayarın öbür portlarına da izin verir (3000 doluysa Nuxt başka porta geçer)', async () => {
    for (const origin of ['http://localhost:3002', 'http://127.0.0.1:4173']) {
      const res = await request(app).get('/api/brands').set('Origin', origin).expect(200)
      expect(res.headers['access-control-allow-origin']).toBe(origin)
    }
  })

  it.each(['http://kotu-site.example', 'http://localhost.kotu-site.example:3000', 'https://localhost:3000'])(
    'izinsiz kaynağa CORS başlığı eklenmez: %s',
    async (origin) => {
      const res = await request(app).get('/api/brands').set('Origin', origin).expect(200)
      expect(res.headers['access-control-allow-origin']).toBeUndefined()
    },
  )

  it('ön uçuş (preflight) isteği 204', async () => {
    const res = await request(app)
      .options('/api/contact')
      .set('Origin', 'http://127.0.0.1:3000')
      .set('Access-Control-Request-Method', 'POST')
      .expect(204)
    expect(res.headers['access-control-allow-methods']).toContain('POST')
  })

  it('API_CORS_ORIGIN virgüllü listesi okunur', async () => {
    vi.stubEnv('API_CORS_ORIGIN', 'https://ornek.test, http://localhost:4000')
    const custom = createApp()
    const allowed = await request(custom).get('/api/health').set('Origin', 'http://localhost:4000').expect(200)
    expect(allowed.headers['access-control-allow-origin']).toBe('http://localhost:4000')
    const denied = await request(custom).get('/api/health').set('Origin', 'http://localhost:3000').expect(200)
    expect(denied.headers['access-control-allow-origin']).toBeUndefined()
  })
})

describe('API_DELAY_MS', () => {
  it('> 0 ise yanıtlar geciktirilir (health hariç)', async () => {
    vi.stubEnv('API_DELAY_MS', '120')
    const slow = createApp()
    const started = Date.now()
    await request(slow).get('/api/brands').expect(200)
    expect(Date.now() - started).toBeGreaterThanOrEqual(100)
    const healthStarted = Date.now()
    await request(slow).get('/api/health').expect(200)
    expect(Date.now() - healthStarted).toBeLessThan(100)
  })
})

describe('merkezi hata işleyici', () => {
  it('beklenmeyen hata → 500 INTERNAL_ERROR; yığın izi yanıtta yer almaz, konsola yazılır', async () => {
    const original = catalog.navigation
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => undefined)
    Object.defineProperty(catalog, 'navigation', {
      configurable: true,
      get() {
        throw new Error('Test: veri okunamadı')
      },
    })
    try {
      const res = await request(app).get('/api/navigation').expect(500)
      expect(errorOf(res)).toMatchObject({ status: 500, code: 'INTERNAL_ERROR' })
      expect(res.text).not.toContain('Test: veri okunamadı')
      expect(res.text).not.toContain('at ')
      expect(consoleError).toHaveBeenCalled()
    } finally {
      Object.defineProperty(catalog, 'navigation', { configurable: true, enumerable: true, writable: true, value: original })
    }
    await request(app).get('/api/navigation').expect(200)
  })
})

afterEach(() => {
  vi.unstubAllEnvs()
  vi.restoreAllMocks()
})
