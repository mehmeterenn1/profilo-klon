import { describe, expect, it } from 'vitest'
import {
  APPLICATION_COUNT_MAX as SERVER_COUNT_MAX,
  APPLICATION_SHOP_STATUSES,
  APPLICATION_TYPES as SERVER_TYPES,
  validateApplicationInput,
} from '../../server-api/lib/applications'
import {
  APPLICATION_COUNT_MAX,
  APPLICATION_META,
  APPLICATION_RULES,
  APPLICATION_SHOP_STATUS_OPTIONS,
  APPLICATION_TYPES,
  applicationPath,
  isApplicationType,
  parseApplicationCount,
  toApplicationInput,
} from '../../utils/application'
import type { ApplicationFormValues } from '../../utils/application'

const valid: ApplicationFormValues = {
  firstName: 'Deniz',
  lastName: 'Kaya',
  email: 'deniz@example.com',
  phone: '0555 000 00 00',
  city: 'İzmir',
  district: 'Bornova',
  shopStatus: 'yes',
  staffCount: '4',
  vehicleCount: '0',
  experience: 'Beyaz eşya onarımı alanında çalıştım.',
  message: '',
  kvkkAccepted: true,
}

/** Formdaki kurallar: alan → ilk hata (useFormValidation ile aynı sıra) */
function clientErrors(values: ApplicationFormValues): Record<string, string> {
  const record: Record<string, unknown> = { ...values }
  const found: Record<string, string> = {}
  function check<K extends keyof ApplicationFormValues>(field: K): void {
    for (const rule of APPLICATION_RULES[field] ?? []) {
      const result = rule(values[field], record)
      if (result === true) continue
      found[field] = result
      return
    }
  }
  check('firstName')
  check('lastName')
  check('email')
  check('phone')
  check('city')
  check('district')
  check('shopStatus')
  check('staffCount')
  check('vehicleCount')
  check('experience')
  check('message')
  check('kvkkAccepted')
  return found
}

/** Aynı değerler doğrudan API'ye gitseydi alınacak hatalar */
function serverErrors(values: ApplicationFormValues): Record<string, string> {
  const result = validateApplicationInput({
    ...values,
    type: 'dealer',
    staffCount: parseApplicationCount(values.staffCount),
    vehicleCount: parseApplicationCount(values.vehicleCount),
  })
  return result.ok ? {} : result.details
}

describe('başvuru türleri', () => {
  it('türler, dükkân durumları ve sayı sınırı API ile aynıdır', () => {
    expect(APPLICATION_TYPES).toEqual(SERVER_TYPES)
    expect(APPLICATION_SHOP_STATUS_OPTIONS.map((option) => option.value)).toEqual([...APPLICATION_SHOP_STATUSES])
    expect(APPLICATION_COUNT_MAX).toBe(SERVER_COUNT_MAX)
  })

  it('her türün başlığı, meta açıklaması ve adresi vardır', () => {
    expect(APPLICATION_META['service-center'].title).toBe('Yetkili servis başvuru formu')
    expect(APPLICATION_META.dealer.title).toBe('Yetkili satıcı başvuru formu')
    expect(applicationPath('service-center')).toBe('/applications/service-center')
    expect(applicationPath('dealer')).toBe('/applications/dealer')
    for (const type of APPLICATION_TYPES) {
      expect(APPLICATION_META[type].description.length).toBeGreaterThan(50)
      expect(APPLICATION_META[type].description.length).toBeLessThanOrEqual(160)
    }
  })

  it('isApplicationType yalnız bilinen türleri kabul eder (rota parametresi)', () => {
    expect(isApplicationType('dealer')).toBe(true)
    for (const value of ['Dealer', 'toString', '', undefined, ['dealer']]) expect(isApplicationType(value)).toBe(false)
  })
})

describe('form kuralları API ile aynı sonucu verir', () => {
  it('geçerli formda hata yoktur', () => {
    expect(clientErrors(valid)).toEqual({})
    expect(serverErrors(valid)).toEqual({})
  })

  const cases: Partial<ApplicationFormValues>[] = [
    ...['', ' D ', 'De', 'D'.repeat(50), 'D'.repeat(51)].flatMap((name) => [{ firstName: name }, { lastName: name }]),
    ...['', 'deniz', 'deniz@example', 'deniz@example.com', ' deniz@example.com ', `${'d'.repeat(250)}@example.com`].map(
      (email) => ({ email }),
    ),
    ...['', '05550000000', '+90 (555) 000-00-00', '905550000000', '0212 000 00 00', '0555 000 00 0', 'a05550000000'].map(
      (phone) => ({ phone }),
    ),
    ...['', '  ', 'Adana'].map((city) => ({ city })),
    ...['', 'B', 'Of', 'B'.repeat(60), 'B'.repeat(61)].map((district) => ({ district })),
    ...['', 'yes', 'no', 'belki'].map((shopStatus) => ({ shopStatus })),
    ...['', '0', '7', ' 12 ', '999', '1000', '-1', '2,5', '1e2', 'üç'].flatMap((count) => [
      { staffCount: count },
      { vehicleCount: count },
    ]),
    ...['', '   kısa   ', 'a'.repeat(9), 'a'.repeat(10), 'a'.repeat(1000), 'a'.repeat(1001)].map((experience) => ({ experience })),
    ...['   ', 'Merhaba', 'a'.repeat(1000), 'a'.repeat(1001)].map((message) => ({ message })),
    { kvkkAccepted: false },
  ]

  it('her alanın sınır ve hatalı değerlerinde mesajlar aynıdır', () => {
    for (const patch of cases) {
      const values = { ...valid, ...patch }
      expect({ patch, errors: clientErrors(values) }).toEqual({ patch, errors: serverErrors(values) })
    }
  })

  it('boş formda yalnız ek mesaj hatasızdır', () => {
    const empty: ApplicationFormValues = {
      firstName: '',
      lastName: '',
      email: '',
      phone: '',
      city: '',
      district: '',
      shopStatus: '',
      staffCount: '',
      vehicleCount: '',
      experience: '',
      message: '',
      kvkkAccepted: false,
    }
    expect(clientErrors(empty)).toEqual(serverErrors(empty))
    expect(Object.keys(clientErrors(empty))).toHaveLength(11)
  })
})

describe('gönderilen gövde', () => {
  it('metinler kırpılır, telefon 05XXXXXXXXX olur, sayılar number olarak gider; API gövdeyi olduğu gibi kabul eder', () => {
    const input = toApplicationInput('service-center', {
      ...valid,
      firstName: '  Deniz ',
      phone: '+90 555 000 00 00',
      staffCount: '012',
      message: ' Merhaba ',
    })
    expect(input).toEqual({
      type: 'service-center',
      firstName: 'Deniz',
      lastName: 'Kaya',
      email: 'deniz@example.com',
      phone: '05550000000',
      city: 'İzmir',
      district: 'Bornova',
      shopStatus: 'yes',
      staffCount: 12,
      vehicleCount: 0,
      experience: 'Beyaz eşya onarımı alanında çalıştım.',
      message: 'Merhaba',
      kvkkAccepted: true,
    })
    expect(validateApplicationInput({ ...input })).toEqual({ ok: true, value: input })
  })

  it('seçim ya da sayı geçersizse gövde oluşturulmaz', () => {
    expect(toApplicationInput('dealer', { ...valid, shopStatus: '' })).toBeNull()
    expect(toApplicationInput('dealer', { ...valid, staffCount: '1000' })).toBeNull()
    expect(toApplicationInput('dealer', { ...valid, vehicleCount: '' })).toBeNull()
  })
})
