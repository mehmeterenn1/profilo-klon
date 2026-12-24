/**
 * Satın alma rehberi yardımcıları (saf TypeScript — Nuxt auto-import'una güvenmez, göreli import kullanır; Vitest ile
 * test edilir: tests/unit/guide.test.ts).
 *
 * İlk render (SSG) deterministik olsun diye tarih biçimlendirme `Date`/`Intl` kullanmaz: "2026-12-16" → "16 Aralık 2026"
 * metni yalnız veriden üretilir (sunucu ve tarayıcının saat dilimi / ICU verisi farklı olsa da aynı sonuç).
 * Not: Bu dosyadaki dışa aktarımlar proje genelinde auto-import edilir; adlar `guide`/`Guide` önekiyle benzersizdir.
 */
import type { BreadcrumbItem, BuyingGuide, BuyingGuideSummary, GuideTocItem } from '../types'
import { SITE_NAME } from './constants'

/** Rehber listesi sayfasının yolu ve başlığı */
export const GUIDES_PATH = '/buying-guides'
export const GUIDES_TITLE = 'Satın Alma Rehberleri'

/**
 * Rehber sayfasının sabit bölüm çapaları. server-api/lib/guides.ts → GUIDE_RESERVED_IDS bu kimlikleri içerir
 * (veri bölümleri bunlarla çakışamaz; tests/api/guides.test.ts denetler).
 */
export const GUIDE_CHECKLIST_ID = 'kontrol-listesi'
export const GUIDE_PRODUCTS_ID = 'ilgili-urunler'
export const GUIDE_OTHERS_ID = 'diger-rehberler'
export const GUIDE_CHECKLIST_TITLE = 'Satın almadan önce kontrol listesi'

/** Okuma süresi tahmini için dakikadaki kelime sayısı (Türkçe metin) */
export const GUIDE_WORDS_PER_MINUTE = 180

const MONTHS_TR = [
  'Ocak',
  'Şubat',
  'Mart',
  'Nisan',
  'Mayıs',
  'Haziran',
  'Temmuz',
  'Ağustos',
  'Eylül',
  'Ekim',
  'Kasım',
  'Aralık',
] as const

/** /buying-guides/<slug> */
export function guidePath(slug: string): string {
  return `${GUIDES_PATH}/${encodeURIComponent(slug)}`
}

/**
 * "2026-12-16" → "16 Aralık 2026". Biçim dışı ya da takvimde olmayan değer (ör. 2026-13-01) olduğu gibi döner.
 * Gün başındaki sıfır atılır ("2026-12-02" → "2 Aralık 2026").
 */
export function formatGuideDate(iso: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso.trim())
  if (!match) return iso
  const [, year = '', month = '', day = ''] = match
  const monthName = MONTHS_TR[Number(month) - 1]
  const dayNumber = Number(day)
  if (!monthName || dayNumber < 1 || dayNumber > 31) return iso
  return `${dayNumber} ${monthName} ${year}`
}

/** 5 → "5 dk okuma" (en az 1 dakika) */
export function formatGuideReadingTime(minutes: number): string {
  const value = Number.isFinite(minutes) ? Math.max(1, Math.round(minutes)) : 1
  return `${value} dk okuma`
}

/**
 * Tablo hücresi: sayı ile ardından gelen birim arasındaki boşluğu bölünmez boşlukla (U+00A0) değiştirir —
 * dar sütunda "42 dB(A)" iki satıra bölünmesin. Aralık tireleri ("70 – 72") ve sayı dizileri bölünebilir kalır.
 */
export function formatGuideTableCell(text: string): string {
  return text.replace(/(\d) (?=[^\s\d–-])/g, '$1\u00A0')
}

function countWords(text: string): number {
  const trimmed = text.trim()
  return trimmed === '' ? 0 : trimmed.split(/\s+/).length
}

/**
 * Rehber sayfasında okunan veri metninin kelime sayısı: başlık, giriş paragrafı (sayfada gösterilen `intro`; yoksa
 * `summary`), içindekiler başlığı (varsa), bölüm başlıkları, paragraflar, ipuçları, tablolar, kontrol listesi.
 * `intro` varken `summary` yalnız meta açıklamasıdır (sayfada görünmez) → sayılmaz.
 */
export function countGuideWords(
  guide: Pick<BuyingGuide, 'title' | 'summary' | 'intro' | 'tocTitle' | 'sections' | 'checklist'>,
): number {
  let total = countWords(guide.title) + countWords(guide.intro ?? guide.summary) + countWords(guide.tocTitle ?? '')
  for (const section of guide.sections) {
    total += countWords(section.title)
    for (const text of [...section.paragraphs, ...(section.tips ?? [])]) total += countWords(text)
    if (section.table) {
      total += countWords(section.table.caption)
      for (const cell of [...section.table.columns, ...section.table.rows.flat()]) total += countWords(cell)
    }
  }
  for (const item of guide.checklist) total += countWords(item)
  return total
}

/** Kelime sayısından okuma süresi (dakika, en az 1) — guides.json'daki readingMinutes değerleri bununla hesaplanmıştır */
export function estimateGuideReadingMinutes(words: number, wordsPerMinute = GUIDE_WORDS_PER_MINUTE): number {
  if (!Number.isFinite(words) || words <= 0 || wordsPerMinute <= 0) return 1
  return Math.max(1, Math.round(words / wordsPerMinute))
}

/** "Bu rehberde" içindekiler: veri bölümleri (sırasıyla) + kontrol listesi (varsa) */
export function buildGuideToc(guide: Pick<BuyingGuide, 'sections' | 'checklist'>): GuideTocItem[] {
  const items: GuideTocItem[] = guide.sections
    .filter((section) => section.id.trim() !== '' && section.title.trim() !== '')
    .map((section) => ({ id: section.id, title: section.title }))
  if (guide.checklist.length > 0) items.push({ id: GUIDE_CHECKLIST_ID, title: GUIDE_CHECKLIST_TITLE })
  return items
}

/** Ana Sayfa › Satın Alma Rehberleri › <rehber> (rehber yoksa liste sayfasının kırıntısı) */
export function buildGuideBreadcrumb(guide?: Pick<BuyingGuideSummary, 'title'> | null): BreadcrumbItem[] {
  const home: BreadcrumbItem = { label: 'Ana Sayfa', to: '/' }
  if (!guide) return [home, { label: GUIDES_TITLE }]
  return [home, { label: GUIDES_TITLE, to: GUIDES_PATH }, { label: guide.title }]
}

/** Geçerli rehber dışındaki rehberler (order sırasıyla, en çok `limit`) */
export function pickOtherGuides<T extends Pick<BuyingGuideSummary, 'slug' | 'order'>>(
  guides: readonly T[],
  currentSlug: string,
  limit = 3,
): T[] {
  return guides
    .filter((guide) => guide.slug !== currentSlug)
    .sort((a, b) => a.order - b.order)
    .slice(0, Math.max(0, limit))
}

function toAbsoluteUrl(siteUrl: string, path: string): string {
  if (/^https?:\/\//i.test(path)) return path
  const base = siteUrl.replace(/\/+$/, '')
  return `${base}${path.startsWith('/') ? path : `/${path}`}`
}

/** schema.org Article (rehber detay sayfası JSON-LD'si); görsel: sayfadaki banner (varsa), yoksa liste görseli */
export function buildGuideArticleJsonLd(guide: BuyingGuide, siteUrl: string): Record<string, unknown> {
  const url = toAbsoluteUrl(siteUrl, guidePath(guide.slug))
  const organization = {
    '@type': 'Organization',
    name: SITE_NAME,
    logo: { '@type': 'ImageObject', url: toAbsoluteUrl(siteUrl, '/images/profilo-logo.svg') },
  }
  return {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: guide.title,
    description: guide.summary,
    image: [toAbsoluteUrl(siteUrl, guide.banner?.src ?? guide.image)],
    dateModified: guide.updatedAt,
    inLanguage: 'tr-TR',
    articleSection: GUIDES_TITLE,
    wordCount: countGuideWords(guide),
    url,
    mainEntityOfPage: { '@type': 'WebPage', '@id': url },
    author: organization,
    publisher: organization,
  }
}
