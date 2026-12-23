/**
 * Servis talepleri — SİMÜLASYON (gerçek servis entegrasyonu yok; e-posta/SMS gönderilmez).
 *
 * Saf fonksiyonlar: tohum yükleyici + yapı doğrulaması (`data.ts` deseni, ondan bağımsız), form doğrulaması
 * (`validateContactInput` deseni: alan → Türkçe mesaj), deterministik kayıt numarası (SR-<yıl>-<6 hane>, depodaki en
 * büyük sıra + 1) ve herkese açık görünüm. Bellek deposu createApp() başına `createServiceRequestStore()` ile kurulur
 * (app.ts'teki contactInbox gibi), tohum kayıtlarıyla başlar; en fazla MAX_STORED_SERVICE_REQUESTS kayıt tutar.
 *
 * Kişisel veri: tohum dosyasında YOKTUR (yalnız telefonun son 4 hanesi; bilinmeyen alan yüklemede reddedilir).
 * Yeni taleplerin iletişim bilgileri yalnız bellekte `contact` alanında durur ve `toServiceRequestStatusView`
 * çıktısına hiçbir zaman girmez.
 *
 * server-api kendi tsconfig'iyle derlenir ve utils/'ten import etmez → enum listeleri ve tarih kuralları burada yeniden
 * tanımlıdır; istemcideki (utils/service-request.ts) karşılıklarıyla aynı oldukları tests/unit/service-request.test.ts
 * ile doğrulanır.
 */
import { readFileSync } from 'node:fs'
import type {
  ServiceAppointment,
  ServiceProductGroup,
  ServiceRequestInput,
  ServiceRequestLookupInput,
  ServiceRequestReceipt,
  ServiceRequestRecord,
  ServiceRequestStatus,
  ServiceRequestStatusView,
  ServiceRequestType,
  ServiceTimeSlot,
  ServiceTimelineEvent,
} from '../../types'
import { normalizeTrMobile } from './commerce'

export const SERVICE_DATA_DIR = new URL('../data/', import.meta.url)
export const SERVICE_SEED_FILE = 'service-requests.json'

export const SERVICE_PRODUCT_GROUPS: readonly ServiceProductGroup[] = [
  'refrigerator',
  'freezer',
  'washing-machine',
  'dryer',
  'dishwasher',
  'oven',
  'cooktop',
  'cooker-hood',
  'air-conditioner',
  'vacuum-cleaner',
  'small-appliance',
]
export const SERVICE_REQUEST_TYPES: readonly ServiceRequestType[] = ['installation', 'repair', 'maintenance']
export const SERVICE_TIME_SLOTS: readonly ServiceTimeSlot[] = ['morning', 'afternoon', 'evening']
export const SERVICE_REQUEST_STATUSES: readonly ServiceRequestStatus[] = [
  'received',
  'scheduled',
  'technician-assigned',
  'in-repair',
  'completed',
  'cancelled',
]

/** Bellekte tutulan en fazla kayıt (aşılınca en eskiler atılır) */
export const MAX_STORED_SERVICE_REQUESTS = 500
/** Randevu penceresi: yarından itibaren en çok bu kadar gün sonrası */
export const SERVICE_BOOKING_WINDOW_DAYS = 30
/** Bir yıldaki ilk kayıt sırası (6 hane) */
export const SERVICE_REFERENCE_FIRST_SEQUENCE = 100_001
const SERVICE_REFERENCE_MAX_SEQUENCE = 999_999

/** Kanonik kayıt numarası: SR-2026-100001 */
export const SERVICE_REFERENCE_PATTERN = /^SR-(\d{4})-(\d{6})$/
/** Tolere edilen yazım: tiresiz / boşluklu / küçük harfli ("sr 2026 100001", "SR2026100001") */
const LOOSE_REFERENCE_PATTERN = /^SR-?(\d{4})-?(\d{6})$/

/** Sorguda kayıt yoksa da son 4 hane eşleşmezse de aynı mesaj (kayıt numaralarının varlığı sızdırılmaz) */
export const SERVICE_LOOKUP_NOT_FOUND_MESSAGE =
  'Bu bilgilerle eşleşen bir servis kaydı bulunamadı. Kayıt numaranızı ve telefon numaranızın son 4 hanesini kontrol edin.'

const ISO_DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/
const MOBILE_PATTERN = /^05\d{9}$/
const LAST4_PATTERN = /^\d{4}$/
const MODEL_NUMBER_PATTERN = /^[A-Za-z0-9 /-]+$/
const DAY_MS = 86_400_000

const RECORD_KEYS = new Set([
  'reference',
  'phoneLast4',
  'productGroup',
  'requestType',
  'createdAt',
  'appointment',
  'status',
  'timeline',
  'technicianNote',
])

/** Yeni talebin yalnız bellekte tutulan iletişim ve talep ayrıntıları (herkese açık görünüme girmez) */
export interface ServiceRequestContact {
  fullName: string
  phone: string
  email: string
  city: string
  district: string
  address: string
  modelNumber: string
  description: string
}

export interface StoredServiceRequest extends ServiceRequestRecord {
  /** Tohum kayıtlarında yoktur */
  contact?: ServiceRequestContact
}

// ─────────────────────────────────────────────────────────────────────────────
// Ortak yardımcılar
// ─────────────────────────────────────────────────────────────────────────────

function isRecordValue(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isOneOf<T extends string>(value: unknown, allowed: readonly T[]): value is T {
  return typeof value === 'string' && allowed.some((item) => item === value)
}

function readText(value: unknown): string {
  return typeof value === 'string' ? value.trim() : ''
}

/** Takvim günü (YYYY-MM-DD) → o günün UTC gece yarısı (ms); geçersiz tarih (ör. 2026-02-30) → null */
function parseIsoDate(value: string): number | null {
  const match = ISO_DATE_PATTERN.exec(value)
  if (!match) return null
  const year = Number(match[1])
  const month = Number(match[2])
  const day = Number(match[3])
  const time = Date.UTC(year, month - 1, day)
  const date = new Date(time)
  if (date.getUTCFullYear() !== year || date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) return null
  return time
}

function isIsoDateTime(value: unknown): value is string {
  return typeof value === 'string' && value.includes('T') && !Number.isNaN(Date.parse(value))
}

/** `now` anının Europe/Istanbul takvim günü (YYYY-MM-DD) */
export function istanbulIsoDate(now: Date): string {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Europe/Istanbul',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(now)
  const part = (type: Intl.DateTimeFormatPartTypes): string => parts.find((item) => item.type === type)?.value ?? ''
  return `${part('year')}-${part('month')}-${part('day')}`
}

/**
 * Tercih edilen randevu tarihi kuralı (istemcideki `getServicePreferredDateError` ile aynı mesajlar):
 * YYYY-MM-DD, yarından itibaren en çok 30 gün sonrası, pazar olamaz. `today` = Europe/Istanbul bugünü.
 */
export function preferredDateError(value: string, today: string): string | null {
  if (value === '') return 'Lütfen tercih ettiğiniz randevu tarihini seçin.'
  const date = parseIsoDate(value)
  const base = parseIsoDate(today)
  if (date === null || base === null) return 'Geçerli bir randevu tarihi seçin.'
  const diff = Math.round((date - base) / DAY_MS)
  if (diff < 1) return 'Randevu tarihi en erken yarın olabilir.'
  if (diff > SERVICE_BOOKING_WINDOW_DAYS) return 'Randevu tarihi en fazla 30 gün sonrası için seçilebilir.'
  if (new Date(date).getUTCDay() === 0) return 'Pazar günleri servis randevusu verilmiyor; lütfen başka bir gün seçin.'
  return null
}

/** "sr-2026-100001", " SR 2026 100001 ", "SR2026100001" → "SR-2026-100001"; tanınmazsa sadeleştirilmiş büyük harfli hali */
export function normalizeReference(value: string): string {
  const compact = value.toUpperCase().replace(/\s+/g, '')
  const match = LOOSE_REFERENCE_PATTERN.exec(compact)
  return match ? `SR-${match[1]}-${match[2]}` : compact
}

// ─────────────────────────────────────────────────────────────────────────────
// Tohum verisi: yükleme + yapısal doğrulama
// ─────────────────────────────────────────────────────────────────────────────

function fail(where: string, expected: string): never {
  throw new Error(`Veri dosyası hatalı: ${where} → ${expected} bekleniyordu.`)
}

function assertTimelineEvent(value: unknown, where: string): asserts value is ServiceTimelineEvent {
  if (!isRecordValue(value)) fail(where, 'nesne')
  if (!isOneOf(value.status, SERVICE_REQUEST_STATUSES)) fail(`${where}.status`, SERVICE_REQUEST_STATUSES.join(' | '))
  if (!isIsoDateTime(value.at)) fail(`${where}.at`, 'ISO tarih-saat')
  if (typeof value.note !== 'string') fail(`${where}.note`, 'metin')
}

function assertAppointment(value: unknown, where: string): asserts value is ServiceAppointment | null {
  if (value === null) return
  if (!isRecordValue(value)) fail(where, 'nesne veya null')
  if (typeof value.date !== 'string' || parseIsoDate(value.date) === null) fail(`${where}.date`, 'YYYY-MM-DD')
  if (!isOneOf(value.timeSlot, SERVICE_TIME_SLOTS)) fail(`${where}.timeSlot`, SERVICE_TIME_SLOTS.join(' | '))
}

export function assertServiceRequestRecord(value: unknown, where: string): asserts value is ServiceRequestRecord {
  if (!isRecordValue(value)) fail(where, 'nesne')
  const unknownKey = Object.keys(value).find((key) => !RECORD_KEYS.has(key))
  if (unknownKey !== undefined) fail(`${where}.${unknownKey}`, `yalnız ${[...RECORD_KEYS].join(', ')} alanları (kişisel veri tutulmaz)`)
  if (typeof value.reference !== 'string' || !SERVICE_REFERENCE_PATTERN.test(value.reference)) fail(`${where}.reference`, 'SR-YYYY-NNNNNN')
  const at = `${where} (${value.reference})`
  if (typeof value.phoneLast4 !== 'string' || !LAST4_PATTERN.test(value.phoneLast4)) fail(`${at}.phoneLast4`, '4 haneli rakam')
  if (!isOneOf(value.productGroup, SERVICE_PRODUCT_GROUPS)) fail(`${at}.productGroup`, SERVICE_PRODUCT_GROUPS.join(' | '))
  if (!isOneOf(value.requestType, SERVICE_REQUEST_TYPES)) fail(`${at}.requestType`, SERVICE_REQUEST_TYPES.join(' | '))
  if (!isIsoDateTime(value.createdAt)) fail(`${at}.createdAt`, 'ISO tarih-saat')
  assertAppointment(value.appointment, `${at}.appointment`)
  if (!isOneOf(value.status, SERVICE_REQUEST_STATUSES)) fail(`${at}.status`, SERVICE_REQUEST_STATUSES.join(' | '))
  const timeline = value.timeline
  if (!Array.isArray(timeline) || timeline.length === 0) fail(`${at}.timeline`, 'boş olmayan dizi')
  timeline.forEach((event: unknown, index: number) => assertTimelineEvent(event, `${at}.timeline[${index}]`))
  const events: ServiceTimelineEvent[] = timeline
  if (events[0]?.status !== 'received') fail(`${at}.timeline[0].status`, '"received"')
  if (events[events.length - 1]?.status !== value.status) fail(`${at}.timeline (son olay)`, `kaydın durumu ("${value.status}")`)
  if (value.technicianNote !== undefined && typeof value.technicianNote !== 'string') fail(`${at}.technicianNote`, 'metin')
}

/** server-api/data/service-requests.json → doğrulanmış tohum kayıtları (bozuksa açıklayıcı hata fırlatır) */
export function loadServiceRequestSeeds(dir: URL = SERVICE_DATA_DIR): ServiceRequestRecord[] {
  let raw: unknown
  try {
    raw = JSON.parse(readFileSync(new URL(SERVICE_SEED_FILE, dir), 'utf8'))
  } catch (cause) {
    throw new Error(`Veri dosyası okunamadı: server-api/data/${SERVICE_SEED_FILE}`, { cause })
  }
  if (!Array.isArray(raw)) fail(SERVICE_SEED_FILE, 'dizi (JSON array)')
  const records: ServiceRequestRecord[] = []
  const seen = new Set<string>()
  raw.forEach((item: unknown, index: number) => {
    assertServiceRequestRecord(item, `${SERVICE_SEED_FILE}[${index}]`)
    if (seen.has(item.reference)) throw new Error(`Veri dosyası hatalı: ${SERVICE_SEED_FILE} içinde yinelenen kayıt numarası "${item.reference}".`)
    seen.add(item.reference)
    records.push(item)
  })
  return records
}

/** Modül yüklenirken bir kez okunan tohum kayıtları (her depo bunların kopyasıyla başlar) */
export const SEED_SERVICE_REQUESTS: readonly ServiceRequestRecord[] = loadServiceRequestSeeds()

/** Yeni bellek deposu: tohum kayıtlarının derin kopyası (her createApp() kendi deposunu alır, testler birbirini etkilemez) */
export function createServiceRequestStore(seeds: readonly ServiceRequestRecord[] = SEED_SERVICE_REQUESTS): StoredServiceRequest[] {
  return seeds.map((record) => structuredClone(record))
}

// ─────────────────────────────────────────────────────────────────────────────
// Form doğrulaması
// ─────────────────────────────────────────────────────────────────────────────

export type ServiceRequestValidation =
  | { ok: true; value: ServiceRequestInput }
  | { ok: false; details: Record<string, string> }

/**
 * POST /api/service-requests gövdesini doğrular; hatalar alan → Türkçe mesaj sözlüğüdür (422 details).
 * `today` = Europe/Istanbul bugünü (YYYY-MM-DD; rota `istanbulIsoDate(new Date())` verir, testler sabit tarih).
 */
export function validateServiceRequestInput(body: Record<string, unknown>, today: string): ServiceRequestValidation {
  const details: Record<string, string> = {}

  const fullName = readText(body.fullName).replace(/\s+/g, ' ')
  if (fullName === '') details.fullName = 'Ad soyad zorunludur.'
  else if (fullName.length < 2) details.fullName = 'Ad soyad en az 2 karakter olmalıdır.'
  else if (fullName.length > 80) details.fullName = 'Ad soyad en fazla 80 karakter olabilir.'

  const rawPhone = readText(body.phone)
  const phone = normalizeTrMobile(rawPhone)
  if (rawPhone === '') details.phone = 'Cep telefonu numarası zorunludur.'
  else if (!MOBILE_PATTERN.test(phone)) details.phone = 'Geçerli bir cep telefonu numarası girin (05XX XXX XX XX).'

  const email = readText(body.email)
  if (email === '') details.email = 'E-posta adresi zorunludur.'
  else if (email.length > 254 || !EMAIL_PATTERN.test(email)) details.email = 'Geçerli bir e-posta adresi girin.'

  const city = readText(body.city)
  if (city === '') details.city = 'Lütfen il seçin.'
  else if (city.length > 40) details.city = 'İl adı en fazla 40 karakter olabilir.'

  const district = readText(body.district).replace(/\s+/g, ' ')
  if (district === '') details.district = 'İlçe zorunludur.'
  else if (district.length < 2) details.district = 'İlçe en az 2 karakter olmalıdır.'
  else if (district.length > 40) details.district = 'İlçe en fazla 40 karakter olabilir.'

  const address = readText(body.address)
  if (address === '') details.address = 'Açık adres zorunludur.'
  else if (address.length < 10) details.address = 'Açık adres en az 10 karakter olmalıdır.'
  else if (address.length > 300) details.address = 'Açık adres en fazla 300 karakter olabilir.'

  const productGroup = body.productGroup
  if (!isOneOf(productGroup, SERVICE_PRODUCT_GROUPS)) details.productGroup = 'Lütfen ürün grubunu seçin.'

  let modelNumber = ''
  if (body.modelNumber !== undefined && body.modelNumber !== null && typeof body.modelNumber !== 'string') {
    details.modelNumber = 'Model / seri numarası metin olarak gönderilmelidir.'
  } else {
    modelNumber = readText(body.modelNumber).replace(/\s+/g, ' ').toUpperCase()
    if (modelNumber.length > 40) details.modelNumber = 'Model / seri numarası en fazla 40 karakter olabilir.'
    else if (modelNumber !== '' && !MODEL_NUMBER_PATTERN.test(modelNumber)) {
      details.modelNumber = 'Model / seri numarası yalnızca harf, rakam, boşluk, tire (-) ve eğik çizgi (/) içerebilir.'
    }
  }

  const requestType = body.requestType
  if (!isOneOf(requestType, SERVICE_REQUEST_TYPES)) details.requestType = 'Lütfen talep türünü seçin.'

  const preferredDate = readText(body.preferredDate)
  const dateError = preferredDateError(preferredDate, today)
  if (dateError) details.preferredDate = dateError

  const timeSlot = body.timeSlot
  if (!isOneOf(timeSlot, SERVICE_TIME_SLOTS)) details.timeSlot = 'Lütfen bir saat aralığı seçin.'

  const description = readText(body.description)
  if (description === '') details.description = 'Lütfen talebinizi kısaca açıklayın.'
  else if (description.length < 20) details.description = 'Açıklama en az 20 karakter olmalıdır.'
  else if (description.length > 1000) details.description = 'Açıklama en fazla 1000 karakter olabilir.'

  if (body.kvkkAccepted !== true) details.kvkkAccepted = 'Devam etmek için KVKK aydınlatma metnini onaylamanız gerekir.'

  if (
    Object.keys(details).length > 0 ||
    !isOneOf(productGroup, SERVICE_PRODUCT_GROUPS) ||
    !isOneOf(requestType, SERVICE_REQUEST_TYPES) ||
    !isOneOf(timeSlot, SERVICE_TIME_SLOTS)
  ) {
    return { ok: false, details }
  }
  return {
    ok: true,
    value: {
      fullName,
      phone,
      email,
      city,
      district,
      address,
      productGroup,
      modelNumber,
      requestType,
      preferredDate,
      timeSlot,
      description,
      kvkkAccepted: true,
    },
  }
}

export type ServiceLookupValidation =
  | { ok: true; value: ServiceRequestLookupInput }
  | { ok: false; details: Record<string, string> }

/** POST /api/service-requests/lookup gövdesi: kayıt numarası biçimi + 4 haneli son hane (422 details) */
export function validateServiceLookupInput(body: Record<string, unknown>): ServiceLookupValidation {
  const details: Record<string, string> = {}
  const rawReference = readText(body.reference)
  const reference = normalizeReference(rawReference)
  if (rawReference === '') details.reference = 'Kayıt numarası zorunludur.'
  else if (!SERVICE_REFERENCE_PATTERN.test(reference)) {
    details.reference = 'Kayıt numarası SR-YYYY-NNNNNN biçiminde olmalıdır (ör. SR-2026-100001).'
  }

  const phoneLast4 = readText(body.phoneLast4)
  if (phoneLast4 === '') details.phoneLast4 = 'Telefon numaranızın son 4 hanesini girin.'
  else if (!LAST4_PATTERN.test(phoneLast4)) details.phoneLast4 = 'Son 4 hane yalnızca 4 rakamdan oluşmalıdır.'

  if (Object.keys(details).length > 0) return { ok: false, details }
  return { ok: true, value: { reference, phoneLast4 } }
}

// ─────────────────────────────────────────────────────────────────────────────
// Depo işlemleri
// ─────────────────────────────────────────────────────────────────────────────

/** Kayıt numarasındaki 6 haneli sıra; biçim dışı → 0 */
function referenceSequence(reference: string): number {
  const match = SERVICE_REFERENCE_PATTERN.exec(reference)
  return match ? Number(match[2]) : 0
}

/** Deterministik sonraki kayıt numarası: SR-<yıl>-<depodaki en büyük sıra + 1> (boş depoda 100001) */
export function nextServiceReference(records: readonly Pick<ServiceRequestRecord, 'reference'>[], year: string): string {
  const highest = records.reduce((max, record) => Math.max(max, referenceSequence(record.reference)), 0)
  const next = Math.max(highest + 1, SERVICE_REFERENCE_FIRST_SEQUENCE)
  if (next > SERVICE_REFERENCE_MAX_SEQUENCE) throw new Error('Servis kayıt numarası aralığı doldu.')
  return `SR-${year}-${String(next)}`
}

/** Doğrulanmış girdiden yeni kayıt (durum `received`; tercih edilen tarih teyit bekleyen randevu olarak tutulur) */
export function createServiceRequestRecord(input: ServiceRequestInput, reference: string, now: Date): StoredServiceRequest {
  const createdAt = now.toISOString()
  return {
    reference,
    phoneLast4: input.phone.slice(-4),
    productGroup: input.productGroup,
    requestType: input.requestType,
    createdAt,
    appointment: { date: input.preferredDate, timeSlot: input.timeSlot },
    status: 'received',
    timeline: [
      {
        status: 'received',
        at: createdAt,
        note: 'Talebiniz alındı. Tercih ettiğiniz randevuyu teyit etmek için ekibimiz 1 iş günü içinde sizi arayacak.',
      },
    ],
    contact: {
      fullName: input.fullName,
      phone: input.phone,
      email: input.email,
      city: input.city,
      district: input.district,
      address: input.address,
      modelNumber: input.modelNumber,
      description: input.description,
    },
  }
}

/** Kaydı depoya ekler; sınır aşılırsa en eski kayıtlar atılır */
export function addServiceRequest(store: StoredServiceRequest[], record: StoredServiceRequest): void {
  store.push(record)
  if (store.length > MAX_STORED_SERVICE_REQUESTS) store.splice(0, store.length - MAX_STORED_SERVICE_REQUESTS)
}

/** Kayıt numarası + son 4 hane birlikte eşleşirse kayıt; aksi halde null (iki durum dışarıdan ayırt edilemez) */
export function findServiceRequest(
  store: readonly StoredServiceRequest[],
  query: ServiceRequestLookupInput,
): StoredServiceRequest | null {
  const record = store.find((item) => item.reference === query.reference)
  return record && record.phoneLast4 === query.phoneLast4 ? record : null
}

/** 201 yanıtı */
export function toServiceRequestReceipt(record: ServiceRequestRecord): ServiceRequestReceipt {
  return {
    reference: record.reference,
    status: 'received',
    createdAt: record.createdAt,
    preferredDate: record.appointment?.date ?? '',
    timeSlot: record.appointment?.timeSlot ?? 'morning',
  }
}

/** Herkese açık görünüm: alanlar tek tek seçilir (contact / phoneLast4 asla kopyalanmaz) */
export function toServiceRequestStatusView(record: ServiceRequestRecord): ServiceRequestStatusView {
  return {
    reference: record.reference,
    status: record.status,
    productGroup: record.productGroup,
    requestType: record.requestType,
    createdAt: record.createdAt,
    appointment: record.appointment ? { date: record.appointment.date, timeSlot: record.appointment.timeSlot } : null,
    timeline: record.timeline.map((event) => ({ status: event.status, at: event.at, note: event.note })),
    technicianNote: record.technicianNote ?? null,
  }
}
