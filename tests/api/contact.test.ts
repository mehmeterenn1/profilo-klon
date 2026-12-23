import { describe, expect, it } from 'vitest'
import type { ContactInput, ContactResult } from '../../types'
import { dataOf, errorOf, get, post } from './helpers'

const valid: ContactInput = {
  name: 'Deniz Kaya',
  email: 'deniz@example.com',
  phone: '0555 000 00 00',
  subject: 'Ürün bilgisi',
  message: 'Merhaba, kurutma makineleri hakkında bilgi almak istiyorum.',
  kvkkAccepted: true,
}

describe('POST /api/contact', () => {
  it('geçerli form → 201 + PRF-XXXXXX talep numarası', async () => {
    const res = await post('/api/contact').send(valid).expect(201).expect('Content-Type', /application\/json/)
    const result = dataOf<ContactResult>(res)
    expect(result.ticketNumber).toMatch(/^PRF-[A-Z0-9]{6}$/)
    expect(Number.isNaN(Date.parse(result.receivedAt))).toBe(false)
    expect(res.headers['cache-control']).toBe('no-store')
  })

  it('her gönderim farklı talep numarası alır', async () => {
    const tickets = new Set<string>()
    for (let index = 0; index < 5; index++) {
      const res = await post('/api/contact').send(valid).expect(201)
      tickets.add(dataOf<ContactResult>(res).ticketNumber)
    }
    expect(tickets.size).toBe(5)
  })

  it('telefon isteğe bağlıdır; +90 / boşluklu biçimler kabul edilir', async () => {
    await post('/api/contact').send({ ...valid, phone: '' }).expect(201)
    const { phone: _omitted, ...withoutPhone } = valid
    await post('/api/contact').send(withoutPhone).expect(201)
    await post('/api/contact').send({ ...valid, phone: '+90 (555) 000-00-00' }).expect(201)
  })

  it('hatalı alanlar → 422 VALIDATION_ERROR + alan bazlı Türkçe mesajlar', async () => {
    const res = await post('/api/contact')
      .send({ name: 'A', email: 'gecersiz', phone: '12345', subject: '  ', message: 'kısa', kvkkAccepted: false })
      .expect(422)
    const error = errorOf(res)
    expect(error).toMatchObject({ status: 422, code: 'VALIDATION_ERROR' })
    expect(Object.keys(error.details ?? {}).sort()).toEqual(['email', 'kvkkAccepted', 'message', 'name', 'phone', 'subject'])
    expect(error.details?.email).toBe('Geçerli bir e-posta adresi girin.')
    expect(error.details?.message).toContain('10')
  })

  it('mesaj 2000 karakteri aşamaz; kvkkAccepted gerçek true olmalı', async () => {
    const long = errorOf(await post('/api/contact').send({ ...valid, message: 'a'.repeat(2001) }).expect(422))
    expect(Object.keys(long.details ?? {})).toEqual(['message'])
    const stringFlag = errorOf(await post('/api/contact').send({ ...valid, kvkkAccepted: 'true' }).expect(422))
    expect(Object.keys(stringFlag.details ?? {})).toEqual(['kvkkAccepted'])
  })

  it('bozuk JSON veya nesne olmayan gövde → 400', async () => {
    const malformed = await post('/api/contact').set('Content-Type', 'application/json').send('{"name": ').expect(400)
    expect(errorOf(malformed)).toMatchObject({ status: 400, code: 'BAD_REQUEST' })
    const list = await post('/api/contact').send([valid]).expect(400)
    expect(errorOf(list).code).toBe('BAD_REQUEST')
    const text = await post('/api/contact').set('Content-Type', 'text/plain').send('merhaba').expect(400)
    expect(errorOf(text).code).toBe('BAD_REQUEST')
  })

  it('100 KB üzeri gövde → 400', async () => {
    const res = await post('/api/contact').send({ ...valid, message: 'a'.repeat(120_000) }).expect(400)
    expect(errorOf(res).message).toContain('100 KB')
  })

  it('GET /api/contact → 405 (Allow: POST)', async () => {
    const res = await get('/api/contact').expect(405)
    expect(res.headers.allow).toBe('POST')
    expect(errorOf(res).code).toBe('METHOD_NOT_ALLOWED')
  })
})
