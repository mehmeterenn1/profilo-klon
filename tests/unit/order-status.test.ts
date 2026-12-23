import { describe, expect, it } from 'vitest'
import type { OrderStatus } from '../../types'
import { isIconName } from '../../utils/icons'
import { ORDER_STATUS_META, getOrderStatusMeta } from '../../utils/order-status'

const STATUSES: readonly OrderStatus[] = ['received', 'preparing', 'shipped', 'delivered', 'cancelled']

describe('ORDER_STATUS_META', () => {
  it('her sipariş durumu için Türkçe etiket, rozet rengi ve geçerli ikon içerir', () => {
    for (const status of STATUSES) {
      const meta = ORDER_STATUS_META[status]
      expect(meta.label.trim()).not.toBe('')
      expect(['orange', 'blue', 'purple', 'green', 'grey']).toContain(meta.variant)
      expect(isIconName(meta.icon)).toBe(true)
    }
    expect(Object.keys(ORDER_STATUS_META).sort()).toEqual([...STATUSES].sort())
  })

  it('etiketler birbirinden farklıdır', () => {
    const labels = STATUSES.map((status) => ORDER_STATUS_META[status].label)
    expect(new Set(labels).size).toBe(labels.length)
  })
})

describe('getOrderStatusMeta', () => {
  it('durumun bilgisini döndürür', () => {
    expect(getOrderStatusMeta('shipped')).toEqual({ label: 'Kargoda', variant: 'purple', icon: 'truck' })
    expect(getOrderStatusMeta('cancelled').label).toBe('İptal edildi')
  })

  it('bilinmeyen durumda (bozuk veri) "Sipariş alındı" döner', () => {
    const unknownStatus: unknown = 'lost'
    const status = unknownStatus as OrderStatus // bozuk Firestore verisini taklit eder
    expect(getOrderStatusMeta(status)).toEqual(ORDER_STATUS_META.received)
    const inherited: unknown = 'toString'
    expect(getOrderStatusMeta(inherited as OrderStatus)).toEqual(ORDER_STATUS_META.received)
  })
})
