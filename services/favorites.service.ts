/**
 * Favoriler servisi — Firestore `favorites/{uid}`: { productIds: string[], updatedAt }
 */
import { doc, getDoc, setDoc } from 'firebase/firestore'
import { isRecord, readStringArray } from '../utils/guards'
import { requireFirebase } from './firebase'
import { withTimeout } from './firebase-shared'

const FAVORITES = 'favorites'

/** Kayıtlı favori ürün kimlikleri (belge yoksa boş liste) */
export async function loadFavorites(uid: string): Promise<string[]> {
  const { db } = requireFirebase()
  const snapshot = await withTimeout(getDoc(doc(db, FAVORITES, uid)))
  if (!snapshot.exists()) return []
  const data: unknown = snapshot.data()
  return isRecord(data) ? [...new Set(readStringArray(data.productIds))] : []
}

export async function saveFavorites(uid: string, productIds: string[]): Promise<void> {
  const { db } = requireFirebase()
  await withTimeout(
    setDoc(doc(db, FAVORITES, uid), {
      productIds: [...new Set(productIds)],
      updatedAt: new Date().toISOString(),
    }),
  )
}
