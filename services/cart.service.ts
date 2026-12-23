/**
 * Sepet servisi — Firestore `carts/{uid}`: { items: CartItem[], couponCode: string | null, updatedAt }
 * Oturum açan kullanıcının sepeti cihazlar arasında senkron tutulur (plugins/persistence.client.ts).
 */
import { doc, getDoc, setDoc } from 'firebase/firestore'
import type { CartItem } from '../types'
import { parseCartItems } from '../utils/cart'
import { isRecord } from '../utils/guards'
import { requireFirebase } from './firebase'
import { toPlainData, withTimeout } from './firebase-shared'

const CARTS = 'carts'

export async function loadCart(uid: string): Promise<{ items: CartItem[]; couponCode: string | null } | null> {
  const { db } = requireFirebase()
  const snapshot = await withTimeout(getDoc(doc(db, CARTS, uid)))
  if (!snapshot.exists()) return null
  const data: unknown = snapshot.data()
  if (!isRecord(data)) return { items: [], couponCode: null }
  const couponCode = typeof data.couponCode === 'string' && data.couponCode.trim() !== '' ? data.couponCode : null
  return { items: parseCartItems(data.items), couponCode }
}

export async function saveCart(uid: string, items: CartItem[], couponCode: string | null): Promise<void> {
  const { db } = requireFirebase()
  await withTimeout(
    setDoc(doc(db, CARTS, uid), {
      items: toPlainData(items),
      couponCode,
      updatedAt: new Date().toISOString(),
    }),
  )
}
