/**
 * Yetkili servis / yetkili satıcı başvurusu (POST /api/applications) — SİMÜLASYON: kayıt yalnız API belleğinde tutulur.
 * Profilo formundaki doğum tarihi, vergi numarası ve referans kişiler bilinçli olarak istenmez (kişisel veri en az).
 */
export type ApplicationType = 'service-center' | 'dealer'

/** Başvuranın hâlen işlettiği bir dükkânı var mı? */
export type ApplicationShopStatus = 'yes' | 'no'

export interface ApplicationInput {
  type: ApplicationType
  firstName: string
  lastName: string
  email: string
  /** TR cep telefonu; sunucuda 05XXXXXXXXX'e normalize edilir */
  phone: string
  city: string
  district: string
  shopStatus: ApplicationShopStatus
  /** Personel ve araç sayısı (0–999) */
  staffCount: number
  vehicleCount: number
  /** Geçmiş iş deneyimi (10–1000 karakter) */
  experience: string
  /** İsteğe bağlı ek mesaj ('' olabilir) */
  message: string
  kvkkAccepted: boolean
}

/** Başvuru formunun ham değerleri: seçim ve sayılar metindir, gönderirken `toApplicationInput` (utils/application) çevirir */
export interface ApplicationFormValues
  extends Omit<ApplicationInput, 'type' | 'shopStatus' | 'staffCount' | 'vehicleCount'> {
  shopStatus: string
  staffCount: string
  vehicleCount: string
}

/** POST /api/applications → 201 */
export interface ApplicationReceipt {
  /** YS-NNNNNN (yetkili servis) ya da BF-NNNNNN (yetkili satıcı) */
  reference: string
  type: ApplicationType
  receivedAt: string
}
