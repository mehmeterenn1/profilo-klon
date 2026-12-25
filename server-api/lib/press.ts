/**
 * Basın bültenleri — `server-api/data/press.json` dosyasını bir kez okur ve doğrular (metinler eğitim amaçlı örnektir).
 * Bültenler yeniden eskiye sıralanır; aylık aralık süzgeci saf fonksiyondur.
 */
import { readFileSync } from 'node:fs'
import type { PressRelease } from '../../types'
import { DATA_DIR } from './data'
import { assertUnique, isoDate, mapList, nonEmpty, parseLink, record, slugLike, textList } from './validate'

export const PRESS_FILE = 'press.json'

/** Bülten arama sınırı: "YYYY-MM" (ay 01–12) */
export const PRESS_MONTH_PATTERN = /^\d{4}-(?:0[1-9]|1[0-2])$/

function parseRelease(value: unknown, where: string): PressRelease {
  const r = record(value, where)
  slugLike(r.slug, `${where}.slug`)
  const at = `${where} (${r.slug})`
  isoDate(r.date, `${at}.date`)
  nonEmpty(r.title, `${at}.title`)
  textList(r.paragraphs, `${at}.paragraphs`)
  const release: PressRelease = { slug: r.slug, date: r.date, title: r.title, paragraphs: [...r.paragraphs] }
  if (r.link !== undefined) release.link = parseLink(r.link, `${at}.link`)
  return release
}

/** Ham JSON'u doğrular; yeniden eskiye sıralı bülten listesi döndürür */
export function parsePressReleases(raw: unknown, file = PRESS_FILE): PressRelease[] {
  const releases = mapList(raw, file, parseRelease)
  assertUnique(releases, (release) => release.slug, file, 'slug')
  return releases.sort((a, b) => b.date.localeCompare(a.date))
}

/** `from` ve `to` ayları (YYYY-MM) dahil; verilmeyen sınır uygulanmaz */
export function filterPressReleases(releases: readonly PressRelease[], from?: string, to?: string): PressRelease[] {
  return releases.filter((release) => {
    const month = release.date.slice(0, 7)
    return (from === undefined || month >= from) && (to === undefined || month <= to)
  })
}

/** Bülten bulunan yıllar (yeniden eskiye, tekil) */
export function pressYears(releases: readonly PressRelease[]): number[] {
  return [...new Set(releases.map((release) => Number(release.date.slice(0, 4))))].sort((a, b) => b - a)
}

export function loadPressReleases(dir: URL = DATA_DIR): PressRelease[] {
  let raw: unknown
  try {
    raw = JSON.parse(readFileSync(new URL(PRESS_FILE, dir), 'utf8'))
  } catch (cause) {
    throw new Error(`Veri dosyası okunamadı: server-api/data/${PRESS_FILE}`, { cause })
  }
  return parsePressReleases(raw)
}

export const pressReleases: PressRelease[] = loadPressReleases()
