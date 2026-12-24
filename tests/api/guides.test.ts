/**
 * Satın alma rehberleri: GET /api/guides (+ ?category), GET /api/guides/:slug, 404/405/400 ve veri bütünlüğü
 * (Profilo listesindeki 13 satırın sırası, benzersiz slug/sıra/bölüm kimliği, katalogdaki ya da null kategori,
 * public/ altında gerçekten bulunan ve boyutu doğru görseller, geçerli bağlantılar).
 */
import { existsSync, readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import request from 'supertest'
import type { BuyingGuide, BuyingGuideSummary, GuideImage, ProductSummary } from '../../types'
import { catalog } from '../../server-api/lib/data'
import {
  GUIDE_INTRO_MAX,
  GUIDE_INTRO_TITLE_MAX,
  GUIDE_RESERVED_IDS,
  GUIDE_TOC_TITLE_MAX,
  GUIDE_SLUG_PATTERN,
  guideCatalog,
  parseGuides,
  toGuideSummary,
} from '../../server-api/lib/guides'
import { GUIDE_CHECKLIST_ID, GUIDE_OTHERS_ID, GUIDE_PRODUCTS_ID, countGuideWords, estimateGuideReadingMinutes } from '../../utils/guide'
import { app, errorOf, get, getData, getError, getPage } from './helpers'

/**
 * Profilo "Satın Alma Rehberleri" sırası. nuxt.config.ts prerender listesi ve sitemap bu slug'lara dayanır;
 * ilk dört rehberin slug'ı (eski adresler) korunur.
 */
const EXPECTED_SLUGS = [
  'buzdolabi-secimi',
  'derin-dondurucu-secimi',
  'camasir-makinesi-secimi',
  'kurutma-makinesi-secimi',
  'bulasik-makinesi-secimi',
  'ankastre-firin-ocak-secimi',
  'ocak-secimi',
  'davlumbaz-secimi',
  'su-sebili-secimi',
  'klima-secimi',
  'televizyon-secimi',
  'ankastre-ve-solo-farki',
  'sikca-sorulan-sorular',
]
/** Klonda kategorisi olmayan konular: categorySlug null (ilgili ürün listesi yok) */
const UNCATEGORIZED_SLUGS = ['davlumbaz-secimi', 'su-sebili-secimi', 'televizyon-secimi', 'sikca-sorulan-sorular']
/** Profilo'da yeni (spotlight) şablonu kullanan rehberler: detay kahraman görseliyle açılır */
const SPOTLIGHT_SLUGS = [
  'buzdolabi-secimi',
  'derin-dondurucu-secimi',
  'kurutma-makinesi-secimi',
  'ankastre-ve-solo-farki',
  'sikca-sorulan-sorular',
]
const PUBLIC_DIR = new URL('../../public/', import.meta.url)
const PAGES_DIR = new URL('../../pages/', import.meta.url)
const SUMMARY_KEYS = [
  'cardCta',
  'cardTitle',
  'categorySlug',
  'image',
  'imageAlt',
  'imageHeight',
  'imageWidth',
  'intro',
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

/** Görsel public/ altında var, boyutu dosyanın gerçek boyutuyla aynı ve açıklaması dolu */
function expectRealImage(image: GuideImage, where: string): void {
  expect(image.src.startsWith('/images/'), where).toBe(true)
  const file = new URL(image.src.slice(1), PUBLIC_DIR)
  expect(existsSync(file), `${where}: ${image.src}`).toBe(true)
  expect(webpSize(file), `${where}: ${image.src}`).toEqual({ width: image.width, height: image.height })
  expect(image.alt.trim().length, `${where}: ${image.src}`).toBeGreaterThan(10)
}

describe('GET /api/guides', () => {
  it('13 rehberin özetini Profilo sırasıyla döndürür; bölümler, kontrol listesi, şablon, banner ve görsel tarafı listede yok', async () => {
    const res = await get('/api/guides').expect(200).expect('Content-Type', /application\/json/)
    expect(res.headers['cache-control']).toBe('public, max-age=60')
    const guides: BuyingGuideSummary[] = res.body.data
    expect(guides.map((guide) => guide.slug)).toEqual(EXPECTED_SLUGS)
    expect(guides.map((guide) => guide.order)).toEqual(EXPECTED_SLUGS.map((_, index) => index + 1))
    for (const guide of guides) {
      expect(Object.keys(guide).sort()).toEqual(SUMMARY_KEYS)
      expect(guide.title.trim()).not.toBe('')
      expect(guide.readingMinutes).toBeGreaterThan(0)
    }
    expect(guides.map((guide) => guide.cardTitle)).toEqual([
      'Buzdolapları',
      'Derin Dondurucular',
      'Çamaşır Makineleri',
      'Kurutma Makineleri',
      'Bulaşık Makineleri',
      'Fırınlar',
      'Ocaklar',
      'Davlumbazlar',
      'Su Sebilleri',
      'Klimalar',
      'Televizyonlar',
      'Ankastre ve Solo ürünler arasındaki fark',
      'Sıkça Sorulan Sorular',
    ])
  })

  it('category alt kategori için yalnız o kategorinin rehberini döndürür', async () => {
    const washers = await getData<BuyingGuideSummary[]>('/api/guides', { category: 'camasir-makinesi' })
    expect(washers.map((guide) => guide.slug)).toEqual(['camasir-makinesi-secimi'])
    const fridges = await getData<BuyingGuideSummary[]>('/api/guides', { category: 'buzdolabi' })
    expect(fridges.map((guide) => guide.slug)).toEqual(['buzdolabi-secimi'])
    const hobs = await getData<BuyingGuideSummary[]>('/api/guides', { category: 'ankastre-ocak' })
    expect(hobs.map((guide) => guide.slug)).toEqual(['ocak-secimi'])
  })

  it('üst kategori verilirse alt kategorilerin rehberleri de (sırayla) döner', async () => {
    const whiteGoods = await getData<BuyingGuideSummary[]>('/api/guides', { category: 'beyaz-esya' })
    expect(whiteGoods.map((guide) => guide.slug)).toEqual([
      'buzdolabi-secimi',
      'derin-dondurucu-secimi',
      'camasir-makinesi-secimi',
      'kurutma-makinesi-secimi',
      'bulasik-makinesi-secimi',
    ])
    const builtIn = await getData<BuyingGuideSummary[]>('/api/guides', { category: 'ankastre' })
    expect(builtIn.map((guide) => guide.slug)).toEqual(['ankastre-firin-ocak-secimi', 'ocak-secimi', 'ankastre-ve-solo-farki'])
    const climate = await getData<BuyingGuideSummary[]>('/api/guides', { category: 'klima' })
    expect(climate.map((guide) => guide.slug)).toEqual(['klima-secimi'])
  })

  it('kategorisi null olan rehberler hiçbir kategori filtresinde dönmez, yalnız filtresiz listededir', async () => {
    const roots = catalog.categories.filter((category) => category.parentSlug === null)
    const filtered = new Set<string>()
    for (const root of roots) {
      for (const guide of await getData<BuyingGuideSummary[]>('/api/guides', { category: root.slug })) filtered.add(guide.slug)
    }
    expect([...filtered].sort()).toEqual(EXPECTED_SLUGS.filter((slug) => !UNCATEGORIZED_SLUGS.includes(slug)).sort())
    const all = await getData<BuyingGuideSummary[]>('/api/guides')
    for (const slug of UNCATEGORIZED_SLUGS) expect(all.find((guide) => guide.slug === slug)?.categorySlug).toBeNull()
  })

  it('rehberi olmayan geçerli kategori boş liste; boş parametre filtre uygulamaz', async () => {
    expect(await getData<BuyingGuideSummary[]>('/api/guides', { category: 'temizlik-bakim' })).toEqual([])
    expect(await getData<BuyingGuideSummary[]>('/api/guides', { category: '' })).toHaveLength(EXPECTED_SLUGS.length)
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
      expect(guide.sections.length).toBeGreaterThanOrEqual(4)
      expect(guide.sections.length).toBeLessThanOrEqual(7)
      expect(guide.checklist.length).toBeGreaterThanOrEqual(5)
    }
  })

  it('çamaşır makinesi rehberi: ölçü bölümüyle başlar, enerji etiketi bölümü, tablolar, ipuçları, banner ve ölçü görselleri', async () => {
    const guide = await getData<BuyingGuide>('/api/guides/camasir-makinesi-secimi')
    expect(guide.categorySlug).toBe('camasir-makinesi')
    expect(guide.sections[0]?.id).toBe('olculer-ve-kurulum')
    expect(guide.sections.map((section) => section.id)).toContain('enerji-etiketi')
    const tables = guide.sections.flatMap((section) => (section.table ? [section.table] : []))
    expect(tables.length).toBeGreaterThanOrEqual(2)
    for (const table of tables) {
      expect(table.caption.trim()).not.toBe('')
      for (const row of table.rows) expect(row).toHaveLength(table.columns.length)
    }
    expect(guide.sections.some((section) => (section.tips ?? []).length > 0)).toBe(true)
    expect(guide.banner).toEqual(expect.objectContaining({ src: '/images/guides/camasir-makinesi-banner.webp', width: 1200, height: 465 }))
    expect(guide.sections[0]?.images?.map((image) => image.src)).toEqual([
      '/images/guides/camasir-makinesi-olcu-1.webp',
      '/images/guides/camasir-makinesi-olcu-2.webp',
    ])
    // Profilo'daki gibi ilk görselli satır görselle (solda) başlar
    expect(guide.firstMediaSide).toBe('start')
  })

  it('kategorisi olmayan rehber categorySlug: null ile döner (alan atlanmaz)', async () => {
    const res = await get('/api/guides/televizyon-secimi').expect(200)
    expect(res.body.data).toHaveProperty('categorySlug', null)
    expect(res.body.data).not.toHaveProperty('template')
    expect(res.body.data).not.toHaveProperty('firstMediaSide')
    expect(res.body.data).not.toHaveProperty('tocTitle')
  })

  it('spotlight şablonu Profilo\'daki 5 rehberde; kendi bannerı olmayan tek rehber klima', async () => {
    const guide = await getData<BuyingGuide>('/api/guides/buzdolabi-secimi')
    expect(guide.template).toBe('spotlight')
    expect(guide.banner).toEqual(expect.objectContaining({ src: '/images/guides/buzdolabi-banner.webp', width: 2800, height: 1085 }))
    const spotlight = guideCatalog.guides.filter((item) => item.template === 'spotlight')
    expect(spotlight.map((item) => item.slug)).toEqual(SPOTLIGHT_SLUGS)
    // Profilo'nun yeni şablonunda kaydırıcı yok: her bölüm en çok tek görsellidir
    for (const section of spotlight.flatMap((item) => item.sections)) {
      expect(section.images?.length ?? 0, section.id).toBeLessThanOrEqual(1)
    }
    expect(guideCatalog.guides.filter((item) => !item.banner).map((item) => item.slug)).toEqual(['klima-secimi'])
    // Her bannerın dosya içeriği farklıdır (yanlış dosya ya da başka rehberin bannerı kopyalanırsa yakalanır; boyutlar
    // çoğunda aynıdır)
    const contents = guideCatalog.guides.flatMap((item) =>
      item.banner ? [readFileSync(new URL(item.banner.src.slice(1), PUBLIC_DIR)).toString('base64')] : [],
    )
    expect(contents).toHaveLength(12)
    expect(new Set(contents).size).toBe(contents.length)
  })

  it('giriş başlığı SSS rehberinde kendine özgü, ankastre / solo farkında yok (null); liste yanıtına girmez', async () => {
    const custom = guideCatalog.guides.filter((guide) => guide.introTitle !== undefined).map((guide) => guide.slug)
    expect(custom).toEqual(['ankastre-ve-solo-farki', 'sikca-sorulan-sorular'])
    expect(await getData<BuyingGuide>('/api/guides/ankastre-ve-solo-farki')).toHaveProperty('introTitle', null)
    expect((await getData<BuyingGuide>('/api/guides/sikca-sorulan-sorular')).introTitle?.trim()).toBeTruthy()
    for (const summary of await getData<BuyingGuideSummary[]>('/api/guides')) expect(summary).not.toHaveProperty('introTitle')
  })

  it('içindekiler başlığı yalnız Profilo\'da liste başlığı olan rehberlerde (bulaşık makinesi, ocak) ve yalnız detayda', async () => {
    const withTitle = guideCatalog.guides.filter((guide) => guide.tocTitle !== undefined).map((guide) => guide.slug)
    expect(withTitle).toEqual(['bulasik-makinesi-secimi', 'ocak-secimi'])
    const guide = await getData<BuyingGuide>('/api/guides/bulasik-makinesi-secimi')
    expect(guide.tocTitle?.trim()).not.toBe('')
    const list = await getData<BuyingGuideSummary[]>('/api/guides')
    for (const summary of list) expect(summary).not.toHaveProperty('tocTitle')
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

  it('slug ve sıra benzersiz, slug biçimi geçerli; kategori katalogda bulunur ya da yalnız klonda karşılığı olmayan konularda null', () => {
    expect(new Set(guides.map((guide) => guide.slug)).size).toBe(guides.length)
    expect(new Set(guides.map((guide) => guide.order)).size).toBe(guides.length)
    for (const guide of guides) {
      expect(guide.slug).toMatch(GUIDE_SLUG_PATTERN)
      if (UNCATEGORIZED_SLUGS.includes(guide.slug)) expect(guide.categorySlug, guide.slug).toBeNull()
      else expect(catalog.categoryBySlug.has(guide.categorySlug ?? ''), guide.slug).toBe(true)
      expect(guide.updatedAt).toMatch(/^2026-\d{2}-\d{2}$/)
    }
  })

  it('satır görseli, banner ve bölüm görselleri public/ altında var; boyutları dosyanın gerçek boyutuyla aynı', () => {
    let sectionImages = 0
    for (const guide of guides) {
      expectRealImage(
        { src: guide.image, alt: guide.imageAlt, width: guide.imageWidth, height: guide.imageHeight },
        `${guide.slug}.image`,
      )
      if (guide.banner) expectRealImage(guide.banner, `${guide.slug}.banner`)
      for (const section of guide.sections) {
        for (const image of section.images ?? []) {
          expectRealImage(image, `${guide.slug}/${section.id}`)
          sectionImages += 1
        }
      }
    }
    expect(sectionImages).toBeGreaterThanOrEqual(20)
  })

  it('liste satırı metinleri dolu; giriş metni sınır içinde', () => {
    for (const guide of guides) {
      expect(guide.cardTitle?.trim(), guide.slug).toBeTruthy()
      expect(guide.cardCta?.trim(), guide.slug).toBeTruthy()
      expect(guide.intro?.length ?? 0, guide.slug).toBeGreaterThanOrEqual(90)
      expect(guide.intro?.length ?? 0, guide.slug).toBeLessThanOrEqual(GUIDE_INTRO_MAX)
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

  it('SEO başlığı (+ " | Profilo") ≤ 65, özet ≤ 160 karakter; içerik 500–1000 kelime ve okuma süresiyle tutarlı', () => {
    for (const guide of guides) {
      expect(`${guide.seoTitle} | Profilo`.length).toBeLessThanOrEqual(65)
      expect(guide.summary.length).toBeLessThanOrEqual(160)
      const count = countGuideWords(guide)
      expect(count, guide.slug).toBeGreaterThanOrEqual(500)
      expect(count, guide.slug).toBeLessThanOrEqual(1000)
      // Türkçe metin için dakikada ~180 kelime; veri elle düzenlenirse okuma süresi de güncellenmelidir (±1 dk tolerans)
      expect(Math.abs(guide.readingMinutes - estimateGuideReadingMinutes(count))).toBeLessThanOrEqual(1)
    }
  })

  it('bölüm bağlantıları var olan kategori/seri sayfalarına, başka bir rehbere ya da sitenin bir sayfasına gider', async () => {
    const slugs = new Set(guides.map((guide) => guide.slug))
    const links = guides.flatMap((guide) =>
      guide.sections.flatMap((section) => (section.links ?? []).map((link) => ({ ...link, from: guide.slug }))),
    )
    expect(links.length).toBeGreaterThanOrEqual(8)
    for (const link of links) {
      expect(link.label.trim()).not.toBe('')
      const [path = '', search = ''] = link.to.split('?')
      const guideMatch = /^\/buying-guides\/([a-z0-9-]+)$/.exec(path)
      if (guideMatch) {
        expect(slugs.has(guideMatch[1] ?? ''), link.to).toBe(true)
        expect(guideMatch[1], `${link.from} kendine bağlanmaz`).not.toBe(link.from)
        continue
      }
      const pageMatch = /^\/([a-z0-9-]+)$/.exec(path)
      if (pageMatch) {
        const name = pageMatch[1] ?? ''
        const exists = existsSync(new URL(`${name}.vue`, PAGES_DIR)) || existsSync(new URL(`${name}/index.vue`, PAGES_DIR))
        expect(exists, link.to).toBe(true)
        continue
      }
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

  it('categorySlug null kabul edilir; boş ya da eksik kategori reddedilir', () => {
    const [parsed] = parseGuides([{ ...base(), categorySlug: null }], categories)
    expect(parsed?.categorySlug).toBeNull()
    expect(() => parseGuides([{ ...base(), categorySlug: '' }], categories)).toThrow(/categorySlug/)
    const missing = base()
    delete missing.categorySlug
    expect(() => parseGuides([missing], categories)).toThrow(/categorySlug/)
  })

  it('bölüm görselleri: boş dizi, site dışı yol, boyutsuz görsel ve metin olmayan alt reddedilir; süs görselinde boş alt geçerlidir', () => {
    const image = { src: '/images/guides/buzdolabi.webp', alt: 'Buzdolabı', width: 600, height: 338 }
    const withImages = (images: unknown): Record<string, unknown> => {
      const guide = base()
      sectionsOf(guide)[0]!.images = images
      return guide
    }
    expect(() => parseGuides([withImages([])], categories)).toThrow(/görsel dizisi/)
    expect(() => parseGuides([withImages([{ ...image, src: 'https://ornek.test/a.webp' }])], categories)).toThrow(
      /images\[0\]\.src.*\/images\//,
    )
    expect(() => parseGuides([withImages([{ ...image, width: 0 }])], categories)).toThrow(/images\[0\]\.width/)
    expect(() => parseGuides([withImages([image, { ...image, height: 12.5 }])], categories)).toThrow(/images\[1\]\.height/)
    expect(() => parseGuides([withImages([{ ...image, alt: 7 }])], categories)).toThrow(/images\[0\]\.alt/)
    const [decorative] = parseGuides([withImages([{ ...image, alt: '' }])], categories)
    expect(decorative?.sections[0]?.images).toEqual([{ ...image, alt: '' }])
  })

  it('şablon yalnız classic ya da spotlight olabilir; spotlight bannersız reddedilir ve özet yanıtına sızmaz', () => {
    const [spotlight] = parseGuides([{ ...base(), template: 'spotlight' }], categories)
    expect(spotlight?.template).toBe('spotlight')
    expect(toGuideSummary(spotlight!)).not.toHaveProperty('template')
    const [classic] = parseGuides([{ ...base(), template: 'classic', banner: undefined }], categories)
    expect(classic?.template).toBe('classic')
    expect(classic).not.toHaveProperty('banner')
    expect(() => parseGuides([{ ...base(), template: 'yeni' }], categories)).toThrow(/template.*'classic' ya da 'spotlight'/)
    expect(() => parseGuides([{ ...base(), template: null }], categories)).toThrow(/template/)
    expect(() => parseGuides([{ ...base(), template: 'spotlight', banner: undefined }], categories)).toThrow(/banner.*spotlight/)
  })

  it('banner, görsel tarafı ve satır metinleri doğrulanır; isteğe bağlı alanlar yoksa yanıtta anahtar oluşmaz', () => {
    const banner = { src: '/images/guides/camasir-makinesi-banner.webp', alt: 'Banner', width: 1200, height: 465 }
    const [withBanner] = parseGuides([{ ...base(), banner }], categories)
    expect(withBanner?.banner).toEqual(banner)
    expect(() => parseGuides([{ ...base(), banner: { ...banner, height: undefined } }], categories)).toThrow(/banner\.height/)
    expect(() => parseGuides([{ ...base(), banner: '/images/a.webp' }], categories)).toThrow(/banner/)
    const [startFirst] = parseGuides([{ ...base(), firstMediaSide: 'start' }], categories)
    expect(startFirst?.firstMediaSide).toBe('start')
    expect(() => parseGuides([{ ...base(), firstMediaSide: 'left' }], categories)).toThrow(/firstMediaSide.*'start' ya da 'end'/)
    expect(() => parseGuides([{ ...base(), firstMediaSide: null }], categories)).toThrow(/firstMediaSide/)
    expect(() => parseGuides([{ ...base(), cardTitle: '  ' }], categories)).toThrow(/cardTitle/)
    expect(() => parseGuides([{ ...base(), cardCta: 'a'.repeat(61) }], categories)).toThrow(/cardCta/)
    expect(() => parseGuides([{ ...base(), intro: 'a'.repeat(GUIDE_INTRO_MAX + 1) }], categories)).toThrow(/intro/)
    const [withToc] = parseGuides([{ ...base(), tocTitle: 'Öne çıkan konular' }], categories)
    expect(withToc?.tocTitle).toBe('Öne çıkan konular')
    expect(toGuideSummary(withToc!)).not.toHaveProperty('tocTitle')
    expect(() => parseGuides([{ ...base(), tocTitle: ' ' }], categories)).toThrow(/tocTitle/)
    expect(() => parseGuides([{ ...base(), tocTitle: 'a'.repeat(GUIDE_TOC_TITLE_MAX + 1) }], categories)).toThrow(/tocTitle/)
    const [untitled] = parseGuides([{ ...base(), introTitle: null }], categories)
    expect(untitled?.introTitle).toBeNull()
    expect(() => parseGuides([{ ...base(), introTitle: ' ' }], categories)).toThrow(/introTitle/)
    expect(() => parseGuides([{ ...base(), introTitle: 'a'.repeat(GUIDE_INTRO_TITLE_MAX + 1) }], categories)).toThrow(/introTitle/)

    const plain = base()
    delete plain.cardTitle
    delete plain.intro
    delete plain.cardCta
    delete plain.template
    delete plain.banner
    const [parsed] = parseGuides([plain], categories)
    expect(parsed).toBeDefined()
    for (const key of ['cardTitle', 'intro', 'introTitle', 'cardCta', 'template', 'banner', 'tocTitle', 'firstMediaSide']) {
      expect(parsed).not.toHaveProperty(key)
    }
    expect(Object.keys(toGuideSummary(parsed!)).sort()).toEqual(
      SUMMARY_KEYS.filter((key) => !['cardTitle', 'intro', 'cardCta'].includes(key)),
    )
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
