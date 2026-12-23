/**
 * Sepet, ödeme ve sipariş tipleri
 * — sepet/sipariş verisi Firebase Firestore'da (carts, orders), kargo/taksit seçenekleri Express API'de.
 */
import type { AddressSnapshot } from './user'

export interface CartItem {
  productId: string
  name: string
  image: string
  categorySlug: string
  price: number
  oldPrice: number | null
  quantity: number
  /** Eklenebilecek maksimum adet (stok ve sepet limiti) */
  maxQuantity: number
  addedAt: string
}

export interface CartTotals {
  /** Ürün fiyatları × adet (KDV dahil, indirim sonrası birim fiyatlarla) */
  subtotal: number
  /** Eski fiyat - yeni fiyat farkı toplamı (bilgi amaçlı) */
  productDiscount: number
  couponDiscount: number
  shipping: number
  total: number
  itemCount: number
}

export type CouponType = 'percent' | 'fixed'

/** GET /api/coupons/:code */
export interface Coupon {
  code: string
  type: CouponType
  value: number
  minAmount: number
  description: string
}

export type ShippingMethodId = 'standard' | 'express' | 'scheduled'

/** GET /api/shipping-methods */
export interface ShippingMethod {
  id: ShippingMethodId
  label: string
  description: string
  price: number
  /** Bu tutarın üzerindeki siparişlerde ücretsiz */
  freeOver: number | null
  estimatedDays: string
}

export type PaymentMethodId = 'credit-card' | 'bank-transfer'

export type CardBrand = 'visa' | 'mastercard' | 'troy' | 'amex' | 'unknown'

/** GET /api/installments?amount= */
export interface InstallmentOption {
  months: number
  monthly: number
  total: number
  /** "Peşin", "3 Taksit" ... */
  label: string
}

export type CheckoutStep = 'address' | 'shipping' | 'payment'

/** Ödeme formu (yalnızca istemcide tutulur, Firestore'a YAZILMAZ — simülasyon) */
export interface CardFormInput {
  holder: string
  number: string
  expiry: string
  cvv: string
}

/** Siparişte saklanan ödeme özeti (kart numarasının yalnızca son 4 hanesi) */
export interface PaymentSummary {
  method: PaymentMethodId
  cardBrand: CardBrand | null
  cardLast4: string | null
  installments: number
}

export type OrderStatus = 'received' | 'preparing' | 'shipped' | 'delivered' | 'cancelled'

export interface OrderItem {
  productId: string
  name: string
  image: string
  price: number
  quantity: number
  lineTotal: number
}

export interface OrderStatusEvent {
  status: OrderStatus
  date: string
}

/** Firestore: orders/{orderId} */
export interface Order {
  id: string
  orderNumber: string
  userId: string
  items: OrderItem[]
  shippingAddress: AddressSnapshot
  billingAddress: AddressSnapshot
  shippingMethod: Pick<ShippingMethod, 'id' | 'label' | 'price' | 'estimatedDays'>
  payment: PaymentSummary
  totals: CartTotals
  couponCode: string | null
  status: OrderStatus
  statusHistory: OrderStatusEvent[]
  createdAt: string
}

/** Sipariş oluştururken gönderilen veri (id/orderNumber/createdAt servis tarafından üretilir) */
export type OrderInput = Omit<Order, 'id' | 'orderNumber' | 'createdAt' | 'status' | 'statusHistory'>
