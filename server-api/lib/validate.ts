/**
 * İçerik dosyalarının (guides.json, spotlights.json, press.json) ortak yapısal doğrulama yardımcıları.
 * Assertion fonksiyonlarıdır: geçersiz değerde dosya ve alan yolunu söyleyen bir hata fırlatır, geçerliyse tipi daraltır
 * (`any` / tip zorlaması yok). Sunucu bozuk veriyle başlamaz.
 */
import type { GuideImage, GuideLink } from '../../types'
import { isRecord } from './http'

/** Slug ve bölüm kimliği biçimi: küçük harf, rakam ve tek tire (ör. camasir-makinesi-secimi) */
export const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/

export function fail(where: string, expected: string): never {
  throw new Error(`Veri dosyası hatalı: ${where} → ${expected} bekleniyordu.`)
}

export function record(value: unknown, where: string): Record<string, unknown> {
  if (!isRecord(value)) fail(where, 'nesne')
  return value
}

export function nonEmpty(value: unknown, where: string): asserts value is string {
  if (typeof value !== 'string' || value.trim() === '') fail(where, 'boş olmayan metin')
}

/** Boş olmayan ve en fazla `max` karakterlik metin */
export function shortText(value: unknown, where: string, max: number): asserts value is string {
  nonEmpty(value, where)
  if (value.length > max) fail(where, `en fazla ${max} karakterlik metin`)
}

export function positiveInt(value: unknown, where: string): asserts value is number {
  if (typeof value !== 'number' || !Number.isSafeInteger(value) || value < 1) fail(where, 'pozitif tam sayı')
}

export function slugLike(value: unknown, where: string): asserts value is string {
  if (typeof value !== 'string' || !SLUG_PATTERN.test(value)) fail(where, 'küçük harf, rakam ve tireden oluşan kimlik')
}

/** Boş olmayan metin dizisi (`allowEmpty`: boş dizi de kabul) */
export function textList(value: unknown, where: string, allowEmpty = false): asserts value is string[] {
  if (!Array.isArray(value) || (!allowEmpty && value.length === 0)) fail(where, allowEmpty ? 'metin dizisi' : 'en az bir öğeli metin dizisi')
  value.forEach((item: unknown, index: number) => nonEmpty(item, `${where}[${index}]`))
}

/** Boş olmayan dizi: her öğe `parse` ile dönüştürülür (öğe yolu `where[index]`) */
export function mapList<T>(value: unknown, where: string, parse: (item: unknown, where: string) => T): T[] {
  if (!Array.isArray(value) || value.length === 0) fail(where, 'en az bir öğeli dizi')
  return value.map((item: unknown, index: number) => parse(item, `${where}[${index}]`))
}

/** YYYY-MM-DD biçiminde ve takvimde gerçekten var olan tarih (ör. 2026-02-30 reddedilir) */
export function isoDate(value: unknown, where: string): asserts value is string {
  if (typeof value !== 'string' || !DATE_PATTERN.test(value)) fail(where, 'YYYY-MM-DD biçiminde tarih')
  const parsed = new Date(`${value}T00:00:00Z`)
  if (Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== value) fail(where, 'geçerli bir takvim tarihi')
}

/** Yalnız site içi yol: "/" ile başlar, "//" (protokolsüz dış adres) ile başlamaz */
export function sitePath(value: unknown, where: string): asserts value is string {
  nonEmpty(value, where)
  if (!value.startsWith('/') || value.startsWith('//')) fail(where, '"/" ile başlayan site içi yol')
}

export function parseLink(value: unknown, where: string): GuideLink {
  const r = record(value, where)
  nonEmpty(r.label, `${where}.label`)
  sitePath(r.to, `${where}.to`)
  return { label: r.label, to: r.to }
}

export function imagePath(value: unknown, where: string): asserts value is string {
  nonEmpty(value, where)
  if (!value.startsWith('/images/')) fail(where, '/images/ ile başlayan görsel yolu')
}

/** public/images altındaki görsel + gerçek piksel boyutu; `alt` metin olmalıdır (süs görselinde boş olabilir) */
export function parseImage(value: unknown, where: string): GuideImage {
  const r = record(value, where)
  imagePath(r.src, `${where}.src`)
  if (typeof r.alt !== 'string') fail(`${where}.alt`, 'metin (süs görselinde boş metin)')
  positiveInt(r.width, `${where}.width`)
  positiveInt(r.height, `${where}.height`)
  return { src: r.src, alt: r.alt, width: r.width, height: r.height }
}

/** Dosya genelinde benzersiz alan: yinelenen değer açıklayıcı hata verir */
export function assertUnique<T>(items: readonly T[], pick: (item: T) => string | number, file: string, label: string): void {
  const seen = new Set<string | number>()
  for (const item of items) {
    const value = pick(item)
    if (seen.has(value)) throw new Error(`Veri dosyası hatalı: ${file} içinde yinelenen ${label} "${value}".`)
    seen.add(value)
  }
}
