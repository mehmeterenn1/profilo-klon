import { describe, expect, it } from 'vitest'
import { resolvePriceDisplay } from '../../utils/price'

describe('resolvePriceDisplay', () => {
  it('indirim yoksa yalnız güncel fiyat döner', () => {
    expect(resolvePriceDisplay(58200)).toEqual({ current: 58200, previous: null, rate: null })
    expect(resolvePriceDisplay(58200, null, null)).toEqual({ current: 58200, previous: null, rate: null })
  })

  it('verilen indirim oranını tam sayıya yuvarlar', () => {
    expect(resolvePriceDisplay(52380, 58200, 10)).toEqual({ current: 52380, previous: 58200, rate: 10 })
    expect(resolvePriceDisplay(900, 1000, 9.6)).toEqual({ current: 900, previous: 1000, rate: 10 })
  })

  it('oran verilmezse eski/yeni fiyattan hesaplar', () => {
    expect(resolvePriceDisplay(750, 1000)).toEqual({ current: 750, previous: 1000, rate: 25 })
    expect(resolvePriceDisplay(750, 1000, 0)).toEqual({ current: 750, previous: 1000, rate: 25 })
  })

  it('eski fiyat güncel fiyattan büyük değilse indirim yok sayılır', () => {
    expect(resolvePriceDisplay(1000, 1000, 10)).toEqual({ current: 1000, previous: null, rate: null })
    expect(resolvePriceDisplay(1000, 900, 10)).toEqual({ current: 1000, previous: null, rate: null })
  })

  it('oran 1-99 aralığında kalır; çok küçük fark oransız gösterilir', () => {
    expect(resolvePriceDisplay(1, 1000, 150)).toEqual({ current: 1, previous: 1000, rate: 99 })
    expect(resolvePriceDisplay(999, 1000, 0.2)).toEqual({ current: 999, previous: 1000, rate: 1 })
    expect(resolvePriceDisplay(999.9, 1000)).toEqual({ current: 999.9, previous: 1000, rate: null })
  })

  it('geçersiz veya negatif fiyat 0 sayılır', () => {
    expect(resolvePriceDisplay(Number.NaN)).toEqual({ current: 0, previous: null, rate: null })
    expect(resolvePriceDisplay(-5, 100)).toEqual({ current: 0, previous: 100, rate: 99 })
    expect(resolvePriceDisplay(100, Number.POSITIVE_INFINITY)).toEqual({ current: 100, previous: null, rate: null })
  })
})
