/**
 * Biçimlendirme yardımcıları (saf fonksiyonlar — Nuxt tarafından otomatik import edilir).
 * Vitest ile test edilir: tests/unit/format.test.ts
 */
import type { CardBrand } from '../types'

const priceFormatter = new Intl.NumberFormat('tr-TR', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
})

/** 54900 → "₺54.900,00" (Profilo biçimi: ₺ ön ekli, iki ondalık) */
export function formatPrice(amount: number): string {
  return `₺${priceFormatter.format(Number.isFinite(amount) ? amount : 0)}`
}

/** ISO tarih → "30.03.2026" */
export function formatDate(iso: string, withTime = false): string {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return ''
  return new Intl.DateTimeFormat('tr-TR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    ...(withTime ? { hour: '2-digit', minute: '2-digit' } : {}),
  }).format(date)
}

/** ISO tarih → "16 Aralık 2026" */
export function formatLongDate(iso: string): string {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return ''
  return new Intl.DateTimeFormat('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' }).format(date)
}

const TR_CHAR_MAP: Record<string, string> = {
  ç: 'c',
  ğ: 'g',
  ı: 'i',
  i: 'i',
  ö: 'o',
  ş: 's',
  ü: 'u',
  Ç: 'c',
  Ğ: 'g',
  I: 'i',
  İ: 'i',
  Ö: 'o',
  Ş: 's',
  Ü: 'u',
}

/** "Çamaşır Makinesi" → "camasir-makinesi" */
export function slugify(text: string): string {
  return text
    .split('')
    .map((ch) => TR_CHAR_MAP[ch] ?? ch)
    .join('')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

/** Türkçe büyük/küçük harf duyarsız arama için normalize eder */
export function normalizeSearch(text: string): string {
  return text.toLocaleLowerCase('tr-TR').normalize('NFC').trim()
}

export function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max)
}

/** Kart numarasından marka tahmini (yalnızca görsel amaçlı) */
export function getCardBrand(cardNumber: string): CardBrand {
  const digits = cardNumber.replace(/\D/g, '')
  if (/^4/.test(digits)) return 'visa'
  if (/^(5[1-5]|2[2-7])/.test(digits)) return 'mastercard'
  if (/^9792/.test(digits)) return 'troy'
  if (/^3[47]/.test(digits)) return 'amex'
  return 'unknown'
}

/** "4111111111111111" → "4111 1111 1111 1111" */
export function formatCardNumber(value: string): string {
  return value
    .replace(/\D/g, '')
    .slice(0, 16)
    .replace(/(\d{4})(?=\d)/g, '$1 ')
}

/** "1228" → "12/28" */
export function formatExpiry(value: string): string {
  const digits = value.replace(/\D/g, '').slice(0, 4)
  return digits.length > 2 ? `${digits.slice(0, 2)}/${digits.slice(2)}` : digits
}

/** "5550004567" → "0555 000 45 67" (ülke kodlu "+90 555 …" / "0090 555 …" yazımları da; rules.phoneTR ile uyumlu) */
export function formatPhone(value: string): string {
  const digits = value
    .replace(/\D/g, '')
    .replace(/^0+/, '')
    .replace(/^90(?=\d{10}$)/, '')
    .slice(0, 10)
  if (digits.length < 10) return value
  return `0${digits.slice(0, 3)} ${digits.slice(3, 6)} ${digits.slice(6, 8)} ${digits.slice(8, 10)}`
}

/** Sipariş numarası üretimi: "PR-20261222-4821" */
export function createOrderNumber(date = new Date()): string {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  const rand = Math.floor(1000 + Math.random() * 9000)
  return `PR-${y}${m}${d}-${rand}`
}
