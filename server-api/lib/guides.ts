/**
 * Satın alma rehberleri — `server-api/data/guides.json` dosyasını BİR KEZ (modül yüklenirken) okur, yapısını doğrular
 * ve slug dizini oluşturur. Dosya bozuksa (eksik alan, yinelenen slug / sıra / bölüm kimliği, katalogda olmayan
 * kategori, sütun sayısı tutmayan tablo, site dışı bağlantı, /images/ dışı ya da boyutsuz görsel ...) sunucu açıklayıcı
 * bir hatayla başlamaz (lib/data.ts ile aynı yaklaşım; o dosyaya dokunmadan katalogdaki kategori dizinini kullanır).
 * - `categorySlug: null`: klonda kategorisi olmayan konu (davlumbaz, su sebili, televizyon, SSS) — ilgili ürün yok.
 * - İsteğe bağlı alanlar: `cardTitle` / `intro` / `cardCta` (liste satırı), `introTitle` (detayın giriş başlığı; null:
 *   giriş ve içindekiler yok), `template` (detayın Profilo şablonu: 'classic' | 'spotlight'), `banner` (detayın başlık
 *   görseli; 'spotlight' şablonda zorunlu), `tocTitle` (detayda içindekiler listesinin görünür başlığı), `firstMediaSide`
 *   (ilk görselli bölümde görselin tarafı: 'start' | 'end'), bölüm `images` ve `bullets`; yalnız 'spotlight' şablonda
 *   bölüm `level` ('group' büyük başlık, 'sub' alt satır) ve `teasers` (rehber sonundaki yönlendirme kartları).
 *
 * Not: nuxt.config.ts prerender listesi ve /sitemap.xml rehber adreslerini bu dosyadaki `slug` alanlarından üretir;
 * dosya bir JSON dizisi olarak kalmalıdır.
 */
import { readFileSync } from 'node:fs'
import type {
  BuyingGuide,
  BuyingGuideSummary,
  GuideImage,
  GuideLink,
  GuideMediaSide,
  GuideSection,
  GuideSectionLevel,
  GuideTable,
  GuideTeaser,
  GuideTemplate,
} from '../../types'
import { catalog, DATA_DIR } from './data'
import { isRecord } from './http'

export const GUIDES_FILE = 'guides.json'

/** Slug ve bölüm kimliği biçimi: küçük harf, rakam ve tek tire (ör. camasir-makinesi-secimi) */
export const GUIDE_SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/

/** Rehber sayfasında sabit bölümlerin kullandığı çapalar — veri bölümleri bunlarla çakışamaz */
export const GUIDE_RESERVED_IDS: readonly string[] = ['main', 'kontrol-listesi', 'ilgili-urunler', 'diger-rehberler']

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/

/** Liste satırı metinlerinin üst sınırları (Profilo satırlarındaki en uzun metin ~380 karakter) */
export const GUIDE_CARD_TITLE_MAX = 60
export const GUIDE_INTRO_MAX = 400
export const GUIDE_CARD_CTA_MAX = 60
/** Detaydaki giriş başlığının üst sınırı */
export const GUIDE_INTRO_TITLE_MAX = 60
/** İçindekiler başlığının üst sınırı (Profilo'daki liste başlıkları ~60 karakter) */
export const GUIDE_TOC_TITLE_MAX = 80

// ─────────────────────────────────────────────────────────────────────────────
// Yapısal doğrulama (assertion fonksiyonları — `any` / tip zorlaması yok)
// ─────────────────────────────────────────────────────────────────────────────

function fail(where: string, expected: string): never {
  throw new Error(`Veri dosyası hatalı: ${where} → ${expected} bekleniyordu.`)
}

function record(value: unknown, where: string): Record<string, unknown> {
  if (!isRecord(value)) fail(where, 'nesne')
  return value
}

function nonEmpty(value: unknown, where: string): asserts value is string {
  if (typeof value !== 'string' || value.trim() === '') fail(where, 'boş olmayan metin')
}

/** Boş olmayan ve en fazla `max` karakterlik metin */
function shortText(value: unknown, where: string, max: number): asserts value is string {
  nonEmpty(value, where)
  if (value.length > max) fail(where, `en fazla ${max} karakterlik metin`)
}

function positiveInt(value: unknown, where: string): asserts value is number {
  if (typeof value !== 'number' || !Number.isSafeInteger(value) || value < 1) fail(where, 'pozitif tam sayı')
}

function slugLike(value: unknown, where: string): asserts value is string {
  if (typeof value !== 'string' || !GUIDE_SLUG_PATTERN.test(value)) fail(where, 'küçük harf, rakam ve tireden oluşan kimlik')
}

/** Boş olmayan metin dizisi (`allowEmpty`: boş dizi de kabul) */
function textList(value: unknown, where: string, allowEmpty = false): asserts value is string[] {
  if (!Array.isArray(value) || (!allowEmpty && value.length === 0)) fail(where, allowEmpty ? 'metin dizisi' : 'en az bir öğeli metin dizisi')
  value.forEach((item: unknown, index: number) => nonEmpty(item, `${where}[${index}]`))
}

/** YYYY-MM-DD biçiminde ve takvimde gerçekten var olan tarih (ör. 2026-02-30 reddedilir) */
function isoDate(value: unknown, where: string): asserts value is string {
  if (typeof value !== 'string' || !DATE_PATTERN.test(value)) fail(where, 'YYYY-MM-DD biçiminde tarih')
  const parsed = new Date(`${value}T00:00:00Z`)
  if (Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== value) fail(where, 'geçerli bir takvim tarihi')
}

function parseTable(value: unknown, where: string): GuideTable {
  const r = record(value, where)
  nonEmpty(r.caption, `${where}.caption`)
  textList(r.columns, `${where}.columns`)
  const columns = r.columns
  if (columns.length < 2) fail(`${where}.columns`, 'en az iki sütun')
  // Aynı başlıklı iki sütun ekran okuyucuda (th scope="col") hücreleri ayırt edilemez kılar
  if (new Set(columns.map((column) => column.trim())).size !== columns.length) {
    fail(`${where}.columns`, 'birbirinden farklı sütun başlıkları')
  }
  if (!Array.isArray(r.rows) || r.rows.length === 0) fail(`${where}.rows`, 'en az bir satırlı dizi')
  const rows = r.rows.map((row: unknown, index: number): string[] => {
    const at = `${where}.rows[${index}]`
    textList(row, at)
    if (row.length !== columns.length) fail(at, `${columns.length} hücre (sütun sayısı kadar)`)
    return [...row]
  })
  return { caption: r.caption, columns: [...columns], rows }
}

/** Yalnız site içi yol: "/" ile başlar, "//" (protokolsüz dış adres) ile başlamaz */
function sitePath(value: unknown, where: string): asserts value is string {
  nonEmpty(value, where)
  if (!value.startsWith('/') || value.startsWith('//')) fail(where, '"/" ile başlayan site içi yol')
}

function parseLink(value: unknown, where: string): GuideLink {
  const r = record(value, where)
  nonEmpty(r.label, `${where}.label`)
  sitePath(r.to, `${where}.to`)
  return { label: r.label, to: r.to }
}

function imagePath(value: unknown, where: string): asserts value is string {
  nonEmpty(value, where)
  if (!value.startsWith('/images/')) fail(where, '/images/ ile başlayan görsel yolu')
}

function parseTeaser(value: unknown, where: string): GuideTeaser {
  const r = record(value, where)
  nonEmpty(r.title, `${where}.title`)
  nonEmpty(r.text, `${where}.text`)
  imagePath(r.image, `${where}.image`)
  sitePath(r.to, `${where}.to`)
  return { title: r.title, text: r.text, image: r.image, to: r.to }
}

/** public/images altındaki görsel + gerçek piksel boyutu; `alt` metin olmalıdır (süs görselinde boş olabilir) */
function parseImage(value: unknown, where: string): GuideImage {
  const r = record(value, where)
  imagePath(r.src, `${where}.src`)
  if (typeof r.alt !== 'string') fail(`${where}.alt`, 'metin (süs görselinde boş metin)')
  positiveInt(r.width, `${where}.width`)
  positiveInt(r.height, `${where}.height`)
  return { src: r.src, alt: r.alt, width: r.width, height: r.height }
}

/** İlk görselli bölümde görselin tarafı: yalnız 'start' (sol) ya da 'end' (sağ) */
function parseMediaSide(value: unknown, where: string): GuideMediaSide {
  if (value !== 'start' && value !== 'end') fail(where, "'start' ya da 'end'")
  return value
}

/** Detay sayfasının Profilo şablonu: yalnız 'classic' (eski) ya da 'spotlight' (yeni) */
function parseTemplate(value: unknown, where: string): GuideTemplate {
  if (value !== 'classic' && value !== 'spotlight') fail(where, "'classic' ya da 'spotlight'")
  return value
}

/** Bölüm düzeyi: yalnız 'group' (büyük başlık) ya da 'sub' (üstteki bölümün alt satırı) */
function parseLevel(value: unknown, where: string): GuideSectionLevel {
  if (value !== 'group' && value !== 'sub') fail(where, "'group' ya da 'sub'")
  return value
}

function parseSection(value: unknown, where: string): GuideSection {
  const r = record(value, where)
  slugLike(r.id, `${where}.id`)
  if (GUIDE_RESERVED_IDS.includes(r.id)) fail(`${where}.id`, `${GUIDE_RESERVED_IDS.join(', ')} dışında bir kimlik`)
  const at = `${where} (${r.id})`
  nonEmpty(r.title, `${at}.title`)
  const level = r.level === undefined ? undefined : parseLevel(r.level, `${at}.level`)
  textList(r.paragraphs, `${at}.paragraphs`, level === 'group')
  const section: GuideSection = { id: r.id, title: r.title, paragraphs: [...r.paragraphs] }
  if (level) section.level = level
  if (r.bullets !== undefined) {
    textList(r.bullets, `${at}.bullets`)
    section.bullets = [...r.bullets]
  }
  if (r.tips !== undefined) {
    textList(r.tips, `${at}.tips`)
    section.tips = [...r.tips]
  }
  if (r.table !== undefined) section.table = parseTable(r.table, `${at}.table`)
  if (r.links !== undefined) {
    if (!Array.isArray(r.links) || r.links.length === 0) fail(`${at}.links`, 'en az bir öğeli bağlantı dizisi')
    section.links = r.links.map((link: unknown, index: number) => parseLink(link, `${at}.links[${index}]`))
  }
  if (r.images !== undefined) {
    if (!Array.isArray(r.images) || r.images.length === 0) fail(`${at}.images`, 'en az bir öğeli görsel dizisi')
    section.images = r.images.map((image: unknown, index: number) => parseImage(image, `${at}.images[${index}]`))
  }
  return section
}

function parseGuide(value: unknown, where: string, categorySlugs: ReadonlySet<string>): BuyingGuide {
  const r = record(value, where)
  slugLike(r.slug, `${where}.slug`)
  const at = `${where} (${r.slug})`
  nonEmpty(r.title, `${at}.title`)
  nonEmpty(r.seoTitle, `${at}.seoTitle`)
  nonEmpty(r.summary, `${at}.summary`)
  if (r.summary.length > 160) fail(`${at}.summary`, 'en fazla 160 karakterlik özet')
  if (r.cardTitle !== undefined) shortText(r.cardTitle, `${at}.cardTitle`, GUIDE_CARD_TITLE_MAX)
  if (r.intro !== undefined) shortText(r.intro, `${at}.intro`, GUIDE_INTRO_MAX)
  if (r.cardCta !== undefined) shortText(r.cardCta, `${at}.cardCta`, GUIDE_CARD_CTA_MAX)
  if (r.tocTitle !== undefined) shortText(r.tocTitle, `${at}.tocTitle`, GUIDE_TOC_TITLE_MAX)
  // null: detayda giriş bölümü ve içindekiler yok
  let introTitle: string | null | undefined
  if (r.introTitle === null) introTitle = null
  else if (r.introTitle !== undefined) {
    shortText(r.introTitle, `${at}.introTitle`, GUIDE_INTRO_TITLE_MAX)
    introTitle = r.introTitle
  }
  // null: klonda kategorisi olmayan konu (ilgili ürün listesi yok); aksi halde katalogdaki bir kategori
  let categorySlug: string | null = null
  if (r.categorySlug !== null) {
    nonEmpty(r.categorySlug, `${at}.categorySlug`)
    if (!categorySlugs.has(r.categorySlug)) fail(`${at}.categorySlug`, 'categories.json içinde bulunan bir kategori ya da null')
    categorySlug = r.categorySlug
  }
  imagePath(r.image, `${at}.image`)
  nonEmpty(r.imageAlt, `${at}.imageAlt`)
  positiveInt(r.imageWidth, `${at}.imageWidth`)
  positiveInt(r.imageHeight, `${at}.imageHeight`)
  positiveInt(r.readingMinutes, `${at}.readingMinutes`)
  isoDate(r.updatedAt, `${at}.updatedAt`)
  positiveInt(r.order, `${at}.order`)

  if (!Array.isArray(r.sections) || r.sections.length === 0) fail(`${at}.sections`, 'en az bir bölümlü dizi')
  const sections = r.sections.map((section: unknown, index: number) => parseSection(section, `${at}.sections[${index}]`))
  const ids = new Set<string>()
  for (const section of sections) {
    if (ids.has(section.id)) throw new Error(`Veri dosyası hatalı: ${at} içinde yinelenen bölüm kimliği "${section.id}".`)
    ids.add(section.id)
  }
  if (sections[0]?.level === 'sub') fail(`${at}.sections[0].level`, "üstünde bölüm olan bir 'sub' satırı")
  textList(r.checklist, `${at}.checklist`, true)
  let teasers: GuideTeaser[] | undefined
  if (r.teasers !== undefined) {
    if (!Array.isArray(r.teasers) || r.teasers.length === 0) fail(`${at}.teasers`, 'en az bir öğeli kart dizisi')
    teasers = r.teasers.map((teaser: unknown, index: number) => parseTeaser(teaser, `${at}.teasers[${index}]`))
  }
  const template = r.template === undefined ? undefined : parseTemplate(r.template, `${at}.template`)
  if (template !== 'spotlight' && (teasers || sections.some((section) => section.level))) {
    fail(`${at}.template`, "bölüm düzeyi ya da kart içeren rehberde 'spotlight'")
  }
  const banner = r.banner === undefined ? undefined : parseImage(r.banner, `${at}.banner`)
  if (template === 'spotlight' && !banner) fail(`${at}.banner`, "'spotlight' şablonunda kahraman görseli")
  const firstMediaSide =
    r.firstMediaSide === undefined ? undefined : parseMediaSide(r.firstMediaSide, `${at}.firstMediaSide`)

  const guide: BuyingGuide = {
    slug: r.slug,
    title: r.title,
    seoTitle: r.seoTitle,
    summary: r.summary,
    categorySlug,
    image: r.image,
    imageAlt: r.imageAlt,
    imageWidth: r.imageWidth,
    imageHeight: r.imageHeight,
    readingMinutes: r.readingMinutes,
    updatedAt: r.updatedAt,
    order: r.order,
    sections,
    checklist: [...r.checklist],
  }
  // İsteğe bağlı alanlar yalnız varsa eklenir (yanıtta `undefined` anahtar oluşmaz)
  if (r.cardTitle !== undefined) guide.cardTitle = r.cardTitle
  if (r.intro !== undefined) guide.intro = r.intro
  if (introTitle !== undefined) guide.introTitle = introTitle
  if (r.cardCta !== undefined) guide.cardCta = r.cardCta
  if (template) guide.template = template
  if (banner) guide.banner = banner
  if (r.tocTitle !== undefined) guide.tocTitle = r.tocTitle
  if (firstMediaSide) guide.firstMediaSide = firstMediaSide
  if (teasers) guide.teasers = teasers
  return guide
}

/**
 * Ham JSON'u doğrular ve `order`'a göre sıralı rehber listesi döndürür (saf fonksiyon — testlerde bozuk veriyle denenir).
 * Slug ve sıra (order) değerleri dosya genelinde benzersiz olmalıdır.
 */
export function parseGuides(raw: unknown, categorySlugs: ReadonlySet<string>, file = GUIDES_FILE): BuyingGuide[] {
  if (!Array.isArray(raw)) fail(file, 'dizi (JSON array)')
  const guides = raw.map((item: unknown, index: number) => parseGuide(item, `${file}[${index}]`, categorySlugs))
  const slugs = new Set<string>()
  const orders = new Set<number>()
  for (const guide of guides) {
    if (slugs.has(guide.slug)) throw new Error(`Veri dosyası hatalı: ${file} içinde yinelenen slug "${guide.slug}".`)
    if (orders.has(guide.order)) throw new Error(`Veri dosyası hatalı: ${file} içinde yinelenen sıra (order) ${guide.order}.`)
    slugs.add(guide.slug)
    orders.add(guide.order)
  }
  return guides.sort((a, b) => a.order - b.order)
}

/**
 * Liste yanıtı için özet: bölümler, kontrol listesi ve yalnız detayı ilgilendiren alanlar (giriş başlığı, şablon,
 * banner, içindekiler başlığı, görsel yerleşimi, yönlendirme kartları) çıkarılır (alanlar açıkça seçilir — sözleşme
 * dışı alan sızmaz). Satır metinleri (`cardTitle`, `intro`, `cardCta`) yalnız varsa eklenir.
 */
export function toGuideSummary(guide: BuyingGuide): BuyingGuideSummary {
  const summary: BuyingGuideSummary = {
    slug: guide.slug,
    title: guide.title,
    seoTitle: guide.seoTitle,
    summary: guide.summary,
    categorySlug: guide.categorySlug,
    image: guide.image,
    imageAlt: guide.imageAlt,
    imageWidth: guide.imageWidth,
    imageHeight: guide.imageHeight,
    readingMinutes: guide.readingMinutes,
    updatedAt: guide.updatedAt,
    order: guide.order,
  }
  if (guide.cardTitle !== undefined) summary.cardTitle = guide.cardTitle
  if (guide.intro !== undefined) summary.intro = guide.intro
  if (guide.cardCta !== undefined) summary.cardCta = guide.cardCta
  return summary
}

export interface GuideCatalog {
  /** order'a göre sıralı */
  guides: BuyingGuide[]
  guideBySlug: Map<string, BuyingGuide>
}

export function loadGuides(dir: URL = DATA_DIR, categorySlugs: ReadonlySet<string> = new Set(catalog.categoryBySlug.keys())): GuideCatalog {
  let raw: unknown
  try {
    raw = JSON.parse(readFileSync(new URL(GUIDES_FILE, dir), 'utf8'))
  } catch (cause) {
    throw new Error(`Veri dosyası okunamadı: server-api/data/${GUIDES_FILE}`, { cause })
  }
  const guides = parseGuides(raw, categorySlugs)
  return { guides, guideBySlug: new Map(guides.map((guide) => [guide.slug, guide])) }
}

export const guideCatalog: GuideCatalog = loadGuides()
