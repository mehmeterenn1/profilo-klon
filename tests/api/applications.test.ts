import express from 'express'
import request from 'supertest'
import { describe, expect, it, vi } from 'vitest'
import { applicationsRouter } from '../../server-api/routes/applications'
import type { StoredApplication } from '../../server-api/routes/applications'
import type { ApplicationInput, ApplicationReceipt } from '../../types'
import { dataOf, errorOf, get, post } from './helpers'

/** Başvuru numarası için sıradaki sayılar; boşken gerçek üretici çalışır */
const nextNumbers = vi.hoisted((): number[] => [])

vi.mock('node:crypto', async (importOriginal) => {
  const crypto = await importOriginal<typeof import('node:crypto')>()
  return { ...crypto, randomInt: (max: number) => nextNumbers.shift() ?? crypto.randomInt(max) }
})

const valid: ApplicationInput = {
  type: 'service-center',
  firstName: 'Deniz',
  lastName: 'Kaya',
  email: 'deniz@example.com',
  phone: '0555 000 00 00',
  city: 'İzmir',
  district: 'Bornova',
  shopStatus: 'yes',
  staffCount: 4,
  vehicleCount: 2,
  experience: 'Beyaz eşya onarımı alanında çalıştım.',
  message: 'Uygun olduğunuzda görüşmek isterim.',
  kvkkAccepted: true,
}

/** Geçerli gövdenin verilen alanlarını değiştirip gönderir; 422 yanıtının alan hatalarını döndürür */
async function detailsFor(patch: Record<string, unknown>): Promise<Record<string, string>> {
  const error = errorOf(await post('/api/applications').send({ ...valid, ...patch }).expect(422))
  expect(error).toMatchObject({ status: 422, code: 'VALIDATION_ERROR' })
  return error.details ?? {}
}

describe('başvuru kayıtları', () => {
  function submitTo(inbox: StoredApplication[]) {
    const app = express().use(express.json(), applicationsRouter(inbox))
    return request(app).post('/applications').send(valid).expect(201)
  }

  it('daha önce verilmiş numara yeniden verilmez', async () => {
    const inbox: StoredApplication[] = []
    nextNumbers.push(1, 1, 2)
    await submitTo(inbox)
    await submitTo(inbox)
    expect(inbox.map((application) => application.reference)).toEqual(['YS-000001', 'YS-000002'])
  })

  it('en yeni 500 başvuru tutulur', async () => {
    const inbox = Array.from({ length: 500 }, (_, index): StoredApplication => {
      const reference = `YS-${String(index).padStart(6, '0')}`
      return { ...valid, reference, receivedAt: '2026-01-01T00:00:00.000Z' }
    })
    nextNumbers.push(999)
    await submitTo(inbox)
    expect(inbox).toHaveLength(500)
    expect(inbox[0]?.reference).toBe('YS-000001')
    expect(inbox[499]?.reference).toBe('YS-000999')
  })
})

describe('POST /api/applications', () => {
  it('geçerli başvuru → 201; numara türe göre YS ya da BF ile başlar', async () => {
    const service = await post('/api/applications').send(valid).expect(201).expect('Content-Type', /application\/json/)
    const serviceReceipt = dataOf<ApplicationReceipt>(service)
    expect(serviceReceipt.type).toBe('service-center')
    expect(serviceReceipt.reference).toMatch(/^YS-\d{6}$/)
    expect(Number.isNaN(Date.parse(serviceReceipt.receivedAt))).toBe(false)
    expect(service.headers['cache-control']).toBe('no-store')

    const dealer = await post('/api/applications').send({ ...valid, type: 'dealer' }).expect(201)
    const dealerReceipt = dataOf<ApplicationReceipt>(dealer)
    expect(dealerReceipt.type).toBe('dealer')
    expect(dealerReceipt.reference).toMatch(/^BF-\d{6}$/)
  })

  it('yanıt başvuranın bilgilerini geri göndermez', async () => {
    const res = await post('/api/applications').send(valid).expect(201)
    expect(Object.keys(dataOf<ApplicationReceipt>(res)).sort()).toEqual(['receivedAt', 'reference', 'type'])
  })

  it('boş gövde → 422; ek mesaj dışındaki bütün alanlar zorunludur', async () => {
    const error = errorOf(await post('/api/applications').send({}).expect(422))
    expect(error).toMatchObject({ status: 422, code: 'VALIDATION_ERROR' })
    expect(Object.keys(error.details ?? {}).sort()).toEqual([
      'city',
      'district',
      'email',
      'experience',
      'firstName',
      'kvkkAccepted',
      'lastName',
      'phone',
      'shopStatus',
      'staffCount',
      'type',
      'vehicleCount',
    ])
  })

  it('yalnız hatalı alanlar bildirilir', async () => {
    expect(await detailsFor({ firstName: ' D ', district: 'B' })).toEqual({
      firstName: 'Ad 2-50 karakter olmalıdır.',
      district: 'İlçe 2-60 karakter olmalıdır.',
    })
    expect(await detailsFor({ lastName: 'K'.repeat(51) })).toEqual({ lastName: 'Soyad 2-50 karakter olmalıdır.' })
    expect(await detailsFor({ city: '   ' })).toEqual({ city: 'Lütfen il seçin.' })
    expect(await detailsFor({ city: 'a'.repeat(41) })).toEqual({ city: 'Lütfen il seçin.' })
  })

  it('e-posta ve cep telefonu biçimi', async () => {
    expect(await detailsFor({ email: '' })).toEqual({ email: 'E-posta adresi zorunludur.' })
    expect(await detailsFor({ email: 'deniz@example' })).toEqual({ email: 'Geçerli bir e-posta adresi girin.' })
    expect(await detailsFor({ phone: '' })).toEqual({ phone: 'Cep telefonu zorunludur.' })
    const wrongPhone = { phone: 'Geçerli bir cep telefonu numarası girin (05xx xxx xx xx).' }
    expect(await detailsFor({ phone: '0212 000 00 00' })).toEqual(wrongPhone)
    expect(await detailsFor({ phone: '0555 000 00 0' })).toEqual(wrongPhone)
    for (const phone of ['05550000000', '5550000000', '+90 (555) 000-00-00']) {
      await post('/api/applications').send({ ...valid, phone }).expect(201)
    }
  })

  it('personel ve araç sayısı 0 ile 999 arasında bir tam sayıdır', async () => {
    await post('/api/applications').send({ ...valid, staffCount: 0, vehicleCount: 0 }).expect(201)
    await post('/api/applications').send({ ...valid, staffCount: 999, vehicleCount: 999 }).expect(201)
    for (const count of [-1, 1000, 2.5, '3', '', null]) {
      expect(await detailsFor({ staffCount: count })).toEqual({
        staffCount: 'Personel sayısı 0-999 arasında bir tam sayı olmalıdır.',
      })
      expect(await detailsFor({ vehicleCount: count })).toEqual({
        vehicleCount: 'Araç sayısı 0-999 arasında bir tam sayı olmalıdır.',
      })
    }
  })

  it('deneyim 10-1000 karakterdir; ek mesaj boş bırakılabilir', async () => {
    for (const experience of ['a'.repeat(10), 'a'.repeat(1000)]) {
      await post('/api/applications').send({ ...valid, experience }).expect(201)
    }
    for (const experience of ['a'.repeat(9), 'a'.repeat(1001)]) {
      expect(Object.keys(await detailsFor({ experience }))).toEqual(['experience'])
    }
    const { message: _omitted, ...withoutMessage } = valid
    await post('/api/applications').send(withoutMessage).expect(201)
    await post('/api/applications').send({ ...valid, message: 'a'.repeat(1000) }).expect(201)
    expect(await detailsFor({ message: 'a'.repeat(1001) })).toEqual({
      message: 'Mesajınız en fazla 1000 karakter olabilir.',
    })
  })

  it('bilinmeyen başvuru türü ve dükkân durumu → 422', async () => {
    for (const type of ['franchise', 'Dealer', '', null, ['dealer']]) {
      expect(await detailsFor({ type })).toEqual({ type: 'Başvuru türü geçersiz.' })
    }
    expect(await detailsFor({ shopStatus: 'belki' })).toEqual({
      shopStatus: 'Lütfen mevcut dükkân durumunu seçin.',
    })
  })

  it('KVKK onayı gerçek true olmalıdır', async () => {
    for (const kvkkAccepted of [false, 'true', 1, null]) {
      expect(await detailsFor({ kvkkAccepted })).toEqual({
        kvkkAccepted: 'Devam etmek için KVKK aydınlatma metnini onaylamanız gerekir.',
      })
    }
  })

  it('JSON nesnesi olmayan gövde → 400', async () => {
    expect(errorOf(await post('/api/applications').send([valid]).expect(400)).code).toBe('BAD_REQUEST')
    const text = await post('/api/applications').set('Content-Type', 'text/plain').send('merhaba').expect(400)
    expect(errorOf(text).code).toBe('BAD_REQUEST')
  })

  it('GET /api/applications → 405 (Allow: POST)', async () => {
    const res = await get('/api/applications').expect(405)
    expect(res.headers.allow).toBe('POST')
    expect(errorOf(res).code).toBe('METHOD_NOT_ALLOWED')
  })
})
