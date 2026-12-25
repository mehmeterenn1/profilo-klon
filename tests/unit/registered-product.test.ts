import { describe, expect, it } from 'vitest'
import type { RegisteredProduct } from '../../types'
import { getPurchaseDateError, isUnderWarranty, parseRegisteredProducts, warrantyEndDate } from '../../utils/registered-product'

const WASHER: RegisteredProduct = {
  productId: 'CGK264Z0TR',
  name: 'Çamaşır Makinesi, 11 kg, maks. 1400 dev./dak.',
  image: '/images/products/CGK264Z0TR.webp',
  purchaseDate: '2026-03-14',
  registeredAt: '2026-12-20T10:00:00.000Z',
}

const FRIDGE: RegisteredProduct = {
  productId: 'BD3186ICFP',
  name: 'Alttan Donduruculu Buzdolabı',
  image: '/images/products/BD3186ICFP.webp',
  purchaseDate: '2024-02-29',
  registeredAt: '2026-12-21T10:00:00.000Z',
}

describe('parseRegisteredProducts', () => {
  it('dizi olmayan veride boş liste döner', () => {
    for (const value of [undefined, null, 'CGK264Z0TR', 5, {}, { 0: WASHER }]) {
      expect(parseRegisteredProducts(value)).toEqual([])
    }
  })

  it('geçerli kayıtları en son kaydedilen başta olacak şekilde sıralar', () => {
    expect(parseRegisteredProducts([WASHER, FRIDGE])).toEqual([FRIDGE, WASHER])
  })

  it('numarası, adı ya da tarihi eksik veya bozuk kaydı atlar', () => {
    const broken: unknown[] = [
      null,
      'CGK264Z0TR',
      { ...WASHER, productId: '  ' },
      { ...WASHER, productId: 5 },
      { ...WASHER, name: '' },
      { ...WASHER, purchaseDate: '14.03.2026' },
      { ...WASHER, purchaseDate: '2026-02-30' },
      { ...WASHER, purchaseDate: undefined },
    ]
    expect(parseRegisteredProducts([...broken, FRIDGE])).toEqual([FRIDGE])
  })

  it('görseli ya da kayıt zamanı eksik kaydı korur', () => {
    const [product] = parseRegisteredProducts([{ productId: 'TKP2002', name: 'Türk Kahvesi Makinesi', purchaseDate: '2025-01-05' }])
    expect(product).toMatchObject({ productId: 'TKP2002', image: '', purchaseDate: '2025-01-05' })
    expect(Number.isNaN(Date.parse(product?.registeredAt ?? ''))).toBe(false)
  })

  it('aynı ürünü bir kez alır', () => {
    expect(parseRegisteredProducts([WASHER, { ...WASHER, purchaseDate: '2020-01-01' }, FRIDGE])).toEqual([FRIDGE, WASHER])
  })
})

describe('warrantyEndDate', () => {
  it('satın alma gününe 2 yıl ekler', () => {
    expect(warrantyEndDate('2026-03-14')).toBe('2028-03-14')
    expect(warrantyEndDate('2025-12-31')).toBe('2027-12-31')
    expect(warrantyEndDate('2026-02-28')).toBe('2028-02-28')
  })

  it('29 Şubat, artık olmayan yılda 28 Şubat olur', () => {
    expect(warrantyEndDate('2024-02-29')).toBe('2026-02-28')
  })

  it('geçersiz tarihte boş metin döner', () => {
    expect(warrantyEndDate('')).toBe('')
    expect(warrantyEndDate('2025-02-29')).toBe('')
  })
})

describe('isUnderWarranty', () => {
  it('bitiş günü dahil sürer, ertesi gün biter', () => {
    expect(isUnderWarranty('2024-12-25', '2026-12-24')).toBe(true)
    expect(isUnderWarranty('2024-12-25', '2026-12-25')).toBe(true)
    expect(isUnderWarranty('2024-12-25', '2026-12-26')).toBe(false)
  })

  it('artık günde alınan üründe 28 Şubat son gündür', () => {
    expect(isUnderWarranty('2024-02-29', '2026-02-28')).toBe(true)
    expect(isUnderWarranty('2024-02-29', '2026-03-01')).toBe(false)
  })
})

describe('getPurchaseDateError', () => {
  const TODAY = '2026-12-25'

  it('bugünü, geçmişi ve alt sınırı kabul eder', () => {
    for (const value of [TODAY, '2026-12-24', '2024-02-29', '2000-01-01']) {
      expect(getPurchaseDateError(value, TODAY)).toBeNull()
    }
  })

  it('boş tarihi zorunlu alan sayar', () => {
    expect(getPurchaseDateError('', TODAY)).toBe('Lütfen satın alma tarihini seçin.')
  })

  it('takvimde olmayan ya da biçimi bozuk günü geri çevirir', () => {
    for (const value of ['2026-02-30', '25.12.2026', '202026-01-01', 'dün']) {
      expect(getPurchaseDateError(value, TODAY)).toBe('Geçerli bir tarih seçin.')
    }
  })

  it('gelecekteki tarihi geri çevirir', () => {
    expect(getPurchaseDateError('2026-12-26', TODAY)).toBe('Satın alma tarihi gelecekte olamaz.')
    expect(getPurchaseDateError('9999-12-31', TODAY)).toBe('Satın alma tarihi gelecekte olamaz.')
  })

  it('2000 yılından eski tarihi geri çevirir', () => {
    expect(getPurchaseDateError('1999-12-31', TODAY)).toBe('Satın alma tarihi 2000 yılından eski olamaz.')
    expect(getPurchaseDateError('0026-12-25', TODAY)).toBe('Satın alma tarihi 2000 yılından eski olamaz.')
  })
})
