import { describe, expect, it } from 'vitest'
import type { CartItem, Coupon, ShippingMethod } from '../../types'
import {
  calculateCartTotals,
  calculateCouponDiscount,
  calculateSubtotal,
  getFreeShippingRemaining,
  getMaxCartQuantity,
  getShippingFee,
  getStandardShippingFee,
  mergeCartItems,
  parseCartItems,
  parseCoupon,
  roundMoney,
} from '../../utils/cart'
import { FREE_SHIPPING_THRESHOLD, MAX_QUANTITY_PER_ITEM, STANDARD_SHIPPING_FEE } from '../../utils/constants'

function item(overrides: Partial<CartItem> & Pick<CartItem, 'productId' | 'price'>): CartItem {
  return {
    name: `Ürün ${overrides.productId}`,
    image: `/images/products/${overrides.productId}.webp`,
    categorySlug: 'camasir-makinesi',
    oldPrice: null,
    quantity: 1,
    maxQuantity: MAX_QUANTITY_PER_ITEM,
    addedAt: '2026-12-22T10:00:00.000Z',
    ...overrides,
  }
}

const PROFILO10: Coupon = { code: 'PROFILO10', type: 'percent', value: 10, minAmount: 5000, description: '%10 indirim' }
const HOSGELDIN500: Coupon = { code: 'HOSGELDIN500', type: 'fixed', value: 500, minAmount: 3000, description: '500 TL indirim' }
const KAHVE15: Coupon = { code: 'KAHVE15', type: 'percent', value: 15, minAmount: 1000, description: '%15 indirim' }

const STANDARD: ShippingMethod = {
  id: 'standard',
  label: 'Standart Teslimat',
  description: '',
  price: 99.9,
  freeOver: 2000,
  estimatedDays: '2-5 iş günü',
}
const EXPRESS: ShippingMethod = {
  id: 'express',
  label: 'Hızlı Teslimat',
  description: '',
  price: 249.9,
  freeOver: null,
  estimatedDays: '1-2 iş günü',
}
const SCHEDULED: ShippingMethod = {
  id: 'scheduled',
  label: 'Randevulu teslimat ve kurulum',
  description: '',
  price: 149.9,
  freeOver: 10000,
  estimatedDays: '3-7 iş günü',
}

describe('roundMoney', () => {
  it('kuruşa yuvarlar ve kayan nokta hatalarını giderir', () => {
    expect(roundMoney(0.1 + 0.2)).toBe(0.3)
    expect(roundMoney(185.184)).toBe(185.18)
    expect(roundMoney(12.3456)).toBe(12.35)
    expect(roundMoney(Number.NaN)).toBe(0)
  })
})

describe('calculateSubtotal', () => {
  it('fiyat × adet toplamını hesaplar', () => {
    const items = [item({ productId: 'A', price: 100, quantity: 2 }), item({ productId: 'B', price: 49.95, quantity: 3 })]
    expect(calculateSubtotal(items)).toBe(349.85)
  })

  it('boş sepette 0 döner', () => {
    expect(calculateSubtotal([])).toBe(0)
  })

  it('kuruş yuvarlaması yapar', () => {
    expect(calculateSubtotal([item({ productId: 'A', price: 0.1, quantity: 3 })])).toBe(0.3)
  })
})

describe('calculateCartTotals', () => {
  it('ara toplam, ürün indirimi, adet ve toplamı hesaplar', () => {
    const items = [
      item({ productId: 'A', price: 100, oldPrice: 120, quantity: 2 }),
      item({ productId: 'B', price: 49.95, quantity: 3 }),
    ]
    expect(calculateCartTotals(items, null, 99.9)).toEqual({
      subtotal: 349.85,
      productDiscount: 40,
      couponDiscount: 0,
      shipping: 99.9,
      total: 449.75,
      itemCount: 5,
    })
  })

  it('ürün indirimi = Σ (eski fiyat − fiyat) × adet; eski fiyat düşükse sayılmaz', () => {
    const items = [
      item({ productId: 'A', price: 58200, oldPrice: 64700, quantity: 1 }),
      item({ productId: 'B', price: 1000, oldPrice: 1250.5, quantity: 2 }),
      item({ productId: 'C', price: 500, oldPrice: 400, quantity: 1 }),
    ]
    expect(calculateCartTotals(items, null, 0).productDiscount).toBe(6500 + 501)
  })

  it('kupon indirimini toplamdan düşer', () => {
    const items = [item({ productId: 'A', price: 6000, quantity: 1 })]
    const totals = calculateCartTotals(items, PROFILO10, 0)
    expect(totals.couponDiscount).toBe(600)
    expect(totals.total).toBe(5400)
  })

  it('kupon alt limiti sağlanmıyorsa indirim uygulanmaz', () => {
    const items = [item({ productId: 'A', price: 4999.99, quantity: 1 })]
    const totals = calculateCartTotals(items, PROFILO10, 0)
    expect(totals.couponDiscount).toBe(0)
    expect(totals.total).toBe(4999.99)
  })

  it('boş sepette kargo ve toplam 0 olur', () => {
    expect(calculateCartTotals([], PROFILO10, STANDARD_SHIPPING_FEE)).toEqual({
      subtotal: 0,
      productDiscount: 0,
      couponDiscount: 0,
      shipping: 0,
      total: 0,
      itemCount: 0,
    })
  })

  it('toplam negatif olamaz; kargo eklenir', () => {
    const coupon: Coupon = { code: 'BUYUK', type: 'fixed', value: 1000, minAmount: 0, description: '' }
    const totals = calculateCartTotals([item({ productId: 'A', price: 300, quantity: 1 })], coupon, 99.9)
    expect(totals.couponDiscount).toBe(300)
    expect(totals.total).toBe(99.9)
  })

  it('standart kargo ücretini ücretsiz kargo eşiğine göre hesaplar', () => {
    const below = [item({ productId: 'A', price: 1999.99, quantity: 1 })]
    const atThreshold = [item({ productId: 'A', price: 1000, quantity: 2 })]
    expect(calculateCartTotals(below, null, getStandardShippingFee(calculateSubtotal(below))).total).toBe(2099.89)
    expect(calculateCartTotals(atThreshold, null, getStandardShippingFee(calculateSubtotal(atThreshold))).shipping).toBe(0)
  })
})

describe('calculateCouponDiscount', () => {
  it('yüzde kupon: ara toplamın yüzdesi (kuruşa yuvarlanır)', () => {
    expect(calculateCouponDiscount(5000, PROFILO10)).toBe(500)
    expect(calculateCouponDiscount(1234.56, KAHVE15)).toBe(185.18)
  })

  it('yüzde kupon: alt limitin altında 0', () => {
    expect(calculateCouponDiscount(4999, PROFILO10)).toBe(0)
    expect(calculateCouponDiscount(999.99, KAHVE15)).toBe(0)
  })

  it('sabit kupon: alt limit tam sınırda geçerlidir', () => {
    expect(calculateCouponDiscount(3000, HOSGELDIN500)).toBe(500)
    expect(calculateCouponDiscount(2999.99, HOSGELDIN500)).toBe(0)
  })

  it('sabit kupon ara toplamı aşamaz', () => {
    const coupon: Coupon = { code: 'X', type: 'fixed', value: 5000, minAmount: 0, description: '' }
    expect(calculateCouponDiscount(1000, coupon)).toBe(1000)
  })

  it('kupon yoksa veya ara toplam 0 ise indirim yoktur', () => {
    expect(calculateCouponDiscount(10000, null)).toBe(0)
    expect(calculateCouponDiscount(0, { ...HOSGELDIN500, minAmount: 0 })).toBe(0)
  })
})

describe('kargo ücretleri', () => {
  it('getStandardShippingFee: eşik altı ücretli, eşik ve üzeri ücretsiz, boş sepet 0', () => {
    expect(getStandardShippingFee(1999.99)).toBe(STANDARD_SHIPPING_FEE)
    expect(getStandardShippingFee(FREE_SHIPPING_THRESHOLD)).toBe(0)
    expect(getStandardShippingFee(25000)).toBe(0)
    expect(getStandardShippingFee(0)).toBe(0)
  })

  it('getShippingFee: yöntem seçilmemişse standart kargo uygulanır', () => {
    expect(getShippingFee(null, 1500)).toBe(STANDARD_SHIPPING_FEE)
    expect(getShippingFee(null, 2500)).toBe(0)
  })

  it('getShippingFee: freeOver eşiği', () => {
    expect(getShippingFee(STANDARD, 1999)).toBe(99.9)
    expect(getShippingFee(STANDARD, 2000)).toBe(0)
    expect(getShippingFee(SCHEDULED, 9999.99)).toBe(149.9)
    expect(getShippingFee(SCHEDULED, 10000)).toBe(0)
  })

  it('getShippingFee: freeOver null ise her tutarda ücretli; boş sepette 0', () => {
    expect(getShippingFee(EXPRESS, 50000)).toBe(249.9)
    expect(getShippingFee(EXPRESS, 0)).toBe(0)
  })

  it('getFreeShippingRemaining: ücretsiz kargoya kalan tutar', () => {
    expect(getFreeShippingRemaining(1500)).toBe(500)
    expect(getFreeShippingRemaining(1999.9)).toBe(0.1)
    expect(getFreeShippingRemaining(2500)).toBe(0)
  })
})

describe('getMaxCartQuantity', () => {
  it('stok ve sepet limitini (5) uygular', () => {
    expect(getMaxCartQuantity({ stock: 50, stockStatus: 'in_stock' })).toBe(MAX_QUANTITY_PER_ITEM)
    expect(getMaxCartQuantity({ stock: 3, stockStatus: 'low_stock' })).toBe(3)
  })

  it('stokta olmayan ürün eklenemez', () => {
    expect(getMaxCartQuantity({ stock: 0, stockStatus: 'out_of_stock' })).toBe(0)
    expect(getMaxCartQuantity({ stock: 10, stockStatus: 'out_of_stock' })).toBe(0)
  })
})

describe('mergeCartItems', () => {
  it('aynı üründe adetleri toplar ve 5 ile sınırlar', () => {
    const remote = [item({ productId: 'A', price: 100, quantity: 3 }), item({ productId: 'B', price: 50, quantity: 1 })]
    const local = [item({ productId: 'A', price: 90, quantity: 4 }), item({ productId: 'C', price: 10, quantity: 2 })]
    const merged = mergeCartItems(remote, local)
    expect(merged.map((entry) => [entry.productId, entry.quantity])).toEqual([
      ['A', MAX_QUANTITY_PER_ITEM],
      ['B', 1],
      ['C', 2],
    ])
    expect(merged[0]?.price).toBe(90)
  })

  it('stok sınırını (maxQuantity) uygular ve girdileri değiştirmez', () => {
    const remote = [item({ productId: 'A', price: 100, quantity: 2, maxQuantity: 3 })]
    const local = [item({ productId: 'A', price: 100, quantity: 2, maxQuantity: 3 })]
    expect(mergeCartItems(remote, local)[0]?.quantity).toBe(3)
    expect(remote[0]?.quantity).toBe(2)
  })
})

describe('parseCartItems / parseCoupon', () => {
  it('geçersiz satırları atar, adetleri sınırlar, tekrarları teke indirir', () => {
    const parsed = parseCartItems([
      item({ productId: 'A', price: 100, quantity: 9 }),
      { productId: '', price: 10, quantity: 1 },
      { productId: 'B', price: 'abc', quantity: 1 },
      { productId: 'C', price: 10, quantity: 0 },
      item({ productId: 'A', price: 100, quantity: 1 }),
      'bozuk',
    ])
    expect(parsed).toHaveLength(1)
    expect(parsed[0]?.quantity).toBe(MAX_QUANTITY_PER_ITEM)
    expect(parseCartItems(null)).toEqual([])
  })

  it('kupon nesnesini doğrular', () => {
    expect(parseCoupon(PROFILO10)).toEqual(PROFILO10)
    expect(parseCoupon({ code: 'X', type: 'bedava', value: 10 })).toBeNull()
    expect(parseCoupon({ code: '', type: 'fixed', value: 10 })).toBeNull()
    expect(parseCoupon(undefined)).toBeNull()
  })
})
