import { describe, expect, it } from 'vitest'
import { normalizeTrMobile } from '../../server-api/lib/commerce'
import {
  SERVICE_PRODUCT_GROUPS as SERVER_PRODUCT_GROUPS,
  SERVICE_REQUEST_STATUSES as SERVER_STATUSES,
  SERVICE_REQUEST_TYPES as SERVER_REQUEST_TYPES,
  SERVICE_TIME_SLOTS as SERVER_TIME_SLOTS,
  SERVICE_BOOKING_WINDOW_DAYS as SERVER_WINDOW_DAYS,
  istanbulIsoDate,
  loadServiceRequestSeeds,
  normalizeReference,
  preferredDateError,
  toServiceRequestStatusView,
} from '../../server-api/lib/service-requests'
import {
  SERVICE_BOOKING_WINDOW_DAYS,
  SERVICE_DEMO_LOOKUPS,
  SERVICE_PRODUCT_GROUPS,
  SERVICE_PRODUCT_GROUP_LABELS,
  SERVICE_REQUEST_STATUSES,
  SERVICE_REQUEST_TYPES,
  SERVICE_REQUEST_TYPE_META,
  SERVICE_STATUS_FLOW,
  SERVICE_STATUS_META,
  SERVICE_TIME_SLOTS,
  SERVICE_TIME_SLOT_LABELS,
  addServiceDays,
  buildServiceTimelineSteps,
  formatServiceDate,
  formatServiceDateTime,
  getServiceDateWindow,
  getServiceFirstAvailableDate,
  getServicePhoneLast4,
  getServicePreferredDateError,
  getServiceStatusLabel,
  getServiceStatusMeta,
  getServiceStatusSummary,
  isServiceMobilePhone,
  isServiceProductGroup,
  isServiceReference,
  isServiceRequestType,
  isServiceSunday,
  isServiceTimeSlot,
  normalizeServicePhone,
  normalizeServiceReference,
  serviceProductGroupOptions,
  serviceTimeSlotOptions,
  toServiceIsoDate,
  toServiceLast4Input,
} from '../../utils/service-request'

const seeds = loadServiceRequestSeeds()

function seedView(reference: string) {
  const record = seeds.find((item) => item.reference === reference)
  if (!record) throw new Error(`Tohum kaydı yok: ${reference}`)
  return toServiceRequestStatusView(record)
}

describe('istemci / sunucu enum eşliği', () => {
  it('ürün grubu, talep türü, saat aralığı ve durum listeleri API ile birebir aynıdır', () => {
    expect([...SERVICE_PRODUCT_GROUPS]).toEqual([...SERVER_PRODUCT_GROUPS])
    expect([...SERVICE_REQUEST_TYPES]).toEqual([...SERVER_REQUEST_TYPES])
    expect([...SERVICE_TIME_SLOTS]).toEqual([...SERVER_TIME_SLOTS])
    expect([...SERVICE_REQUEST_STATUSES]).toEqual([...SERVER_STATUSES])
    expect(SERVICE_BOOKING_WINDOW_DAYS).toBe(SERVER_WINDOW_DAYS)
  })

  it('her değerin Türkçe etiketi vardır', () => {
    expect(Object.keys(SERVICE_PRODUCT_GROUP_LABELS).sort()).toEqual([...SERVICE_PRODUCT_GROUPS].sort())
    expect(Object.keys(SERVICE_REQUEST_TYPE_META).sort()).toEqual([...SERVICE_REQUEST_TYPES].sort())
    expect(Object.keys(SERVICE_TIME_SLOT_LABELS).sort()).toEqual([...SERVICE_TIME_SLOTS].sort())
    expect(Object.keys(SERVICE_STATUS_META).sort()).toEqual([...SERVICE_REQUEST_STATUSES].sort())
    expect(SERVICE_STATUS_FLOW).not.toContain('cancelled')
    for (const status of SERVICE_REQUEST_STATUSES) {
      expect(getServiceStatusSummary(status, 'repair')).not.toBe('')
      expect(getServiceStatusMeta(status).label).not.toBe('')
    }
  })

  it('BaseSelect seçenekleri ve tip korumaları', () => {
    expect(serviceProductGroupOptions().map((option) => option.value)).toEqual([...SERVICE_PRODUCT_GROUPS])
    expect(serviceProductGroupOptions()[0]).toEqual({ value: 'refrigerator', label: 'Buzdolabı' })
    expect(serviceTimeSlotOptions().map((option) => option.label)).toEqual([
      'Sabah (09.00–12.00)',
      'Öğleden sonra (12.00–17.00)',
      'Akşam (17.00–20.00)',
    ])
    expect(isServiceRequestType('repair')).toBe(true)
    expect(isServiceRequestType('delivery')).toBe(false)
    expect(isServiceProductGroup('oven')).toBe(true)
    expect(isServiceProductGroup('tv')).toBe(false)
    expect(isServiceTimeSlot('evening')).toBe(true)
    expect(isServiceTimeSlot(['evening'])).toBe(false)
  })
})

describe('kayıt numarası ve telefon', () => {
  it('kayıt numarası normalize edilir ve doğrulanır (sunucuyla aynı sonuç)', () => {
    const inputs = ['SR-2026-100001', 'sr-2026-100001', ' SR 2026 100001 ', 'SR2026100001', 'SR-2026100001', 'PRF-ABC123', 'SR-26-1', '']
    for (const input of inputs) expect(normalizeServiceReference(input)).toBe(normalizeReference(input))
    expect(normalizeServiceReference('sr 2026 100001')).toBe('SR-2026-100001')
    expect(isServiceReference('sr2026100001')).toBe(true)
    expect(isServiceReference('SR-2026-10001')).toBe(false)
    expect(isServiceReference('XR-2026-100001')).toBe(false)
  })

  it('son 4 hane alanı yalnız rakam ve en çok 4 karakterdir', () => {
    expect(toServiceLast4Input('12a3-45')).toBe('1234')
    expect(toServiceLast4Input('••')).toBe('')
  })

  it('telefon normalizasyonu sunucudaki normalizeTrMobile ile aynıdır', () => {
    const inputs = ['0555 000 22 33', '+90 (555) 000-22-33', '905550002233', '5550002233', '0212 000 45 67', '12345', '']
    for (const input of inputs) expect(normalizeServicePhone(input)).toBe(normalizeTrMobile(input.trim()))
    expect(isServiceMobilePhone('+90 555 000 22 33')).toBe(true)
    expect(isServiceMobilePhone('0212 000 45 67')).toBe(false)
    expect(getServicePhoneLast4('0555 000 22 33')).toBe('2233')
    expect(getServicePhoneLast4('12345')).toBe('')
  })
})

describe('randevu tarihleri (bugün parametre olarak verilir)', () => {
  it('Europe/Istanbul takvim günü (UTC+3)', () => {
    expect(toServiceIsoDate(new Date('2026-12-23T20:59:00.000Z'))).toBe('2026-12-23')
    expect(toServiceIsoDate(new Date('2026-12-23T21:00:00.000Z'))).toBe('2026-12-24')
    expect(toServiceIsoDate(new Date('2026-12-31T22:30:00.000Z'))).toBe('2027-01-01')
    expect(toServiceIsoDate(new Date('2026-12-23T21:30:00.000Z'))).toBe(istanbulIsoDate(new Date('2026-12-23T21:30:00.000Z')))
  })

  it('pencere: yarın … +30 gün; ay/yıl ve artık yıl geçişleri', () => {
    expect(getServiceDateWindow('2026-12-23')).toEqual({ min: '2026-12-24', max: '2027-01-22' })
    expect(addServiceDays('2028-02-28', 1)).toBe('2028-02-29')
    expect(addServiceDays('2027-02-28', 1)).toBe('2027-03-01')
    expect(addServiceDays('2026-02-30', 1)).toBe('')
    expect(isServiceSunday('2026-12-27')).toBe(true)
    expect(isServiceSunday('2026-12-28')).toBe(false)
    expect(getServiceFirstAvailableDate('2026-12-26')).toBe('2026-12-28')
    expect(getServiceFirstAvailableDate('2026-12-23')).toBe('2026-12-24')
  })

  it('tarih kuralı ve mesajları sunucudaki preferredDateError ile aynıdır', () => {
    const today = '2026-12-23'
    const values = ['', 'x', '23.12.2026', '2026-02-30', '2026-12-22', '2026-12-23', '2026-12-24', '2026-12-27', '2027-01-22', '2027-01-23', '2027-01-24']
    for (const value of values) expect(getServicePreferredDateError(value, today)).toBe(preferredDateError(value, today))
    expect(getServicePreferredDateError('2026-12-24', today)).toBeNull()
    expect(getServicePreferredDateError('2027-01-22', today)).toBeNull()
    expect(getServicePreferredDateError('2026-12-27', today)).toContain('Pazar')
    expect(getServicePreferredDateError('2027-01-23', today)).toContain('30 gün')
  })

  it('Türkçe tarih biçimleri (saat dilimi kaymaz)', () => {
    expect(formatServiceDate('2026-12-28')).toBe('28 Aralık 2026 Pazartesi')
    expect(formatServiceDate('2027-01-01')).toBe('1 Ocak 2027 Cuma')
    expect(formatServiceDate('geçersiz')).toBe('')
    expect(formatServiceDateTime('2026-12-03T07:20:00.000Z')).toBe('3 Aralık 2026 10:20')
    expect(formatServiceDateTime('')).toBe('')
  })
})

describe('durum etiketleri ve zaman çizelgesi', () => {
  it('"in-repair" etiketi talep türüne göre değişir', () => {
    expect(getServiceStatusLabel('in-repair', 'repair')).toBe('Onarımda')
    expect(getServiceStatusLabel('in-repair', 'installation')).toBe('Kurulum yapılıyor')
    expect(getServiceStatusLabel('in-repair', 'maintenance')).toBe('Bakım yapılıyor')
    expect(getServiceStatusLabel('completed', 'installation')).toBe('Tamamlandı')
  })

  it('tamamlanan kayıt: 5 adım, sonuncusu geçerli + success tonu, hepsi tarihli', () => {
    const steps = buildServiceTimelineSteps(seedView('SR-2026-100001'))
    expect(steps.map((step) => step.state)).toEqual(['done', 'done', 'done', 'done', 'current'])
    expect(steps.at(-1)).toMatchObject({ key: 'completed', tone: 'success', label: 'Tamamlandı' })
    expect(steps.every((step) => step.dateTime !== null && step.dateLabel !== null && step.note)).toBe(true)
    expect(steps[0]?.dateLabel).toBe('1 Aralık 2026 10:12')
  })

  it('onarımdaki kayıt: geçerli adım dördüncü, tamamlanma adımı bekleniyor (tarihsiz)', () => {
    const steps = buildServiceTimelineSteps(seedView('SR-2026-100002'))
    expect(steps.map((step) => step.state)).toEqual(['done', 'done', 'done', 'current', 'upcoming'])
    expect(steps[3]).toMatchObject({ key: 'in-repair', label: 'Onarımda', tone: 'default' })
    expect(steps[4]).toMatchObject({ key: 'completed', dateTime: null, dateLabel: null })
    expect(steps[4]?.note).toBeUndefined()
  })

  it('iptal edilen kayıt: ulaşılan adımlar + gri "İptal edildi" adımı', () => {
    const steps = buildServiceTimelineSteps(seedView('SR-2026-100004'))
    expect(steps.map((step) => [step.key, step.state])).toEqual([
      ['received', 'done'],
      ['scheduled', 'done'],
      ['cancelled', 'current'],
    ])
    expect(steps.at(-1)?.tone).toBe('cancelled')
  })

  it('yeni talep (yalnız received olayı): ilk adım geçerli, diğerleri bekleniyor', () => {
    const steps = buildServiceTimelineSteps({
      status: 'received',
      requestType: 'installation',
      timeline: [{ status: 'received', at: '2026-12-23T09:00:00.000Z', note: 'Talebiniz alındı.' }],
    })
    expect(steps.map((step) => step.state)).toEqual(['current', 'upcoming', 'upcoming', 'upcoming', 'upcoming'])
    expect(steps[3]?.label).toBe('Kurulum yapılıyor')
  })
})

describe('demo kayıtları', () => {
  it('/repair demo listesi tohum verisiyle aynıdır (numara, son 4 hane, durum, ürün grubu)', () => {
    expect(SERVICE_DEMO_LOOKUPS).toHaveLength(seeds.length)
    for (const entry of SERVICE_DEMO_LOOKUPS) {
      const seed = seeds.find((record) => record.reference === entry.reference)
      expect(seed).toBeDefined()
      expect(seed).toMatchObject({ phoneLast4: entry.phoneLast4, status: entry.status, productGroup: entry.productGroup })
    }
  })
})
