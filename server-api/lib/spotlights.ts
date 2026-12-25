/**
 * Profilo'nun içerik ("spotlight") sayfaları — `server-api/data/spotlights.json` dosyasını BİR KEZ (modül yüklenirken)
 * okur, yapısını doğrular ve slug dizini oluşturur. Dosya bozuksa (eksik alan, bilinmeyen blok türü, yinelenen slug /
 * sıra, site dışı bağlantı, /images/ dışı ya da boyutsuz görsel ...) sunucu açıklayıcı bir hatayla başlamaz.
 *
 * Not: nuxt.config.ts prerender listesi sayfa adreslerini bu dosyadaki `slug` alanlarından üretir; dosya bir JSON dizisi
 * olarak kalmalıdır.
 */
import { readFileSync } from 'node:fs'
import type {
  SpotlightArea,
  SpotlightBlock,
  SpotlightCard,
  SpotlightFact,
  SpotlightPage,
  SpotlightQuestion,
  SpotlightRow,
  SpotlightSummary,
} from '../../types'
import { DATA_DIR } from './data'
import {
  assertUnique,
  fail,
  nonEmpty,
  parseImage,
  parseLink,
  mapList,
  positiveInt,
  record,
  shortText,
  sitePath,
  slugLike,
  textList,
} from './validate'

export const SPOTLIGHTS_FILE = 'spotlights.json'
export const SPOTLIGHT_AREAS: readonly SpotlightArea[] = ['highlights', 'support', 'world']

/** Meta açıklaması ve kart başlığı üst sınırları (kart başlığı görselin üstünde en çok 3 satır) */
export const SPOTLIGHT_SUMMARY_MAX = 160
export const SPOTLIGHT_CARD_TITLE_MAX = 60

/** Kırpılan görselin odak noktası: yatay ve dikey yüzde */
const POSITION_PATTERN = /^\d{1,3}% \d{1,3}%$/

function parsePosition(value: unknown, where: string): string {
  if (typeof value !== 'string' || !POSITION_PATTERN.test(value)) fail(where, '"20% 50%" biçiminde odak noktası')
  return value
}

function parseArea(value: unknown, where: string): SpotlightArea {
  const area = SPOTLIGHT_AREAS.find((item) => item === value)
  if (!area) fail(where, SPOTLIGHT_AREAS.join(' | '))
  return area
}

function parseFact(value: unknown, where: string): SpotlightFact {
  const r = record(value, where)
  nonEmpty(r.label, `${where}.label`)
  nonEmpty(r.value, `${where}.value`)
  return { label: r.label, value: r.value }
}

function parseRow(value: unknown, where: string): SpotlightRow {
  const r = record(value, where)
  nonEmpty(r.title, `${where}.title`)
  // Yalnız bilgi listesinden oluşan satırda (ör. işaretler sayfası) paragraf olmayabilir
  textList(r.paragraphs, `${where}.paragraphs`, r.facts !== undefined)
  const row: SpotlightRow = { title: r.title, paragraphs: [...r.paragraphs] }
  if (r.bullets !== undefined) {
    textList(r.bullets, `${where}.bullets`)
    row.bullets = [...r.bullets]
  }
  if (r.facts !== undefined) row.facts = mapList(r.facts, `${where}.facts`, parseFact)
  if (r.links !== undefined) row.links = mapList(r.links, `${where}.links`, parseLink)
  if (r.cta !== undefined) row.cta = parseLink(r.cta, `${where}.cta`)
  if (r.image !== undefined) row.image = parseImage(r.image, `${where}.image`)
  return row
}

function parseCard(value: unknown, where: string): SpotlightCard {
  const r = record(value, where)
  shortText(r.title, `${where}.title`, SPOTLIGHT_CARD_TITLE_MAX)
  sitePath(r.to, `${where}.to`)
  const card: SpotlightCard = { title: r.title, image: parseImage(r.image, `${where}.image`), to: r.to }
  if (r.imagePosition !== undefined) card.imagePosition = parsePosition(r.imagePosition, `${where}.imagePosition`)
  return card
}

function parseQuestion(value: unknown, where: string): SpotlightQuestion {
  const r = record(value, where)
  nonEmpty(r.question, `${where}.question`)
  nonEmpty(r.answer, `${where}.answer`)
  return { question: r.question, answer: r.answer }
}

function parseBlock(value: unknown, where: string): SpotlightBlock {
  const r = record(value, where)
  const at = `${where} (${String(r.type)})`
  let title: string | undefined
  if (r.title !== undefined) {
    nonEmpty(r.title, `${at}.title`)
    title = r.title
  }
  switch (r.type) {
    case 'rows': {
      const rows = mapList(r.rows, `${at}.rows`, parseRow)
      return title === undefined ? { type: 'rows', rows } : { type: 'rows', title, rows }
    }
    case 'cards': {
      if (title === undefined) fail(`${at}.title`, 'kart bölümünün başlığı')
      return { type: 'cards', title, cards: mapList(r.cards, `${at}.cards`, parseCard) }
    }
    case 'text': {
      textList(r.paragraphs, `${at}.paragraphs`)
      const block: SpotlightBlock = { type: 'text', paragraphs: [...r.paragraphs] }
      if (title !== undefined) block.title = title
      if (r.bullets !== undefined) {
        textList(r.bullets, `${at}.bullets`)
        block.bullets = [...r.bullets]
      }
      if (r.links !== undefined) block.links = mapList(r.links, `${at}.links`, parseLink)
      return block
    }
    case 'faq': {
      const items = mapList(r.items, `${at}.items`, parseQuestion)
      return title === undefined ? { type: 'faq', items } : { type: 'faq', title, items }
    }
    default:
      return fail(`${where}.type`, "'rows' | 'cards' | 'text' | 'faq'")
  }
}

function parsePage(value: unknown, where: string): SpotlightPage {
  const r = record(value, where)
  slugLike(r.slug, `${where}.slug`)
  const at = `${where} (${r.slug})`
  nonEmpty(r.title, `${at}.title`)
  nonEmpty(r.seoTitle, `${at}.seoTitle`)
  shortText(r.summary, `${at}.summary`, SPOTLIGHT_SUMMARY_MAX)
  positiveInt(r.order, `${at}.order`)
  const page: SpotlightPage = {
    slug: r.slug,
    area: parseArea(r.area, `${at}.area`),
    title: r.title,
    seoTitle: r.seoTitle,
    summary: r.summary,
    blocks: mapList(r.blocks, `${at}.blocks`, parseBlock),
    order: r.order,
  }
  // İsteğe bağlı alanlar yalnız varsa eklenir (yanıtta `undefined` anahtar oluşmaz)
  if (r.hero !== undefined) page.hero = parseImage(r.hero, `${at}.hero`)
  if (r.heroPosition !== undefined) page.heroPosition = parsePosition(r.heroPosition, `${at}.heroPosition`)
  if (r.intro !== undefined) {
    textList(r.intro, `${at}.intro`)
    page.intro = [...r.intro]
  }
  if (r.note !== undefined) {
    nonEmpty(r.note, `${at}.note`)
    page.note = r.note
  }
  return page
}

/** Ham JSON'u doğrular ve `order`'a göre sıralı sayfa listesi döndürür (saf fonksiyon — testlerde bozuk veriyle denenir) */
export function parseSpotlights(raw: unknown, file = SPOTLIGHTS_FILE): SpotlightPage[] {
  const pages = mapList(raw, file, parsePage)
  assertUnique(pages, (page) => page.slug, file, 'slug')
  assertUnique(pages, (page) => page.order, file, 'sıra (order)')
  return pages.sort((a, b) => a.order - b.order)
}

/** Liste yanıtı için özet (alanlar açıkça seçilir — bloklar liste yanıtında yer almaz) */
export function toSpotlightSummary(page: SpotlightPage): SpotlightSummary {
  return { slug: page.slug, area: page.area, title: page.title, summary: page.summary, order: page.order }
}

export interface SpotlightCatalog {
  /** order'a göre sıralı */
  pages: SpotlightPage[]
  pageBySlug: Map<string, SpotlightPage>
}

export function loadSpotlights(dir: URL = DATA_DIR): SpotlightCatalog {
  let raw: unknown
  try {
    raw = JSON.parse(readFileSync(new URL(SPOTLIGHTS_FILE, dir), 'utf8'))
  } catch (cause) {
    throw new Error(`Veri dosyası okunamadı: server-api/data/${SPOTLIGHTS_FILE}`, { cause })
  }
  const pages = parseSpotlights(raw)
  return { pages, pageBySlug: new Map(pages.map((page) => [page.slug, page])) }
}

export const spotlightCatalog: SpotlightCatalog = loadSpotlights()
