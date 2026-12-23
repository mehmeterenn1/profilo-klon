/**
 * Servis talebi ve onarım takibi tipleri — SİMÜLASYON (gerçek servis entegrasyonu yoktur).
 *
 * - Talepler Express API belleğinde tutulur (server-api/lib/service-requests.ts); tohum kayıtları
 *   server-api/data/service-requests.json (kişisel veri içermez, yalnız telefonun son 4 hanesi).
 * - Sorgunun herkese açık yanıtı (ServiceRequestStatusView) ad, telefon, e-posta ve adres içermez.
 * - Enum değerleri API sözleşmesidir; Türkçe etiketler istemcide `utils/service-request.ts` içindedir.
 */
import type { IconName } from './ui'

/** Servis talebinin konusu olan ürün grubu */
export type ServiceProductGroup =
  | 'refrigerator'
  | 'freezer'
  | 'washing-machine'
  | 'dryer'
  | 'dishwasher'
  | 'oven'
  | 'cooktop'
  | 'cooker-hood'
  | 'air-conditioner'
  | 'vacuum-cleaner'
  | 'small-appliance'

export type ServiceRequestType = 'installation' | 'repair' | 'maintenance'

/** Randevu saat aralığı: sabah · öğleden sonra · akşam */
export type ServiceTimeSlot = 'morning' | 'afternoon' | 'evening'

/** Akış: received → scheduled → technician-assigned → in-repair → completed; iptal edilen talep: cancelled */
export type ServiceRequestStatus =
  | 'received'
  | 'scheduled'
  | 'technician-assigned'
  | 'in-repair'
  | 'completed'
  | 'cancelled'

export interface ServiceAppointment {
  /** Takvim günü, YYYY-MM-DD (Europe/Istanbul) */
  date: string
  timeSlot: ServiceTimeSlot
}

export interface ServiceTimelineEvent {
  status: ServiceRequestStatus
  /** ISO 8601 tarih-saat */
  at: string
  note: string
}

/** POST /api/service-requests gövdesi (ServiceRequestForm) */
export interface ServiceRequestInput {
  fullName: string
  /** TR cep telefonu; boşluk/tire/parantez/+90 sunucuda 05XXXXXXXXX'e normalize edilir */
  phone: string
  email: string
  city: string
  district: string
  address: string
  productGroup: ServiceProductGroup
  /** İsteğe bağlı model / seri numarası ('' olabilir) */
  modelNumber: string
  requestType: ServiceRequestType
  /** YYYY-MM-DD — yarından itibaren en çok 30 gün, pazar olamaz ("bugün" Europe/Istanbul) */
  preferredDate: string
  timeSlot: ServiceTimeSlot
  description: string
  kvkkAccepted: boolean
}

/** POST /api/service-requests → 201 */
export interface ServiceRequestReceipt {
  /** SR-YYYY-NNNNNN */
  reference: string
  status: 'received'
  createdAt: string
  preferredDate: string
  timeSlot: ServiceTimeSlot
}

/** POST /api/service-requests/lookup gövdesi (kişisel veri URL'ye girmesin diye GET değil POST) */
export interface ServiceRequestLookupInput {
  /** SR-YYYY-NNNNNN (büyük/küçük harf, boşluk ve tiresiz yazım tolere edilir) */
  reference: string
  /** Talepte verilen cep telefonunun son 4 hanesi */
  phoneLast4: string
}

/** POST /api/service-requests/lookup → 200: herkese açık görünüm (ad / telefon / e-posta / adres YOK) */
export interface ServiceRequestStatusView {
  reference: string
  status: ServiceRequestStatus
  productGroup: ServiceProductGroup
  requestType: ServiceRequestType
  createdAt: string
  /** Planlanan randevu; `received` durumunda müşterinin tercih ettiği (henüz teyit edilmemiş) randevu; yoksa null */
  appointment: ServiceAppointment | null
  /** Eskiden yeniye durum olayları */
  timeline: ServiceTimelineEvent[]
  technicianNote: string | null
}

/** Depo / tohum kaydı (server-api/data/service-requests.json biçimi) — telefonun yalnız son 4 hanesi tutulur */
export interface ServiceRequestRecord {
  reference: string
  phoneLast4: string
  productGroup: ServiceProductGroup
  requestType: ServiceRequestType
  createdAt: string
  appointment: ServiceAppointment | null
  status: ServiceRequestStatus
  timeline: ServiceTimelineEvent[]
  technicianNote?: string
}

/** /repair "Demo kayıtları" listesindeki örnek sorgu (tohum verisiyle aynı; birim testi doğrular) */
export interface ServiceRequestDemoEntry extends ServiceRequestLookupInput {
  status: ServiceRequestStatus
  productGroup: ServiceProductGroup
}

/** StatusTimeline molekülü: adımın durumu */
export type StatusTimelineState = 'done' | 'current' | 'upcoming'

/** StatusTimeline: geçerli adımın renk tonu (`success` tamamlanan akış, `cancelled` iptal) */
export type StatusTimelineTone = 'default' | 'success' | 'cancelled'

/** StatusTimeline molekülünün tek adımı (servis takibi; başka durum akışları da kullanabilir) */
export interface StatusTimelineStep {
  key: string
  label: string
  state: StatusTimelineState
  icon: IconName
  /** `<time datetime>` için ISO tarih-saat; null → bekleyen adım (molekül `pendingLabel` yazar) */
  dateTime: string | null
  /** Görünen tarih metni (ör. "3 Aralık 2026 10:20"); biçimlendirme çağıran tarafındır */
  dateLabel: string | null
  note?: string
  tone?: StatusTimelineTone
}
