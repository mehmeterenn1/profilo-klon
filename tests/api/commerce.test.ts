import { describe, expect, it } from 'vitest'
import type { Coupon, InstallmentOption, ShippingMethod } from '../../types'
import { get, getData, getError } from './helpers'

describe('GET /api/shipping-methods', () => {
  it('3 kargo yöntemi (sözleşmedeki ücret ve eşiklerle)', async () => {
    const methods = await getData<ShippingMethod[]>('/api/shipping-methods')
    expect(methods.map((method) => [method.id, method.price, method.freeOver])).toEqual([
      ['standard', 99.9, 2000],
      ['express', 249.9, null],
      ['scheduled', 149.9, 10000],
    ])
    expect(methods.find((method) => method.id === 'scheduled')?.label).toBe('Randevulu teslimat ve kurulum')
  })
})

describe('GET /api/installments', () => {
  it('1, 2, 3 ay vade farksız; 6, 9, 12 ay aylık %1,5', async () => {
    const options = await getData<InstallmentOption[]>('/api/installments', { amount: 10000 })
    expect(options.map((option) => option.months)).toEqual([1, 2, 3, 6, 9, 12])
    expect(options[0]).toEqual({ months: 1, monthly: 10000, total: 10000, label: 'Peşin' })
    expect(options[2]).toEqual({ months: 3, monthly: 3333.33, total: 10000, label: '3 Taksit' })
    expect(options[3]).toEqual({ months: 6, monthly: 1816.67, total: 10900, label: '6 Taksit' })
    expect(options[5]).toMatchObject({ months: 12, total: 11800, label: '12 Taksit' })
  })

  it('ondalık tutar kabul edilir; kişiye özel olduğu için önbelleğe alınmaz', async () => {
    const res = await get('/api/installments', { amount: '1999.90' }).expect(200)
    expect(res.headers['cache-control']).toBe('no-store')
  })

  it('amount zorunlu ve > 0', async () => {
    expect((await getError('/api/installments', 400)).message).toContain('amount')
    expect((await getError('/api/installments', 400, { amount: 0 })).code).toBe('BAD_REQUEST')
    expect((await getError('/api/installments', 400, { amount: -10 })).code).toBe('BAD_REQUEST')
    expect((await getError('/api/installments', 400, { amount: 'bin' })).code).toBe('BAD_REQUEST')
  })
})

describe('GET /api/coupons/:code', () => {
  it('geçerli kupon (kod büyük/küçük harf duyarsız)', async () => {
    const coupon = await getData<Coupon>('/api/coupons/profilo10')
    expect(coupon).toMatchObject({ code: 'PROFILO10', type: 'percent', value: 10, minAmount: 5000 })
    expect(await getData<Coupon>('/api/coupons/HOSGELDIN500')).toMatchObject({ type: 'fixed', value: 500, minAmount: 3000 })
    expect(await getData<Coupon>('/api/coupons/KAHVE15')).toMatchObject({ type: 'percent', value: 15, minAmount: 1000 })
  })

  it('geçersiz kupon → 404 "Kupon kodu geçersiz"', async () => {
    const error = await getError('/api/coupons/BEDAVA100', 404)
    expect(error).toEqual({ status: 404, code: 'NOT_FOUND', message: 'Kupon kodu geçersiz' })
  })
})
