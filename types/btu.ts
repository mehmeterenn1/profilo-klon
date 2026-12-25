/** Otomatik BTU hesaplama asistanı (/btu-calculator) — hesap: utils/btu.ts */

export type BtuRoomSize = 'up-to-10' | '10-20' | '20-30' | 'over-30'
export type BtuSunExposure = 'low' | 'medium' | 'high'
export type BtuInsulation = 'good' | 'average' | 'poor'
export type BtuPeople = '1-2' | '3-4' | '5-plus'

export interface BtuAnswers {
  roomSize: BtuRoomSize
  sunExposure: BtuSunExposure
  insulation: BtuInsulation
  people: BtuPeople
}

/** Katalogdaki klima kapasiteleri (BTU/h) */
export type BtuCapacity = 9000 | 12000 | 18000 | 24000

export interface BtuResult {
  /** Hesaplanan soğutma ihtiyacı (BTU/h, yüzlüğe yuvarlanır) */
  need: number
  /** İhtiyacı karşılayan en küçük katalog kapasitesi; ihtiyaç daha büyükse en büyük kapasite */
  capacity: BtuCapacity
  /** İhtiyaç tek klimanın kapasitesini aşıyor (birden çok iç ünite / uzman keşfi önerilir) */
  exceeds: boolean
}

/** Sihirbazın bir adımı: soru + seçenekler */
export interface BtuStep<K extends keyof BtuAnswers = keyof BtuAnswers> {
  key: K
  question: string
  hint: string
  options: readonly { value: BtuAnswers[K]; label: string }[]
}
