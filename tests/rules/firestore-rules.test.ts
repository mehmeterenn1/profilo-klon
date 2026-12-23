/**
 * Firestore güvenlik kuralları testleri (`firestore.rules`) — "kullanıcı yalnızca kendi verisine erişir" ilkesinin kanıtı.
 *
 * Firebase emülatörü (Auth 9099 + Firestore 8080) gerekir; kapalıysa bu dosyadaki testler ATLANIR, böylece `npm test`
 * her ortamda geçer. Çalıştırmak için: `npm run emulators` (ayrı terminalde) → `npm test`.
 *
 * İki bağımsız Firebase uygulaması (iki ayrı oturum: Ayşe ve Burak) ve oturumsuz bir uygulama kullanılır. Kullanıcılar her
 * çalıştırmada rastgele e-postayla emülatörde oluşturulur ve sonda silinir; gerçek veri veya gerçek şifre yoktur.
 * Yorumlar katalogda olmayan sahte bir ürün kimliğine yazılır; böylece test, sitedeki ürün sayfalarında görünmez.
 */
import { randomUUID } from 'node:crypto'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { deleteApp, initializeApp, type FirebaseApp } from 'firebase/app'
import { connectAuthEmulator, createUserWithEmailAndPassword, deleteUser, getAuth, type Auth } from 'firebase/auth'
import {
  addDoc,
  collection,
  connectFirestoreEmulator,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  initializeFirestore,
  query,
  setDoc,
  updateDoc,
  where,
  type Firestore,
} from 'firebase/firestore'

const HOST = process.env.FIREBASE_EMULATOR_HOST_FOR_TESTS ?? '127.0.0.1'
const PROJECT_ID = 'demo-profilo'

async function emulatorsUp(): Promise<boolean> {
  try {
    const signal = AbortSignal.timeout(1500)
    const [authRes, dbRes] = await Promise.all([
      fetch(`http://${HOST}:9099/`, { signal }),
      fetch(`http://${HOST}:8080/`, { signal }),
    ])
    return authRes.ok && dbRes.ok
  } catch {
    return false
  }
}

const available = await emulatorsUp()

interface Client {
  app: FirebaseApp
  auth: Auth
  db: Firestore
  uid: string
}

function createApp(name: string): { app: FirebaseApp; auth: Auth; db: Firestore } {
  const app = initializeApp({ apiKey: 'demo-api-key', projectId: PROJECT_ID, authDomain: `${PROJECT_ID}.firebaseapp.com` }, name)
  const auth = getAuth(app)
  connectAuthEmulator(auth, `http://${HOST}:9099`, { disableWarnings: true })
  const db = initializeFirestore(app, {})
  connectFirestoreEmulator(db, HOST, 8080)
  return { app, auth, db }
}

async function signedInClient(label: string): Promise<Client> {
  const base = createApp(`rules-${label}-${randomUUID()}`)
  const email = `rules-${label}-${randomUUID().slice(0, 8)}@profiloklon.example`
  const credential = await createUserWithEmailAndPassword(base.auth, email, randomUUID())
  return { ...base, uid: credential.user.uid }
}

const denied = { code: 'permission-denied' }

/** Katalogda olmayan ürün kimliği — test yorumları gerçek ürün sayfalarına düşmez. */
const TEST_PRODUCT_ID = `RULES-TEST-${randomUUID().slice(0, 8)}`

const sampleItem = {
  productId: 'CGK264Y0TR',
  name: 'Çamaşır Makinesi',
  image: '/images/products/CGK264Y0TR.webp',
  price: 24999,
  quantity: 1,
}

describe.skipIf(!available)('firestore.rules — kullanıcı yalnız kendi verisine erişir', () => {
  let ayse: Client
  let burak: Client
  let guest: { app: FirebaseApp; db: Firestore }

  beforeAll(async () => {
    ayse = await signedInClient('ayse')
    burak = await signedInClient('burak')
    guest = createApp(`rules-guest-${randomUUID()}`)
  }, 30_000)

  afterAll(async () => {
    for (const client of [ayse, burak]) {
      if (client?.auth.currentUser) await deleteUser(client.auth.currentUser).catch(() => undefined)
    }
    await Promise.all([ayse, burak, guest].filter(Boolean).map((c) => deleteApp(c.app)))
  })

  it('users: sahibi kendi profilini yazıp okur; başkası ve oturumsuz ziyaretçi okuyamaz', async () => {
    const ref = doc(ayse.db, 'users', ayse.uid)
    await setDoc(ref, { firstName: 'Ayşe', lastName: 'Test', email: 'x@profiloklon.example' })
    expect((await getDoc(ref)).exists()).toBe(true)
    await expect(getDoc(doc(burak.db, 'users', ayse.uid))).rejects.toMatchObject(denied)
    await expect(getDoc(doc(guest.db, 'users', ayse.uid))).rejects.toMatchObject(denied)
    await expect(setDoc(doc(burak.db, 'users', ayse.uid), { firstName: 'Saldırgan' })).rejects.toMatchObject(denied)
    await expect(deleteDoc(ref)).rejects.toMatchObject(denied)
  })

  it('carts ve favorites: yalnız sahibi okur/yazar; dizi alanları dizi olmak zorunda', async () => {
    await setDoc(doc(ayse.db, 'carts', ayse.uid), { items: [sampleItem], couponCode: null, updatedAt: new Date().toISOString() })
    await setDoc(doc(ayse.db, 'favorites', ayse.uid), { productIds: ['CGK264Y0TR'], updatedAt: new Date().toISOString() })
    await expect(getDoc(doc(burak.db, 'carts', ayse.uid))).rejects.toMatchObject(denied)
    await expect(getDoc(doc(burak.db, 'favorites', ayse.uid))).rejects.toMatchObject(denied)
    await expect(setDoc(doc(burak.db, 'carts', ayse.uid), { items: [], couponCode: null })).rejects.toMatchObject(denied)
    await expect(getDoc(doc(guest.db, 'carts', ayse.uid))).rejects.toMatchObject(denied)
    await expect(setDoc(doc(ayse.db, 'carts', ayse.uid), { items: 'bozuk', couponCode: null })).rejects.toMatchObject(denied)
    await expect(setDoc(doc(ayse.db, 'favorites', ayse.uid), { productIds: 'bozuk' })).rejects.toMatchObject(denied)
  })

  it('addresses: başkasının adresi okunamaz, sorgulanamaz, başkası adına adres oluşturulamaz ve sahiplik devredilemez', async () => {
    const address = { userId: ayse.uid, title: 'Ev', city: 'İstanbul', line: 'Test Mah. 1' }
    const ref = await addDoc(collection(ayse.db, 'addresses'), address)
    expect((await getDoc(ref)).exists()).toBe(true)
    await expect(getDoc(doc(burak.db, 'addresses', ref.id))).rejects.toMatchObject(denied)
    await expect(getDocs(query(collection(burak.db, 'addresses'), where('userId', '==', ayse.uid)))).rejects.toMatchObject(denied)
    await expect(addDoc(collection(burak.db, 'addresses'), { ...address })).rejects.toMatchObject(denied)
    await expect(updateDoc(doc(burak.db, 'addresses', ref.id), { title: 'Değişti' })).rejects.toMatchObject(denied)
    await expect(updateDoc(ref, { userId: burak.uid })).rejects.toMatchObject(denied)
    await expect(deleteDoc(doc(burak.db, 'addresses', ref.id))).rejects.toMatchObject(denied)
    // kendi sorgusu ve kendi güncellemesi çalışır
    const own = await getDocs(query(collection(ayse.db, 'addresses'), where('userId', '==', ayse.uid)))
    expect(own.size).toBeGreaterThan(0)
    await updateDoc(ref, { title: 'Ev (güncel)' })
    await deleteDoc(ref)
  })

  it('orders: sahibi oluşturur ve okur; güncelleme/silme ve başkasının okuması yasak; boş sipariş reddedilir', async () => {
    const order = { userId: ayse.uid, items: [sampleItem], total: 24999, status: 'received', createdAt: new Date().toISOString() }
    const ref = await addDoc(collection(ayse.db, 'orders'), order)
    expect((await getDoc(ref)).exists()).toBe(true)
    await expect(updateDoc(ref, { status: 'delivered' })).rejects.toMatchObject(denied)
    await expect(deleteDoc(ref)).rejects.toMatchObject(denied)
    await expect(getDoc(doc(burak.db, 'orders', ref.id))).rejects.toMatchObject(denied)
    await expect(addDoc(collection(ayse.db, 'orders'), { ...order, items: [] })).rejects.toMatchObject(denied)
    await expect(addDoc(collection(burak.db, 'orders'), order)).rejects.toMatchObject(denied)
  })

  it('reviews: herkes okur; puan 1-5, yorum ≤ 2000, başlık ≤ 100; yalnız sahibi düzenler/siler; sahip ve ürün değişmez', async () => {
    const review = {
      productId: TEST_PRODUCT_ID,
      userId: ayse.uid,
      userName: 'Ayşe T.',
      rating: 5,
      title: 'Güzel',
      comment: 'Sessiz çalışıyor.',
      recommend: true,
      createdAt: new Date().toISOString(),
    }
    const ref = await addDoc(collection(ayse.db, 'reviews'), review)
    const publicRead = await getDocs(query(collection(guest.db, 'reviews'), where('productId', '==', TEST_PRODUCT_ID)))
    expect(publicRead.size).toBe(1)
    // geçersiz içerik
    await expect(addDoc(collection(ayse.db, 'reviews'), { ...review, rating: 6 })).rejects.toMatchObject(denied)
    await expect(addDoc(collection(ayse.db, 'reviews'), { ...review, rating: 0 })).rejects.toMatchObject(denied)
    await expect(addDoc(collection(ayse.db, 'reviews'), { ...review, rating: 4.5 })).rejects.toMatchObject(denied)
    await expect(addDoc(collection(ayse.db, 'reviews'), { ...review, comment: 'a'.repeat(2001) })).rejects.toMatchObject(denied)
    await expect(addDoc(collection(ayse.db, 'reviews'), { ...review, title: 'b'.repeat(101) })).rejects.toMatchObject(denied)
    // başkası adına veya oturumsuz yazılamaz
    await expect(addDoc(collection(burak.db, 'reviews'), review)).rejects.toMatchObject(denied)
    await expect(addDoc(collection(guest.db, 'reviews'), review)).rejects.toMatchObject(denied)
    // başkası düzenleyemez/silemez; sahibi de puanı bozamaz, sahipliği veya ürünü değiştiremez
    await expect(updateDoc(doc(burak.db, 'reviews', ref.id), { rating: 1 })).rejects.toMatchObject(denied)
    await expect(updateDoc(ref, { rating: 9 })).rejects.toMatchObject(denied)
    await expect(updateDoc(ref, { userId: burak.uid })).rejects.toMatchObject(denied)
    await expect(updateDoc(ref, { productId: 'CGK264Y0TR' })).rejects.toMatchObject(denied)
    await expect(deleteDoc(doc(burak.db, 'reviews', ref.id))).rejects.toMatchObject(denied)
    // sahibinin geçerli düzenlemesi ve silmesi çalışır
    await updateDoc(ref, { rating: 4, title: 'Gayet iyi', comment: 'Sessiz ve hızlı.', recommend: true })
    expect((await getDoc(ref)).get('rating')).toBe(4)
    await deleteDoc(ref)
    expect((await getDoc(ref)).exists()).toBe(false)
  })
})
