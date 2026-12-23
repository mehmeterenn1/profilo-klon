/**
 * Sepet iş mantığı — saf fonksiyonlar (stores/cart.ts, stores/checkout.ts, plugins/persistence.client.ts kullanır).
 * Nuxt auto-import'una güvenmez: bağımlılıklar göreli import edilir. Vitest ile test edilir: tests/unit/cart.test.ts
 *
 * Para hesapları kuruşa yuvarlanır (Math.round(x * 100) / 100) — kayan nokta hataları (0.1 + 0.2) birikmez.
 */
import type { CartItem, CartTotals, Coupon, ProductSummary, ShippingMethod } from '../types'
import { FREE_SHIPPING_THRESHOLD, MAX_QUANTITY_PER_ITEM, STANDARD_SHIPPING_FEE } from './constants'

/** Tutarı kuruşa yuvarlar: 0.30000000000000004 → 0.3 */
export function roundMoney(value: number): number {
  return Number.isFinite(value) ? Math.round(value * 100) / 100 : 0
}

/**
 * Bir üründen sepete eklenebilecek en fazla adet: stok ve MAX_QUANTITY_PER_ITEM (5) sınırı.
 * Stokta olmayan ürün için 0 döner (sepete eklenemez).
 */
export function getMaxCartQuantity(product: Pick<ProductSummary, 'stock' | 'stockStatus'>): number {
  if (product.stockStatus === 'out_of_stock') return 0
  const stock = Number.isFinite(product.stock) ? Math.floor(product.stock) : 0
  return Math.max(0, Math.min(MAX_QUANTITY_PER_ITEM, stock))
}

/** Ürün fiyatları × adet toplamı (KDV dahil, indirimli birim fiyatlarla) */
export function calculateSubtotal(items: readonly CartItem[]): number {
  return roundMoney(items.reduce((sum, item) => sum + item.price * item.quantity, 0))
}

/**
 * Kupon indirimi. Kupon yoksa veya ara toplam kuponun alt limitinin (minAmount) altındaysa 0.
 * Yüzde kuponda ara toplamın yüzdesi, sabit kuponda kupon değeri — hiçbir zaman ara toplamı aşmaz.
 */
export function calculateCouponDiscount(subtotal: number, coupon: Coupon | null): number {
  if (!coupon || subtotal <= 0 || subtotal < coupon.minAmount) return 0
  const raw = coupon.type === 'percent' ? (subtotal * coupon.value) / 100 : coupon.value
  return roundMoney(Math.min(Math.max(raw, 0), subtotal))
}

/** Standart kargo: FREE_SHIPPING_THRESHOLD (2.000 TL) ve üzeri ücretsiz, altı STANDARD_SHIPPING_FEE; boş sepette 0 */
export function getStandardShippingFee(subtotal: number): number {
  if (subtotal <= 0) return 0
  return subtotal >= FREE_SHIPPING_THRESHOLD ? 0 : STANDARD_SHIPPING_FEE
}

/**
 * Seçili kargo yönteminin ücreti. Yöntem seçilmemişse (null) standart kargo ücreti varsayılır.
 * `freeOver` doluysa ve ara toplam bu tutara eşit/üzerindeyse ücretsizdir.
 */
export function getShippingFee(method: ShippingMethod | null, subtotal: number): number {
  if (!method) return getStandardShippingFee(subtotal)
  if (subtotal <= 0) return 0
  if (method.freeOver !== null && subtotal >= method.freeOver) return 0
  return roundMoney(Math.max(0, method.price))
}

/** Ücretsiz standart kargo için kalan tutar (0 = ücretsiz kargo kazanıldı) */
export function getFreeShippingRemaining(subtotal: number): number {
  return roundMoney(Math.max(0, FREE_SHIPPING_THRESHOLD - subtotal))
}

/**
 * Sepet toplamları.
 * - subtotal: Σ fiyat × adet
 * - productDiscount: Σ (eski fiyat − fiyat) × adet (bilgi amaçlı; toplamdan ayrıca düşülmez)
 * - couponDiscount: calculateCouponDiscount(subtotal, coupon)
 * - shipping: verilen kargo ücreti (boş sepette 0)
 * - total: subtotal − couponDiscount + shipping (negatif olamaz)
 */
export function calculateCartTotals(items: readonly CartItem[], coupon: Coupon | null, shippingFee: number): CartTotals {
  const subtotal = calculateSubtotal(items)
  const itemCount = items.reduce((sum, item) => sum + item.quantity, 0)
  const productDiscount = roundMoney(
    items.reduce(
      (sum, item) =>
        sum + (item.oldPrice !== null && item.oldPrice > item.price ? (item.oldPrice - item.price) * item.quantity : 0),
      0,
    ),
  )
  const couponDiscount = calculateCouponDiscount(subtotal, coupon)
  const shipping = itemCount > 0 ? roundMoney(Math.max(0, shippingFee)) : 0
  const total = roundMoney(Math.max(0, subtotal - couponDiscount) + shipping)
  return { subtotal, productDiscount, couponDiscount, shipping, total, itemCount }
}

/** Bir sepet satırının adet üst sınırı (1 … MAX_QUANTITY_PER_ITEM) */
function quantityLimit(maxQuantity: number): number {
  return Math.min(MAX_QUANTITY_PER_ITEM, Math.max(1, Math.floor(maxQuantity) || MAX_QUANTITY_PER_ITEM))
}

/**
 * İki sepeti birleştirir (girişte kayıtlı sepet + misafir sepeti).
 * Aynı üründe adetler toplanır ve üst sınıra (stok / MAX_QUANTITY_PER_ITEM) kırpılır; fiyat bilgisi `incoming`'den güncellenir.
 */
export function mergeCartItems(base: readonly CartItem[], incoming: readonly CartItem[]): CartItem[] {
  const merged: CartItem[] = base.map((item) => ({ ...item, quantity: Math.min(item.quantity, quantityLimit(item.maxQuantity)) }))
  for (const item of incoming) {
    const limit = quantityLimit(item.maxQuantity)
    const existing = merged.find((entry) => entry.productId === item.productId)
    if (existing) {
      existing.quantity = Math.min(existing.quantity + item.quantity, limit)
      existing.maxQuantity = limit
      existing.price = item.price
      existing.oldPrice = item.oldPrice
    } else {
      merged.push({ ...item, quantity: Math.min(item.quantity, limit), maxQuantity: limit })
    }
  }
  return merged.filter((item) => item.quantity > 0)
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

function readText(value: unknown): string {
  return typeof value === 'string' ? value : ''
}

const EPOCH_ISO = new Date(0).toISOString()

/** Güvenilmeyen veriyi (localStorage, Firestore) CartItem'a dönüştürür; geçersizse null */
function parseCartItem(value: unknown): CartItem | null {
  if (!isRecord(value)) return null
  const productId = readText(value.productId).trim()
  const price = Number(value.price)
  const quantity = Math.floor(Number(value.quantity))
  if (!productId || !Number.isFinite(price) || price < 0 || !Number.isFinite(quantity) || quantity < 1) return null
  const maxQuantity = quantityLimit(Number(value.maxQuantity))
  const oldPrice = typeof value.oldPrice === 'number' && Number.isFinite(value.oldPrice) ? value.oldPrice : null
  return {
    productId,
    name: readText(value.name),
    image: readText(value.image),
    categorySlug: readText(value.categorySlug),
    price,
    oldPrice,
    quantity: Math.min(quantity, maxQuantity),
    maxQuantity,
    addedAt: readText(value.addedAt) || EPOCH_ISO,
  }
}

/** Sepet satırlarını doğrular: geçersiz satırları atar, adetleri sınırlar, tekrar eden ürünleri teke indirir */
export function parseCartItems(value: unknown): CartItem[] {
  if (!Array.isArray(value)) return []
  const entries: unknown[] = value
  const result: CartItem[] = []
  for (const entry of entries) {
    const item = parseCartItem(entry)
    if (item && !result.some((existing) => existing.productId === item.productId)) result.push(item)
  }
  return result
}

/** Güvenilmeyen veriyi Coupon nesnesine dönüştürür; geçersizse null */
export function parseCoupon(value: unknown): Coupon | null {
  if (!isRecord(value)) return null
  const code = readText(value.code).trim()
  const type = value.type
  const amount = value.value
  if (!code || (type !== 'percent' && type !== 'fixed')) return null
  if (typeof amount !== 'number' || !Number.isFinite(amount) || amount <= 0) return null
  const minAmount = typeof value.minAmount === 'number' && Number.isFinite(value.minAmount) && value.minAmount > 0 ? value.minAmount : 0
  return { code, type, value: amount, minAmount, description: readText(value.description) }
}
