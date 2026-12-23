/**
 * Güvenilmeyen veriyi (Firestore belgeleri, web depolaması) tip güvenli okumak için saf yardımcılar.
 * Nuxt auto-import'una güvenmez: services/ ve utils/ göreli import ile kullanır (Vitest: tests/unit/guards.test.ts).
 */

/** Nesne mi? (null hariç; diziler de nesne sayılır — alan okumaları undefined döner) */
export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

export function readString(value: unknown, fallback = ''): string {
  return typeof value === 'string' ? value : fallback
}

/** Sonlu sayı; NaN / Infinity / sayı olmayan değerlerde `fallback` */
export function readNumber(value: unknown, fallback = 0): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback
}

export function readBoolean(value: unknown, fallback = false): boolean {
  return typeof value === 'boolean' ? value : fallback
}

/** Dizideki boş olmayan metinler (dizi değilse boş liste) */
export function readStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) return []
  const entries: unknown[] = value
  return entries.filter((entry): entry is string => typeof entry === 'string' && entry.trim() !== '')
}

/** ISO tarih metni; Firestore Timestamp (toDate()) gelirse ISO'ya çevrilir, okunamazsa `fallback` */
export function readIsoDate(value: unknown, fallback = new Date(0).toISOString()): string {
  if (typeof value === 'string' && value.trim() !== '') return value
  if (isRecord(value) && typeof value.toDate === 'function') {
    const date: unknown = value.toDate()
    if (date instanceof Date && !Number.isNaN(date.getTime())) return date.toISOString()
  }
  return fallback
}
