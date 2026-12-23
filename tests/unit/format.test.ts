import { describe, expect, it } from 'vitest'
import {
  clamp,
  createOrderNumber,
  formatCardNumber,
  formatDate,
  formatExpiry,
  formatLongDate,
  formatPhone,
  formatPrice,
  getCardBrand,
  normalizeSearch,
  slugify,
} from '../../utils/format'

describe('formatPrice', () => {
  it('Profilo biçimi: ₺ ön ekli, binlik nokta, iki ondalık virgül', () => {
    expect(formatPrice(54900)).toBe('₺54.900,00')
    expect(formatPrice(99.9)).toBe('₺99,90')
    expect(formatPrice(1234567.891)).toBe('₺1.234.567,89')
    expect(formatPrice(0)).toBe('₺0,00')
  })

  it('geçersiz sayılarda ₺0,00 döner', () => {
    expect(formatPrice(Number.NaN)).toBe('₺0,00')
    expect(formatPrice(Number.POSITIVE_INFINITY)).toBe('₺0,00')
  })
})

describe('formatDate / formatLongDate', () => {
  // Öğlen (UTC) seçildi: test hangi saat diliminde çalışırsa çalışsın gün değişmez.
  const iso = '2026-12-22T12:00:00.000Z'

  it('gg.aa.yyyy biçimi', () => {
    expect(formatDate(iso)).toBe('22.12.2026')
  })

  it('saatli biçim', () => {
    expect(formatDate(iso, true)).toMatch(/^22\.12\.2026 \d{2}:\d{2}$/)
  })

  it('uzun Türkçe tarih', () => {
    expect(formatLongDate('2026-12-16T12:00:00.000Z')).toBe('16 Aralık 2026')
  })

  it('geçersiz tarihte boş metin döner', () => {
    expect(formatDate('tarih değil')).toBe('')
    expect(formatLongDate('')).toBe('')
  })
})

describe('slugify', () => {
  it('Türkçe karakterleri dönüştürür ve tire ile birleştirir', () => {
    expect(slugify('Çamaşır Makinesi')).toBe('camasir-makinesi')
    expect(slugify('Türk Kahve Makinesi')).toBe('turk-kahve-makinesi')
    expect(slugify('İĞDE ŞÖÜ ı')).toBe('igde-sou-i')
  })

  it('özel karakterleri ve baştaki/sondaki tireleri temizler', () => {
    expect(slugify('  Buzdolabı & Derin Dondurucu!  ')).toBe('buzdolabi-derin-dondurucu')
    expect(slugify('11 kg')).toBe('11-kg')
  })
})

describe('normalizeSearch', () => {
  it('Türkçe kurallarına göre küçük harfe çevirir ve kırpar', () => {
    expect(normalizeSearch('  İSTANBUL ')).toBe('istanbul')
    expect(normalizeSearch('IŞIK')).toBe('ışık')
  })
})

describe('clamp', () => {
  it('değeri aralıkta tutar', () => {
    expect(clamp(7, 1, 5)).toBe(5)
    expect(clamp(-2, 1, 5)).toBe(1)
    expect(clamp(3, 1, 5)).toBe(3)
  })
})

describe('getCardBrand', () => {
  it('kart markasını ön ekten tahmin eder', () => {
    expect(getCardBrand('4111 1111 1111 1111')).toBe('visa')
    expect(getCardBrand('5500 0000 0000 0004')).toBe('mastercard')
    expect(getCardBrand('2221 0000 0000 0009')).toBe('mastercard')
    expect(getCardBrand('9792 0300 0000 0000')).toBe('troy')
    expect(getCardBrand('3782 822463 10005')).toBe('amex')
    expect(getCardBrand('6011 1111 1111 1117')).toBe('unknown')
    expect(getCardBrand('')).toBe('unknown')
  })
})

describe('formatCardNumber', () => {
  it('dörtlü gruplar, yalnız rakam, en fazla 16 hane', () => {
    expect(formatCardNumber('4111111111111111')).toBe('4111 1111 1111 1111')
    expect(formatCardNumber('4111-1111-11')).toBe('4111 1111 11')
    expect(formatCardNumber('41111111111111119999')).toBe('4111 1111 1111 1111')
    expect(formatCardNumber('abc')).toBe('')
  })
})

describe('formatExpiry', () => {
  it('AA/YY biçimi', () => {
    expect(formatExpiry('1228')).toBe('12/28')
    expect(formatExpiry('12/2')).toBe('12/2')
    expect(formatExpiry('12')).toBe('12')
    expect(formatExpiry('123456')).toBe('12/34')
  })
})

describe('formatPhone', () => {
  it('0 5xx xxx xx xx biçimi', () => {
    expect(formatPhone('5321234567')).toBe('0532 123 45 67')
    expect(formatPhone('05321234567')).toBe('0532 123 45 67')
    expect(formatPhone('0532 123 45 67')).toBe('0532 123 45 67')
  })

  it('eksik numarayı olduğu gibi bırakır', () => {
    expect(formatPhone('0532 12')).toBe('0532 12')
  })

  it('ülke kodlu yazımları (+90, 0090, 90) aynı biçime çevirir', () => {
    expect(formatPhone('+90 532 123 45 67')).toBe('0532 123 45 67')
    expect(formatPhone('+90 (532) 123-45-67')).toBe('0532 123 45 67')
    expect(formatPhone('0090 532 123 45 67')).toBe('0532 123 45 67')
    expect(formatPhone('905321234567')).toBe('0532 123 45 67')
  })
})

describe('createOrderNumber', () => {
  it('PR-YYYYAAGG-NNNN biçiminde numara üretir', () => {
    const number = createOrderNumber(new Date(2026, 11, 22, 15, 30))
    expect(number).toMatch(/^PR-20261222-\d{4}$/)
  })
})
