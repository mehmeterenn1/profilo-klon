import request from 'supertest'
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { createApp } from '../../server-api/app'
import {
  MAX_STORED_SERVICE_REQUESTS,
  SERVICE_LOOKUP_NOT_FOUND_MESSAGE,
  addServiceRequest,
  assertServiceRequestRecord,
  createServiceRequestRecord,
  createServiceRequestStore,
  loadServiceRequestSeeds,
  nextServiceReference,
  validateServiceRequestInput,
} from '../../server-api/lib/service-requests'
import type { ServiceRequestInput, ServiceRequestReceipt, ServiceRequestStatusView } from '../../types'
import { dataOf, errorOf } from './helpers'

/**
 * Tarih kuralları "bugün"e (Europe/Istanbul) bağlı → sistem saati sabitlenir: 23 Aralık 2026 Çarşamba, 12.00 (İstanbul).
 * Yalnız Date sahtelenir; zamanlayıcılar/G/Ç gerçek kalır (supertest etkilenmez).
 */
const NOW = new Date('2026-12-23T09:00:00.000Z')

const valid: ServiceRequestInput = {
  fullName: 'Deniz Kaya',
  phone: '0555 000 22 33',
  email: 'deniz@profiloklon.example',
  city: 'Ankara',
  district: 'Çankaya',
  address: 'Örnek Mahallesi Deneme Sokak No: 1 Daire: 2',
  productGroup: 'oven',
  modelNumber: '',
  requestType: 'repair',
  preferredDate: '2026-12-24',
  timeSlot: 'evening',
  description: 'Fırın açılıyor, fan çalışıyor ama hiç ısınmıyor.',
  kvkkAccepted: true,
}

const PERSONAL_KEYS = ['fullName', 'phone', 'phoneLast4', 'email', 'city', 'district', 'address', 'contact', 'description']

let app = createApp()

function create(body: string | object) {
  return request(app).post('/api/service-requests').send(body)
}

function lookup(body: string | object) {
  return request(app).post('/api/service-requests/lookup').send(body)
}

/** Yanıtın herhangi bir derinliğinde kişisel veri anahtarı var mı? */
function collectKeys(value: unknown, keys: Set<string> = new Set()): Set<string> {
  if (Array.isArray(value)) for (const item of value) collectKeys(item, keys)
  else if (typeof value === 'object' && value !== null) {
    for (const [key, entry] of Object.entries(value)) {
      keys.add(key)
      collectKeys(entry, keys)
    }
  }
  return keys
}

beforeAll(() => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(NOW)
})

afterAll(() => {
  vi.useRealTimers()
})

describe('POST /api/service-requests', () => {
  beforeEach(() => {
    vi.setSystemTime(NOW)
    app = createApp() // her test temiz depo (tohum kayıtları SR-2026-100001…100004)
  })

  it('geçerli talep → 201 + SR-YYYY-NNNNNN kayıt numarası, no-store', async () => {
    const res = await create(valid).expect(201).expect('Content-Type', /application\/json/)
    const receipt = dataOf<ServiceRequestReceipt>(res)
    expect(receipt).toEqual({
      reference: 'SR-2026-100005',
      status: 'received',
      createdAt: NOW.toISOString(),
      preferredDate: '2026-12-24',
      timeSlot: 'evening',
    })
    expect(receipt.reference).toMatch(/^SR-\d{4}-\d{6}$/)
    expect(res.headers['cache-control']).toBe('no-store')
  })

  it('kayıt numaraları deterministik ve ardışıktır (depodaki en büyük sıra + 1)', async () => {
    const references: string[] = []
    for (let index = 0; index < 3; index++) {
      references.push(dataOf<ServiceRequestReceipt>(await create(valid).expect(201)).reference)
    }
    expect(references).toEqual(['SR-2026-100005', 'SR-2026-100006', 'SR-2026-100007'])
  })

  it('yıl Europe/Istanbul takvimine göre yazılır (31 Aralık 22.30 UTC = 1 Ocak İstanbul)', async () => {
    vi.setSystemTime(new Date('2026-12-31T22:30:00.000Z'))
    const res = await create({ ...valid, preferredDate: '2027-01-02' }).expect(201)
    expect(dataOf<ServiceRequestReceipt>(res).reference).toBe('SR-2027-100005')
  })

  it('her createApp() kendi deposunu kullanır', async () => {
    await create(valid).expect(201)
    const other = createApp()
    const res = await request(other).post('/api/service-requests').send(valid).expect(201)
    expect(dataOf<ServiceRequestReceipt>(res).reference).toBe('SR-2026-100005')
  })

  it('kabul edilen sınır değerler: yarın, 30 gün sonrası, +90/boşluksuz telefon, model no', async () => {
    await create({ ...valid, preferredDate: '2026-12-24' }).expect(201)
    await create({ ...valid, preferredDate: '2027-01-22' }).expect(201)
    await create({ ...valid, phone: '+90 (555) 000-22-33' }).expect(201)
    await create({ ...valid, phone: '5550002233' }).expect(201)
    await create({ ...valid, modelNumber: 'pfx 1234 / 01' }).expect(201)
    const { modelNumber: _omitted, ...withoutModel } = valid
    await create(withoutModel).expect(201)
  })

  it('boş gövde → 422 VALIDATION_ERROR + zorunlu tüm alanlar (model no isteğe bağlı)', async () => {
    const res = await create({}).expect(422)
    const error = errorOf(res)
    expect(error).toMatchObject({ status: 422, code: 'VALIDATION_ERROR' })
    expect(Object.keys(error.details ?? {}).sort()).toEqual(
      [
        'address',
        'city',
        'description',
        'district',
        'email',
        'fullName',
        'kvkkAccepted',
        'phone',
        'preferredDate',
        'productGroup',
        'requestType',
        'timeSlot',
      ].sort(),
    )
    expect(res.headers['cache-control']).toBe('no-store')
  })

  const invalidCases: readonly [keyof ServiceRequestInput, unknown, string][] = [
    ['fullName', 'A', 'en az 2'],
    ['fullName', 'x'.repeat(81), 'en fazla 80'],
    ['phone', '12345', 'cep telefonu'],
    ['phone', '0212 000 45 67', 'cep telefonu'],
    ['email', 'gecersiz', 'e-posta'],
    ['city', '', 'il seçin'],
    ['city', 'x'.repeat(41), 'en fazla 40'],
    ['district', 'K', 'en az 2'],
    ['district', 'x'.repeat(41), 'en fazla 40'],
    ['address', 'Kısa yol', 'en az 10'],
    ['address', 'x'.repeat(301), 'en fazla 300'],
    ['productGroup', 'television', 'ürün grubunu'],
    ['modelNumber', 'PFX#1234', 'yalnızca harf'],
    ['modelNumber', 'A'.repeat(41), 'en fazla 40'],
    ['modelNumber', 1234, 'metin'],
    ['requestType', 'delivery', 'talep türünü'],
    ['preferredDate', '2026-12-23', 'en erken yarın'],
    ['preferredDate', '2026-12-20', 'en erken yarın'],
    ['preferredDate', '2027-01-23', 'en fazla 30 gün'],
    ['preferredDate', '2026-12-27', 'Pazar'],
    ['preferredDate', '23.12.2026', 'Geçerli bir randevu tarihi'],
    ['preferredDate', '2027-02-30', 'Geçerli bir randevu tarihi'],
    ['timeSlot', 'night', 'saat aralığı'],
    ['description', 'Fırın ısınmıyor.', 'en az 20'],
    ['description', 'x'.repeat(1001), 'en fazla 1000'],
    ['kvkkAccepted', false, 'KVKK'],
    ['kvkkAccepted', 'true', 'KVKK'],
  ]

  it.each(invalidCases)('%s = %j → 422 yalnız o alan için Türkçe mesaj', async (field, value, message) => {
    const res = await create({ ...valid, [field]: value }).expect(422)
    const details = errorOf(res).details ?? {}
    expect(Object.keys(details)).toEqual([field])
    expect(details[field]).toContain(message)
  })

  it('İstanbul gece yarısını geçtiyse "yarın" da kayar (23 Aralık 22.30 UTC → İstanbul 24 Aralık)', async () => {
    vi.setSystemTime(new Date('2026-12-23T22:30:00.000Z'))
    const res = await create({ ...valid, preferredDate: '2026-12-24' }).expect(422)
    expect(errorOf(res).details?.preferredDate).toContain('en erken yarın')
    await create({ ...valid, preferredDate: '2026-12-25' }).expect(201)
  })

  it('JSON nesnesi olmayan / bozuk gövde → 400 BAD_REQUEST', async () => {
    const list = await create([valid]).expect(400)
    expect(errorOf(list)).toMatchObject({ status: 400, code: 'BAD_REQUEST' })
    const malformed = await request(app)
      .post('/api/service-requests')
      .set('Content-Type', 'application/json')
      .send('{"fullName": ')
      .expect(400)
    expect(errorOf(malformed).code).toBe('BAD_REQUEST')
    await request(app).post('/api/service-requests').set('Content-Type', 'application/json').send('"metin"').expect(400)
  })

  it('POST dışındaki yöntemler → 405 + Allow: POST', async () => {
    const res = await request(app).get('/api/service-requests').expect(405)
    expect(res.headers.allow).toBe('POST')
    expect(errorOf(res).code).toBe('METHOD_NOT_ALLOWED')
    await request(app).put('/api/service-requests').send(valid).expect(405)
    await request(app).delete('/api/service-requests').expect(405)
  })
})

describe('POST /api/service-requests/lookup', () => {
  beforeEach(() => {
    vi.setSystemTime(NOW)
    app = createApp()
  })

  it('tohum kaydı (tamamlandı) → 200 + herkese açık görünüm, kişisel veri yok, no-store', async () => {
    const res = await lookup({ reference: 'SR-2026-100001', phoneLast4: '4521' })
      .expect(200)
      .expect('Content-Type', /application\/json/)
    expect(res.headers['cache-control']).toBe('no-store')
    const view = dataOf<ServiceRequestStatusView>(res)
    expect(Object.keys(view).sort()).toEqual(
      ['appointment', 'createdAt', 'productGroup', 'reference', 'requestType', 'status', 'technicianNote', 'timeline'].sort(),
    )
    expect(view).toMatchObject({
      reference: 'SR-2026-100001',
      status: 'completed',
      productGroup: 'washing-machine',
      requestType: 'repair',
      appointment: { date: '2026-12-03', timeSlot: 'morning' },
    })
    expect(view.timeline.map((event) => event.status)).toEqual([
      'received',
      'scheduled',
      'technician-assigned',
      'in-repair',
      'completed',
    ])
    expect(typeof view.technicianNote).toBe('string')
    const keys = collectKeys(res.body)
    for (const key of PERSONAL_KEYS) expect(keys.has(key)).toBe(false)
    expect(JSON.stringify(res.body)).not.toContain('4521')
  })

  it('kayıt numarası büyük/küçük harf ve tiresiz yazımı tolere edilir', async () => {
    const res = await lookup({ reference: ' sr2026100002 ', phoneLast4: '7380' }).expect(200)
    expect(dataOf<ServiceRequestStatusView>(res)).toMatchObject({ reference: 'SR-2026-100002', status: 'in-repair' })
  })

  it('iptal edilen ve planlanan tohum kayıtları: randevu null / technicianNote null', async () => {
    const cancelled = dataOf<ServiceRequestStatusView>(
      await lookup({ reference: 'SR-2026-100004', phoneLast4: '2468' }).expect(200),
    )
    expect(cancelled).toMatchObject({ status: 'cancelled', appointment: null, technicianNote: null })
    const scheduled = dataOf<ServiceRequestStatusView>(
      await lookup({ reference: 'SR-2026-100003', phoneLast4: '1906' }).expect(200),
    )
    expect(scheduled).toMatchObject({ status: 'scheduled', requestType: 'installation', technicianNote: null })
  })

  it('yanlış son 4 hane ve olmayan kayıt → aynı 404 mesajı (varlık sızdırılmaz)', async () => {
    const wrongDigits = errorOf(await lookup({ reference: 'SR-2026-100001', phoneLast4: '0000' }).expect(404))
    const missing = errorOf(await lookup({ reference: 'SR-2026-999999', phoneLast4: '4521' }).expect(404))
    expect(wrongDigits).toEqual({ status: 404, code: 'NOT_FOUND', message: SERVICE_LOOKUP_NOT_FOUND_MESSAGE })
    expect(missing).toEqual(wrongDigits)
  })

  it('biçim hataları → 422 + alan bazlı mesaj', async () => {
    const res = await lookup({ reference: 'PRF-ABC123', phoneLast4: '12a' }).expect(422)
    const error = errorOf(res)
    expect(error.code).toBe('VALIDATION_ERROR')
    expect(Object.keys(error.details ?? {}).sort()).toEqual(['phoneLast4', 'reference'])
    expect(error.details?.reference).toContain('SR-YYYY-NNNNNN')
    const empty = errorOf(await lookup({}).expect(422))
    expect(Object.keys(empty.details ?? {}).sort()).toEqual(['phoneLast4', 'reference'])
    await lookup({ reference: 'SR-2026-100001', phoneLast4: '45210' }).expect(422)
    await lookup([]).expect(400)
  })

  it('yeni oluşturulan talep kayıt numarası + son 4 haneyle sorgulanabilir (kişisel veri dönmez)', async () => {
    const receipt = dataOf<ServiceRequestReceipt>(await create(valid).expect(201))
    const res = await lookup({ reference: receipt.reference, phoneLast4: '2233' }).expect(200)
    const view = dataOf<ServiceRequestStatusView>(res)
    expect(view).toMatchObject({
      reference: receipt.reference,
      status: 'received',
      productGroup: 'oven',
      requestType: 'repair',
      createdAt: NOW.toISOString(),
      appointment: { date: '2026-12-24', timeSlot: 'evening' },
      technicianNote: null,
    })
    expect(view.timeline).toHaveLength(1)
    const raw = JSON.stringify(res.body)
    for (const secret of [valid.fullName, valid.email, valid.address, valid.description, '5550002233', '0555 000 22 33']) {
      expect(raw).not.toContain(secret)
    }
    await lookup({ reference: receipt.reference, phoneLast4: '1122' }).expect(404)
  })

  it('POST dışındaki yöntemler → 405', async () => {
    const res = await request(app).get('/api/service-requests/lookup').expect(405)
    expect(res.headers.allow).toBe('POST')
    expect(res.headers['cache-control']).toBe('no-store')
  })
})

describe('servis talebi deposu ve tohum verisi', () => {
  it('tohum dosyası: 4 kurgusal kayıt, benzersiz numara, sunum durumları mevcut', () => {
    const seeds = loadServiceRequestSeeds()
    expect(seeds).toHaveLength(4)
    expect(new Set(seeds.map((record) => record.reference)).size).toBe(4)
    expect(seeds.map((record) => record.status)).toEqual(
      expect.arrayContaining(['completed', 'in-repair', 'scheduled']),
    )
    for (const record of seeds) {
      expect(record.phoneLast4).toMatch(/^\d{4}$/)
      expect(record.timeline.at(-1)?.status).toBe(record.status)
    }
  })

  it('kişisel veri alanı veya tutarsız zaman çizelgesi içeren kayıt reddedilir', () => {
    const [seed] = loadServiceRequestSeeds()
    expect(() => assertServiceRequestRecord({ ...seed, fullName: 'Ad Soyad' }, 'kayıt')).toThrow(/fullName/)
    expect(() => assertServiceRequestRecord({ ...seed, phone: '05550002233' }, 'kayıt')).toThrow(/phone/)
    expect(() => assertServiceRequestRecord({ ...seed, status: 'scheduled' }, 'kayıt')).toThrow(/son olay/)
    expect(() => assertServiceRequestRecord({ ...seed, reference: 'SR-26-1' }, 'kayıt')).toThrow(/SR-YYYY-NNNNNN/)
    expect(() => assertServiceRequestRecord({ ...seed, phoneLast4: '45' }, 'kayıt')).toThrow(/phoneLast4/)
  })

  it(`bellek deposu en fazla ${MAX_STORED_SERVICE_REQUESTS} kayıt tutar; numara sırası korunur`, () => {
    const store = createServiceRequestStore()
    const result = validateServiceRequestInput({ ...valid }, '2026-12-23')
    if (!result.ok) throw new Error('geçerli girdi beklenirdi')
    for (let index = 0; index < MAX_STORED_SERVICE_REQUESTS + 5; index++) {
      addServiceRequest(store, createServiceRequestRecord(result.value, nextServiceReference(store, '2026'), NOW))
    }
    expect(store).toHaveLength(MAX_STORED_SERVICE_REQUESTS)
    expect(store.at(-1)?.reference).toBe(`SR-2026-${100_004 + MAX_STORED_SERVICE_REQUESTS + 5}`)
    expect(nextServiceReference([], '2026')).toBe('SR-2026-100001')
  })

  it('createServiceRequestStore tohumların derin kopyasını verir', () => {
    const first = createServiceRequestStore()
    const second = createServiceRequestStore()
    first[0]?.timeline.push({ status: 'completed', at: NOW.toISOString(), note: 'değişti' })
    expect(second[0]?.timeline).toHaveLength(5)
  })
})
