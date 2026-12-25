/**
 * İçerik ("spotlight") sayfaları: GET /api/spotlights (+ ?area), GET /api/spotlights/:slug, 400/404/405 ve veri bütünlüğü
 * (menüdeki sayfalar, benzersiz başlıklar, gerçek görseller, var olan adresler, arama sonucu uzunlukları).
 */
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import request from 'supertest'
import { catalog } from '../../server-api/lib/data'
import { SPOTLIGHT_AREAS, parseSpotlights, spotlightCatalog } from '../../server-api/lib/spotlights'
import type { GuideImage, NavItem, SpotlightPage, SpotlightSummary } from '../../types'
import { SPOTLIGHT_AREA_LINKS, spotlightPath } from '../../utils/spotlight'
import { app, errorOf, getData, getError } from './helpers'
import { expectRealImage, isSitePath } from './site-paths'

const { pages } = spotlightCatalog

/** Bir sayfadaki bütün bağlantılar (kart, satır, düğme, metin) */
function linksOf(page: SpotlightPage): string[] {
  return page.blocks.flatMap((block) => {
    if (block.type === 'cards') return block.cards.map((card) => card.to)
    if (block.type === 'text') return (block.links ?? []).map((link) => link.to)
    if (block.type === 'rows') return block.rows.flatMap((row) => [...(row.links ?? []), ...(row.cta ? [row.cta] : [])].map((link) => link.to))
    return []
  })
}

/** Bir sayfadaki bütün görseller */
function imagesOf(page: SpotlightPage): GuideImage[] {
  const inBlocks = page.blocks.flatMap((block) => {
    if (block.type === 'cards') return block.cards.map((card) => card.image)
    if (block.type === 'rows') return block.rows.flatMap((row) => (row.image ? [row.image] : []))
    return []
  })
  return page.hero ? [page.hero, ...inBlocks] : inBlocks
}

describe('GET /api/spotlights', () => {
  it('bütün sayfaların özetini sırayla döndürür; bloklar listede yok', async () => {
    const list = await getData<SpotlightSummary[]>('/api/spotlights')
    expect(list).toHaveLength(pages.length)
    expect(list.map((page) => page.order)).toEqual([...list.map((page) => page.order)].sort((a, b) => a - b))
    for (const page of list) expect(Object.keys(page).sort()).toEqual(['area', 'order', 'slug', 'summary', 'title'])
  })

  it.each(SPOTLIGHT_AREAS)('area=%s yalnız o bölümü verir', async (area) => {
    const list = await getData<SpotlightSummary[]>('/api/spotlights', { area })
    expect(list.length).toBeGreaterThan(0)
    expect(list.every((page) => page.area === area)).toBe(true)
  })

  it('bilinmeyen area 400', async () => {
    expect((await getError('/api/spotlights', 400, { area: 'blog' })).code).toBe('BAD_REQUEST')
  })

  it('GET dışındaki yöntemler 405', async () => {
    const res = await request(app).post('/api/spotlights').expect(405)
    expect(errorOf(res).code).toBe('METHOD_NOT_ALLOWED')
    expect(res.headers.allow).toBe('GET')
  })
})

describe('GET /api/spotlights/:slug', () => {
  it('sayfayı bloklarıyla döndürür', async () => {
    const page = await getData<SpotlightPage>('/api/spotlights/e-doz')
    expect(page.slug).toBe('e-doz')
    expect(page.blocks.length).toBeGreaterThan(0)
  })

  it('bilinmeyen sayfa 404', async () => {
    const error = await getError('/api/spotlights/yok', 404)
    expect(error).toMatchObject({ code: 'NOT_FOUND', message: 'Sayfa bulunamadı' })
  })
})

describe('Veri bütünlüğü', () => {
  it('her bölümün ana sayfası var; bölüm bağlantıları açılıyor', () => {
    for (const { to } of Object.values(SPOTLIGHT_AREA_LINKS)) expect(isSitePath(to), to).toBe(true)
  })

  it('her sayfaya menüden, footerdan, kategori kutucuğundan ya da başka bir içerik sayfasından ulaşılıyor', () => {
    const pathsOf = (items: NavItem[]): string[] => items.flatMap((item) => [item.to ?? '', ...pathsOf(item.children ?? [])])
    const inMenu = pathsOf(catalog.navigation)
    const inTiles = [...catalog.categoryContentBySlug.values()].flatMap(({ links }) => links.map((link) => link.to))
    const footer = readFileSync(new URL('../../components/organisms/AppFooter.vue', import.meta.url), 'utf8')
    for (const page of pages) {
      const path = spotlightPath(page.slug)
      const inPages = pages.some((other) => other.slug !== page.slug && linksOf(other).some((to) => to.replace(/[?#].*$/, '') === path))
      expect(inMenu.includes(path) || inTiles.includes(path) || footer.includes(`'${path}'`) || inPages, path).toBe(true)
    }
  })

  it('bağlantılar sitede var olan sayfalara gider, sayfa kendine bağlanmaz', () => {
    for (const page of pages) {
      for (const to of linksOf(page)) {
        expect(isSitePath(to), `${page.slug} → ${to}`).toBe(true)
        expect(to, page.slug).not.toBe(spotlightPath(page.slug))
      }
    }
  })

  it('görseller public/ altında, boyutları ve açıklamaları doğru', () => {
    const images = pages.flatMap((page) => imagesOf(page).map((image) => ({ image, slug: page.slug })))
    expect(images.length).toBeGreaterThan(pages.length)
    for (const { image, slug } of images) expectRealImage(image, slug)
  })

  it('başlık ve açıklamalar benzersiz, arama sonucunda kesilmeyecek uzunlukta', () => {
    expect(new Set(pages.map((page) => page.title)).size).toBe(pages.length)
    expect(new Set(pages.map((page) => page.summary)).size).toBe(pages.length)
    for (const page of pages) {
      expect(`${page.seoTitle} | Profilo`.length, page.slug).toBeLessThanOrEqual(65)
      expect(page.summary.length, page.slug).toBeGreaterThanOrEqual(70)
    }
  })
})

describe('parseSpotlights', () => {
  const valid = {
    slug: 'ornek',
    area: 'support',
    title: 'Örnek',
    seoTitle: 'Örnek',
    summary: 'Kısa özet.',
    order: 1,
    blocks: [{ type: 'text', paragraphs: ['Metin.'] }],
  }

  it('geçerli sayfayı olduğu gibi verir', () => {
    expect(parseSpotlights([valid])).toEqual([valid])
  })

  it.each([
    ['bilinmeyen bölüm', { area: 'blog' }],
    ['bilinmeyen blok türü', { blocks: [{ type: 'video' }] }],
    ['boş metin bloğu', { blocks: [{ type: 'text', paragraphs: [] }] }],
    ['site dışı bağlantı', { blocks: [{ type: 'text', paragraphs: ['Metin.'], links: [{ label: 'Dış', to: 'https://ornek.test' }] }] }],
    ['başlıksız kart bölümü', { blocks: [{ type: 'cards', cards: [] }] }],
    ['geçersiz odak noktası', { heroPosition: 'sol üst' }],
  ])('%s sunucuyu açıklayıcı hatayla durdurur', (_label, change) => {
    expect(() => parseSpotlights([{ ...valid, ...change }])).toThrow(/spotlights\.json/)
  })

  it('yinelenen slug kabul edilmez', () => {
    expect(() => parseSpotlights([valid, { ...valid, order: 2 }])).toThrow(/slug/)
  })

  it('yinelenen sıra kabul edilmez', () => {
    expect(() => parseSpotlights([valid, { ...valid, slug: 'ikinci' }])).toThrow(/sıra/)
  })
})
