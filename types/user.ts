/**
 * Kullanıcı, adres ve yorum tipleri — veri kaynağı: Firebase Auth + Firestore
 * (users, addresses, reviews koleksiyonları)
 */

/** Firestore: users/{uid} + Firebase Auth bilgilerinin birleşimi */
export interface AppUser {
  uid: string
  email: string
  firstName: string
  lastName: string
  displayName: string
  phone: string
  emailVerified: boolean
  marketingConsent: boolean
  createdAt: string
}

export type ProfileUpdateInput = Pick<AppUser, 'firstName' | 'lastName' | 'phone' | 'marketingConsent'>

/** Firestore: users/{uid} belgesindeki `registeredProducts` dizisinin öğesi (/account/products) */
export interface RegisteredProduct {
  /** Katalogdaki ürün kimliği = model numarası */
  productId: string
  name: string
  image: string
  /** Takvim günü, YYYY-MM-DD */
  purchaseDate: string
  registeredAt: string
}

/** Ürün kayıt formunun verisi (kayıt zamanını servis ekler) */
export type RegisteredProductInput = Omit<RegisteredProduct, 'registeredAt'>

export interface LoginInput {
  email: string
  password: string
  remember: boolean
}

export interface RegisterInput {
  firstName: string
  lastName: string
  email: string
  phone: string
  password: string
  passwordConfirm: string
  kvkkAccepted: boolean
  marketingConsent: boolean
}

export type AuthStatus = 'idle' | 'loading' | 'authenticated' | 'guest' | 'unavailable'

export type AddressType = 'individual' | 'corporate'

/** Firestore: addresses/{addressId} */
export interface Address {
  id: string
  userId: string
  /** "Ev", "İş" ... */
  title: string
  type: AddressType
  firstName: string
  lastName: string
  phone: string
  city: string
  district: string
  neighborhood: string
  addressLine: string
  postalCode: string
  companyName: string
  taxOffice: string
  taxNumber: string
  isDefault: boolean
  createdAt: string
}

/** Adres formu verisi (AddressFormModal) */
export type AddressInput = Omit<Address, 'id' | 'userId' | 'createdAt'>

/** Siparişe kopyalanan adres (adres sonradan silinse de sipariş bozulmaz) */
export type AddressSnapshot = Omit<Address, 'userId' | 'createdAt' | 'isDefault'>

/** Firestore: reviews/{reviewId} — herkes okuyabilir, yalnızca sahibi yazar/siler */
export interface Review {
  id: string
  productId: string
  productName: string
  productImage: string
  userId: string
  userName: string
  rating: number
  title: string
  comment: string
  recommend: boolean
  createdAt: string
}

export type ReviewInput = Pick<Review, 'rating' | 'title' | 'comment' | 'recommend'>

/** Yorum listesi sıralaması (ReviewSection, utils/product-detail.ts `sortReviews`) */
export type ReviewSort = 'newest' | 'rating-desc' | 'rating-asc'

export type RatingStar = 1 | 2 | 3 | 4 | 5

export interface RatingBreakdown {
  average: number
  count: number
  distribution: Record<RatingStar, number>
}
