/**
 * Sipariş durumu gösterimi — saf veri (Nuxt auto-import'una güvenmez; Vitest ile test edilir: tests/unit/order-status.test.ts).
 *
 * Durum → etiket / rozet rengi / ikon eşlemesinin tek kaynağı: OrderStatusBadge ve OrderCard molekülleri (moleküller
 * birbirini kullanmaz, ikisi de BaseBadge atomunu kullanır) ve sipariş detayındaki durum zaman çizelgesi bunu okur.
 */
import type { BadgeVariant, OrderStatus } from '../types'
import type { IconName } from './icons'

/** received "Sipariş alındı" (mavi) · preparing "Hazırlanıyor" (turuncu) · shipped "Kargoda" (mor) · delivered "Teslim edildi" (yeşil) · cancelled "İptal edildi" (gri) */
export const ORDER_STATUS_META = {
  received: { label: 'Sipariş alındı', variant: 'blue', icon: 'check-circle' },
  preparing: { label: 'Hazırlanıyor', variant: 'orange', icon: 'package' },
  shipped: { label: 'Kargoda', variant: 'purple', icon: 'truck' },
  delivered: { label: 'Teslim edildi', variant: 'green', icon: 'check' },
  cancelled: { label: 'İptal edildi', variant: 'grey', icon: 'x-circle' },
} as const satisfies Record<OrderStatus, { label: string; variant: BadgeVariant; icon: IconName }>

/** Durumun etiket/renk/ikon bilgisi; bilinmeyen değer (bozuk veri) → "Sipariş alındı" */
export function getOrderStatusMeta(status: OrderStatus): { label: string; variant: BadgeVariant; icon: IconName } {
  return Object.prototype.hasOwnProperty.call(ORDER_STATUS_META, status) ? ORDER_STATUS_META[status] : ORDER_STATUS_META.received
}
