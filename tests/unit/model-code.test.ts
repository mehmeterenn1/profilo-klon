import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import type { Product, SpecGroup } from '../../types'
import {
  LABEL_MODEL_EXAMPLES,
  MANUAL_MODEL_EXAMPLES,
  MODEL_CODE_INPUT_MAX_LENGTH,
  MODEL_CODE_MIN_LENGTH,
  modelCodeRule,
  modelFamily,
  normalizeModelCode,
  pickLabelSpecs,
  rankSimilarModels,
} from '../../utils/model-code'

const products: Product[] = JSON.parse(
  readFileSync(new URL('../../server-api/data/products.json', import.meta.url), 'utf8'),
)

function labelsOf(groups: readonly SpecGroup[]): string[] {
  return pickLabelSpecs(groups).map((spec) => spec.label)
}

function productById(id: string): Product {
  const product = products.find((item) => item.id === id)
  if (!product) throw new Error(`Katalogda yok: ${id}`)
  return product
}

describe('normalizeModelCode', () => {
  it.each([
    ['cgk264z0tr', 'CGK264Z0TR'],
    ['  CGK264 Z0TR ', 'CGK264Z0TR'],
    ['CGK-264-Z0-TR', 'CGK264Z0TR'],
    ['cgk264z0tr/01', 'CGK264Z0TR'],
    ['CGK264Z0TR / 12', 'CGK264Z0TR'],
    ['bd3186icfp', 'BD3186ICFP'],
    ['bd3186ıcfp', 'BD3186ICFP'],
    ['BD3186İCFP', 'BD3186ICFP'],
    ['00312527', '00312527'],
  ])('%s → %s', (input, expected) => {
    expect(normalizeModelCode(input)).toBe(expected)
  })

  it('harf ve rakam içermeyen giriş boş kalır', () => {
    for (const input of ['', '   ', '--- /', '…']) expect(normalizeModelCode(input)).toBe('')
  })

  it('katalogdaki her kod küçük harf, boşluk, tire ve etiket sırasıyla yazılınca da bulunur', () => {
    for (const { id } of products) {
      expect(normalizeModelCode(id)).toBe(id)
      expect(normalizeModelCode(` ${id.toLowerCase()} `)).toBe(id)
      expect(normalizeModelCode(id.toLocaleLowerCase('tr-TR'))).toBe(id)
      expect(normalizeModelCode(`${id.slice(0, 3)}-${id.slice(3, 6)} ${id.slice(6)}/01`)).toBe(id)
    }
  })
})

describe('modelCodeRule', () => {
  it('boş ve çok kısa girişte alan mesajı döner', () => {
    expect(modelCodeRule('', {})).toBe('Lütfen ürününüzün model numarasını yazın.')
    expect(modelCodeRule(' - ', {})).toBe('Lütfen ürününüzün model numarasını yazın.')
    expect(modelCodeRule('CG-K 2', {})).toContain(`en az ${MODEL_CODE_MIN_LENGTH} karakter`)
  })

  it('katalogdaki bütün kodlar geçerlidir ve ayraçlarıyla birlikte alana sığar', () => {
    for (const { id } of products) {
      expect(modelCodeRule(id, {})).toBe(true)
      expect([...id].join(' ').length).toBeLessThanOrEqual(MODEL_CODE_INPUT_MAX_LENGTH)
    }
  })
})

describe('rankSimilarModels', () => {
  const models = [{ id: 'CGK264Y0TR' }, { id: 'CGK252Z0TR' }, { id: 'CGK264Z0TR' }, { id: 'BMS613V5' }]

  it('ortak başlangıcı en uzun olan model önce gelir', () => {
    expect(rankSimilarModels('CGK264ZOTR', models).map((model) => model.id)).toEqual([
      'CGK264Z0TR',
      'CGK264Y0TR',
      'CGK252Z0TR',
    ])
  })

  it('başka model ailesi önerilmez, sınır uygulanır, kaynak liste değişmez', () => {
    const before = [...models]
    expect(rankSimilarModels('XYZ1234', models)).toEqual([])
    expect(rankSimilarModels('CGK264ZOTR', models, 1)).toEqual([{ id: 'CGK264Z0TR' }])
    expect(models).toEqual(before)
  })

  it('aile sorgusu yazılabilecek en kısa koddan uzun değildir', () => {
    expect(modelFamily('CGK264ZOTR')).toBe('CGK2')
    expect(modelFamily('CGK264ZOTR').length).toBeLessThanOrEqual(MODEL_CODE_MIN_LENGTH)
  })
})

describe('pickLabelSpecs', () => {
  it('etikette yer alan satırları enerji, su, kapasite, ses sırasıyla seçer', () => {
    expect(labelsOf(productById('CGK264Z0TR').specGroups)).toEqual([
      'Enerji tüketimi (100 çevrim)',
      'Su tüketimi (Eko 40-60)',
      'Maksimum kapasite',
      'Sıkma gürültü seviyesi',
      'Bağlantı gücü',
    ])
    expect(labelsOf(productById('BD3186ICFP').specGroups)).toEqual([
      'Yıllık enerji tüketimi',
      'Toplam hacim',
      'Soğutucu hacmi',
      'Dondurucu hacmi',
      'Gürültü seviyesi',
      'İklim sınıfı',
    ])
  })

  it('etiketle ilgisi olmayan ya da ayrıca gösterilen satırları almaz', () => {
    const groups: SpecGroup[] = [
      {
        title: 'Genel',
        specs: [
          { label: 'Enerji sınıfı', value: 'A' },
          { label: 'Güç modu', value: 'Var' },
          { label: 'Su taşma emniyeti', value: 'Var' },
          { label: 'Su haznesi dolu uyarısı', value: 'Var' },
          { label: 'Sesli uyarı', value: 'Var' },
          { label: 'Renk', value: 'Beyaz' },
        ],
      },
    ]
    expect(pickLabelSpecs(groups)).toEqual([])
    expect(pickLabelSpecs([])).toEqual([])
  })

  it('aynı etiket iki grupta geçerse bir kez gösterilir', () => {
    const spec = { label: 'Gürültü seviyesi', value: '64 dB(A)' }
    expect(
      pickLabelSpecs([
        { title: 'Genel', specs: [spec] },
        { title: 'Teknik', specs: [{ ...spec }] },
      ]),
    ).toEqual([spec])
  })

  it('enerji sınıfı olan her ürünün en az bir etiket satırı vardır; hiçbir satır yinelenmez', () => {
    const labelled = products.filter((product) => product.energyClass !== null)
    expect(labelled.length).toBeGreaterThan(0)
    for (const product of labelled) {
      const labels = labelsOf(product.specGroups)
      expect(labels.length, product.id).toBeGreaterThan(0)
      expect(labels, product.id).not.toContain('Enerji sınıfı')
      expect(new Set(labels).size, product.id).toBe(labels.length)
    }
  })
})

describe('örnek modeller', () => {
  it('katalogdadır; etiket sayfasının örneklerinde enerji sınıfı, kılavuz sayfasınınkilerde belge vardır', () => {
    for (const id of LABEL_MODEL_EXAMPLES) expect(productById(id).energyClass, id).not.toBeNull()
    for (const id of MANUAL_MODEL_EXAMPLES) expect(productById(id).documents.length, id).toBeGreaterThan(0)
  })
})
