/**
 * Model numarası sorgusu (/manuals, /product-label): saf yardımcılar (Nuxt auto-import'una güvenmez;
 * Vitest: tests/unit/model-code.test.ts). ModelLookup ve useModelLookup kullanır.
 *
 * - normalizeModelCode: elle yazılan / etiketten okunan numarayı katalogdaki ürün koduna çevirir. Kodlar yalnız A-Z ve
 *   0-9 içerir (7-10 karakter); API büyük / küçük harfi kendisi eşler ama boşluk ve tireyi ayıklamaz.
 * - modelCodeRule: arama alanının form kuralı (boş / çok kısa giriş).
 * - modelFamily / rankSimilarModels: bulunamayan numara için aynı aileden (ilk 4 karakter) en yakın modeller.
 * - pickLabelSpecs: ürünün teknik bilgilerinden ürün etiketinde yer alan satırlar.
 */
import type { ProductSpec, SpecGroup, ValidationRule } from '../types'
import { foldSearchText } from './product-detail'

/** Bundan kısa giriş sorgulanmaz (katalogdaki en kısa kod 7 karakterdir) */
export const MODEL_CODE_MIN_LENGTH = 5
/** Arama alanının üst sınırı: en uzun kod (10) + aradaki boşluk / tireler + "/01" */
export const MODEL_CODE_INPUT_MAX_LENGTH = 24

/** Sayfalardaki örnek modeller; katalogda oldukları birim testiyle doğrulanır */
export const MANUAL_MODEL_EXAMPLES: readonly string[] = ['CGK264Z0TR', 'BD3186ICFP', 'TKP2002']
export const LABEL_MODEL_EXAMPLES: readonly string[] = ['CGK264Z0TR', 'BMS613V5', 'BD3186ICFP']

const FAMILY_LENGTH = 4
/** Etikette kodun sonuna eklenen sıra numarası: "CGK264Z0TR/01" */
const INDEX_SUFFIX = /\/\s*\d{1,2}\s*$/

/** " cgk264-z0 tr/01 " → "CGK264Z0TR"; Türkçe klavyeyle yazılan ı / İ de I sayılır */
export function normalizeModelCode(input: string): string {
  return input
    .replace(INDEX_SUFFIX, '')
    .normalize('NFKD')
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
}

export const modelCodeRule: ValidationRule<string> = (value) => {
  const code = normalizeModelCode(value)
  if (code === '') return 'Lütfen ürününüzün model numarasını yazın.'
  if (code.length < MODEL_CODE_MIN_LENGTH) {
    return `Model numarası en az ${MODEL_CODE_MIN_LENGTH} karakter olmalıdır. Etikettekini eksiksiz yazın.`
  }
  return true
}

/** Aynı ailedeki modellerin ortak başlangıcı ("CGK264Z0TR" → "CGK2"): benzer modeller bununla aranır */
export function modelFamily(code: string): string {
  return code.slice(0, FAMILY_LENGTH)
}

function sharedPrefixLength(a: string, b: string): number {
  let length = 0
  while (length < a.length && length < b.length && a[length] === b[length]) length++
  return length
}

/** Aranan kodla aynı aileden modeller, ortak başlangıcı en uzun olan önce (eşitlikte gelen sıra korunur) */
export function rankSimilarModels<T extends { id: string }>(code: string, models: readonly T[], limit = 3): T[] {
  return models
    .map((model) => ({ model, shared: sharedPrefixLength(code, model.id) }))
    .filter(({ shared }) => shared >= FAMILY_LENGTH)
    .sort((a, b) => b.shared - a.shared)
    .slice(0, limit)
    .map(({ model }) => model)
}

/**
 * Etiket satırları, gösterim sırasıyla. Desenler katlanmış özellik adında aranır (küçük harf, Türkçe harfsiz:
 * "Sıkma gürültü seviyesi" → "sikma gurultu seviyesi"). "Enerji sınıfı" bilerek yoktur: BaseEnergyLabel gösterir.
 */
const LABEL_SPEC_PATTERNS: readonly RegExp[] = [
  /\b(enerji|bekleme) tuketimi\b|^mevsimsel verimlilik\b/,
  /\bsu tuketimi\b/,
  /\bkapasite(si)?\b|\bhac(im|mi)\b/,
  /\b(gurultu|ses) seviyesi\b/,
  /^(iklim|yogusma verimliligi) sinifi$/,
  /\bgucu?$|^gerilim$/,
]

/** Ürün etiketiyle ilgili teknik değerler: enerji, su, kapasite / hacim, ses, sınıflar, güç; yinelenen ad bir kez alınır */
export function pickLabelSpecs(groups: readonly SpecGroup[]): ProductSpec[] {
  const byLabel = new Map<string, ProductSpec>()
  for (const spec of groups.flatMap((group) => group.specs)) {
    const key = foldSearchText(spec.label)
    if (!byLabel.has(key)) byLabel.set(key, spec)
  }
  const rows = [...byLabel]
  return LABEL_SPEC_PATTERNS.flatMap((pattern) => rows.filter(([key]) => pattern.test(key)).map(([, spec]) => spec))
}
