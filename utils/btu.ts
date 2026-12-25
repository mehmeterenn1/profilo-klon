/**
 * BTU hesaplama asistanı (/btu-calculator) — sorular, kapasite hesabı ve kategori bağlantısı. Saf modül; arayüzü
 * BtuCalculator organizması çizer.
 *
 * Hesap, klima bakmaya nereden başlanacağını gösteren kaba bir ön seçimdir; ısı kazancı hesabının ya da yerinde keşfin
 * yerini tutmaz. Yüzdeler ve kişi düzeltmesi ölçüm değil, bu amaçla seçilmiş yuvarlak varsayımlardır:
 *
 *   ihtiyaç (BTU/h) = m² × 450 × güneş × yalıtım ± kişi düzeltmesi, en yakın yüzlüğe yuvarlanır
 *
 * - Taban, m² başına 450 BTU/h: klima satın alma rehberindeki tablodan gelir (server-api/data/guides.json,
 *   `klima-secimi`). Tabloda 9.000 BTU/h en çok 20 m², 18.000 BTU/h en çok 40 m² için önerilir; ikisi de 450 eder.
 *   Orta koşullarda 20 / 30 / 40 m² → 9.000 / 18.000 / 18.000 BTU/h önerilir, tabloyla çelişmez.
 * - m²: seçilen aralığın üst sınırı alınır; odanın aralığın neresinde olduğu bilinmez, küçük kalan klima ise sıcak
 *   günlerde yetişemez. "30 m² üstü" ucu açık olduğundan 40 m² sayılır; sonuç ekranı bunu ayrıca yazar.
 * - Güneş: az −%10, çok +%10. Yalıtım: iyi −%10, zayıf +%20 (tek cam, yalıtımsız duvar ve çatı katı bir arada
 *   olabildiği için pay daha geniştir). Bu ısı oda büyüdükçe arttığından oran olarak çarpılır.
 * - Kişi: verdiği ısı odanın büyüklüğüne bağlı değildir, bu yüzden toplanır. Oturan bir kişi yaklaşık 115 W ≈ 400 BTU/h
 *   ısı yayar. Taban 3–4 kişiye göredir; "1–2" iki kişi eksik, "5 ve üzeri" iki kişi fazla sayılır (−800 / +800 BTU/h).
 * - Kapasite, ekranda görünen yuvarlanmış ihtiyaca göre seçilir; "ihtiyaç 9.000, öneri 12.000" gibi bir sonuç çıkmaz.
 */
import type {
  BtuAnswers,
  BtuCapacity,
  BtuInsulation,
  BtuPeople,
  BtuResult,
  BtuRoomSize,
  BtuStep,
  BtuSunExposure,
} from '../types'

const BASE_BTU_PER_SQUARE_METER = 450

/** Hesaba katılan oda alanı (m²): seçilen aralığın üst sınırı, ucu açık son aralıkta 40 */
export const BTU_ROOM_AREA: Readonly<Record<BtuRoomSize, number>> = {
  'up-to-10': 10,
  '10-20': 20,
  '20-30': 30,
  'over-30': 40,
}

const SUN_PERCENT: Readonly<Record<BtuSunExposure, number>> = { low: 90, medium: 100, high: 110 }

const INSULATION_PERCENT: Readonly<Record<BtuInsulation, number>> = { good: 90, average: 100, poor: 120 }

const PEOPLE_BTU: Readonly<Record<BtuPeople, number>> = { '1-2': -800, '3-4': 0, '5-plus': 800 }

/** Katalogdaki klima kapasiteleri, küçükten büyüğe */
const CAPACITIES: readonly BtuCapacity[] = [9000, 12000, 18000, 24000]
const LARGEST_CAPACITY: BtuCapacity = 24000

/** Sihirbazın soruları; seçenekler soğutma ihtiyacını artıran sıradadır */
export const BTU_STEPS: readonly [
  BtuStep<'roomSize'>,
  BtuStep<'sunExposure'>,
  BtuStep<'insulation'>,
  BtuStep<'people'>,
] = [
  {
    key: 'roomSize',
    question: 'Klimayı kullanacağınız oda ne kadar büyük?',
    hint: 'Hesap, seçtiğiniz aralığın üst sınırına göre yapılır. Salon ve mutfak birleşikse ikisinin toplam alanını seçin.',
    options: [
      { value: 'up-to-10', label: '10 m² altı' },
      { value: '10-20', label: '10–20 m²' },
      { value: '20-30', label: '20–30 m²' },
      { value: 'over-30', label: '30 m² üstü' },
    ],
  },
  {
    key: 'sunExposure',
    question: 'Oda ne kadar güneş alıyor?',
    hint: 'Pencerelerin yönünü ve büyüklüğünü, önlerinde gölge yapan bir bina ya da ağaç olup olmadığını düşünün.',
    options: [
      { value: 'low', label: 'Az: çoğunlukla gölgede kalıyor' },
      { value: 'medium', label: 'Orta: günün bir bölümünde güneş alıyor' },
      { value: 'high', label: 'Çok: günün büyük bölümünde güneş alıyor' },
    ],
  },
  {
    key: 'insulation',
    question: 'Odanın yalıtımı nasıl?',
    hint: 'Dış cephe yalıtımı ve çift cam, dışarıdaki sıcağın odaya girmesini yavaşlatır. Çatı katı daha çabuk ısınır.',
    options: [
      { value: 'good', label: 'İyi: dış cephe yalıtımı ve çift cam var' },
      { value: 'average', label: 'Orta: ikisinden yalnız biri var' },
      { value: 'poor', label: 'Zayıf: ikisi de yok ya da oda çatı katında' },
    ],
  },
  {
    key: 'people',
    question: 'Odada genellikle kaç kişi bulunuyor?',
    hint: 'Odada aynı anda uzun süre birlikte olan kişileri sayın. Kısa süreli misafirleri eklemeniz gerekmez.',
    options: [
      { value: '1-2', label: '1–2 kişi' },
      { value: '3-4', label: '3–4 kişi' },
      { value: '5-plus', label: '5 kişi ve üzeri' },
    ],
  },
]

/** Ham ihtiyacı yüzlüğe yuvarlar ve karşılayan en küçük kapasiteyi bulur; hiçbiri yetmezse en büyüğü + `exceeds` */
export function toBtuResult(rawNeed: number): BtuResult {
  const need = Math.round(rawNeed / 100) * 100
  return {
    need,
    capacity: CAPACITIES.find((capacity) => capacity >= need) ?? LARGEST_CAPACITY,
    exceeds: need > LARGEST_CAPACITY,
  }
}

export function calculateBtu(answers: BtuAnswers): BtuResult {
  const base = BTU_ROOM_AREA[answers.roomSize] * BASE_BTU_PER_SQUARE_METER
  // Yüzdeler tam sayı olarak çarpılıp en sonda bölünür: kayan nokta hatası yuvarlamayı etkilemez
  const adjusted = (base * SUN_PERCENT[answers.sunExposure] * INSULATION_PERCENT[answers.insulation]) / 10_000
  return toBtuResult(adjusted + PEOPLE_BTU[answers.people])
}

/** Sihirbazın bütün soruları yanıtlandı mı */
export function isCompleteBtuAnswers(answers: Partial<BtuAnswers>): answers is BtuAnswers {
  return BTU_STEPS.every((step) => answers[step.key] !== undefined)
}

const btuNumberFormatter = new Intl.NumberFormat('tr-TR')

/** 13500 → "13.500 BTU/h" (sayı ile birim arasında bölünmez boşluk) */
export function formatBtu(value: number): string {
  return `${btuNumberFormatter.format(value)}\u00A0BTU/h`
}

/** Klima kategorisinin kapasite süzgeci uygulanmış adresi: /category/klima?capacity=9000-btu */
export function btuCategoryPath(capacity: BtuCapacity): string {
  return `/category/klima?capacity=${capacity}-btu`
}
