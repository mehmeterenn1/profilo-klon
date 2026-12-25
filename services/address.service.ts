/**
 * Adres servisi — Firestore `addresses/{addressId}` (Address + userId).
 * Listeler `where('userId', '==', uid)` ile çekilir ve istemcide sıralanır (bileşik index gerekmez).
 * Sunucudan okunur (`getDocsFromServer`): `getDocs` çevrimdışıyken boş önbellekten "0 adres" döndürürdü.
 * Kullanıcının en fazla bir varsayılan adresi olur; ilk eklenen adres otomatik varsayılandır.
 * SDK'sız adres yardımcıları (snapshot, form temizleme, sıralama) utils/address.ts'tedir.
 */
import { collection, deleteDoc, doc, getDoc, getDocsFromServer, query, where, writeBatch } from 'firebase/firestore'
import type { Address, AddressInput } from '../types'
import { isSameAddress, normalizeAddressInput, readAddressType, sortAddresses } from '../utils/address'
import { isRecord, readBoolean, readIsoDate, readString } from '../utils/guards'
import { requireFirebase } from './firebase'
import { DEFAULT_TIMEOUT_MS, ServiceError, toPlainData, withTimeout } from './firebase-shared'

const ADDRESSES = 'addresses'
const NOT_FOUND_MESSAGE = 'Adres bulunamadı. Sayfayı yenileyip tekrar deneyin.'
const CREATE_TIMEOUT_MESSAGE =
  'Sunucu zamanında yanıt vermediği için adresinizin kaydı doğrulanamadı; bağlantı düzelince kayıt kendiliğinden tamamlanabilir. ' +
  'Bilgileriniz formda duruyor: tekrar denediğinizde aynı adres ikinci kez eklenmez.'

/** Firestore belgesini Address'e dönüştürür */
export function toAddress(id: string, data: unknown): Address {
  const source: Record<string, unknown> = isRecord(data) ? data : {}
  return {
    id,
    userId: readString(source.userId),
    title: readString(source.title),
    type: readAddressType(source.type),
    firstName: readString(source.firstName),
    lastName: readString(source.lastName),
    phone: readString(source.phone),
    city: readString(source.city),
    district: readString(source.district),
    neighborhood: readString(source.neighborhood),
    addressLine: readString(source.addressLine),
    postalCode: readString(source.postalCode),
    companyName: readString(source.companyName),
    taxOffice: readString(source.taxOffice),
    taxNumber: readString(source.taxNumber),
    isDefault: readBoolean(source.isDefault),
    createdAt: readIsoDate(source.createdAt),
  }
}

export async function listAddresses(uid: string): Promise<Address[]> {
  const { db } = requireFirebase()
  const snapshot = await withTimeout(
    getDocsFromServer(query(collection(db, ADDRESSES), where('userId', '==', uid))),
  )
  return sortAddresses(snapshot.docs.map((entry) => toAddress(entry.id, entry.data())))
}

/**
 * Adres ekler. Aynı içerikte bir adres zaten varsa (ör. önceki deneme zaman aşımına düştü ama SDK kuyruğunda
 * tamamlandı ya da hâlâ bekliyor — liste bekleyen yerel yazımları da içerir) yeni belge açılmaz, mevcut adres döner.
 */
export async function createAddress(uid: string, input: AddressInput): Promise<Address> {
  const { db } = requireFirebase()
  const existing = await listAddresses(uid)
  const duplicate = existing.find((address) => isSameAddress(address, input))
  if (duplicate) return duplicate

  const data: Omit<Address, 'id'> = {
    ...normalizeAddressInput(input),
    userId: uid,
    createdAt: new Date().toISOString(),
  }
  if (existing.length === 0) data.isDefault = true

  const ref = doc(collection(db, ADDRESSES))
  const batch = writeBatch(db)
  batch.set(ref, toPlainData(data))
  if (data.isDefault) {
    for (const address of existing) {
      if (address.isDefault) batch.update(doc(db, ADDRESSES, address.id), { isDefault: false })
    }
  }
  // Zaman aşımında yazım iptal olmaz (bağlantı gelince tamamlanabilir) — mesaj bunu ve yeniden denemenin güvenli olduğunu söyler.
  await withTimeout(batch.commit(), DEFAULT_TIMEOUT_MS, CREATE_TIMEOUT_MESSAGE)
  return { id: ref.id, ...data }
}

export async function updateAddress(id: string, input: AddressInput): Promise<void> {
  const { db } = requireFirebase()
  const ref = doc(db, ADDRESSES, id)
  const snapshot = await withTimeout(getDoc(ref))
  if (!snapshot.exists()) throw new ServiceError('app/not-found', NOT_FOUND_MESSAGE)

  const data = normalizeAddressInput(input)
  const batch = writeBatch(db)
  batch.update(ref, toPlainData(data))
  if (data.isDefault) {
    const uid = readString(toAddress(id, snapshot.data()).userId)
    const others = await listAddresses(uid)
    for (const address of others) {
      if (address.id !== id && address.isDefault) batch.update(doc(db, ADDRESSES, address.id), { isDefault: false })
    }
  }
  await withTimeout(batch.commit())
}

export async function deleteAddress(id: string): Promise<void> {
  const { db } = requireFirebase()
  await withTimeout(deleteDoc(doc(db, ADDRESSES, id)))
}

export async function setDefaultAddress(uid: string, id: string): Promise<void> {
  const { db } = requireFirebase()
  const addresses = await listAddresses(uid)
  if (!addresses.some((address) => address.id === id)) throw new ServiceError('app/not-found', NOT_FOUND_MESSAGE)
  const batch = writeBatch(db)
  for (const address of addresses) {
    const shouldBeDefault = address.id === id
    if (address.isDefault !== shouldBeDefault) {
      batch.update(doc(db, ADDRESSES, address.id), { isDefault: shouldBeDefault })
    }
  }
  await withTimeout(batch.commit())
}
