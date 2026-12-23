/**
 * Servis talebi ve onarım takibi — saf yardımcılar (Nuxt auto-import'una güvenmez; Vitest: tests/unit/service-request.test.ts).
 *
 * - Enum listeleri + Türkçe etiketler (ürün grubu, talep türü, saat aralığı, durum). API sözleşmesindeki değerlerle
 *   (server-api/lib/service-requests.ts) birebir aynı oldukları birim testiyle doğrulanır — server-api utils/'ten import etmez.
 * - Kayıt numarası biçimi, TR cep telefonu normalizasyonu + son 4 hane.
 * - Randevu penceresi: "bugün" PARAMETRE olarak verilir (SSG/hidrasyon güvenli; bileşenler bugünü yalnız onMounted'da
 *   `toServiceIsoDate(new Date())` ile hesaplar). Kurallar ve mesajlar sunucudakiyle aynıdır.
 * - Sorgu sonucunun (ServiceRequestStatusView) StatusTimeline adımlarına dönüştürülmesi.
 */
import type {
  BadgeVariant,
  SelectOption,
  ServiceProductGroup,
  ServiceRequestDemoEntry,
  ServiceRequestStatus,
  ServiceRequestStatusView,
  ServiceRequestType,
  ServiceTimeSlot,
  ServiceTimelineEvent,
  StatusTimelineStep,
} from '../types'
import type { IconName } from './icons'

// ─────────────────────────────────────────────────────────────────────────────
// Enum'lar ve etiketler
// ─────────────────────────────────────────────────────────────────────────────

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

export const SERVICE_PRODUCT_GROUP_LABELS: Readonly<Record<ServiceProductGroup, string>> = {
  refrigerator: 'Buzdolabı',
  freezer: 'Derin dondurucu',
  'washing-machine': 'Çamaşır makinesi',
  dryer: 'Kurutma makinesi',
  dishwasher: 'Bulaşık makinesi',
  oven: 'Fırın',
  cooktop: 'Ocak',
  'cooker-hood': 'Davlumbaz',
  'air-conditioner': 'Klima',
  'vacuum-cleaner': 'Süpürge',
  'small-appliance': 'Küçük ev aleti',
}

export const SERVICE_REQUEST_TYPES: readonly ServiceRequestType[] = ['installation', 'repair', 'maintenance']

export const SERVICE_REQUEST_TYPE_META: Readonly<
  Record<ServiceRequestType, { label: string; description: string; icon: IconName }>
> = {
  installation: {
    label: 'Kurulum',
    description: 'Yeni ürününüzün yerleşimi, bağlantıları ve ilk çalıştırması.',
    icon: 'settings',
  },
  repair: {
    label: 'Arıza / onarım',
    description: 'Çalışmayan ya da beklendiği gibi çalışmayan ürün için teşhis ve onarım.',
    icon: 'wrench',
  },
  maintenance: {
    label: 'Periyodik bakım',
    description: 'Filtre, conta ve bağlantı kontrolüyle verimi koruyan bakım ziyareti.',
    icon: 'calendar',
  },
}

export const SERVICE_TIME_SLOTS: readonly ServiceTimeSlot[] = ['morning', 'afternoon', 'evening']

export const SERVICE_TIME_SLOT_LABELS: Readonly<Record<ServiceTimeSlot, string>> = {
  morning: 'Sabah (09.00–12.00)',
  afternoon: 'Öğleden sonra (12.00–17.00)',
  evening: 'Akşam (17.00–20.00)',
}

export const SERVICE_REQUEST_STATUSES: readonly ServiceRequestStatus[] = [
  'received',
  'scheduled',
  'technician-assigned',
  'in-repair',
  'completed',
  'cancelled',
]

/** İptal dışındaki olağan akış (zaman çizelgesinin adımları) */
export const SERVICE_STATUS_FLOW: readonly ServiceRequestStatus[] = [
  'received',
  'scheduled',
  'technician-assigned',
  'in-repair',
  'completed',
]

/** Durum → etiket / rozet rengi / ikon (in-repair etiketi talep türüne göre değişir: getServiceStatusLabel) */
export const SERVICE_STATUS_META = {
  received: { label: 'Talep alındı', variant: 'blue', icon: 'file-text' },
  scheduled: { label: 'Randevu planlandı', variant: 'blue', icon: 'calendar' },
  'technician-assigned': { label: 'Teknisyen atandı', variant: 'purple', icon: 'user' },
  'in-repair': { label: 'Onarımda', variant: 'orange', icon: 'wrench' },
  completed: { label: 'Tamamlandı', variant: 'green', icon: 'check' },
  cancelled: { label: 'İptal edildi', variant: 'grey', icon: 'x-circle' },
} as const satisfies Record<ServiceRequestStatus, { label: string; variant: BadgeVariant; icon: IconName }>

const IN_PROGRESS_LABELS: Readonly<Record<ServiceRequestType, string>> = {
  installation: 'Kurulum yapılıyor',
  repair: 'Onarımda',
  maintenance: 'Bakım yapılıyor',
}

function hasKey<T extends object>(record: T, key: PropertyKey): key is keyof T {
  return Object.prototype.hasOwnProperty.call(record, key)
}

export function getServiceStatusMeta(status: ServiceRequestStatus): { label: string; variant: BadgeVariant; icon: IconName } {
  return hasKey(SERVICE_STATUS_META, status) ? SERVICE_STATUS_META[status] : SERVICE_STATUS_META.received
}

/** "in-repair" → talep türüne göre "Onarımda" / "Kurulum yapılıyor" / "Bakım yapılıyor"; diğerleri sabit etiket */
export function getServiceStatusLabel(status: ServiceRequestStatus, requestType: ServiceRequestType): string {
  if (status === 'in-repair' && hasKey(IN_PROGRESS_LABELS, requestType)) return IN_PROGRESS_LABELS[requestType]
  return getServiceStatusMeta(status).label
}

/** Sorgu sonucunda rozetin altında gösterilen tek cümlelik durum özeti */
export function getServiceStatusSummary(status: ServiceRequestStatus, requestType: ServiceRequestType): string {
  switch (status) {
    case 'received':
      return 'Talebiniz alındı; tercih ettiğiniz randevuyu teyit etmek için sizi arayacağız.'
    case 'scheduled':
      return 'Randevunuz planlandı. Teknisyen ataması randevudan önce yapılır.'
    case 'technician-assigned':
      return 'Teknisyeniniz belirlendi; randevu günü yola çıkmadan önce sizi arayacak.'
    case 'in-repair':
      if (requestType === 'installation') return 'Ürününüzün kurulumu sürüyor.'
      if (requestType === 'maintenance') return 'Ürününüzün bakımı sürüyor.'
      return 'Ürününüz onarım aşamasında.'
    case 'completed':
      return 'Servis işleminiz tamamlandı. Bizi tercih ettiğiniz için teşekkür ederiz.'
    case 'cancelled':
      return 'Bu servis talebi iptal edildi.'
    default:
      return ''
  }
}

export function getServiceProductGroupLabel(group: ServiceProductGroup): string {
  return hasKey(SERVICE_PRODUCT_GROUP_LABELS, group) ? SERVICE_PRODUCT_GROUP_LABELS[group] : 'Ürün'
}

export function getServiceRequestTypeLabel(type: ServiceRequestType): string {
  return hasKey(SERVICE_REQUEST_TYPE_META, type) ? SERVICE_REQUEST_TYPE_META[type].label : 'Servis talebi'
}

export function getServiceTimeSlotLabel(slot: ServiceTimeSlot): string {
  return hasKey(SERVICE_TIME_SLOT_LABELS, slot) ? SERVICE_TIME_SLOT_LABELS[slot] : ''
}

/** BaseSelect seçenekleri (her çağrıda yeni dizi) */
export function serviceProductGroupOptions(): SelectOption[] {
  return SERVICE_PRODUCT_GROUPS.map((value) => ({ value, label: SERVICE_PRODUCT_GROUP_LABELS[value] }))
}

export function serviceTimeSlotOptions(): SelectOption[] {
  return SERVICE_TIME_SLOTS.map((value) => ({ value, label: SERVICE_TIME_SLOT_LABELS[value] }))
}

export function isServiceRequestType(value: unknown): value is ServiceRequestType {
  return typeof value === 'string' && SERVICE_REQUEST_TYPES.some((type) => type === value)
}

export function isServiceProductGroup(value: unknown): value is ServiceProductGroup {
  return typeof value === 'string' && SERVICE_PRODUCT_GROUPS.some((group) => group === value)
}

export function isServiceTimeSlot(value: unknown): value is ServiceTimeSlot {
  return typeof value === 'string' && SERVICE_TIME_SLOTS.some((slot) => slot === value)
}

/**
 * Son oluşturulan talebin kayıt numarası için `useState` anahtarı: ServiceRequestForm yazar, RepairStatusLookup okuyup
 * sorgu alanına koyar (kişisel veri URL'ye / depolamaya yazılmaz; yalnız aynı sekmedeki uygulama belleğinde durur).
 */
export const SERVICE_LAST_REFERENCE_KEY = 'service-request:last-reference'

// ─────────────────────────────────────────────────────────────────────────────
// Kayıt numarası ve telefon
// ─────────────────────────────────────────────────────────────────────────────

/** Kanonik biçim: SR-2026-100001 */
export const SERVICE_REFERENCE_PATTERN = /^SR-\d{4}-\d{6}$/
export const SERVICE_REFERENCE_EXAMPLE = 'SR-2026-100001'
export const SERVICE_REFERENCE_MAX_LENGTH = 14
const LOOSE_REFERENCE_PATTERN = /^SR-?(\d{4})-?(\d{6})$/

/** "sr-2026-100001", " SR 2026 100001 ", "SR2026100001" → "SR-2026-100001"; tanınmazsa boşluksuz büyük harfli hali */
export function normalizeServiceReference(value: string): string {
  const compact = value.toUpperCase().replace(/\s+/g, '')
  const match = LOOSE_REFERENCE_PATTERN.exec(compact)
  return match ? `SR-${match[1]}-${match[2]}` : compact
}

/** Normalize edilmiş değer SR-YYYY-NNNNNN mi? */
export function isServiceReference(value: string): boolean {
  return SERVICE_REFERENCE_PATTERN.test(normalizeServiceReference(value))
}

/** Son 4 hane alanı: yalnız rakam, en çok 4 */
export function toServiceLast4Input(value: string): string {
  return value.replace(/\D/g, '').slice(0, 4)
}

/** TR cep telefonu → 05XXXXXXXXX (boşluk, tire, parantez, +90 / 90 öneki temizlenir); sunucudaki normalizeTrMobile ile aynı */
export function normalizeServicePhone(input: string): string {
  let digits = input.trim().replace(/[\s().-]/g, '')
  if (digits.startsWith('+90')) digits = `0${digits.slice(3)}`
  else if (digits.startsWith('90') && digits.length === 12) digits = `0${digits.slice(2)}`
  else if (digits.startsWith('5') && digits.length === 10) digits = `0${digits}`
  return digits
}

export function isServiceMobilePhone(input: string): boolean {
  return /^05\d{9}$/.test(normalizeServicePhone(input))
}

/** Geçerli cep telefonunun son 4 hanesi; geçersizse '' */
export function getServicePhoneLast4(input: string): string {
  const phone = normalizeServicePhone(input)
  return /^05\d{9}$/.test(phone) ? phone.slice(-4) : ''
}

// ─────────────────────────────────────────────────────────────────────────────
// Tarihler (bugün parametre olarak verilir)
// ─────────────────────────────────────────────────────────────────────────────

export const SERVICE_BOOKING_WINDOW_DAYS = 30
const ISO_DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/
const DAY_MS = 86_400_000

/** YYYY-MM-DD → o günün UTC gece yarısı (ms); geçersiz takvim günü → null */
function parseServiceIsoDate(value: string): number | null {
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

function toIsoFromTime(time: number): string {
  return new Date(time).toISOString().slice(0, 10)
}

/** Verilen anın Europe/Istanbul takvim günü (YYYY-MM-DD). Argümanı çağıran verir → saf ve test edilebilir. */
export function toServiceIsoDate(now: Date): string {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Europe/Istanbul',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(now)
  const part = (type: Intl.DateTimeFormatPartTypes): string => parts.find((item) => item.type === type)?.value ?? ''
  return `${part('year')}-${part('month')}-${part('day')}`
}

/** YYYY-MM-DD + gün (negatif olabilir); geçersiz tarih → '' */
export function addServiceDays(isoDate: string, days: number): string {
  const time = parseServiceIsoDate(isoDate)
  return time === null ? '' : toIsoFromTime(time + days * DAY_MS)
}

export function isServiceSunday(isoDate: string): boolean {
  const time = parseServiceIsoDate(isoDate)
  return time !== null && new Date(time).getUTCDay() === 0
}

/** Tarih seçicinin min/max değerleri: yarın … bugün + 30 gün */
export function getServiceDateWindow(today: string): { min: string; max: string } {
  return { min: addServiceDays(today, 1), max: addServiceDays(today, SERVICE_BOOKING_WINDOW_DAYS) }
}

/** Tercih edilen randevu tarihi kuralı (sunucudaki preferredDateError ile aynı mesajlar); geçerliyse null */
export function getServicePreferredDateError(value: string, today: string): string | null {
  if (value === '') return 'Lütfen tercih ettiğiniz randevu tarihini seçin.'
  const date = parseServiceIsoDate(value)
  const base = parseServiceIsoDate(today)
  if (date === null || base === null) return 'Geçerli bir randevu tarihi seçin.'
  const diff = Math.round((date - base) / DAY_MS)
  if (diff < 1) return 'Randevu tarihi en erken yarın olabilir.'
  if (diff > SERVICE_BOOKING_WINDOW_DAYS) return 'Randevu tarihi en fazla 30 gün sonrası için seçilebilir.'
  if (new Date(date).getUTCDay() === 0) return 'Pazar günleri servis randevusu verilmiyor; lütfen başka bir gün seçin.'
  return null
}

/** Pencere içindeki ilk uygun gün (yarın; pazarsa pazartesi) — form ipucunda örnek tarih olarak kullanılır */
export function getServiceFirstAvailableDate(today: string): string {
  const tomorrow = addServiceDays(today, 1)
  return isServiceSunday(tomorrow) ? addServiceDays(tomorrow, 1) : tomorrow
}

const LONG_DATE_FORMAT = new Intl.DateTimeFormat('tr-TR', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
  weekday: 'long',
  timeZone: 'UTC',
})

const DATE_TIME_FORMAT = new Intl.DateTimeFormat('tr-TR', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  timeZone: 'Europe/Istanbul',
})

/** "2026-12-28" → "28 Aralık 2026 Pazartesi" (takvim günü; saat dilimi kaymaz) */
export function formatServiceDate(isoDate: string): string {
  const time = parseServiceIsoDate(isoDate)
  return time === null ? '' : LONG_DATE_FORMAT.format(new Date(time + DAY_MS / 2))
}

/** ISO tarih-saat → "3 Aralık 2026 10:20" (Europe/Istanbul; sunucu ve tarayıcıda aynı çıktı) */
export function formatServiceDateTime(iso: string): string {
  const time = Date.parse(iso)
  return Number.isNaN(time) ? '' : DATE_TIME_FORMAT.format(new Date(time))
}

// ─────────────────────────────────────────────────────────────────────────────
// Zaman çizelgesi
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Sorgu sonucunu StatusTimeline adımlarına çevirir.
 * - Olağan akış: 5 adım; geçerli durumdan öncekiler `done`, geçerli olan `current` (tamamlandıysa `success` tonu),
 *   sonrakiler `upcoming` (tarih yok → "Bekleniyor").
 * - İptal: ulaşılmış akış adımları `done` + "İptal edildi" adımı `current` (`cancelled` tonu).
 * Her durum için en son olayın tarihi ve notu kullanılır.
 */
export function buildServiceTimelineSteps(
  view: Pick<ServiceRequestStatusView, 'status' | 'requestType' | 'timeline'>,
): StatusTimelineStep[] {
  const events = new Map<ServiceRequestStatus, ServiceTimelineEvent>()
  for (const event of view.timeline) events.set(event.status, event)

  const toStep = (status: ServiceRequestStatus, state: StatusTimelineStep['state']): StatusTimelineStep => {
    const event = state === 'upcoming' ? undefined : events.get(status)
    const tone: StatusTimelineStep['tone'] =
      state !== 'current' ? 'default' : status === 'completed' ? 'success' : status === 'cancelled' ? 'cancelled' : 'default'
    return {
      key: status,
      label: getServiceStatusLabel(status, view.requestType),
      state,
      icon: getServiceStatusMeta(status).icon,
      dateTime: event?.at ?? null,
      dateLabel: event ? formatServiceDateTime(event.at) : null,
      note: event?.note,
      tone,
    }
  }

  if (view.status === 'cancelled') {
    const reached = SERVICE_STATUS_FLOW.filter((status) => events.has(status))
    return [...reached.map((status) => toStep(status, 'done')), toStep('cancelled', 'current')]
  }

  const currentIndex = Math.max(0, SERVICE_STATUS_FLOW.indexOf(view.status))
  return SERVICE_STATUS_FLOW.map((status, index) =>
    toStep(status, index < currentIndex ? 'done' : index === currentIndex ? 'current' : 'upcoming'),
  )
}

// ─────────────────────────────────────────────────────────────────────────────
// Demo kayıtları (server-api/data/service-requests.json ile aynı; birim testi doğrular)
// ─────────────────────────────────────────────────────────────────────────────

/** /repair sayfasındaki "Demo kayıtları" listesi — kurgusal kayıtlar, kişisel veri yok */
export const SERVICE_DEMO_LOOKUPS: readonly ServiceRequestDemoEntry[] = [
  { reference: 'SR-2026-100001', phoneLast4: '4521', status: 'completed', productGroup: 'washing-machine' },
  { reference: 'SR-2026-100002', phoneLast4: '7380', status: 'in-repair', productGroup: 'refrigerator' },
  { reference: 'SR-2026-100003', phoneLast4: '1906', status: 'scheduled', productGroup: 'dishwasher' },
  { reference: 'SR-2026-100004', phoneLast4: '2468', status: 'cancelled', productGroup: 'air-conditioner' },
]
