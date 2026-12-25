/**
 * Yetkili servis / yetkili satıcı başvurusu — SİMÜLASYON (e-posta gönderilmez, kayıt yalnız bellekte). Saf fonksiyonlar:
 * form doğrulaması (`validateContactInput` deseni: alan → Türkçe mesaj) ve başvuru numarası.
 */
import { randomInt } from 'node:crypto'
import type { ApplicationInput, ApplicationShopStatus, ApplicationType } from '../../types'
import { EMAIL_PATTERN, MOBILE_PATTERN, normalizeTrMobile, readText } from './commerce'

export const APPLICATION_TYPES: readonly ApplicationType[] = ['service-center', 'dealer']
export const APPLICATION_SHOP_STATUSES: readonly ApplicationShopStatus[] = ['yes', 'no']
/** Personel ve araç sayısının üst sınırı */
export const APPLICATION_COUNT_MAX = 999

const REFERENCE_PREFIX: Record<ApplicationType, string> = { 'service-center': 'YS', dealer: 'BF' }

export type ApplicationValidation = { ok: true; value: ApplicationInput } | { ok: false; details: Record<string, string> }

function isCount(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= 0 && value <= APPLICATION_COUNT_MAX
}

/** Ör. YS-482913 (yetkili servis), BF-120457 (yetkili satıcı) */
export function createApplicationReference(type: ApplicationType): string {
  return `${REFERENCE_PREFIX[type]}-${String(randomInt(1_000_000)).padStart(6, '0')}`
}

/** POST /api/applications gövdesini doğrular. İstemcideki kurallar (ApplicationForm) bunlarla aynıdır. */
export function validateApplicationInput(body: Record<string, unknown>): ApplicationValidation {
  const details: Record<string, string> = {}

  const type = APPLICATION_TYPES.find((item) => item === body.type)
  if (!type) details.type = 'Başvuru türü geçersiz.'

  const firstName = readText(body.firstName)
  if (firstName.length < 2 || firstName.length > 50) details.firstName = 'Ad 2-50 karakter olmalıdır.'
  const lastName = readText(body.lastName)
  if (lastName.length < 2 || lastName.length > 50) details.lastName = 'Soyad 2-50 karakter olmalıdır.'

  const email = readText(body.email)
  if (email === '') details.email = 'E-posta adresi zorunludur.'
  else if (email.length > 254 || !EMAIL_PATTERN.test(email)) details.email = 'Geçerli bir e-posta adresi girin.'

  const phone = normalizeTrMobile(readText(body.phone))
  if (phone === '') details.phone = 'Cep telefonu zorunludur.'
  else if (!MOBILE_PATTERN.test(phone)) details.phone = 'Geçerli bir cep telefonu numarası girin (05xx xxx xx xx).'

  const city = readText(body.city)
  if (city === '' || city.length > 40) details.city = 'Lütfen il seçin.'
  const district = readText(body.district)
  if (district.length < 2 || district.length > 60) details.district = 'İlçe 2-60 karakter olmalıdır.'

  const shopStatus = APPLICATION_SHOP_STATUSES.find((item) => item === body.shopStatus)
  if (!shopStatus) details.shopStatus = 'Lütfen mevcut dükkân durumunu seçin.'
  if (!isCount(body.staffCount)) details.staffCount = `Personel sayısı 0-${APPLICATION_COUNT_MAX} arasında bir tam sayı olmalıdır.`
  if (!isCount(body.vehicleCount)) details.vehicleCount = `Araç sayısı 0-${APPLICATION_COUNT_MAX} arasında bir tam sayı olmalıdır.`

  const experience = readText(body.experience)
  if (experience.length < 10 || experience.length > 1000) details.experience = 'Geçmiş tecrübenizi 10-1000 karakterle anlatın.'
  const message = readText(body.message)
  if (message.length > 1000) details.message = 'Mesajınız en fazla 1000 karakter olabilir.'

  if (body.kvkkAccepted !== true) details.kvkkAccepted = 'Devam etmek için KVKK aydınlatma metnini onaylamanız gerekir.'

  if (!type || !shopStatus || !isCount(body.staffCount) || !isCount(body.vehicleCount) || Object.keys(details).length > 0) {
    return { ok: false, details }
  }
  return {
    ok: true,
    value: {
      type,
      firstName,
      lastName,
      email,
      phone,
      city,
      district,
      shopStatus,
      staffCount: body.staffCount,
      vehicleCount: body.vehicleCount,
      experience,
      message,
      kvkkAccepted: true,
    },
  }
}
