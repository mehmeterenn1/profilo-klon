/**
 * Satın alma rehberleri: GET /api/guides (+ ?category), GET /api/guides/:slug, 404/405/400 ve veri bütünlüğü
 * (benzersiz slug/sıra/bölüm kimliği, katalogdaki kategori, public/ altında gerçekten bulunan görsel, geçerli bağlantılar).
 */
import { existsSync, readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import request from 'supertest'
import type { BuyingGuide, BuyingGuideSummary, ProductSummary } from '../../types'
import { catalog } from '../../server-api/lib/data'
import { GUIDE_RESERVED_IDS, GUIDE_SLUG_PATTERN, guideCatalog, parseGuides, toGuideSummary } from '../../server-api/lib/guides'
import { GUIDE_CHECKLIST_ID, GUIDE_OTHERS_ID, GUIDE_PRODUCTS_ID, countGuideWords, estimateGuideReadingMinutes } from '../../utils/guide'
import { app, errorOf, get, getData, getError, getPage } from './helpers'

/** nuxt.config.ts prerender listesi ve sitemap bu slug'lara dayanır — sabittir */
const EXPECTED_SLUGS = ['camasir-makinesi-secimi', 'buzdolabi-secimi', 'bulasik-makinesi-secimi', 'ankastre-firin-ocak-secimi']
const PUBLIC_DIR = new URL('../../public/', import.meta.url)
const SUMMARY_KEYS = [
  'categorySlug',
  'image',
  'imageAlt',
  'imageHeight',
  'imageWidth',
  'order',
  'readingMinutes',
  'seoTitle',
  'slug',
  'summary',
  'title',
  'updatedAt',
].sort()

/** WebP dosyasının piksel boyutu (VP8 / VP8L / VP8X başlıkları) */
function webpSize(file: URL): { width: number; height: number } {
  const buf = readFileSync(file)
  expect(buf.toString('ascii', 0, 4)).toBe('RIFF')
  expect(buf.toString('ascii', 8, 12)).toBe('WEBP')
  const chunk = buf.toString('ascii', 12, 16)
  if (chunk === 'VP8X') return { width: 1 + buf.readUIntLE(24, 3), height: 1 + buf.readUIntLE(27, 3) }
  if (chunk === 'VP8L') {
    const bits = buf.readUInt32LE(21)
    return { width: 1 + (bits & 0x3fff), height: 1 + ((bits >> 14) & 0x3fff) }
  }
  expect(chunk).toBe('VP8 ')
  return { width: buf.readUInt16LE(26) & 0x3fff, height: buf.readUInt16LE(28) & 0x3fff }
}

describe('GET /api/guides', () => {
  it('4 rehberin özetini order sırasıyla döndürür; bölümler ve kontrol listesi listede yer almaz', async () => {
    const res = await get('/api/guides').expect(200).expect('Content-Type', /application\/json/)
    expect(res.headers['cache-control']).toBe('public, max-age=60')
    const guides: BuyingGuideSummary[] = res.body.data
    expect(guides.map((guide) => guide.slug)).toEqual(EXPECTED_SLUGS)
    expect(guides.map((guide) => guide.order)).toEqual([1, 2, 3, 4])
    for (const guide of guides) {
      expect(Object.keys(guide).sort()).toEqual(SUMMARY_KEYS)
      expect(guide.title.trim()).not.toBe('')
      expect(guide.readingMinutes).toBeGreaterThan(0)
    }
  })

  it('category alt kategori için yalnız o kategorinin rehberini döndürür', async () => {
    const washers = await getData<BuyingGuideSummary[]>('/api/guides', { category: 'camasir-makinesi' })
    expect(washers.map((guide) => guide.slug)).toEqual(['camasir-makinesi-secimi'])
    const fridges = await getData<BuyingGuideSummary[]>('/api/guides', { category: 'buzdolabi' })
    expect(fridges.map((guide) => guide.slug)).toEqual(['buzdolabi-secimi'])
  })

  it('üst kategori verilirse alt kategorilerin rehberleri de (sırayla) döner', async () => {
    const whiteGoods = await getData<BuyingGuideSummary[]>('/api/guides', { category: 'beyaz-esya' })
    expect(whiteGoods.map((guide) => guide.slug)).toEqual(['camasir-makinesi-secimi', 'buzdolabi-secimi', 'bulasik-makinesi-secimi'])
    const builtIn = await getData<BuyingGuideSummary[]>('/api/guides', { category: 'ankastre' })
    expect(builtIn.map((guide) => guide.slug)).toEqual(['ankastre-firin-ocak-secimi'])
  })

  it('rehberi olmayan geçerli kategori boş liste; boş parametre filtre uygulamaz', async () => {
    expect(await getData<BuyingGuideSummary[]>('/api/guides', { category: 'klima' })).toEqual([])
    expect(await getData<BuyingGuideSummary[]>('/api/guides', { category: '' })).toHaveLength(4)
  })

  it('katalogda olmayan ya da yinelenen category → 400 BAD_REQUEST', async () => {
    const unknown = await getError('/api/guides', 400, { category: 'olmayan-kategori' })
    expect(unknown.code).toBe('BAD_REQUEST')
    expect(unknown.message).toContain('"category"')
    expect(unknown.message).toContain('olmayan-kategori')
    const repeated = await request(app).get('/api/guides?category=beyaz-esya&category=ankastre').expect(400)
    expect(errorOf(repeated).code).toBe('BAD_REQUEST')
    expect(repeated.headers['cache-control']).toBe('no-store')
  })
})

describe('GET /api/guides/:slug', () => {
  it('rehberin tamamını döndürür; özet alanları liste yanıtıyla aynıdır', async () => {
    const list = await getData<BuyingGuideSummary[]>('/api/guides')
    for (const summary of list) {
      const guide = await getData<BuyingGuide>(`/api/guides/${summary.slug}`)
      expect(toGuideSummary(guide)).toEqual(summary)
      expect(guide.sections.length).toBeGreaterThanOrEqual(5)
      expect(guide.sections.length).toBeLessThanOrEqual(7)
      expect(guide.checklist.length).toBeGreaterThanOrEqual(5)
    }
  })

  it('bölümler paragraf, ipucu ve tablo içerir; tablo satırları sütun sayısı kadar hücrelidir', async () => {
    const guide = await getData<BuyingGuide>('/api/guides/camasir-makinesi-secimi')
    expect(guide.categorySlug).toBe('camasir-makinesi')
    expect(guide.sections[0]?.id).toBe('kapasite')
    const tables = guide.sections.flatMap((section) => (section.table ? [section.table] : []))
    expect(tables.length).toBeGreaterThanOrEqual(2)
    for (const table of tables) {
      expect(table.caption.trim()).not.toBe('')
      for (const row of table.rows) expect(row).toHaveLength(table.columns.length)
    }
    expect(guide.sections.some((section) => (section.tips ?? []).length > 0)).toBe(true)
  })

  it('bilinmeyen slug → 404 NOT_FOUND "Rehber bulunamadı"', async () => {
    const error = await getError('/api/guides/yok', 404)
    expect(error).toMatchObject({ status: 404, code: 'NOT_FOUND', message: 'Rehber bulunamadı' })
    await getError('/api/guides/CAMASIR-MAKINESI-SECIMI', 404)
  })
})

describe('desteklenmeyen yöntemler', () => {
  it('liste ve detay yalnız GET kabul eder → 405 + Allow: GET', async () => {
    const postList = await request(app).post('/api/guides').send({}).expect(405)
    expect(postList.headers.allow).toBe('GET')
    expect(errorOf(postList)).toMatchObject({ status: 405, code: 'METHOD_NOT_ALLOWED' })
    const del = await request(app).delete('/api/guides/camasir-makinesi-secimi').expect(405)
    expect(errorOf(del).code).toBe('METHOD_NOT_ALLOWED')
    await request(app).put('/api/guides/buzdolabi-secimi').send({}).expect(405)
  })
})

describe('guides.json veri bütünlüğü', () => {
  const guides = guideCatalog.guides

  it('slug ve sıra benzersiz, slug biçimi geçerli; kategori katalogda bulunur', () => {
    expect(new Set(guides.map((guide) => guide.slug)).size).toBe(guides.length)
    expect(new Set(guides.map((guide) => guide.order)).size).toBe(guides.length)
    for (const guide of guides) {
      expect(guide.slug).toMatch(GUIDE_SLUG_PATTERN)
      expect(catalog.categoryBySlug.has(guide.categorySlug)).toBe(true)
      expect(guide.updatedAt).toMatch(/^2026-\d{2}-\d{2}$/)
    }
  })

  it('görsel public/ altında var ve imageWidth/imageHeight dosyanın gerçek boyutuyla aynı', () => {
    for (const guide of guides) {
      expect(guide.image.startsWith('/images/')).toBe(true)
      const file = new URL(guide.image.slice(1), PUBLIC_DIR)
      expect(existsSync(file)).toBe(true)
      expect(webpSize(file)).toEqual({ width: guide.imageWidth, height: guide.imageHeight })
      expect(guide.imageAlt.trim().length).toBeGreaterThan(10)
    }
  })

  it('bölüm kimlikleri rehber içinde benzersizdir ve sayfanın sabit çapalarıyla çakışmaz', () => {
    expect(GUIDE_RESERVED_IDS).toEqual(expect.arrayContaining([GUIDE_CHECKLIST_ID, GUIDE_PRODUCTS_ID, GUIDE_OTHERS_ID]))
    for (const guide of guides) {
      const ids = guide.sections.map((section) => section.id)
      expect(new Set(ids).size).toBe(ids.length)
      for (const id of ids) {
        expect(id).toMatch(GUIDE_SLUG_PATTERN)
        expect(GUIDE_RESERVED_IDS).not.toContain(id)
      }
    }
  })

  it('SEO başlığı (+ " | Profilo") ≤ 65, özet ≤ 160 karakter; içerik 600–950 kelime ve okuma süresiyle tutarlı', () => {
    for (const guide of guides) {
      expect(`${guide.seoTitle} | Profilo`.length).toBeLessThanOrEqual(65)
      expect(guide.summary.length).toBeLessThanOrEqual(160)
      const count = countGuideWords(guide)
      expect(count).toBeGreaterThanOrEqual(600)
      expect(count).toBeLessThanOrEqual(950)
      // Türkçe metin için dakikada ~180 kelime; veri elle düzenlenirse okuma süresi de güncellenmelidir (±1 dk tolerans)
      expect(Math.abs(guide.readingMinutes - estimateGuideReadingMinutes(count))).toBeLessThanOrEqual(1)
    }
  })

  it('bölüm bağlantıları var olan kategori/seri sayfalarına gider ve filtreli listeler boş değildir', async () => {
    const links = guides.flatMap((guide) => guide.sections.flatMap((section) => section.links ?? []))
    expect(links.length).toBeGreaterThanOrEqual(8)
    for (const link of links) {
      expect(link.label.trim()).not.toBe('')
      const [path = '', search = ''] = link.to.split('?')
      const match = /^\/(category|brand)\/([a-z0-9-]+)$/.exec(path)
      expect(match, link.to).not.toBeNull()
      const [, kind, slug = ''] = match ?? []
      if (kind === 'brand') {
        await get(`/api/brands/${slug}`).expect(200)
        continue
      }
      expect(catalog.categoryBySlug.has(slug), link.to).toBe(true)
      const params = Object.fromEntries(new URLSearchParams(search))
      const page = await getPage<ProductSummary>('/api/products', { category: slug, ...params, limit: 1 })
      expect(page.meta.total, link.to).toBeGreaterThan(0)
    }
  })
})

describe('parseGuides doğrulaması (bozuk veri sunucuyu açıklayıcı hatayla durdurur)', () => {
  const categories = new Set(catalog.categoryBySlug.keys())
  const base = (): Record<string, unknown> => JSON.parse(JSON.stringify(guideCatalog.guides[0]))

  function sectionsOf(guide: Record<string, unknown>): Record<string, unknown>[] {
    const sections: unknown = guide.sections
    if (!Array.isArray(sections)) throw new Error('sections dizi değil')
    return sections.filter((section: unknown): section is Record<string, unknown> => typeof section === 'object' && section !== null)
  }

  it('geçerli veri order sırasına dizilir', () => {
    const first = { ...base(), slug: 'ikinci', order: 2 }
    const second = { ...base(), slug: 'birinci', order: 1 }
    expect(parseGuides([first, second], categories).map((guide) => guide.slug)).toEqual(['birinci', 'ikinci'])
  })

  it('dizi olmayan kök, yinelenen slug ve sıra reddedilir', () => {
    expect(() => parseGuides({}, categories)).toThrow(/dizi/)
    expect(() => parseGuides([base(), base()], categories)).toThrow(/yinelenen slug/)
    expect(() => parseGuides([base(), { ...base(), slug: 'baska-rehber' }], categories)).toThrow(/yinelenen sıra/)
  })

  it('katalogda olmayan kategori, hatalı slug, görsel yolu ve tarih reddedilir', () => {
    expect(() => parseGuides([{ ...base(), categorySlug: 'yok' }], categories)).toThrow(/categories\.json/)
    expect(() => parseGuides([{ ...base(), slug: 'Büyük Harf' }], categories)).toThrow(/slug/)
    expect(() => parseGuides([{ ...base(), image: 'https://ornek.test/a.webp' }], categories)).toThrow(/\/images\//)
    expect(() => parseGuides([{ ...base(), updatedAt: '2026-02-30' }], categories)).toThrow(/takvim/)
    expect(() => parseGuides([{ ...base(), summary: 'a'.repeat(161) }], categories)).toThrow(/160/)
  })

  it('yinelenen ya da ayrılmış bölüm kimliği, eksik hücreli ya da aynı başlıklı sütunlu tablo ve site dışı bağlantı reddedilir', () => {
    const duplicate = base()
    const [first] = sectionsOf(duplicate)
    duplicate.sections = [first, first]
    expect(() => parseGuides([duplicate], categories)).toThrow(/yinelenen bölüm/)

    const reserved = base()
    sectionsOf(reserved)[0]!.id = 'kontrol-listesi'
    expect(() => parseGuides([reserved], categories)).toThrow(/kontrol-listesi/)

    const badTable = base()
    sectionsOf(badTable)[0]!.table = { caption: 'Tablo', columns: ['A', 'B'], rows: [['tek hücre']] }
    expect(() => parseGuides([badTable], categories)).toThrow(/2 hücre/)

    const sameColumns = base()
    sectionsOf(sameColumns)[0]!.table = { caption: 'Tablo', columns: ['A', 'A '], rows: [['1', '2']] }
    expect(() => parseGuides([sameColumns], categories)).toThrow(/farklı sütun başlıkları/)

    const external = base()
    sectionsOf(external)[0]!.links = [{ label: 'Dış site', to: '//ornek.test' }]
    expect(() => parseGuides([external], categories)).toThrow(/site içi yol/)

    const emptyChecklist = { ...base(), checklist: [] }
    expect(() => parseGuides([emptyChecklist], categories)).toThrow(/checklist/)
  })
})
