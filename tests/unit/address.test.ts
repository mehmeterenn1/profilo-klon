import { describe, expect, it } from 'vitest'
import type { Address, AddressInput } from '../../types'
import {
  isSameAddress,
  normalizeAddressInput,
  readAddressSnapshot,
  readAddressType,
  sortAddresses,
  toAddressSnapshot,
} from '../../utils/address'

const ADDRESS: Address = {
  id: 'adr-1',
  userId: 'u-1',
  title: 'Ev',
  type: 'individual',
  firstName: 'Ayşe',
  lastName: 'Yılmaz',
  phone: '0532 000 00 00',
  city: 'İstanbul',
  district: 'Kadıköy',
  neighborhood: 'Moda',
  addressLine: 'Örnek Sk. No: 1 D: 2',
  postalCode: '34710',
  companyName: '',
  taxOffice: '',
  taxNumber: '',
  isDefault: false,
  createdAt: '2026-01-01T00:00:00.000Z',
}

describe('readAddressType', () => {
  it("yalnız 'corporate' kurumsal sayılır", () => {
    expect(readAddressType('corporate')).toBe('corporate')
    expect(readAddressType('individual')).toBe('individual')
    expect(readAddressType('bilinmeyen')).toBe('individual')
    expect(readAddressType(undefined)).toBe('individual')
  })
})

describe('readAddressSnapshot', () => {
  it('nesne olmayan veride null döner', () => {
    expect(readAddressSnapshot(null)).toBeNull()
    expect(readAddressSnapshot('adres')).toBeNull()
  })

  it('açık adres veya il eksikse null döner', () => {
    expect(readAddressSnapshot({ ...ADDRESS, addressLine: '' })).toBeNull()
    expect(readAddressSnapshot({ ...ADDRESS, city: '' })).toBeNull()
  })

  it('eksik metin alanlarını boş metinle doldurur, geçersiz türü bireysele çevirir', () => {
    const snapshot = readAddressSnapshot({ city: 'Ankara', addressLine: 'Atatürk Blv. 1', type: 'xyz', phone: 5 })
    expect(snapshot).not.toBeNull()
    expect(snapshot?.type).toBe('individual')
    expect(snapshot?.phone).toBe('')
    expect(snapshot?.firstName).toBe('')
  })
})

describe('toAddressSnapshot', () => {
  it('kullanıcı, varsayılan ve tarih alanlarını kopyalamaz; geri okunduğunda aynı kalır', () => {
    const snapshot = toAddressSnapshot(ADDRESS)
    expect(snapshot).not.toHaveProperty('userId')
    expect(snapshot).not.toHaveProperty('isDefault')
    expect(snapshot).not.toHaveProperty('createdAt')
    expect(readAddressSnapshot(JSON.parse(JSON.stringify(snapshot)))).toEqual(snapshot)
  })
})

describe('normalizeAddressInput', () => {
  const input: AddressInput = {
    title: '  İş  ',
    type: 'individual',
    firstName: ' Burak ',
    lastName: ' Demir ',
    phone: ' 0533 111 22 33 ',
    city: ' İzmir ',
    district: ' Konak ',
    neighborhood: ' Alsancak ',
    addressLine: ' Kıbrıs Şehitleri Cd. 10 ',
    postalCode: ' 35220 ',
    companyName: ' Demir Ltd. ',
    taxOffice: ' Konak ',
    taxNumber: ' 1234567890 ',
    isDefault: true,
  }

  it('metinleri kırpar ve bireysel adreste kurumsal alanları boşaltır', () => {
    const normalized = normalizeAddressInput(input)
    expect(normalized.title).toBe('İş')
    expect(normalized.addressLine).toBe('Kıbrıs Şehitleri Cd. 10')
    expect(normalized.companyName).toBe('')
    expect(normalized.taxOffice).toBe('')
    expect(normalized.taxNumber).toBe('')
    expect(normalized.isDefault).toBe(true)
  })

  it('kurumsal adreste vergi bilgilerini korur', () => {
    const normalized = normalizeAddressInput({ ...input, type: 'corporate' })
    expect(normalized.type).toBe('corporate')
    expect(normalized.companyName).toBe('Demir Ltd.')
    expect(normalized.taxNumber).toBe('1234567890')
  })
})

describe('sortAddresses', () => {
  it('varsayılan adresi öne, sonra en yeniyi alır ve girdiyi değiştirmez', () => {
    const older: Address = { ...ADDRESS, id: 'eski', createdAt: '2026-01-01T00:00:00.000Z' }
    const newer: Address = { ...ADDRESS, id: 'yeni', createdAt: '2026-03-01T00:00:00.000Z' }
    const fallbackDefault: Address = { ...ADDRESS, id: 'varsayilan', isDefault: true, createdAt: '2025-06-01T00:00:00.000Z' }
    const list = [older, newer, fallbackDefault]
    expect(sortAddresses(list).map((address) => address.id)).toEqual(['varsayilan', 'yeni', 'eski'])
    expect(list.map((address) => address.id)).toEqual(['eski', 'yeni', 'varsayilan'])
  })
})

describe('isSameAddress', () => {
  it('kırpılmış/harf duyarsız aynı içerikte true döner; kimlik, tarih ve varsayılan bayrağı önemsenmez', () => {
    const retry: AddressInput = {
      ...ADDRESS,
      title: '  ev ',
      addressLine: 'örnek  sk. no: 1 d: 2',
      isDefault: true,
    }
    expect(isSameAddress(ADDRESS, retry)).toBe(true)
  })

  it('herhangi bir içerik alanı farklıysa false döner', () => {
    expect(isSameAddress(ADDRESS, { ...ADDRESS, addressLine: 'Örnek Sk. No: 3' })).toBe(false)
    expect(isSameAddress(ADDRESS, { ...ADDRESS, phone: '0532 000 00 01' })).toBe(false)
    expect(isSameAddress(ADDRESS, { ...ADDRESS, type: 'corporate', companyName: 'Yılmaz AŞ' })).toBe(false)
  })

  it('bireysel adreste kurumsal alanlardaki artıklar karşılaştırmayı bozmaz', () => {
    expect(isSameAddress(ADDRESS, { ...ADDRESS, companyName: 'Eski firma', taxNumber: '1234567890' })).toBe(true)
  })
})
