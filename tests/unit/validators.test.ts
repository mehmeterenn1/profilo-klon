import { describe, expect, it } from 'vitest'
import { DEMO_CARD_NUMBER, DEMO_DECLINED_CARD_NUMBER } from '../../utils/constants'
import { luhnCheck, rules } from '../../utils/validators'

/** Kurallar ikinci parametre olarak tüm form değerlerini alır */
const NO_VALUES: Record<string, unknown> = {}

describe('rules.required', () => {
  const rule = rules.required()

  it('boş değerleri reddeder', () => {
    expect(rule('', NO_VALUES)).toBe('Bu alan zorunludur.')
    expect(rule('   ', NO_VALUES)).toBe('Bu alan zorunludur.')
    expect(rule(null, NO_VALUES)).toBe('Bu alan zorunludur.')
    expect(rule(undefined, NO_VALUES)).toBe('Bu alan zorunludur.')
  })

  it('dolu değerleri kabul eder (0 ve false dahil)', () => {
    expect(rule('Ayşe', NO_VALUES)).toBe(true)
    expect(rule(0, NO_VALUES)).toBe(true)
    expect(rule(false, NO_VALUES)).toBe(true)
  })

  it('özel mesaj kullanır', () => {
    expect(rules.required('Adınızı girin.')('', NO_VALUES)).toBe('Adınızı girin.')
  })
})

describe('rules.email', () => {
  const rule = rules.email()

  it('geçerli e-postaları kabul eder', () => {
    expect(rule('ali@example.com', NO_VALUES)).toBe(true)
    expect(rule('  ayse.yilmaz@profiloklon.example ', NO_VALUES)).toBe(true)
  })

  it('geçersiz e-postaları reddeder', () => {
    expect(rule('ali@', NO_VALUES)).toBe('Geçerli bir e-posta adresi girin.')
    expect(rule('ali@example.c', NO_VALUES)).toBe('Geçerli bir e-posta adresi girin.')
    expect(rule('ali veli@example.com', NO_VALUES)).toBe('Geçerli bir e-posta adresi girin.')
  })

  it('boş değeri zorunluluk kuralına bırakır', () => {
    expect(rule('', NO_VALUES)).toBe(true)
  })
})

describe('rules.minLength / rules.maxLength', () => {
  it('en az karakter sayısını (kırpılmış) denetler', () => {
    const rule = rules.minLength(3)
    expect(rule('ab', NO_VALUES)).toBe('En az 3 karakter girin.')
    expect(rule('  ab  ', NO_VALUES)).toBe('En az 3 karakter girin.')
    expect(rule('abc', NO_VALUES)).toBe(true)
    expect(rule('', NO_VALUES)).toBe(true)
  })

  it('en fazla karakter sayısını denetler', () => {
    const rule = rules.maxLength(5)
    expect(rule('abcdef', NO_VALUES)).toBe('En fazla 5 karakter girebilirsiniz.')
    expect(rule('abcde', NO_VALUES)).toBe(true)
    expect(rules.maxLength(2, 'Çok uzun.')('abc', NO_VALUES)).toBe('Çok uzun.')
  })
})

describe('rules.phoneTR', () => {
  const rule = rules.phoneTR()
  const message = 'Geçerli bir cep telefonu numarası girin (05xx xxx xx xx).'

  it('Türkiye cep telefonlarını kabul eder', () => {
    expect(rule('0555 000 45 67', NO_VALUES)).toBe(true)
    expect(rule('5550004567', NO_VALUES)).toBe(true)
    expect(rule('+90 555 000 45 67', NO_VALUES)).toBe(true)
  })

  it('sabit hat ve eksik numarayı reddeder', () => {
    expect(rule('0212 000 45 67', NO_VALUES)).toBe(message)
    expect(rule('0555 000 45', NO_VALUES)).toBe(message)
  })
})

describe('rules.postalCode', () => {
  const rule = rules.postalCode()

  it('5 haneli posta kodu', () => {
    expect(rule('34710', NO_VALUES)).toBe(true)
    expect(rule('3471', NO_VALUES)).toBe('Posta kodu 5 haneli olmalıdır.')
    expect(rule('3471a', NO_VALUES)).toBe('Posta kodu 5 haneli olmalıdır.')
  })
})

describe('rules.password', () => {
  const rule = rules.password()
  const message = 'Şifre en az 8 karakter olmalı, harf ve rakam içermelidir.'

  it('en az 8 karakter, harf ve rakam', () => {
    expect(rule('profilo2026', NO_VALUES)).toBe(true)
    expect(rule('Şifre1234', NO_VALUES)).toBe(true)
  })

  it('kısa, harfsiz veya rakamsız şifreyi reddeder', () => {
    expect(rule('abc123', NO_VALUES)).toBe(message)
    expect(rule('abcdefgh', NO_VALUES)).toBe(message)
    expect(rule('12345678', NO_VALUES)).toBe(message)
  })
})

describe('rules.sameAs', () => {
  const rule = rules.sameAs('password', 'Şifreler eşleşmiyor.')

  it('diğer alanla eşleşmeyi denetler', () => {
    expect(rule('gizli123', { password: 'gizli123' })).toBe(true)
    expect(rule('gizli124', { password: 'gizli123' })).toBe('Şifreler eşleşmiyor.')
  })
})

describe('rules.accepted', () => {
  const rule = rules.accepted()

  it('yalnız true değerini kabul eder', () => {
    expect(rule(true, NO_VALUES)).toBe(true)
    expect(rule(false, NO_VALUES)).toBe('Devam etmek için onaylamanız gerekir.')
    expect(rule('true', NO_VALUES)).toBe('Devam etmek için onaylamanız gerekir.')
  })
})

describe('luhnCheck', () => {
  it('Luhn algoritması', () => {
    expect(luhnCheck('4111 1111 1111 1111')).toBe(true)
    expect(luhnCheck('4111 1111 1111 1112')).toBe(false)
    expect(luhnCheck('5500-0000-0000-0004')).toBe(true)
    expect(luhnCheck('3782 822463 10005')).toBe(true)
  })

  it('13–19 hane dışını reddeder', () => {
    // 79927398713 Luhn açısından geçerlidir ama kart numarası için çok kısadır (11 hane)
    expect(luhnCheck('79927398713')).toBe(false)
    expect(luhnCheck('0')).toBe(false)
    expect(luhnCheck('4111 1111 1111')).toBe(false)
    expect(luhnCheck('4111 1111 1111 1111 1111')).toBe(false)
  })

  it('demo test kartları Luhn açısından geçerlidir', () => {
    expect(luhnCheck(DEMO_CARD_NUMBER)).toBe(true)
    expect(luhnCheck(DEMO_DECLINED_CARD_NUMBER)).toBe(true)
  })
})

describe('rules.cardNumber', () => {
  const rule = rules.cardNumber()

  it('Luhn geçerliliğini denetler', () => {
    expect(rule('4111 1111 1111 1111', NO_VALUES)).toBe(true)
    expect(rule('4111 1111 1111 1112', NO_VALUES)).toBe('Geçerli bir kart numarası girin.')
    expect(rule('', NO_VALUES)).toBe(true)
  })
})

describe('rules.cardExpiry', () => {
  // Sabit "şimdi": 22 Aralık 2026 — test sonuçları çalıştırma tarihine bağlı değildir.
  const now = new Date(2026, 11, 22, 12, 0, 0)
  const rule = rules.cardExpiry(undefined, now)
  const formatMessage = 'Geçerli bir son kullanma tarihi girin (AA/YY).'

  it('içinde bulunulan ay ve gelecek tarihler geçerlidir', () => {
    expect(rule('12/26', NO_VALUES)).toBe(true)
    expect(rule('01/27', NO_VALUES)).toBe(true)
    expect(rule('08/31', NO_VALUES)).toBe(true)
  })

  it('geçmiş tarih reddedilir', () => {
    expect(rule('11/26', NO_VALUES)).toBe('Kartınızın son kullanma tarihi geçmiş.')
    expect(rule('12/25', NO_VALUES)).toBe('Kartınızın son kullanma tarihi geçmiş.')
  })

  it('biçim ve ay aralığı denetlenir', () => {
    expect(rule('13/27', NO_VALUES)).toBe(formatMessage)
    expect(rule('00/27', NO_VALUES)).toBe(formatMessage)
    expect(rule('1/27', NO_VALUES)).toBe(formatMessage)
    expect(rule('1227', NO_VALUES)).toBe(formatMessage)
  })

  it('boş değeri zorunluluk kuralına bırakır', () => {
    expect(rule('', NO_VALUES)).toBe(true)
  })
})

describe('rules.cvv', () => {
  const rule = rules.cvv()

  it('3 veya 4 hane', () => {
    expect(rule('123', NO_VALUES)).toBe(true)
    expect(rule('1234', NO_VALUES)).toBe(true)
    expect(rule('12', NO_VALUES)).toBe('CVV 3 veya 4 haneli olmalıdır.')
    expect(rule('12a', NO_VALUES)).toBe('CVV 3 veya 4 haneli olmalıdır.')
  })
})

describe('rules.personName', () => {
  const rule = rules.personName()

  it('harf, boşluk, kesme ve tireyi kabul eder', () => {
    expect(rule('Ayşe Nur', NO_VALUES)).toBe(true)
    expect(rule("O'Neil-Şahin", NO_VALUES)).toBe(true)
  })

  it('rakam içeren adı reddeder', () => {
    expect(rule('Ali3', NO_VALUES)).toBe('Yalnızca harf kullanın.')
  })
})

describe('rules.ratingRange', () => {
  const rule = rules.ratingRange()

  it('1–5 arası sayı', () => {
    expect(rule(1, NO_VALUES)).toBe(true)
    expect(rule(5, NO_VALUES)).toBe(true)
    expect(rule(0, NO_VALUES)).toBe('Lütfen 1 ile 5 arasında puan verin.')
    expect(rule(6, NO_VALUES)).toBe('Lütfen 1 ile 5 arasında puan verin.')
    expect(rule('3', NO_VALUES)).toBe('Lütfen 1 ile 5 arasında puan verin.')
  })
})
