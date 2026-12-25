import { describe, expect, it } from 'vitest'
import { catalog } from '../../server-api/lib/data'
import { guideCatalog } from '../../server-api/lib/guides'
import type { BtuAnswers, BtuCapacity, BtuInsulation, BtuPeople, BtuRoomSize, BtuSunExposure } from '../../types'
import {
  BTU_STEPS,
  btuCategoryPath,
  calculateBtu,
  formatBtu,
  isCompleteBtuAnswers,
  toBtuResult,
} from '../../utils/btu'

const CAPACITIES: readonly BtuCapacity[] = [9000, 12000, 18000, 24000]

const ANSWER_KEYS = ['roomSize', 'sunExposure', 'insulation', 'people'] as const satisfies readonly (keyof BtuAnswers)[]

/** Her yanıtın alabileceği değerler, soğutma ihtiyacını artıran sırayla (hesaptan bağımsız beklenti) */
const ASCENDING: { readonly [K in keyof BtuAnswers]: readonly BtuAnswers[K][] } = {
  roomSize: ['up-to-10', '10-20', '20-30', 'over-30'],
  sunExposure: ['low', 'medium', 'high'],
  insulation: ['good', 'average', 'poor'],
  people: ['1-2', '3-4', '5-plus'],
}

const ALL_ANSWERS: readonly BtuAnswers[] = ASCENDING.roomSize.flatMap((roomSize) =>
  ASCENDING.sunExposure.flatMap((sunExposure) =>
    ASCENDING.insulation.flatMap((insulation) =>
      ASCENDING.people.map((people) => ({ roomSize, sunExposure, insulation, people })),
    ),
  ),
)

const MIDDLE_ANSWERS: BtuAnswers = { roomSize: '10-20', sunExposure: 'medium', insulation: 'average', people: '3-4' }

/** Yalnız bir yanıtı ihtiyacı artıran bir sonraki seçeneğe alır; yanıt zaten son seçenekteyse null */
function raise<K extends keyof BtuAnswers>(answers: BtuAnswers, key: K): BtuAnswers | null {
  const values: readonly BtuAnswers[K][] = ASCENDING[key]
  const next = values[values.indexOf(answers[key]) + 1]
  return next === undefined ? null : { ...answers, [key]: next }
}

/** Metindeki tam sayılar; binlik ayırıcı nokta atılır ("9.000 BTU/h" → [9000], "15–20 m²" → [15, 20]) */
function numbersIn(text = ''): number[] {
  return (text.replaceAll('.', '').match(/\d+/g) ?? []).map(Number)
}

describe('BTU_STEPS', () => {
  it('sihirbazın dört sorusunu sırasıyla verir', () => {
    expect(BTU_STEPS.map((step) => step.key)).toEqual(ANSWER_KEYS)
  })

  it('her adımda yanıtın alabileceği tüm değerler, ihtiyacı artıran sırayla bulunur', () => {
    for (const step of BTU_STEPS) {
      expect(step.options.map((option) => option.value), step.key).toEqual(ASCENDING[step.key])
    }
  })

  it('soru, ipucu ve seçenek etiketleri doludur; etiketler adım içinde yinelenmez', () => {
    for (const step of BTU_STEPS) {
      const labels = step.options.map((option) => option.label.trim())
      expect([step.question.trim(), step.hint.trim(), ...labels], step.key).not.toContain('')
      expect(new Set(labels).size, step.key).toBe(step.options.length)
    }
  })
})

describe('calculateBtu', () => {
  type Case = [
    roomSize: BtuRoomSize,
    sunExposure: BtuSunExposure,
    insulation: BtuInsulation,
    people: BtuPeople,
    need: number,
    capacity: BtuCapacity,
    exceeds: boolean,
  ]

  // Beklenen değerler elle hesaplandı: aralığın üst sınırı × 450 × güneş × yalıtım ± kişi, sonra yüzlüğe yuvarlama
  it.each<Case>([
    // Orta koşullar, dört oda büyüklüğü
    ['up-to-10', 'medium', 'average', '3-4', 4500, 9000, false],
    ['10-20', 'medium', 'average', '3-4', 9000, 9000, false],
    ['20-30', 'medium', 'average', '3-4', 13500, 18000, false],
    ['over-30', 'medium', 'average', '3-4', 18000, 18000, false],
    // 20 m²'de her düzeltmenin tek başına etkisi
    ['10-20', 'low', 'average', '3-4', 8100, 9000, false],
    ['10-20', 'high', 'average', '3-4', 9900, 12000, false],
    ['10-20', 'medium', 'good', '3-4', 8100, 9000, false],
    ['10-20', 'medium', 'poor', '3-4', 10800, 12000, false],
    ['10-20', 'medium', 'average', '1-2', 8200, 9000, false],
    ['10-20', 'medium', 'average', '5-plus', 9800, 12000, false],
    // Düzeltmeler birlikte: 13.500 × 0,81 − 800 = 10.135; 13.500 × 1,32 + 800 = 18.620
    ['20-30', 'low', 'good', '1-2', 10100, 12000, false],
    ['20-30', 'high', 'poor', '5-plus', 18600, 24000, false],
    // En küçük ihtiyaç (4.500 × 0,81 − 800 = 2.845) ve en büyük ikisi (18.000 × 1,32 = 23.760; + 800 = 24.560)
    ['up-to-10', 'low', 'good', '1-2', 2800, 9000, false],
    ['over-30', 'high', 'poor', '3-4', 23800, 24000, false],
    ['over-30', 'high', 'poor', '5-plus', 24600, 24000, true],
  ])(
    'oda %s, güneş %s, yalıtım %s, kişi %s: ihtiyaç %i, kapasite %i, aşım %s',
    (roomSize, sunExposure, insulation, people, need, capacity, exceeds) => {
      expect(calculateBtu({ roomSize, sunExposure, insulation, people })).toEqual({ need, capacity, exceeds })
    },
  )

  it.each(ANSWER_KEYS)('%s bir basamak artınca ihtiyaç artar, önerilen kapasite küçülmez', (key) => {
    let compared = 0
    for (const answers of ALL_ANSWERS) {
      const raised = raise(answers, key)
      if (!raised) continue
      const before = calculateBtu(answers)
      const after = calculateBtu(raised)
      expect(after.need, JSON.stringify(raised)).toBeGreaterThan(before.need)
      expect(after.capacity, JSON.stringify(raised)).toBeGreaterThanOrEqual(before.capacity)
      compared += 1
    }
    expect(compared).toBeGreaterThan(0)
  })

  it('108 yanıt birleşiminin hepsinde ihtiyacı karşılayan en küçük kapasiteyi önerir', () => {
    expect(ALL_ANSWERS).toHaveLength(108)
    for (const answers of ALL_ANSWERS) {
      const { need, capacity, exceeds } = calculateBtu(answers)
      const sufficient = CAPACITIES.filter((item) => item >= need)
      expect({ capacity, exceeds }, `${JSON.stringify(answers)} → ${need}`).toEqual(
        sufficient.length > 0 ? { capacity: Math.min(...sufficient), exceeds: false } : { capacity: 24000, exceeds: true },
      )
    }
  })

  it('dört kapasitenin her birini öneren en az bir yanıt birleşimi vardır', () => {
    const suggested = new Set(ALL_ANSWERS.map((answers) => calculateBtu(answers).capacity))
    expect([...suggested].sort((a, b) => a - b)).toEqual(CAPACITIES)
  })
})

describe('toBtuResult', () => {
  it.each<[need: number, rounded: number, capacity: BtuCapacity, exceeds: boolean]>([
    [9000, 9000, 9000, false],
    [9049, 9000, 9000, false],
    [9050, 9100, 12000, false],
    [12000, 12000, 12000, false],
    [12050, 12100, 18000, false],
    [18000, 18000, 18000, false],
    [18050, 18100, 24000, false],
    [24000, 24000, 24000, false],
    [24049, 24000, 24000, false],
    [24050, 24100, 24000, true],
  ])('%i BTU/h: gösterilen ihtiyaç %i, kapasite %i, aşım %s', (need, rounded, capacity, exceeds) => {
    expect(toBtuResult(need)).toEqual({ need: rounded, capacity, exceeds })
  })
})

describe('klima satın alma rehberiyle uyum', () => {
  const section = guideCatalog.guideBySlug.get('klima-secimi')?.sections.find((item) => item.id === 'btu-ve-kapasite')
  const rows = (section?.table?.rows ?? []).map((cells) => {
    const [capacity = 0] = numbersIn(cells[0])
    const [min = 0, max = 0] = numbersIn(cells.at(-1))
    return { capacity, min, max }
  })

  it('rehber tablosu dört kapasiteyi ve m² aralıklarını içerir', () => {
    expect(rows).toEqual([
      { capacity: 9000, min: 15, max: 20 },
      { capacity: 12000, min: 20, max: 25 },
      { capacity: 18000, min: 30, max: 40 },
      { capacity: 24000, min: 40, max: 50 },
    ])
  })

  it.each<[BtuRoomSize, number]>([
    ['10-20', 20],
    ['20-30', 30],
    ['over-30', 40],
  ])('güneş ve yalıtım ortayken "%s" için önerilen kapasite, tabloda %i m² için verilenlerden biridir', (roomSize, area) => {
    const suitable = rows.filter((row) => row.min <= area && area <= row.max).map((row) => row.capacity)
    for (const people of ASCENDING.people) {
      expect(suitable, people).toContain(calculateBtu({ ...MIDDLE_ANSWERS, roomSize, people }).capacity)
    }
  })

  it('tablonun altında kalan 10 m² odada her koşulda en küçük kapasiteyi önerir', () => {
    const smallRooms = ALL_ANSWERS.filter((answers) => answers.roomSize === 'up-to-10')
    expect(new Set(smallRooms.map((answers) => calculateBtu(answers).capacity))).toEqual(new Set([9000]))
  })

  it('kapasite bağlantıları rehberdekilerle aynıdır', () => {
    const guideLinks = (section?.links ?? []).map((link) => link.to).filter((to) => to.startsWith('/category/klima'))
    expect(CAPACITIES.map(btuCategoryPath)).toEqual(guideLinks)
  })
})

describe('btuCategoryPath', () => {
  it('klima kategorisini kapasite süzgeciyle açar', () => {
    expect(CAPACITIES.map(btuCategoryPath)).toEqual([
      '/category/klima?capacity=9000-btu',
      '/category/klima?capacity=12000-btu',
      '/category/klima?capacity=18000-btu',
      '/category/klima?capacity=24000-btu',
    ])
  })

  it.each(CAPACITIES)('katalogda %i BTU süzgecine uyan en az bir klima vardır', (capacity) => {
    const { pathname, searchParams } = new URL(btuCategoryPath(capacity), 'http://localhost')
    const matches = catalog.products.filter(
      (product) =>
        pathname === `/category/${product.categorySlug}` && product.facets.capacity === searchParams.get('capacity'),
    )
    expect(matches.length).toBeGreaterThan(0)
  })
})

describe('isCompleteBtuAnswers', () => {
  it('dört yanıt da verildiyse true döner', () => {
    expect(isCompleteBtuAnswers(MIDDLE_ANSWERS)).toBe(true)
  })

  it.each(ANSWER_KEYS)('%s yanıtlanmadıysa false döner', (key) => {
    expect(isCompleteBtuAnswers({ ...MIDDLE_ANSWERS, [key]: undefined })).toBe(false)
  })
})

describe('formatBtu', () => {
  it('binlik ayırıcıyı ve birimi yazar; sayı ile birim satır sonunda ayrılmaz', () => {
    expect(formatBtu(9000)).toBe('9.000\u00A0BTU/h')
    expect(formatBtu(24600)).toBe('24.600\u00A0BTU/h')
  })
})
