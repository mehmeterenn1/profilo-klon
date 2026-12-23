/**
 * SSS (Sıkça Sorulan Sorular) yardımcıları — saf fonksiyonlar (Nuxt auto-import'una güvenmez, göreli import).
 * FaqAccordion organizması (istemci tarafı arama, derin bağlantı kimlikleri, eşleşme vurgusu) ve
 * pages/faq.vue (FAQPage JSON-LD) tarafından kullanılır. Vitest: tests/unit/faq.test.ts
 */
import type { FaqEntry, FaqGroup, FaqSection, FaqTextSegment } from '../types'
import { normalizeSearch, slugify } from './format'

// SSS tipleri (FaqEntry, FaqSection, FaqTextSegment) merkezi types/catalog.ts'tedir; eski içe aktarmalar için yeniden dışa aktarılır.
export type { FaqEntry, FaqSection, FaqTextSegment }

/** Türkçe ve aksanlı harflerin ASCII karşılıkları (karşılaştırma için; harf sayısı korunur) */
const FOLD_MAP: Readonly<Record<string, string>> = {
  ç: 'c',
  ğ: 'g',
  ı: 'i',
  ö: 'o',
  ş: 's',
  ü: 'u',
  â: 'a',
  î: 'i',
  û: 'u',
}

const MAX_ID_LENGTH = 64

/**
 * Arama karşılaştırması için metni katlar: Türkçe kurallarıyla küçük harf ("İ" → "i", "I" → "ı"),
 * ardından Türkçe/aksanlı harfler ASCII'ye ("ş" → "s", "ı" → "i", "â" → "a").
 * Çıktının uzunluğu girdiyle **aynıdır** (karakter karakter eşlenir) → eşleşme konumları özgün metinde vurgulanabilir.
 */
function foldText(text: string): string {
  let result = ''
  for (let index = 0; index < text.length; index++) {
    const char = text.charAt(index)
    const lower = char.toLocaleLowerCase('tr-TR')
    const folded = FOLD_MAP[lower] ?? lower
    result += folded.length === 1 ? folded : char
  }
  return result
}

/**
 * Arama ifadesini kelimelere ayırır: normalizeSearch (Türkçe küçük harf + NFC + kırpma) → katlama →
 * harf/rakam dışı karakterlerden bölme → tekrarlar atılır. "  Kargo ÜCRETİ? " → ["kargo", "ucreti"]
 */
export function tokenizeFaqQuery(query: string): string[] {
  const folded = foldText(normalizeSearch(query))
  const tokens = folded.split(/[^\p{L}\p{N}]+/u).filter((token) => token !== '')
  return [...new Set(tokens)]
}

/** Metin tüm kelimeleri (alt dize olarak, Türkçe karakter ve büyük/küçük harf duyarsız) içeriyor mu? Boş sorgu → true */
export function faqTextMatches(text: string, tokens: readonly string[]): boolean {
  if (tokens.length === 0) return true
  const haystack = foldText(text.normalize('NFC'))
  return tokens.every((token) => haystack.includes(token))
}

/** Sorudan okunur, URL'ye uygun kimlik: "Kargo ücreti ne kadar?" → "kargo-ucreti-ne-kadar" (en fazla 64 karakter) */
export function createFaqItemId(question: string): string {
  let id = slugify(question)
  if (id.length > MAX_ID_LENGTH) {
    const cut = id.slice(0, MAX_ID_LENGTH)
    const lastDash = cut.lastIndexOf('-')
    id = lastDash > 20 ? cut.slice(0, lastDash) : cut
  }
  id = id.replace(/-+$/, '')
  if (id === '') return 'soru'
  // Rakamla başlayan kimlik CSS seçicilerinde kaçış gerektirir → önek
  return /^\d/.test(id) ? `soru-${id}` : id
}

/**
 * API gruplarını sayfa bölümlerine çevirir: boş başlıklı / boş grup ve soru atlanır, her soruya
 * sayfa genelinde benzersiz kimlik verilir (aynı kimlik ikinci kez üretilirse "-2", "-3" eklenir).
 */
export function buildFaqSections(groups: readonly FaqGroup[]): FaqSection[] {
  const used = new Set<string>()

  function unique(base: string): string {
    let candidate = base
    let counter = 2
    while (used.has(candidate)) {
      candidate = `${base}-${counter}`
      counter += 1
    }
    used.add(candidate)
    return candidate
  }

  const sections: FaqSection[] = []
  for (const group of groups) {
    const items: FaqEntry[] = group.items
      .filter((item) => item.question.trim() !== '' && item.answer.trim() !== '')
      .map((item) => ({
        id: '',
        question: item.question.trim(),
        answer: item.answer.trim(),
      }))
    if (items.length === 0) continue
    const slug = group.slug.trim() || slugify(group.title) || `grup-${sections.length + 1}`
    const sectionId = unique(`sss-${slug}`)
    for (const item of items) item.id = unique(createFaqItemId(item.question))
    sections.push({ id: sectionId, slug, title: group.title.trim(), items })
  }
  return sections
}

/** Soru veya cevapta tüm kelimeleri içeren sorular kalır; eşleşmesi olmayan bölüm çıkarılır. Boş sorgu → aynı liste */
export function filterFaqSections(sections: readonly FaqSection[], query: string): FaqSection[] {
  const tokens = tokenizeFaqQuery(query)
  if (tokens.length === 0) return [...sections]
  return sections
    .map((section) => ({
      ...section,
      items: section.items.filter((item) => faqTextMatches(`${item.question} ${item.answer}`, tokens)),
    }))
    .filter((section) => section.items.length > 0)
}

/** Bölümlerdeki toplam soru sayısı */
export function countFaqItems(sections: readonly FaqSection[]): number {
  return sections.reduce((total, section) => total + section.items.length, 0)
}

/**
 * Metni arama kelimelerinin geçtiği yerlerde böler (vurgulamak için). Eşleşmeler Türkçe karakter duyarsız bulunur,
 * çakışan/bitişik eşleşmeler birleştirilir; özgün yazım korunur.
 * highlightFaqText("Kargo ücreti", ["ucret"]) → [{ "Kargo ", false }, { "ücret", true }, { "i", false }]
 */
export function highlightFaqText(text: string, tokens: readonly string[]): FaqTextSegment[] {
  if (text === '') return []
  const usable = tokens.filter((token) => token !== '')
  if (usable.length === 0) return [{ text, match: false }]

  const folded = foldText(text)
  const marks = new Array<boolean>(text.length).fill(false)
  for (const token of usable) {
    let from = folded.indexOf(token)
    while (from !== -1) {
      marks.fill(true, from, from + token.length)
      from = folded.indexOf(token, from + 1)
    }
  }

  const segments: FaqTextSegment[] = []
  let start = 0
  for (let index = 1; index <= text.length; index++) {
    if (index === text.length || marks[index] !== marks[start]) {
      segments.push({ text: text.slice(start, index), match: marks[start] === true })
      start = index
    }
  }
  return segments
}

/** schema.org FAQPage yapısal verisi (Google "FAQ" zengin sonucu): Question + acceptedAnswer */
export function buildFaqJsonLd(groups: readonly FaqGroup[]): Record<string, unknown> {
  const mainEntity = groups.flatMap((group) =>
    group.items
      .filter((item) => item.question.trim() !== '' && item.answer.trim() !== '')
      .map((item) => ({
        '@type': 'Question',
        name: item.question.trim(),
        acceptedAnswer: { '@type': 'Answer', text: item.answer.trim() },
      })),
  )
  return { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity }
}

/**
 * `<script type="application/ld+json">` içine güvenle yazılacak JSON: `<`, `>`, `&` ve U+2028/U+2029
 * kaçışlanır → veri içindeki "</script>" etiketi kapatamaz, HTML ayrıştırıcısı yorum/varlık görmez.
 */
function toSafeJson(data: unknown): string {
  return (JSON.stringify(data) ?? 'null')
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029')
}

/** FAQPage JSON-LD'nin script içine yazılabilir (kaçışlı) metni — pages/faq.vue → useHead script innerHTML */
export function serializeFaqJsonLd(groups: readonly FaqGroup[]): string {
  return toSafeJson(buildFaqJsonLd(groups))
}
