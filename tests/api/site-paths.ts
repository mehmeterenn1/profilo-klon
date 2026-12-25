/**
 * İçerik testlerinin ortak denetimleri: veri dosyalarındaki görsel ve bağlantılar gerçekten var mı?
 */
import { existsSync, readFileSync } from 'node:fs'
import { expect } from 'vitest'
import { catalog } from '../../server-api/lib/data'
import { guideCatalog } from '../../server-api/lib/guides'
import { spotlightCatalog } from '../../server-api/lib/spotlights'
import { isApplicationType } from '../../utils/application'
import type { GuideImage } from '../../types'

const PUBLIC_DIR = new URL('../../public/', import.meta.url)
const PAGES_DIR = new URL('../../pages/', import.meta.url)

/** Dinamik sayfalar: ilk yol parçası → o adresin veride karşılığı var mı? */
const DYNAMIC_PAGES: Record<string, (param: string) => boolean> = {
  applications: isApplicationType,
  brand: (slug) => catalog.brandBySlug.has(slug),
  'buying-guides': (slug) => guideCatalog.guideBySlug.has(slug),
  campaigns: (slug) => catalog.campaignBySlug.has(slug),
  category: (slug) => catalog.categoryBySlug.has(slug),
  product: (id) => catalog.productById.has(id),
  spotlight: (slug) => spotlightCatalog.pageBySlug.has(slug),
}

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
export function expectRealImage(image: GuideImage, where: string): void {
  expect(image.src.startsWith('/images/'), where).toBe(true)
  const file = new URL(image.src.slice(1), PUBLIC_DIR)
  expect(existsSync(file), `${where}: ${image.src}`).toBe(true)
  expect(webpSize(file), `${where}: ${image.src}`).toEqual({ width: image.width, height: image.height })
  expect(image.alt.trim().length, `${where}: ${image.src}`).toBeGreaterThanOrEqual(10)
}

/** Site içi adres bir sayfaya çıkıyor mu? (sorgu ve çapa dikkate alınmaz) */
export function isSitePath(to: string): boolean {
  const path = to.replace(/[?#].*$/, '')
  if (path === '/') return true
  const [section = '', param, ...rest] = path.slice(1).split('/')
  if (param !== undefined && rest.length === 0 && Object.hasOwn(DYNAMIC_PAGES, section)) return DYNAMIC_PAGES[section]?.(param) ?? false
  return [`${path.slice(1)}.vue`, `${path.slice(1)}/index.vue`].some((file) => existsSync(new URL(file, PAGES_DIR)))
}
