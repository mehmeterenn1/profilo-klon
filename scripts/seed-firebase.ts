/**
 * Firebase örnek verisi (docs/ARCHITECTURE.md §9.3) — `npm run seed:firebase`
 * (= tsx --env-file=.env scripts/seed-firebase.ts). Önce `npm run emulators` çalıştırılmalıdır.
 *
 * İstemci SDK ile oluşturulanlar:
 *  - Test kullanıcısı (SEED_USER_EMAIL / SEED_USER_PASSWORD) + users/{uid} profili
 *  - 2 adres (Ev — varsayılan, İş — kurumsal), 1 örnek sipariş (durum: shipped), favoriler, sepet, 3 yorum
 *  - 2 demo kullanıcı ve birkaç ürüne yorumları
 *
 * İdempotenttir: kullanıcı varsa giriş yapılır, belgeler sabit kimliklerle yeniden yazılır. Siparişler
 * güvenlik kurallarınca güncellenemediği için örnek sipariş yalnızca yoksa oluşturulur.
 * Ürün bilgileri server-api/data/products.json'dan okunur; dosya yoksa sabit yedek bilgiler kullanılır.
 *
 * Not: Bu betik yalnızca TEST verisi üretir; gerçek kişisel veri veya gerçek şifre kullanmayın.
 */
import { readFile } from 'node:fs/promises'
import { parseEnv } from 'node:util'
import { getApps, initializeApp } from 'firebase/app'
import {
  connectAuthEmulator,
  createUserWithEmailAndPassword,
  getAuth,
  signInWithEmailAndPassword,
  signOut,
  updateProfile,
  type Auth,
  type User,
} from 'firebase/auth'
import {
  collection,
  connectFirestoreEmulator,
  doc,
  getDocs,
  getFirestore,
  query,
  setDoc,
  where,
  type Firestore,
} from 'firebase/firestore'
import type { Address, AddressSnapshot, AppUser, CartItem, Order, OrderItem, Review } from '../types'
import { calculateCartTotals, roundMoney } from '../utils/cart'

// ── yapılandırma ───────────────────────────────────────────────────────────
const env = process.env
const firebaseConfig = {
  apiKey: env.NUXT_PUBLIC_FIREBASE_API_KEY ?? '',
  authDomain: env.NUXT_PUBLIC_FIREBASE_AUTH_DOMAIN ?? '',
  projectId: env.NUXT_PUBLIC_FIREBASE_PROJECT_ID ?? '',
  storageBucket: env.NUXT_PUBLIC_FIREBASE_STORAGE_BUCKET ?? '',
  messagingSenderId: env.NUXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID ?? '',
  appId: env.NUXT_PUBLIC_FIREBASE_APP_ID ?? '',
}
const useEmulator = (env.NUXT_PUBLIC_FIREBASE_USE_EMULATOR ?? '').trim().toLowerCase() === 'true'
const emulatorHost = (env.NUXT_PUBLIC_FIREBASE_EMULATOR_HOST ?? '').trim() || '127.0.0.1'
const seedEmail = (env.SEED_USER_EMAIL ?? '').trim()
const seedPassword = env.SEED_USER_PASSWORD ?? ''

/** Firestore yanıt vermezse (emülatör kapalı) betik sonsuza dek beklemesin */
const OPERATION_TIMEOUT_MS = 15000

class SeedError extends Error {}

// ── ürün bilgileri ─────────────────────────────────────────────────────────
interface SeedProduct {
  id: string
  name: string
  image: string
  categorySlug: string
  price: number
  oldPrice: number | null
  stock: number
}

// Hepsi katalogda (server-api/data/products.json) bulunan ürünler olmalı: sipariş/favori/yorum bağlantıları /product/:id'ye gider.
const SEED_PRODUCT_IDS = ['CGK264Y0TR', 'BD3186ICFP', 'TKP1001'] as const

/** products.json bulunamazsa kullanılan yedek bilgiler (eğitim amaçlı örnek değerler) */
const FALLBACK_PRODUCTS: SeedProduct[] = [
  {
    id: 'CGK264Y0TR',
    name: 'Çamaşır Makinesi, 11 kg, maks. 1400 dev./dak.',
    image: '/images/products/CGK264Y0TR.webp',
    categorySlug: 'camasir-makinesi',
    price: 58200,
    oldPrice: 63300,
    stock: 35,
  },
  {
    id: 'BD3186ICFP',
    name: 'Alttan Donduruculu Buzdolabı, 186 x 86 cm, Paslanmaz çelik',
    image: '/images/products/BD3186ICFP.webp',
    categorySlug: 'buzdolabi',
    price: 101700,
    oldPrice: 127100,
    stock: 24,
  },
  {
    id: 'TKP1001',
    name: 'Türk Kahve Makinesi, Gümüş',
    image: '/images/products/TKP1001.webp',
    categorySlug: 'turk-kahve-makinesi',
    price: 2290,
    oldPrice: 2400,
    stock: 49,
  },
]

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function toSeedProduct(value: unknown): SeedProduct | null {
  if (!isRecord(value) || typeof value.id !== 'string' || typeof value.name !== 'string') return null
  const price = Number(value.price)
  if (!Number.isFinite(price)) return null
  const images: unknown[] = Array.isArray(value.images) ? value.images : []
  const firstImage = images.find((entry): entry is string => typeof entry === 'string')
  const image = typeof value.image === 'string' ? value.image : (firstImage ?? '')
  return {
    id: value.id,
    name: value.name,
    image,
    categorySlug: typeof value.categorySlug === 'string' ? value.categorySlug : '',
    price,
    oldPrice: typeof value.oldPrice === 'number' && Number.isFinite(value.oldPrice) ? value.oldPrice : null,
    stock: typeof value.stock === 'number' && Number.isFinite(value.stock) ? value.stock : 10,
  }
}

async function loadProducts(): Promise<{ products: SeedProduct[]; source: string }> {
  const fileUrl = new URL('../server-api/data/products.json', import.meta.url)
  let parsed: unknown
  try {
    parsed = JSON.parse(await readFile(fileUrl, 'utf8'))
  } catch {
    return { products: FALLBACK_PRODUCTS, source: 'yedek ürün bilgileri (products.json bulunamadı)' }
  }
  const list: unknown[] = Array.isArray(parsed)
    ? parsed
    : isRecord(parsed) && Array.isArray(parsed.products)
      ? parsed.products
      : []
  const catalog = list.map(toSeedProduct).filter((product): product is SeedProduct => product !== null)
  const products = SEED_PRODUCT_IDS.map(
    (id) => catalog.find((product) => product.id === id) ?? FALLBACK_PRODUCTS.find((product) => product.id === id),
  ).filter((product): product is SeedProduct => product !== undefined)
  // Katalogda olan başka ürünler de demo yorumları için kullanılabilir.
  const extras = catalog.filter((product) => !products.some((entry) => entry.id === product.id)).slice(0, 2)
  return { products: [...products, ...extras], source: 'server-api/data/products.json' }
}

// ── yardımcılar ────────────────────────────────────────────────────────────
function withTimeout<T>(promise: Promise<T>, label: string): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(
      () =>
        reject(
          new SeedError(
            `${label} ${OPERATION_TIMEOUT_MS / 1000} sn içinde tamamlanamadı. Firestore${useEmulator ? ' emülatörünün (npm run emulators)' : ''} çalıştığından emin olun.`,
          ),
        ),
      OPERATION_TIMEOUT_MS,
    )
  })
  return Promise.race([promise, timeout]).finally(() => clearTimeout(timer))
}

function errorCode(error: unknown): string {
  return isRecord(error) && typeof error.code === 'string' ? error.code : ''
}

function daysAgo(days: number, hour = 10): string {
  const date = new Date()
  date.setUTCDate(date.getUTCDate() - days)
  date.setUTCHours(hour, 0, 0, 0)
  return date.toISOString()
}

function toCartItem(product: SeedProduct, quantity: number, addedAt: string): CartItem {
  const maxQuantity = Math.max(1, Math.min(5, Math.floor(product.stock)))
  return {
    productId: product.id,
    name: product.name,
    image: product.image,
    categorySlug: product.categorySlug,
    price: product.price,
    oldPrice: product.oldPrice,
    quantity: Math.min(quantity, maxQuantity),
    maxQuantity,
    addedAt,
  }
}

/** Kullanıcı yoksa oluşturur, varsa giriş yapar */
async function signInOrCreate(auth: Auth, email: string, password: string, displayName: string): Promise<{ user: User; created: boolean }> {
  try {
    const credential = await createUserWithEmailAndPassword(auth, email, password)
    await updateProfile(credential.user, { displayName })
    return { user: credential.user, created: true }
  } catch (error) {
    if (errorCode(error) !== 'auth/email-already-in-use') throw error
    const credential = await signInWithEmailAndPassword(auth, email, password)
    return { user: credential.user, created: false }
  }
}

async function writeProfile(db: Firestore, user: User, profile: Omit<AppUser, 'uid' | 'emailVerified' | 'createdAt'>): Promise<void> {
  const data: Omit<AppUser, 'uid'> = {
    ...profile,
    emailVerified: user.emailVerified,
    createdAt: user.metadata.creationTime ? new Date(user.metadata.creationTime).toISOString() : new Date().toISOString(),
  }
  await withTimeout(setDoc(doc(db, 'users', user.uid), data, { merge: true }), 'Kullanıcı profili yazımı')
}

function snapshotOf(address: Address): AddressSnapshot {
  const { userId: _userId, createdAt: _createdAt, isDefault: _isDefault, ...snapshot } = address
  return snapshot
}

// ── ana akış ───────────────────────────────────────────────────────────────
/**
 * .env.example'daki demo şifresi (dosya yoksa null). Bu şifre repoda herkese açıktır; emülatör kapalıyken
 * (gerçek Firebase projesi) bununla hesap açılmasın diye main() karşılaştırır. Ayrıştırma --env-file ile aynıdır.
 */
async function readExampleSeedPassword(): Promise<string | null> {
  try {
    const text = await readFile(new URL('../.env.example', import.meta.url), 'utf8')
    return parseEnv(text).SEED_USER_PASSWORD ?? null
  } catch {
    return null
  }
}

async function main(): Promise<void> {
  if (!firebaseConfig.apiKey || !firebaseConfig.projectId) {
    throw new SeedError(
      'Firebase yapılandırması eksik. .env dosyasında NUXT_PUBLIC_FIREBASE_API_KEY ve NUXT_PUBLIC_FIREBASE_PROJECT_ID tanımlı olmalı (.env.example dosyasını kopyalayın).',
    )
  }
  if (!seedEmail || !seedPassword) {
    throw new SeedError('SEED_USER_EMAIL ve SEED_USER_PASSWORD .env dosyasında tanımlı olmalı (.env.example).')
  }
  if (seedPassword.length < 8) {
    throw new SeedError('SEED_USER_PASSWORD en az 8 karakter olmalı.')
  }
  if (!useEmulator && seedPassword === (await readExampleSeedPassword())) {
    throw new SeedError(
      'Emülatör kapalıyken .env.example\'daki herkese açık demo şifresi kullanılamaz: gerçek projede şifresi bilinen bir hesap ' +
        'oluşurdu. .env dosyasında SEED_USER_PASSWORD değerini değiştirin.',
    )
  }

  const app = getApps()[0] ?? initializeApp(firebaseConfig)
  const auth = getAuth(app)
  const db = getFirestore(app)
  if (useEmulator) {
    connectAuthEmulator(auth, `http://${emulatorHost}:9099`, { disableWarnings: true })
    connectFirestoreEmulator(db, emulatorHost, 8080)
    console.log(`→ Firebase emülatörü: ${emulatorHost} (Auth 9099, Firestore 8080), proje: ${firebaseConfig.projectId}`)
  } else {
    console.log(`→ Firebase projesi: ${firebaseConfig.projectId} (emülatör KAPALI — veriler gerçek projeye yazılacak)`)
  }

  const { products, source } = await loadProducts()
  console.log(`→ Ürün bilgileri: ${source}`)
  const [washer, fridge, coffee] = SEED_PRODUCT_IDS.map(
    (id) => products.find((product) => product.id === id) ?? FALLBACK_PRODUCTS.find((product) => product.id === id),
  )
  if (!washer || !fridge || !coffee) throw new SeedError('Örnek ürün bilgileri hazırlanamadı.')

  const summary: string[] = []

  // ── 1) Test kullanıcısı ────────────────────────────────────────────────
  const testUser = await signInOrCreate(auth, seedEmail, seedPassword, 'Deniz Test')
  const uid = testUser.user.uid
  summary.push(`Test kullanıcısı ${testUser.created ? 'oluşturuldu' : 'zaten vardı, giriş yapıldı'}: ${seedEmail}`)

  await writeProfile(db, testUser.user, {
    email: seedEmail,
    firstName: 'Deniz',
    lastName: 'Test',
    displayName: 'Deniz Test',
    phone: '0555 000 00 00',
    marketingConsent: false,
  })
  summary.push('users belgesi yazıldı')

  // ── 2) Adresler ────────────────────────────────────────────────────────
  const home: Address = {
    id: `seed-home-${uid}`,
    userId: uid,
    title: 'Ev',
    type: 'individual',
    firstName: 'Deniz',
    lastName: 'Test',
    phone: '0555 000 00 00',
    city: 'İstanbul',
    district: 'Kadıköy',
    neighborhood: 'Örnek Mahallesi',
    addressLine: 'Deneme Sokak No: 1 Daire: 2',
    postalCode: '34710',
    companyName: '',
    taxOffice: '',
    taxNumber: '',
    isDefault: true,
    createdAt: daysAgo(30),
  }
  const office: Address = {
    id: `seed-office-${uid}`,
    userId: uid,
    title: 'İş',
    type: 'corporate',
    firstName: 'Deniz',
    lastName: 'Test',
    phone: '0555 000 00 01',
    city: 'Ankara',
    district: 'Çankaya',
    neighborhood: 'Deneme Mahallesi',
    addressLine: 'Örnek Caddesi No: 10 Kat: 3',
    postalCode: '06420',
    companyName: 'Örnek Teknoloji A.Ş.',
    taxOffice: 'Çankaya',
    taxNumber: '1234567890',
    isDefault: false,
    createdAt: daysAgo(20),
  }
  for (const address of [home, office]) {
    const { id, ...data } = address
    await withTimeout(setDoc(doc(db, 'addresses', id), data), 'Adres yazımı')
  }
  summary.push('2 adres yazıldı (Ev — varsayılan, İş — kurumsal)')

  // ── 3) Örnek sipariş (durum: shipped) ──────────────────────────────────
  const orderId = `seed-order-${uid}`
  const existingOrders = await withTimeout(
    getDocs(query(collection(db, 'orders'), where('userId', '==', uid))),
    'Sipariş sorgusu',
  )
  if (existingOrders.docs.some((entry) => entry.id === orderId)) {
    summary.push('Örnek sipariş zaten vardı (siparişler güncellenemez, atlandı)')
  } else {
    const orderCartItems = [toCartItem(washer, 1, daysAgo(8)), toCartItem(coffee, 2, daysAgo(8))]
    const shippingMethod = { id: 'standard' as const, label: 'Standart Teslimat', price: 0, estimatedDays: '3-5 iş günü' }
    const totals = calculateCartTotals(orderCartItems, null, 0)
    const items: OrderItem[] = orderCartItems.map((item) => ({
      productId: item.productId,
      name: item.name,
      image: item.image,
      price: item.price,
      quantity: item.quantity,
      lineTotal: roundMoney(item.price * item.quantity),
    }))
    const createdAt = daysAgo(7)
    const order: Omit<Order, 'id'> = {
      orderNumber: `PR-${createdAt.slice(0, 10).replace(/-/g, '')}-1001`,
      userId: uid,
      items,
      shippingAddress: snapshotOf(home),
      billingAddress: snapshotOf(home),
      shippingMethod,
      payment: { method: 'credit-card', cardBrand: 'visa', cardLast4: '1111', installments: 3 },
      totals,
      couponCode: null,
      status: 'shipped',
      statusHistory: [
        { status: 'received', date: createdAt },
        { status: 'preparing', date: daysAgo(6) },
        { status: 'shipped', date: daysAgo(5) },
      ],
      createdAt,
    }
    await withTimeout(setDoc(doc(db, 'orders', orderId), order), 'Sipariş yazımı')
    summary.push(`Örnek sipariş oluşturuldu: ${order.orderNumber} (kargoda)`)
  }

  // ── 4) Favoriler ve sepet ──────────────────────────────────────────────
  await withTimeout(
    setDoc(doc(db, 'favorites', uid), { productIds: [washer.id, coffee.id], updatedAt: new Date().toISOString() }),
    'Favori yazımı',
  )
  await withTimeout(
    setDoc(doc(db, 'carts', uid), {
      items: [toCartItem(fridge, 1, daysAgo(1))],
      couponCode: null,
      updatedAt: new Date().toISOString(),
    }),
    'Sepet yazımı',
  )
  summary.push('Favoriler (2 ürün) ve sepet (1 ürün) yazıldı')

  // ── 5) Yorumlar ────────────────────────────────────────────────────────
  async function writeReview(user: User, userName: string, product: SeedProduct, review: Pick<Review, 'rating' | 'title' | 'comment' | 'recommend'>, createdAt: string): Promise<void> {
    const data: Omit<Review, 'id'> = {
      productId: product.id,
      productName: product.name,
      productImage: product.image,
      userId: user.uid,
      userName,
      rating: review.rating,
      title: review.title,
      comment: review.comment,
      recommend: review.recommend,
      createdAt,
    }
    await withTimeout(setDoc(doc(db, 'reviews', `seed-${user.uid}-${product.id}`), data), 'Yorum yazımı')
  }

  await writeReview(testUser.user, 'Deniz T.', washer, {
    rating: 5,
    title: 'Sessiz ve hızlı',
    comment: 'Hızlı programı kısa sürede temiz yıkıyor, sıkma sırasında bile oldukça sessiz. Kurulum ekibi de çok ilgiliydi.',
    recommend: true,
  }, daysAgo(4))
  await writeReview(testUser.user, 'Deniz T.', fridge, {
    rating: 4,
    title: 'Geniş ve sessiz',
    comment: 'İç hacmi geniş, sebzelik çekmecesi ürünleri uzun süre taze tutuyor. Kapı rafları biraz daha derin olabilirdi.',
    recommend: true,
  }, daysAgo(3))
  await writeReview(testUser.user, 'Deniz T.', coffee, {
    rating: 5,
    title: 'Bol köpüklü kahve',
    comment: 'Kahvesi gerçekten köpüklü oluyor, taşma sensörü çok işe yarıyor. Temizlemesi de kolay.',
    recommend: true,
  }, daysAgo(2))
  summary.push('Test kullanıcısının 3 yorumu yazıldı')
  await signOut(auth)

  // ── 6) Demo kullanıcılar ve yorumları ──────────────────────────────────
  const domain = seedEmail.split('@')[1] ?? 'example.test'
  const demoUsers = [
    {
      email: `demo.ayse@${domain}`,
      firstName: 'Ayşe',
      lastName: 'Demo',
      reviews: [
        { product: washer, rating: 4, title: 'Fiyat/performans ürünü', comment: 'Kapasitesi geniş, programları kullanışlı. Ekranın biraz daha büyük olmasını isterdim.', recommend: true, days: 12 },
        { product: coffee, rating: 3, title: 'Fena değil', comment: 'Kahvesi güzel fakat iki fincanlık hazırlarken biraz uzun sürüyor.', recommend: false, days: 9 },
      ],
    },
    {
      email: `demo.mehmet@${domain}`,
      firstName: 'Mehmet',
      lastName: 'Örnek',
      reviews: [
        { product: fridge, rating: 5, title: 'Çok memnunum', comment: 'Alttaki dondurucu bölmesi kullanışlı, buzlanma yapmıyor. Gece çalışırken sesi neredeyse duyulmuyor.', recommend: true, days: 15 },
        { product: washer, rating: 5, title: 'Tavsiye ederim', comment: 'Leke çıkarma programı beklediğimden iyi. Teslimat da zamanında yapıldı.', recommend: true, days: 6 },
      ],
    },
  ]

  for (const [index, demo] of demoUsers.entries()) {
    const displayName = `${demo.firstName} ${demo.lastName}`
    // Demo hesapların şifresi test kullanıcısının şifresinden türetilir (kodda sabit şifre tutulmaz).
    const result = await signInOrCreate(auth, demo.email, `${seedPassword}-demo${index + 1}`, displayName)
    await writeProfile(db, result.user, {
      email: demo.email,
      firstName: demo.firstName,
      lastName: demo.lastName,
      displayName,
      phone: '',
      marketingConsent: false,
    })
    for (const review of demo.reviews) {
      await writeReview(
        result.user,
        `${demo.firstName} ${demo.lastName.charAt(0)}.`,
        review.product,
        { rating: review.rating, title: review.title, comment: review.comment, recommend: review.recommend },
        daysAgo(review.days),
      )
    }
    await signOut(auth)
    summary.push(`Demo kullanıcı ${result.created ? 'oluşturuldu' : 'güncellendi'}: ${demo.email} (${demo.reviews.length} yorum)`)
  }

  console.log('\n✔ Firebase örnek verisi hazır:')
  for (const line of summary) console.log(`  • ${line}`)
  console.log(`\nGiriş: ${seedEmail} (şifre: .env → SEED_USER_PASSWORD)`)
}

function describeError(error: unknown): string {
  if (error instanceof SeedError) return error.message
  const code = errorCode(error)
  if (code === 'auth/network-request-failed') {
    return useEmulator
      ? `Auth emülatörüne ulaşılamadı (${emulatorHost}:9099). Önce "npm run emulators" komutunu çalıştırın.`
      : 'Firebase Authentication sunucusuna ulaşılamadı. İnternet bağlantınızı ve .env yapılandırmasını kontrol edin.'
  }
  if (code === 'auth/wrong-password' || code === 'auth/invalid-credential' || code === 'auth/invalid-login-credentials') {
    return 'Kullanıcı zaten var ancak şifre eşleşmiyor. SEED_USER_PASSWORD değerini kontrol edin veya emülatör verisini sıfırlayın.'
  }
  if (code === 'auth/operation-not-allowed') {
    return 'E-posta/şifre ile giriş Firebase projesinde etkin değil (Firebase konsolu > Authentication > Sign-in method).'
  }
  if (code === 'auth/weak-password') return 'SEED_USER_PASSWORD çok zayıf (en az 8 karakter kullanın).'
  if (code === 'permission-denied') {
    return 'Firestore güvenlik kuralları yazmayı reddetti. Emülatörün firestore.rules dosyasıyla başlatıldığından emin olun.'
  }
  if (error instanceof Error) return `${code ? `${code}: ` : ''}${error.message}`
  return String(error)
}

main()
  .then(() => process.exit(0))
  .catch((error: unknown) => {
    console.error(`\n✖ Örnek veri oluşturulamadı: ${describeError(error)}`)
    process.exit(1)
  })
