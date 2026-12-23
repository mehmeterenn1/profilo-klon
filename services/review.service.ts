/**
 * Ürün yorumları servisi — Firestore `reviews/{reviewId}`.
 * Herkes okuyabilir; yalnızca yorum sahibi yazar/siler. Puan 1-5 arası tam sayıdır (firestore.rules).
 *
 * Listeler `getDocsFromServer` ile okunur: `getDocs` sunucuya ulaşamayınca (emülatör kapalı / ağ yok) hata vermeden
 * boş yerel önbellekten (`metadata.fromCache`) çözülür ve kesinti "henüz yorum yok" gibi görünürdü. Sunucu okuması
 * bu durumda `unavailable` koduyla reddedilir → mapFirestoreError → "Sunucuya ulaşılamadı…" (ReviewSection hata durumu).
 */
import { addDoc, collection, deleteDoc, doc, getDocsFromServer, query, updateDoc, where } from 'firebase/firestore'
import type { Review, ReviewInput } from '../types'
import { isRecord, readBoolean, readIsoDate, readNumber, readString } from '../utils/guards'
import { requireFirebase } from './firebase'
import { toPlainData, withTimeout } from './firebase-shared'

const REVIEWS = 'reviews'
const MAX_COMMENT_LENGTH = 2000

function clampRating(value: number): number {
  return Math.min(5, Math.max(1, Math.round(Number.isFinite(value) ? value : 5)))
}

/** Firestore belgesini Review'a dönüştürür */
export function toReview(id: string, data: unknown): Review {
  const source: Record<string, unknown> = isRecord(data) ? data : {}
  return {
    id,
    productId: readString(source.productId),
    productName: readString(source.productName),
    productImage: readString(source.productImage),
    userId: readString(source.userId),
    userName: readString(source.userName, 'Profilo Kullanıcısı'),
    rating: clampRating(readNumber(source.rating, 5)),
    title: readString(source.title),
    comment: readString(source.comment),
    recommend: readBoolean(source.recommend, true),
    createdAt: readIsoDate(source.createdAt),
  }
}

function newestFirst(list: Review[]): Review[] {
  return [...list].sort((a, b) => b.createdAt.localeCompare(a.createdAt))
}

function cleanInput(input: ReviewInput): ReviewInput {
  return {
    rating: clampRating(input.rating),
    title: input.title.trim(),
    comment: input.comment.trim().slice(0, MAX_COMMENT_LENGTH),
    recommend: input.recommend,
  }
}

export async function listProductReviews(productId: string): Promise<Review[]> {
  const { db } = requireFirebase()
  const snapshot = await withTimeout(getDocsFromServer(query(collection(db, REVIEWS), where('productId', '==', productId))))
  return newestFirst(snapshot.docs.map((entry) => toReview(entry.id, entry.data())))
}

export async function listUserReviews(uid: string): Promise<Review[]> {
  const { db } = requireFirebase()
  const snapshot = await withTimeout(getDocsFromServer(query(collection(db, REVIEWS), where('userId', '==', uid))))
  return newestFirst(snapshot.docs.map((entry) => toReview(entry.id, entry.data())))
}

export async function createReview(input: Omit<Review, 'id' | 'createdAt'>): Promise<Review> {
  const { db } = requireFirebase()
  const data: Omit<Review, 'id'> = {
    ...input,
    ...cleanInput(input),
    createdAt: new Date().toISOString(),
  }
  const plain = toPlainData(data)
  const ref = await withTimeout(addDoc(collection(db, REVIEWS), plain))
  return { id: ref.id, ...plain }
}

export async function updateReview(id: string, input: ReviewInput): Promise<void> {
  const { db } = requireFirebase()
  await withTimeout(updateDoc(doc(db, REVIEWS, id), toPlainData(cleanInput(input))))
}

export async function deleteReview(id: string): Promise<void> {
  const { db } = requireFirebase()
  await withTimeout(deleteDoc(doc(db, REVIEWS, id)))
}
