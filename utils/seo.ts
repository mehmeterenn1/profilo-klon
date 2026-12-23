/**
 * SEO metin yardımcıları (saf TypeScript; Nuxt auto-import'una güvenmez, Vitest ile test edilir).
 * useSeo meta description'ı, ürün sayfası ise başlığını bu kurallarla kısaltır.
 */

/** Meta description üst sınırı (arama sonucu snippet'i ~150-160 karakterde kesilir) */
export const SEO_DESCRIPTION_MAX = 160

/** Başlık üst sınırı, " | Profilo" eki dahil (arama sonucunda ~60-65 karakter görünür) */
export const SEO_TITLE_MAX = 65

/** useSeo'nun başlığa eklediği site adı eki */
export const SEO_TITLE_SUFFIX = ' | Profilo'

/**
 * canonical etiketinin durum işareti (useSeo): 'off' olan canonical çizilmez, işaret çıktıdan her durumda silinir.
 * Aynı anahtarlı yeni kayıt eskisini ezdiği için önceki sayfadan kalan head kaydı canonical'ı geri getiremez.
 */
export const SEO_CANONICAL_STATE_ATTR = 'data-seo-canonical'

/**
 * Boşlukları sadeleştirip metni `max` karaktere (… dahil) kelime sınırında kısaltır.
 * Kesim noktasından önce makul bir boşluk yoksa (tek uzun kelime) karakterden keser; sondaki noktalama atılır.
 */
export function truncateAtWord(text: string, max = SEO_DESCRIPTION_MAX): string {
  const clean = text.replace(/\s+/g, ' ').trim()
  if (clean.length <= max) return clean
  if (max < 2) return clean.slice(0, Math.max(0, max))
  const cut = clean.slice(0, max - 1)
  const lastSpace = cut.lastIndexOf(' ')
  const head = lastSpace >= Math.floor(max / 2) ? cut.slice(0, lastSpace) : cut
  return `${head.replace(/[\s,.;:–—-]+$/, '')}…`
}

/**
 * Başlık adaylarından `suffix` ekiyle birlikte `max` karaktere sığan ilkini seçer (adaylar uzundan kısaya, bilgiliden
 * sadeye sıralanır). Hiçbiri sığmazsa en kısa aday döner; başlık ortadan kesilmez. Boş adaylar yok sayılır.
 */
export function pickSeoTitle(candidates: readonly string[], max = SEO_TITLE_MAX, suffix = SEO_TITLE_SUFFIX): string {
  const clean = candidates.map((candidate) => candidate.replace(/\s+/g, ' ').trim()).filter((candidate) => candidate.length > 0)
  if (clean.length === 0) return ''
  const fitting = clean.find((candidate) => candidate.length + suffix.length <= max)
  if (fitting !== undefined) return fitting
  return clean.reduce((shortest, candidate) => (candidate.length < shortest.length ? candidate : shortest))
}
