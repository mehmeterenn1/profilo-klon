/**
 * Basın bültenleri: GET /api/press — sıralama, ay aralığı (sınır ayları dahil), sayfalama, meta.years, 400 / 405 ve
 * press.json kuralları (benzersiz slug, gelecek tarih yok, haber değil bilgi notu, bağlantılar sitede var olan yerlere).
 */
import { existsSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import request from 'supertest'
import type { PressMeta, PressRelease } from '../../types'
import { catalog } from '../../server-api/lib/data'
import { guideCatalog } from '../../server-api/lib/guides'
import { filterPressReleases, parsePressReleases, pressReleases, pressYears } from '../../server-api/lib/press'
import { SLUG_PATTERN } from '../../server-api/lib/validate'
import { app, errorOf, get, getError, getPage, post } from './helpers'
import type { QueryParams } from './helpers'

const PAGES_DIR = new URL('../../pages/', import.meta.url)
const DEFAULT_LIMIT = 6
const MAX_LIMIT = 24

const getPress = (query: QueryParams = {}) => getPage<PressRelease, PressMeta>('/api/press', query)
const slugs = (releases: readonly PressRelease[]): string[] => releases.map((release) => release.slug)
const monthOf = (release: PressRelease): string => release.date.slice(0, 7)

/** Bülten bulunan aylar (eskiden yeniye, tekil) */
const months = [...new Set(pressReleases.map(monthOf))].sort()

function release(slug: string, date: string): PressRelease {
  return { slug, date, title: 'Başlık', paragraphs: ['Metin.'] }
}

describe('GET /api/press', () => {
  it('bültenleri yeniden eskiye döndürür; süzgeçsiz ilk sayfa 6 kayıttır', async () => {
    const res = await get('/api/press').expect(200).expect('Content-Type', /application\/json/)
    expect(res.headers['cache-control']).toBe('public, max-age=60')

    const { data, meta } = await getPress()
    expect(data).toHaveLength(DEFAULT_LIMIT)
    expect(meta).toMatchObject({ page: 1, limit: DEFAULT_LIMIT, total: pressReleases.length, hasPrev: false, hasNext: true })

    const dates = (await getPress({ limit: MAX_LIMIT })).data.map((item) => item.date)
    expect(dates).toHaveLength(pressReleases.length)
    expect(dates).toEqual([...dates].sort().reverse())
  })

  it('from ve to ayları dahildir: tek aylık aralık yalnız o ayın bültenlerini verir', async () => {
    for (const month of months) {
      const { data, meta } = await getPress({ from: month, to: month, limit: MAX_LIMIT })
      expect(meta.total, month).toBeGreaterThan(0)
      expect(slugs(data), month).toEqual(slugs(pressReleases.filter((item) => monthOf(item) === month)))
    }
  })

  it('iki sınır birlikte: aralığın ilk ve son ayı içeride, komşu aylar dışarıdadır', async () => {
    const [before, from, , to, after] = months
    if (!before || !from || !to || !after) throw new Error('press.json en az 5 farklı aya yayılmalıdır')
    const found = new Set((await getPress({ from, to, limit: MAX_LIMIT })).data.map(monthOf))
    expect([...found].sort()).toEqual(months.slice(1, 4))
    expect(found).not.toContain(before)
    expect(found).not.toContain(after)
  })

  it('tek sınır: yalnız from o aydan sonrasını, yalnız to o aya kadarını verir; boş parametre süzmez', async () => {
    const middle = months[Math.floor(months.length / 2)] ?? ''
    const later = await getPress({ from: middle, limit: MAX_LIMIT })
    const earlier = await getPress({ to: middle, limit: MAX_LIMIT })
    expect(later.data.every((item) => monthOf(item) >= middle)).toBe(true)
    expect(earlier.data.every((item) => monthOf(item) <= middle)).toBe(true)
    // Ortadaki ay iki listede de vardır, başka ortak bülten yoktur
    const shared = pressReleases.filter((item) => monthOf(item) === middle)
    expect(later.meta.total + earlier.meta.total).toBe(pressReleases.length + shared.length)

    expect((await getPress({ from: '', to: '' })).meta.total).toBe(pressReleases.length)
  })

  it('bülten olmayan aralık → 200 + boş liste', async () => {
    const { data, meta } = await getPress({ from: '1999-01', to: '1999-12' })
    expect(data).toEqual([])
    expect(meta).toMatchObject({ total: 0, totalPages: 0, hasNext: false, hasPrev: false })
  })

  it('meta.years yeniden eskiye tekildir ve süzgeçten etkilenmez', async () => {
    const expected = [...new Set(pressReleases.map((item) => Number(item.date.slice(0, 4))))].sort((a, b) => b - a)
    expect(expected.length).toBeGreaterThan(1)
    expect((await getPress()).meta.years).toEqual(expected)
    expect((await getPress({ from: months.at(-1) ?? '' })).meta.years).toEqual(expected)
    expect((await getPress({ from: '1999-01', to: '1999-12' })).meta.years).toEqual(expected)
  })

  it('from > to → 400; aynı ay geçerlidir', async () => {
    const error = await getError('/api/press', 400, { from: '2026-05', to: '2026-04' })
    expect(error).toMatchObject({ code: 'BAD_REQUEST', message: 'Başlangıç ayı bitiş ayından sonra olamaz.' })
    expect((await getError('/api/press', 400, { from: '2026-01', to: '2025-12' })).code).toBe('BAD_REQUEST')
    await get('/api/press', { from: '2026-04', to: '2026-04' }).expect(200)
  })

  it('bozuk ya da yinelenen ay → 400 (hangi parametre olduğu mesajda) ve yanıt önbelleğe alınmaz', async () => {
    for (const month of ['2026-13', '2026-00', '2026-1', '2026', '26-01', '2026-01-15', '2026/01', 'ocak']) {
      for (const name of ['from', 'to']) {
        const error = await getError('/api/press', 400, { [name]: month })
        expect(error.code, `${name}=${month}`).toBe('BAD_REQUEST')
        expect(error.message, `${name}=${month}`).toContain(`"${name}"`)
      }
    }
    const repeated = await request(app).get('/api/press?from=2026-01&from=2026-02').expect(400)
    expect(errorOf(repeated).code).toBe('BAD_REQUEST')
    expect(repeated.headers['cache-control']).toBe('no-store')
  })
})

describe('GET /api/press sayfalama', () => {
  it('sayfalar bütün listeyi sırayla, yinelemeden böler', async () => {
    const limit = 4
    const collected: string[] = []
    const totalPages = Math.ceil(pressReleases.length / limit)
    for (let page = 1; page <= totalPages; page += 1) {
      const { data, meta } = await getPress({ page, limit })
      expect(meta).toMatchObject({ page, limit, totalPages, hasPrev: page > 1, hasNext: page < totalPages })
      collected.push(...slugs(data))
    }
    expect(collected).toEqual(slugs(pressReleases))
  })

  it('sayfalama süzülmüş listeye uygulanır', async () => {
    const from = months[1] ?? ''
    const expected = slugs(filterPressReleases(pressReleases, from))
    const { data, meta } = await getPress({ from, page: 2, limit: 3 })
    expect(meta.total).toBe(expected.length)
    expect(slugs(data)).toEqual(expected.slice(3, 6))
  })

  it('son sayfadan sonrası boş listedir; toplam ve sayfa sayısı doğru kalır', async () => {
    const { data, meta } = await getPress({ page: 99 })
    expect(data).toEqual([])
    expect(meta).toMatchObject({ page: 99, total: pressReleases.length, hasNext: false, hasPrev: true })
    expect(meta.totalPages).toBe(Math.ceil(pressReleases.length / DEFAULT_LIMIT))
  })

  it('limit en çok 24; üstü, 0, eksi ya da sayı olmayan sayfa / limit → 400', async () => {
    expect((await getPress({ limit: MAX_LIMIT })).meta.limit).toBe(MAX_LIMIT)
    expect((await getError('/api/press', 400, { limit: MAX_LIMIT + 1 })).message).toContain('"limit"')
    const invalid: QueryParams[] = [{ limit: 0 }, { page: 0 }, { page: -1 }, { page: 'iki' }, { limit: 2.5 }]
    for (const query of invalid) {
      expect((await getError('/api/press', 400, query)).code, JSON.stringify(query)).toBe('BAD_REQUEST')
    }
  })
})

describe('desteklenmeyen yöntemler', () => {
  it('yalnız GET: POST, PUT ve DELETE → 405 + Allow: GET', async () => {
    const created = await post('/api/press').send({}).expect(405)
    expect(created.headers.allow).toBe('GET')
    expect(errorOf(created)).toMatchObject({ status: 405, code: 'METHOD_NOT_ALLOWED' })
    await request(app).put('/api/press').send({}).expect(405)
    await request(app).delete('/api/press').expect(405)
  })
})

describe('lib/press saf fonksiyonları', () => {
  it('ay sınırları günden bağımsızdır: ayın ilk ve son günü içeride, komşu günler dışarıda', () => {
    const releases = [
      release('nisan-basi', '2026-04-01'),
      release('mart-sonu', '2026-03-31'),
      release('mart-basi', '2026-03-01'),
      release('subat-sonu', '2026-02-28'),
    ]
    expect(slugs(filterPressReleases(releases, '2026-03', '2026-03'))).toEqual(['mart-sonu', 'mart-basi'])
    expect(slugs(filterPressReleases(releases, '2026-04'))).toEqual(['nisan-basi'])
    expect(slugs(filterPressReleases(releases, undefined, '2026-02'))).toEqual(['subat-sonu'])
    expect(slugs(filterPressReleases(releases))).toEqual(slugs(releases))
  })

  it('pressYears yılları yeniden eskiye, tekil verir', () => {
    const releases = [release('a', '2025-12-31'), release('b', '2026-01-01'), release('c', '2025-02-10')]
    expect(pressYears(releases)).toEqual([2026, 2025])
  })

  it('parsePressReleases kayıtları yeniden eskiye dizer; bozuk veriyi açıklayıcı hatayla reddeder', () => {
    const older = release('eski', '2025-05-05')
    const newer = { ...release('yeni', '2026-05-05'), link: { label: 'Servis hizmetleri', to: '/services' } }
    expect(parsePressReleases([older, newer])).toEqual([newer, older])
    expect(() => parsePressReleases([])).toThrow(/press\.json/)
    expect(() => parsePressReleases([older, { ...newer, slug: 'eski' }])).toThrow(/yinelenen slug "eski"/)
    expect(() => parsePressReleases([{ ...older, slug: 'Büyük Harf' }])).toThrow(/slug/)
    expect(() => parsePressReleases([{ ...older, date: '2026-02-30' }])).toThrow(/takvim/)
    expect(() => parsePressReleases([{ ...older, date: '05.05.2025' }])).toThrow(/YYYY-MM-DD/)
    expect(() => parsePressReleases([{ ...older, title: ' ' }])).toThrow(/title/)
    expect(() => parsePressReleases([{ ...older, paragraphs: [] }])).toThrow(/paragraphs/)
    for (const to of ['https://ornek.test', '//ornek.test', 'services']) {
      expect(() => parsePressReleases([{ ...older, link: { label: 'Bağlantı', to } }]), to).toThrow(/link\.to.*site içi yol/)
    }
  })
})

describe('press.json veri kuralları', () => {
  it('9–10 bülten; slug benzersiz ve biçimi geçerli, başlıklar da benzersizdir', () => {
    expect(pressReleases.length).toBeGreaterThanOrEqual(9)
    expect(pressReleases.length).toBeLessThanOrEqual(10)
    expect(new Set(slugs(pressReleases)).size).toBe(pressReleases.length)
    expect(new Set(pressReleases.map((item) => item.title)).size).toBe(pressReleases.length)
    for (const item of pressReleases) expect(item.slug).toMatch(SLUG_PATTERN)
  })

  it('tarihler 2025–2026 içindedir ve gelecekte değildir; her bülten ayrı bir aydadır', () => {
    const today = new Date().toISOString().slice(0, 10)
    for (const item of pressReleases) {
      expect(item.date, item.slug).toMatch(/^202[56]-\d{2}-\d{2}$/)
      expect(item.date <= today, `${item.slug}: ${item.date}`).toBe(true)
    }
    expect(months).toHaveLength(pressReleases.length)
  })

  it('metinler haber değil bilgi notudur: marka adı, alıntı, yüzde, ödül ya da yatırım geçmez', () => {
    for (const item of pressReleases) {
      const text = [item.title, ...item.paragraphs].join(' ')
      expect(item.paragraphs.length, item.slug).toBeGreaterThanOrEqual(2)
      expect(text, item.slug).not.toMatch(/profilo|bsh|ödül|yatırım|açıklad|genel müdür|yüzde|%/i)
      expect(text, item.slug).not.toMatch(/[—"“”«»]/)
    }
  })

  it('bağlantılar "/" ile başlar ve sitede var olan bir sayfaya, kategoriye ya da rehber bölümüne gider', () => {
    const links = pressReleases.flatMap((item) => (item.link ? [item.link] : []))
    expect(links.length).toBeGreaterThan(0)
    for (const link of links) {
      expect(link.to.startsWith('/'), link.to).toBe(true)
      expect(link.label.trim(), link.to).not.toBe('')
      const [path = '', hash] = link.to.split('#')
      const [, section = '', slug] = path.split('/')
      if (section === 'buying-guides' && slug) {
        const guide = guideCatalog.guideBySlug.get(slug)
        expect(guide, link.to).toBeDefined()
        if (hash !== undefined) expect(guide?.sections.map((item) => item.id), link.to).toContain(hash)
      } else if (section === 'category' && slug) {
        expect(catalog.categoryBySlug.has(slug), link.to).toBe(true)
      } else {
        const exists = [`${section}.vue`, `${section}/index.vue`].some((file) => existsSync(new URL(file, PAGES_DIR)))
        expect(slug === undefined && exists, link.to).toBe(true)
      }
    }
  })
})
