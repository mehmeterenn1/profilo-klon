/**
 * Sipariş servisi — Firestore `orders/{orderId}` (Order + userId).
 * Siparişler istemciden yalnızca oluşturulur ve okunur (güncelleme/silme kurallarca kapalı).
 * Kart numarası hiçbir zaman yazılmaz: ödeme özeti yalnızca marka + son 4 hane + taksit içerir.
 *
 * Kesinti: liste `getDocsFromServer` ile okunur (`getDocs` çevrimdışıyken boş önbellekten "0 sipariş" döndürürdü), sipariş
 * `createDocument` ile yazılır (`addDoc` yazımı kuyrukta bekletir, hata gösterildikten sonra sipariş kendiliğinden oluşurdu).
 */
import { collection, doc, getDoc, getDocsFromServer, query, where } from 'firebase/firestore'
import type {
  AddressSnapshot,
  CardBrand,
  CartTotals,
  Order,
  OrderInput,
  OrderItem,
  OrderStatus,
  OrderStatusEvent,
  PaymentSummary,
  ShippingMethodId,
} from '../types'
import { createOrderNumber } from '../utils/format'
import { readAddressSnapshot } from '../utils/address'
import { isRecord, readIsoDate, readNumber, readString } from '../utils/guards'
import { createDocument, requireFirebase } from './firebase'
import { ServiceError, getErrorCode, toPlainData, withTimeout } from './firebase-shared'

const ORDERS = 'orders'

const ORDER_STATUSES: readonly OrderStatus[] = ['received', 'preparing', 'shipped', 'delivered', 'cancelled']
const SHIPPING_METHOD_IDS: readonly ShippingMethodId[] = ['standard', 'express', 'scheduled']
const CARD_BRANDS: readonly CardBrand[] = ['visa', 'mastercard', 'troy', 'amex', 'unknown']

function readStatus(value: unknown): OrderStatus {
  return ORDER_STATUSES.find((status) => status === value) ?? 'received'
}

function readItems(value: unknown): OrderItem[] {
  if (!Array.isArray(value)) return []
  const entries: unknown[] = value
  return entries.filter(isRecord).map((entry) => {
    const price = readNumber(entry.price)
    const quantity = Math.max(1, Math.floor(readNumber(entry.quantity, 1)))
    return {
      productId: readString(entry.productId),
      name: readString(entry.name),
      image: readString(entry.image),
      price,
      quantity,
      lineTotal: readNumber(entry.lineTotal, Math.round(price * quantity * 100) / 100),
    }
  })
}

function readTotals(value: unknown): CartTotals {
  const source: Record<string, unknown> = isRecord(value) ? value : {}
  return {
    subtotal: readNumber(source.subtotal),
    productDiscount: readNumber(source.productDiscount),
    couponDiscount: readNumber(source.couponDiscount),
    shipping: readNumber(source.shipping),
    total: readNumber(source.total),
    itemCount: readNumber(source.itemCount),
  }
}

function readPayment(value: unknown): PaymentSummary {
  const source: Record<string, unknown> = isRecord(value) ? value : {}
  const brand = CARD_BRANDS.find((entry) => entry === source.cardBrand) ?? null
  const last4 = readString(source.cardLast4)
  return {
    method: source.method === 'bank-transfer' ? 'bank-transfer' : 'credit-card',
    cardBrand: brand,
    cardLast4: /^\d{4}$/.test(last4) ? last4 : null,
    installments: Math.max(1, Math.floor(readNumber(source.installments, 1))),
  }
}

function readShippingMethod(value: unknown): Order['shippingMethod'] {
  const source: Record<string, unknown> = isRecord(value) ? value : {}
  return {
    id: SHIPPING_METHOD_IDS.find((id) => id === source.id) ?? 'standard',
    label: readString(source.label, 'Standart Teslimat'),
    price: readNumber(source.price),
    estimatedDays: readString(source.estimatedDays),
  }
}

function readHistory(value: unknown, fallbackStatus: OrderStatus, fallbackDate: string): OrderStatusEvent[] {
  const entries: unknown[] = Array.isArray(value) ? value : []
  const history = entries
    .filter(isRecord)
    .map((entry) => ({ status: readStatus(entry.status), date: readIsoDate(entry.date, fallbackDate) }))
  return history.length > 0 ? history : [{ status: fallbackStatus, date: fallbackDate }]
}

const EMPTY_ADDRESS: AddressSnapshot = {
  id: '',
  title: '',
  type: 'individual',
  firstName: '',
  lastName: '',
  phone: '',
  city: '',
  district: '',
  neighborhood: '',
  addressLine: '',
  postalCode: '',
  companyName: '',
  taxOffice: '',
  taxNumber: '',
}

/** Firestore belgesini Order'a dönüştürür (eksik/bozuk alanlara karşı korumalı) */
export function toOrder(id: string, data: unknown): Order {
  const source: Record<string, unknown> = isRecord(data) ? data : {}
  const createdAt = readIsoDate(source.createdAt)
  const status = readStatus(source.status)
  const shippingAddress = readAddressSnapshot(source.shippingAddress) ?? EMPTY_ADDRESS
  return {
    id,
    orderNumber: readString(source.orderNumber, id),
    userId: readString(source.userId),
    items: readItems(source.items),
    shippingAddress,
    billingAddress: readAddressSnapshot(source.billingAddress) ?? shippingAddress,
    shippingMethod: readShippingMethod(source.shippingMethod),
    payment: readPayment(source.payment),
    totals: readTotals(source.totals),
    couponCode: typeof source.couponCode === 'string' && source.couponCode ? source.couponCode : null,
    status,
    statusHistory: readHistory(source.statusHistory, status, createdAt),
    createdAt,
  }
}

/** Yeni sipariş: sipariş numarası, durum ('received') ve tarih servis tarafından üretilir */
export async function createOrder(input: OrderInput): Promise<Order> {
  if (input.items.length === 0) throw new ServiceError('app/invalid', 'Sepetinizde ürün bulunmuyor.')
  const now = new Date()
  const createdAt = now.toISOString()
  const data: Omit<Order, 'id'> = {
    ...input,
    orderNumber: createOrderNumber(now),
    status: 'received',
    statusHistory: [{ status: 'received', date: createdAt }],
    createdAt,
  }
  const plain = toPlainData(data)
  const id = await createDocument(ORDERS, plain)
  return { id, ...plain }
}

/** Kullanıcının siparişleri (en yeni önce) */
export async function listOrders(uid: string): Promise<Order[]> {
  const { db } = requireFirebase()
  const snapshot = await withTimeout(
    getDocsFromServer(query(collection(db, ORDERS), where('userId', '==', uid))),
  )
  return snapshot.docs
    .map((entry) => toOrder(entry.id, entry.data()))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
}

/** Tek sipariş; bulunamazsa veya kullanıcıya ait değilse (kurallar okumayı reddeder) null */
export async function getOrder(id: string): Promise<Order | null> {
  const { db } = requireFirebase()
  try {
    const snapshot = await withTimeout(getDoc(doc(db, ORDERS, id)))
    return snapshot.exists() ? toOrder(snapshot.id, snapshot.data()) : null
  } catch (error) {
    if (getErrorCode(error) === 'permission-denied') return null
    throw error
  }
}
