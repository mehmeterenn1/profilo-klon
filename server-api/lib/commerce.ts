/**
 * Ödeme yardımcıları (simülasyon) — taksit hesabı ve iletişim formu doğrulaması. Saf fonksiyonlar.
 */
import type { ContactInput, InstallmentOption } from '../../types'

export const INSTALLMENT_MONTHS = [1, 2, 3, 6, 9, 12] as const
/** 1-3 ay vade farksız; daha uzun vadelerde ay başına %1,5 (basit vade farkı: 6 ay → %9, 12 ay → %18) */
export const INSTALLMENT_FREE_MONTHS = 3
export const INSTALLMENT_MONTHLY_RATE = 0.015

const roundMoney = (value: number): number => Math.round(value * 100) / 100

export function calculateInstallments(amount: number): InstallmentOption[] {
  return INSTALLMENT_MONTHS.map((months) => {
    const rate = months <= INSTALLMENT_FREE_MONTHS ? 0 : INSTALLMENT_MONTHLY_RATE * months
    const total = roundMoney(amount * (1 + rate))
    return {
      months,
      monthly: roundMoney(total / months),
      total,
      label: months === 1 ? 'Peşin' : `${months} Taksit`,
    }
  })
}

// ─────────────────────────────────────────────────────────────────────────────
// İletişim formu
// ─────────────────────────────────────────────────────────────────────────────

export const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/
export const MOBILE_PATTERN = /^05\d{9}$/

/** "+90 (555) 000-45-67", "0555 000 45 67", "5550004567" → "05550004567" (biçim tanınmazsa sadeleştirilmiş hali) */
export function normalizeTrMobile(input: string): string {
  let digits = input.replace(/[\s().-]/g, '')
  if (digits.startsWith('+90')) digits = `0${digits.slice(3)}`
  else if (digits.startsWith('90') && digits.length === 12) digits = `0${digits.slice(2)}`
  else if (digits.startsWith('5') && digits.length === 10) digits = `0${digits}`
  return digits
}

export function readText(value: unknown): string {
  return typeof value === 'string' ? value.trim() : ''
}

export type ContactValidation = { ok: true; value: ContactInput } | { ok: false; details: Record<string, string> }

/**
 * POST /api/contact gövdesini doğrular. Hatalar alan → Türkçe mesaj sözlüğü olarak döner (422 details).
 * Kurallar: ad ≥ 2, geçerli e-posta, telefon isteğe bağlı ama verilirse 05xxxxxxxxx, konu zorunlu,
 * mesaj 10-2000 karakter, kvkkAccepted === true.
 */
export function validateContactInput(body: Record<string, unknown>): ContactValidation {
  const details: Record<string, string> = {}

  const name = readText(body.name)
  if (name.length < 2) details.name = 'Ad soyad en az 2 karakter olmalıdır.'
  else if (name.length > 100) details.name = 'Ad soyad en fazla 100 karakter olabilir.'

  const email = readText(body.email)
  if (email === '') details.email = 'E-posta adresi zorunludur.'
  else if (email.length > 254 || !EMAIL_PATTERN.test(email)) details.email = 'Geçerli bir e-posta adresi girin.'

  let phone = ''
  if (body.phone !== undefined && body.phone !== null && typeof body.phone !== 'string') {
    details.phone = 'Telefon numarası metin olarak gönderilmelidir.'
  } else {
    const rawPhone = readText(body.phone)
    if (rawPhone !== '') {
      phone = normalizeTrMobile(rawPhone)
      if (!MOBILE_PATTERN.test(phone)) details.phone = 'Geçerli bir cep telefonu numarası girin (05xx xxx xx xx).'
    }
  }

  const subject = readText(body.subject)
  if (subject === '') details.subject = 'Lütfen bir konu seçin.'
  else if (subject.length > 120) details.subject = 'Konu en fazla 120 karakter olabilir.'

  const message = readText(body.message)
  if (message.length < 10) details.message = 'Mesajınız en az 10 karakter olmalıdır.'
  else if (message.length > 2000) details.message = 'Mesajınız en fazla 2000 karakter olabilir.'

  if (body.kvkkAccepted !== true) details.kvkkAccepted = 'Devam etmek için KVKK aydınlatma metnini onaylamanız gerekir.'

  if (Object.keys(details).length > 0) return { ok: false, details }
  return { ok: true, value: { name, email, phone, subject, message, kvkkAccepted: true } }
}
