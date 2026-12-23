/**
 * Form doğrulama kuralları (saf fonksiyonlar). useFormValidation composable'ı bu kuralları kullanır.
 * Global auto-import kirliliğini önlemek için tüm kurallar tek bir `rules` nesnesi altında dışa aktarılır:
 *   rules.required(), rules.email(), rules.cardNumber() ...
 * Her kural geçerli ise `true`, değilse kullanıcıya gösterilecek Türkçe hata mesajını döndürür.
 * Vitest ile test edilir: tests/unit/validators.test.ts
 */
import type { ValidationRule } from '../types'

const isEmpty = (value: unknown): boolean =>
  value === undefined || value === null || (typeof value === 'string' && value.trim() === '')

const required =
  (message = 'Bu alan zorunludur.'): ValidationRule =>
  (value) =>
    isEmpty(value) ? message : true

const email =
  (message = 'Geçerli bir e-posta adresi girin.'): ValidationRule =>
  (value) =>
    isEmpty(value) || /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(value).trim()) ? true : message

const minLength =
  (min: number, message?: string): ValidationRule =>
  (value) =>
    isEmpty(value) || String(value).trim().length >= min ? true : (message ?? `En az ${min} karakter girin.`)

const maxLength =
  (max: number, message?: string): ValidationRule =>
  (value) =>
    isEmpty(value) || String(value).trim().length <= max ? true : (message ?? `En fazla ${max} karakter girebilirsiniz.`)

/** Türkiye cep telefonu: 05xx xxx xx xx (10 hane, 5 ile başlar) */
const phoneTR =
  (message = 'Geçerli bir cep telefonu numarası girin (05xx xxx xx xx).'): ValidationRule =>
  (value) => {
    if (isEmpty(value)) return true
    const digits = String(value).replace(/\D/g, '').replace(/^90/, '').replace(/^0/, '')
    return /^5\d{9}$/.test(digits) ? true : message
  }

/** 5 haneli posta kodu */
const postalCode =
  (message = 'Posta kodu 5 haneli olmalıdır.'): ValidationRule =>
  (value) =>
    isEmpty(value) || /^\d{5}$/.test(String(value).trim()) ? true : message

/** Şifre: en az 8 karakter, en az bir harf ve bir rakam */
const password =
  (message = 'Şifre en az 8 karakter olmalı, harf ve rakam içermelidir.'): ValidationRule =>
  (value) => {
    if (isEmpty(value)) return true
    const v = String(value)
    return v.length >= 8 && /[A-Za-zÇĞİÖŞÜçğıöşü]/.test(v) && /\d/.test(v) ? true : message
  }

/** Başka bir alanla eşleşme (şifre tekrar) */
const sameAs =
  (field: string, message = 'Alanlar eşleşmiyor.'): ValidationRule =>
  (value, values) =>
    value === values[field] ? true : message

/** Onay kutusu işaretli olmalı (KVKK, sözleşme) */
const accepted =
  (message = 'Devam etmek için onaylamanız gerekir.'): ValidationRule =>
  (value) =>
    value === true ? true : message

/** Luhn algoritması ile kart numarası kontrolü */
export function luhnCheck(cardNumber: string): boolean {
  const digits = cardNumber.replace(/\D/g, '')
  if (digits.length < 13 || digits.length > 19) return false
  let sum = 0
  let double = false
  for (let i = digits.length - 1; i >= 0; i--) {
    let n = Number(digits[i])
    if (double) {
      n *= 2
      if (n > 9) n -= 9
    }
    sum += n
    double = !double
  }
  return sum % 10 === 0
}

const cardNumber =
  (message = 'Geçerli bir kart numarası girin.'): ValidationRule =>
  (value) =>
    isEmpty(value) || luhnCheck(String(value)) ? true : message

/** Son kullanma tarihi AA/YY ve geçmiş olmamalı */
const cardExpiry =
  (message = 'Geçerli bir son kullanma tarihi girin (AA/YY).', now: Date = new Date()): ValidationRule =>
  (value) => {
    if (isEmpty(value)) return true
    const match = /^(\d{2})\/(\d{2})$/.exec(String(value).trim())
    if (!match) return message
    const month = Number(match[1])
    const year = 2000 + Number(match[2])
    if (month < 1 || month > 12) return message
    const lastDay = new Date(year, month, 0, 23, 59, 59)
    return lastDay >= now ? true : 'Kartınızın son kullanma tarihi geçmiş.'
  }

const cvv =
  (message = 'CVV 3 veya 4 haneli olmalıdır.'): ValidationRule =>
  (value) =>
    isEmpty(value) || /^\d{3,4}$/.test(String(value).trim()) ? true : message

/** Yalnızca harf ve boşluk (ad/soyad) */
const personName =
  (message = 'Yalnızca harf kullanın.'): ValidationRule =>
  (value) =>
    isEmpty(value) || /^[A-Za-zÇĞİÖŞÜçğıöşü' .-]+$/.test(String(value).trim()) ? true : message

/** 1–5 arası puan */
const ratingRange =
  (message = 'Lütfen 1 ile 5 arasında puan verin.'): ValidationRule =>
  (value) =>
    typeof value === 'number' && value >= 1 && value <= 5 ? true : message

/** Tüm doğrulama kuralları — kullanım: rules.required(), rules.email('...') */
export const rules = {
  required,
  email,
  minLength,
  maxLength,
  phoneTR,
  postalCode,
  password,
  sameAs,
  accepted,
  cardNumber,
  cardExpiry,
  cvv,
  personName,
  ratingRange,
} as const
