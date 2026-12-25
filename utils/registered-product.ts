/**
 * Ürün kaydı (/account/products) — saf yardımcılar (Nuxt auto-import'una güvenmez; Vitest:
 * tests/unit/registered-product.test.ts). Tarihler YYYY-MM-DD takvim günüdür; "bugün" parametre olarak verilir.
 */
import type { RegisteredProduct } from '../types'
import { isRecord, readIsoDate, readString } from './guards'

/** Bir üyenin en çok kayıt sayısı (dizi, kullanıcı belgesinin içinde durur) */
export const MAX_REGISTERED_PRODUCTS = 20
export const MIN_PURCHASE_DATE = '2000-01-01'
/** Garanti sayfasındaki "en az 2 yıl" */
const WARRANTY_YEARS = 2

/** Biçimi doğru ve takvimde gerçekten var olan gün mü? ("2026-02-30" değildir) */
function isCalendarDay(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const date = new Date(`${value}T00:00:00.000Z`)
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value)
}

function readRegisteredProduct(value: unknown): RegisteredProduct | null {
  if (!isRecord(value)) return null
  const productId = readString(value.productId).trim()
  const name = readString(value.name).trim()
  const purchaseDate = readString(value.purchaseDate)
  if (!productId || !name || !isCalendarDay(purchaseDate)) return null
  return { productId, name, image: readString(value.image), purchaseDate, registeredAt: readIsoDate(value.registeredAt) }
}

/** Firestore dizisini doğrular: bozuk kayıt atlanır, aynı ürün bir kez alınır; en son kaydedilen başta */
export function parseRegisteredProducts(value: unknown): RegisteredProduct[] {
  if (!Array.isArray(value)) return []
  const entries: unknown[] = value
  const byId = new Map<string, RegisteredProduct>()
  for (const entry of entries) {
    const product = readRegisteredProduct(entry)
    if (product && !byId.has(product.productId)) byId.set(product.productId, product)
  }
  return [...byId.values()].sort((a, b) => b.registeredAt.localeCompare(a.registeredAt))
}

/** Garantinin son günü; geçersiz tarihte '' */
export function warrantyEndDate(purchaseDate: string): string {
  if (!isCalendarDay(purchaseDate)) return ''
  const end = `${Number(purchaseDate.slice(0, 4)) + WARRANTY_YEARS}${purchaseDate.slice(4)}`
  // 29 Şubat'ın 2 yıl sonrası artık yıl değildir
  return isCalendarDay(end) ? end : end.replace(/29$/, '28')
}

/** Garanti sürüyor mu? Son gün dahildir */
export function isUnderWarranty(purchaseDate: string, today: string): boolean {
  return today <= warrantyEndDate(purchaseDate)
}

/** Satın alma tarihi kuralı; geçerliyse null */
export function getPurchaseDateError(value: string, today: string): string | null {
  if (value === '') return 'Lütfen satın alma tarihini seçin.'
  if (!isCalendarDay(value)) return 'Geçerli bir tarih seçin.'
  if (value > today) return 'Satın alma tarihi gelecekte olamaz.'
  if (value < MIN_PURCHASE_DATE) return 'Satın alma tarihi 2000 yılından eski olamaz.'
  return null
}
