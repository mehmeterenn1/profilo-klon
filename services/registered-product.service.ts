/**
 * Ürün kaydı servisi — Firestore `users/{uid}` belgesinin `registeredProducts` dizisi (RegisteredProduct[]).
 * Ekleme ve çıkarma işlem (transaction) içinde sunucudaki diziyi okuyup yazar: iki sekme birbirinin kaydını ezmez ve
 * bağlantı yokken yazım kuyruğa alınmaz. İkisi de sunucudaki son listeyi döndürür.
 */
import { doc, getDocFromServer, runTransaction, type DocumentData } from 'firebase/firestore'
import type { RegisteredProduct, RegisteredProductInput } from '../types'
import { MAX_REGISTERED_PRODUCTS, parseRegisteredProducts } from '../utils/registered-product'
import { requireFirebase } from './firebase'
import { ServiceError, TIMEOUT_MESSAGE, toPlainData, withTimeout } from './firebase-shared'

const USERS = 'users'

function readProducts(data: DocumentData | undefined): RegisteredProduct[] {
  return parseRegisteredProducts(data?.registeredProducts)
}

/** Sunucudan okur: çevrimdışıyken boş önbellek "kayıt yok" sanılmaz */
export async function listRegisteredProducts(uid: string): Promise<RegisteredProduct[]> {
  const { db } = requireFirebase()
  const snapshot = await withTimeout(getDocFromServer(doc(db, USERS, uid)))
  return readProducts(snapshot.data())
}

/** `change` aynı diziyi döndürürse belge yazılmaz */
async function changeProducts(
  uid: string,
  change: (current: RegisteredProduct[]) => RegisteredProduct[],
): Promise<{ products: RegisteredProduct[]; changed: boolean }> {
  const { db } = requireFirebase()
  const ref = doc(db, USERS, uid)
  let expired = false
  try {
    return await withTimeout(
      runTransaction(db, async (transaction) => {
        const snapshot = await transaction.get(ref)
        // Kullanıcıya "ulaşılamadı" dendikten sonra kayıt yapılmaz
        if (expired) throw new ServiceError('app/timeout', TIMEOUT_MESSAGE)
        const current = readProducts(snapshot.data())
        const products = change(current)
        if (products === current) return { products, changed: false }
        // Profil belgesi burada oluşturulmaz: adsız bir profil kalırdı (ensureUserProfile sayfa açılışında oluşturur)
        if (!snapshot.exists()) {
          throw new ServiceError('app/not-found', 'Hesap bilgileriniz henüz hazır değil. Sayfayı yenileyip tekrar deneyin.')
        }
        transaction.update(ref, { registeredProducts: toPlainData(products) })
        return { products, changed: true }
      }),
    )
  } finally {
    expired = true
  }
}

/** Ürün zaten kayıtlıysa mevcut kayıt korunur ve `added: false` döner */
export async function addRegisteredProduct(
  uid: string,
  input: RegisteredProductInput,
): Promise<{ products: RegisteredProduct[]; added: boolean }> {
  const { products, changed } = await changeProducts(uid, (current) => {
    if (current.some((product) => product.productId === input.productId)) return current
    if (current.length >= MAX_REGISTERED_PRODUCTS) {
      throw new ServiceError(
        'app/invalid',
        `En çok ${MAX_REGISTERED_PRODUCTS} ürün kaydedebilirsiniz. Yeni ürün eklemek için önce listeden bir ürün kaldırın.`,
      )
    }
    return [{ ...input, registeredAt: new Date().toISOString() }, ...current]
  })
  return { products, added: changed }
}

export async function removeRegisteredProduct(uid: string, productId: string): Promise<RegisteredProduct[]> {
  const { products } = await changeProducts(uid, (current) =>
    current.some((product) => product.productId === productId)
      ? current.filter((product) => product.productId !== productId)
      : current,
  )
  return products
}
