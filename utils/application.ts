/**
 * Yetkili servis / yetkili satıcı başvuru formunun (/applications/:type) saf verisi: türe göre başlık ve meta
 * açıklaması, dükkân durumu seçenekleri, doğrulama kuralları ve API gövdesine dönüşüm.
 * Kurallar ve mesajlar API'deki `validateApplicationInput` ile aynıdır; eşliği tests/unit/application.test.ts denetler.
 * Nuxt auto-import'una güvenmez (göreli import).
 */
import type {
  ApplicationInput,
  ApplicationShopStatus,
  ApplicationType,
  SelectOption,
  ValidationRule,
  ValidationSchema,
} from '../types'
import { isServiceMobilePhone, normalizeServicePhone } from './service-request'
import { rules } from './validators'

export const APPLICATION_TYPES: readonly ApplicationType[] = ['service-center', 'dealer']
/** Personel ve araç sayısının üst sınırı */
export const APPLICATION_COUNT_MAX = 999
/** Deneyim ve ek mesaj alanlarının üst sınırı (karakter) */
export const APPLICATION_TEXT_MAX = 1000

/** `title`: sayfanın H1'i ve <title>'ı; `description`: meta açıklaması (en çok 160 karakter) */
export const APPLICATION_META: Readonly<Record<ApplicationType, { title: string; description: string }>> = {
  'service-center': {
    title: 'Yetkili servis başvuru formu',
    description:
      'Profilo yetkili servisi olmak için iletişim, işletme ve deneyim bilgilerinizi iletin. Eğitim amaçlı klon: başvurular gerçek bir kuruma ulaştırılmaz.',
  },
  dealer: {
    title: 'Yetkili satıcı başvuru formu',
    description:
      'Profilo yetkili satıcısı olmak için iletişim, işletme ve deneyim bilgilerinizi iletin. Eğitim amaçlı klon: başvurular gerçek bir kuruma ulaştırılmaz.',
  },
}

export const APPLICATION_SHOP_STATUS_OPTIONS: SelectOption[] = [
  { value: 'yes', label: 'Dükkânım var' },
  { value: 'no', label: 'Dükkânım yok' },
]

/** Formdaki ham değerler: seçim ve sayılar metindir, gönderirken `toApplicationInput` ile çevrilir */
export interface ApplicationFormValues
  extends Omit<ApplicationInput, 'type' | 'shopStatus' | 'staffCount' | 'vehicleCount'> {
  shopStatus: string
  staffCount: string
  vehicleCount: string
}

export function isApplicationType(value: unknown): value is ApplicationType {
  return APPLICATION_TYPES.some((type) => type === value)
}

export function applicationPath(type: ApplicationType): string {
  return `/applications/${type}`
}

function isShopStatus(value: string): value is ApplicationShopStatus {
  return value === 'yes' || value === 'no'
}

/** "12" → 12; 0-999 arasında bir tam sayı değilse (boş dahil) null */
export function parseApplicationCount(value: string): number | null {
  const text = value.trim()
  return /^\d{1,3}$/.test(text) ? Number(text) : null
}

/** Boş değer de aynı mesajı alır (API'deki gibi) */
const lengthBetween =
  (min: number, max: number, message: string): ValidationRule<string> =>
  (value) => {
    const { length } = value.trim()
    return length >= min && length <= max ? true : message
  }

const countOf =
  (label: string): ValidationRule<string> =>
  (value) =>
    parseApplicationCount(value) === null ? `${label} 0-${APPLICATION_COUNT_MAX} arasında bir tam sayı olmalıdır.` : true

const mobilePhone: ValidationRule<string> = (value) =>
  isServiceMobilePhone(value) ? true : 'Geçerli bir cep telefonu numarası girin (05xx xxx xx xx).'

const shopStatusSelected: ValidationRule<string> = (value) =>
  isShopStatus(value) ? true : 'Lütfen mevcut dükkân durumunu seçin.'

/** useFormValidation şeması */
export const APPLICATION_RULES: ValidationSchema<ApplicationFormValues> = {
  firstName: [lengthBetween(2, 50, 'Ad 2-50 karakter olmalıdır.')],
  lastName: [lengthBetween(2, 50, 'Soyad 2-50 karakter olmalıdır.')],
  email: [
    rules.required('E-posta adresi zorunludur.'),
    rules.email('Geçerli bir e-posta adresi girin.'),
    rules.maxLength(254, 'Geçerli bir e-posta adresi girin.'),
  ],
  phone: [rules.required('Cep telefonu zorunludur.'), mobilePhone],
  city: [rules.required('Lütfen il seçin.')],
  district: [lengthBetween(2, 60, 'İlçe 2-60 karakter olmalıdır.')],
  shopStatus: [shopStatusSelected],
  staffCount: [countOf('Personel sayısı')],
  vehicleCount: [countOf('Araç sayısı')],
  experience: [lengthBetween(10, APPLICATION_TEXT_MAX, 'Geçmiş tecrübenizi 10-1000 karakterle anlatın.')],
  message: [rules.maxLength(APPLICATION_TEXT_MAX, 'Mesajınız en fazla 1000 karakter olabilir.')],
  kvkkAccepted: [rules.accepted('Devam etmek için KVKK aydınlatma metnini onaylamanız gerekir.')],
}

/** Doğrulanmış form → POST /api/applications gövdesi; seçim ya da sayı geçersizse null */
export function toApplicationInput(type: ApplicationType, form: ApplicationFormValues): ApplicationInput | null {
  const { shopStatus } = form
  const staffCount = parseApplicationCount(form.staffCount)
  const vehicleCount = parseApplicationCount(form.vehicleCount)
  if (!isShopStatus(shopStatus) || staffCount === null || vehicleCount === null) return null
  return {
    type,
    firstName: form.firstName.trim(),
    lastName: form.lastName.trim(),
    email: form.email.trim(),
    phone: normalizeServicePhone(form.phone),
    city: form.city,
    district: form.district.trim(),
    shopStatus,
    staffCount,
    vehicleCount,
    experience: form.experience.trim(),
    message: form.message.trim(),
    kvkkAccepted: form.kvkkAccepted,
  }
}
