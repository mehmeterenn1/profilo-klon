import { describe, expect, it } from 'vitest'
import { isRecord, readBoolean, readIsoDate, readNumber, readString, readStringArray } from '../../utils/guards'

describe('isRecord', () => {
  it('nesneleri ve dizileri kabul eder, null ve ilkel değerleri reddeder', () => {
    expect(isRecord({ a: 1 })).toBe(true)
    expect(isRecord([])).toBe(true)
    expect(isRecord(null)).toBe(false)
    expect(isRecord(undefined)).toBe(false)
    expect(isRecord('metin')).toBe(false)
    expect(isRecord(42)).toBe(false)
  })
})

describe('ilkel okuyucular', () => {
  it('readString yalnız metni döndürür, aksi halde varsayılanı', () => {
    expect(readString('Ayşe')).toBe('Ayşe')
    expect(readString(5)).toBe('')
    expect(readString(null, 'yok')).toBe('yok')
  })

  it('readNumber sonlu olmayan sayıları reddeder', () => {
    expect(readNumber(12.5)).toBe(12.5)
    expect(readNumber(Number.NaN)).toBe(0)
    expect(readNumber(Number.POSITIVE_INFINITY, 7)).toBe(7)
    expect(readNumber('12')).toBe(0)
  })

  it('readBoolean yalnız boolean kabul eder', () => {
    expect(readBoolean(true)).toBe(true)
    expect(readBoolean('true')).toBe(false)
    expect(readBoolean(undefined, true)).toBe(true)
  })

  it('readStringArray boş ve metin olmayan öğeleri atar', () => {
    expect(readStringArray(['a', '', '  ', 3, null, 'b'])).toEqual(['a', 'b'])
    expect(readStringArray('a,b')).toEqual([])
  })
})

describe('readIsoDate', () => {
  it('ISO metnini olduğu gibi döndürür', () => {
    expect(readIsoDate('2026-01-02T03:04:05.000Z')).toBe('2026-01-02T03:04:05.000Z')
  })

  it("Firestore Timestamp benzeri nesneyi (toDate) ISO'ya çevirir", () => {
    const timestamp = { toDate: () => new Date('2026-05-06T00:00:00.000Z') }
    expect(readIsoDate(timestamp)).toBe('2026-05-06T00:00:00.000Z')
  })

  it('okunamayan değerde varsayılanı döndürür', () => {
    expect(readIsoDate({ toDate: () => new Date('geçersiz') }, 'X')).toBe('X')
    expect(readIsoDate('   ', 'X')).toBe('X')
    expect(readIsoDate(42)).toBe(new Date(0).toISOString())
  })
})
