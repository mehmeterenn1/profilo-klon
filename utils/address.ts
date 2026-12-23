/**
 * Adres yardımcıları — saf fonksiyonlar (Firebase SDK'sı içermez).
 * Adres servisi (services/address.service.ts) yanında ödeme adımı (pages/checkout/address.vue), adres defteri
 * (composables/useAddresses.ts) ve kalıcılık eklentisi (sessionStorage'daki ödeme adresi) de kullanır; bu yüzden
 * Firestore'a bağlı servis modülünden ayrıdır (SDK ilk sayfa paketine girmesin). Vitest: tests/unit/address.test.ts
 */
import type { Address, AddressInput, AddressSnapshot, AddressType } from '../types'
import { isRecord, readString } from './guards'

/** Bilinmeyen değer bireysel adres sayılır */
export function readAddressType(value: unknown): AddressType {
  return value === 'corporate' ? 'corporate' : 'individual'
}

/**
 * Siparişe kopyalanan adresi (AddressSnapshot) okur — sipariş belgeleri ve ödeme adımı (sessionStorage) için.
 * Açık adres veya il yoksa null (eksik adresle sipariş verilemez).
 */
export function readAddressSnapshot(value: unknown): AddressSnapshot | null {
  if (!isRecord(value)) return null
  const snapshot: AddressSnapshot = {
    id: readString(value.id),
    title: readString(value.title),
    type: readAddressType(value.type),
    firstName: readString(value.firstName),
    lastName: readString(value.lastName),
    phone: readString(value.phone),
    city: readString(value.city),
    district: readString(value.district),
    neighborhood: readString(value.neighborhood),
    addressLine: readString(value.addressLine),
    postalCode: readString(value.postalCode),
    companyName: readString(value.companyName),
    taxOffice: readString(value.taxOffice),
    taxNumber: readString(value.taxNumber),
  }
  return snapshot.addressLine && snapshot.city ? snapshot : null
}

/** Adres → siparişte saklanacak kopya (userId, varsayılan bayrağı ve tarih kopyalanmaz) */
export function toAddressSnapshot(address: Address): AddressSnapshot {
  return {
    id: address.id,
    title: address.title,
    type: address.type,
    firstName: address.firstName,
    lastName: address.lastName,
    phone: address.phone,
    city: address.city,
    district: address.district,
    neighborhood: address.neighborhood,
    addressLine: address.addressLine,
    postalCode: address.postalCode,
    companyName: address.companyName,
    taxOffice: address.taxOffice,
    taxNumber: address.taxNumber,
  }
}

/** Form verisini temizler: metinler kırpılır, bireysel adreste kurumsal alanlar boşaltılır */
export function normalizeAddressInput(input: AddressInput): AddressInput {
  const corporate = input.type === 'corporate'
  return {
    title: input.title.trim(),
    type: corporate ? 'corporate' : 'individual',
    firstName: input.firstName.trim(),
    lastName: input.lastName.trim(),
    phone: input.phone.trim(),
    city: input.city.trim(),
    district: input.district.trim(),
    neighborhood: input.neighborhood.trim(),
    addressLine: input.addressLine.trim(),
    postalCode: input.postalCode.trim(),
    companyName: corporate ? input.companyName.trim() : '',
    taxOffice: corporate ? input.taxOffice.trim() : '',
    taxNumber: corporate ? input.taxNumber.trim() : '',
    isDefault: input.isDefault,
  }
}

/** Karşılaştırılan içerik alanları (kimlik, sahip, tarih ve varsayılan bayrağı hariç) */
const ADDRESS_CONTENT_FIELDS = [
  'title',
  'type',
  'firstName',
  'lastName',
  'phone',
  'city',
  'district',
  'neighborhood',
  'addressLine',
  'postalCode',
  'companyName',
  'taxOffice',
  'taxNumber',
] as const satisfies readonly (keyof AddressInput)[]

function comparable(value: string): string {
  return value.trim().replace(/\s+/g, ' ').toLocaleLowerCase('tr-TR')
}

/**
 * İki adresin içeriği aynı mı (metinler kırpılıp harf duyarsız karşılaştırılır; varsayılan bayrağı önemsenmez).
 * Bağlantı sorununda zaman aşımına düşen ama SDK kuyruğunda sonradan tamamlanan kaydın, kullanıcı yeniden
 * denediğinde ikinci kez eklenmemesi için kullanılır (services/address.service.ts → createAddress).
 */
export function isSameAddress(a: AddressInput, b: AddressInput): boolean {
  const left = normalizeAddressInput(a)
  const right = normalizeAddressInput(b)
  return ADDRESS_CONTENT_FIELDS.every((field) => comparable(left[field]) === comparable(right[field]))
}

/** Varsayılan adres önce, sonra en yeni (yeni dizi döner) */
export function sortAddresses(list: readonly Address[]): Address[] {
  return [...list].sort((a, b) => {
    if (a.isDefault !== b.isDefault) return a.isDefault ? -1 : 1
    return b.createdAt.localeCompare(a.createdAt)
  })
}
