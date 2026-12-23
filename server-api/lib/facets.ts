/**
 * Facet (filtre) etiketleri ve seçenek sıralaması.
 * Ürünlerdeki facet değerleri URL-dostu slug'lardır (`11-kg`, `onden-yuklemeli`, `beyaz`); burada görüntü metnine çevrilir.
 * Saf fonksiyonlardır (veri dosyasına bağlı değildir) → birim testlenebilir.
 */
import type { FacetKey, FacetOption } from '../../types'

/** Kategori bilgisi olmayan listelerde (tüm ürünler, seri, kampanya, arama) gösterilen facet'ler */
export const DEFAULT_FACET_KEYS: readonly FacetKey[] = ['type', 'energyClass', 'color']

const FACET_LABELS: Record<FacetKey, string> = {
  energyClass: 'Enerji sınıfı',
  capacity: 'Kapasite',
  spinSpeed: 'En yüksek sıkma sayısı',
  color: 'Renk',
  size: 'Ürünün boyutları',
  type: 'Ürün tipi',
  feature: 'Özellikler',
}

/** Kategoriye göre değişen facet başlıkları */
const CATEGORY_FACET_LABELS: Record<string, Partial<Record<FacetKey, string>>> = {
  'camasir-makinesi': { capacity: 'Maksimum kapasite (kg)' },
  'kurutma-makinesi': { capacity: 'Maksimum kapasite (kg)' },
  klima: { capacity: 'Soğutma kapasitesi (BTU/h)' },
  'derin-dondurucu': { capacity: 'Hacim' },
  'bulasik-makinesi': { capacity: 'Kapasite (kişilik)' },
  'ankastre-bulasik': { capacity: 'Kapasite (kişilik)' },
  'turk-kahve-makinesi': { capacity: 'Fincan kapasitesi' },
  'cay-makinesi': { capacity: 'Fincan kapasitesi' },
  'kucuk-ev-aletleri': { capacity: 'Fincan kapasitesi' },
  'temizlik-bakim': { capacity: 'Paket içeriği', feature: 'Uygun cihaz' },
}

/** Kategori bilinmiyorsa kapasite başlığı değerlerin birimine göre seçilir */
const CAPACITY_UNIT_LABELS: Record<string, string> = {
  kg: 'Maksimum kapasite (kg)',
  btu: 'Soğutma kapasitesi (BTU/h)',
  l: 'Hacim',
  kisilik: 'Kapasite (kişilik)',
  fincan: 'Fincan kapasitesi',
}

const TYPE_LABELS: Record<string, string> = {
  'onden-yuklemeli': 'Önden yüklemeli',
  'isi-pompali': 'Isı pompalı',
  'alttan-donduruculu': 'Alttan donduruculu',
  'ustten-donduruculu': 'Üstten donduruculu',
  dikey: 'Dikey tip',
  solo: 'Solo',
  'tam-ankastre': 'Tam ankastre',
  'yari-ankastre': 'Yarı ankastre',
  'gazli-elektrikli': 'Gazlı/elektrikli',
  'midi-firin': 'Midi fırın',
  gazli: 'Gazlı',
  'buhar-destekli': 'Buhar destekli',
  multifonksiyonel: 'Multifonksiyonel',
  elektrikli: 'Elektrikli',
  induksiyonlu: 'İndüksiyonlu',
  'tek-cezveli': 'Tek cezveli',
  'genis-kapasiteli': 'Geniş kapasiteli',
  'celik-govdeli': 'Çelik gövdeli',
  'cam-govdeli': 'Cam gövdeli',
  'dokum-plakali': 'Döküm plakalı',
  'cikarilabilir-plakali': 'Çıkarılabilir plakalı',
  'sarjli-dikey': 'Şarjlı dikey',
  'toz-torbasiz': 'Toz torbasız',
  'toz-torbali': 'Toz torbalı',
  'duvar-tipi': 'Duvar tipi',
  'kirec-cozucu': 'Kireç çözücü',
  temizleyici: 'Temizleyici',
  'bakim-urunu': 'Bakım ürünü',
  'taze-saklama-kiti': 'Taze saklama kiti',
  'bakim-seti': 'Bakım seti',
  'temizlik-bezi': 'Temizlik bezi',
}

const FEATURE_LABELS: Record<string, string> = {
  'home-connect': 'Home Connect',
  'leke-uzmani': 'Leke Uzmanı',
  'kirisik-azaltma': 'Kırışık azaltma',
  'dolap-kurulugu': 'Dolap kuruluğu',
  'hijyen-ekstra': 'HijyenEkstra',
  '3d-fry': '3D Fry',
  'su-destekli-temizlik': 'Su destekli temizlik',
  'sicak-hava-izgara': 'Sıcak hava ızgara',
  'no-frost': 'No Frost',
  'bigbox-cekmece': 'BigBox çekmece',
  'wok-gozu': 'Wok gözü',
  'dokunmatik-kontrol': 'Dokunmatik kontrol',
  'led-baslik': 'LED başlık',
  'toz-ayirma-sistemi': 'Toz ayırma sistemi',
  'turbo-baslik': 'Turbo başlık',
  'hijyenik-filtre': 'Hijyenik filtre',
  'yuksek-verimli-motor': 'Yüksek verimli motor',
  'otomatik-kablo-sarma': 'Otomatik kablo sarma',
  // Temizlik ve bakım ürünlerinde "Uygun cihaz"
  'camasir-ve-bulasik': 'Çamaşır ve bulaşık makinesi',
  'camasir-makinesi': 'Çamaşır makinesi',
  'bulasik-makinesi': 'Bulaşık makinesi',
  'kurutma-makinesi': 'Kurutma makinesi',
  buzdolabi: 'Buzdolabı',
  'paslanmaz-yuzeyler': 'Paslanmaz yüzeyler',
  ocak: 'Ocak',
  'tum-yuzeyler': 'Tüm yüzeyler',
}

const COLOR_LABELS: Record<string, string> = {
  beyaz: 'Beyaz',
  siyah: 'Siyah',
  gumus: 'Gümüş',
  inox: 'Inox',
  'inox-gorunumlu': 'Inox görünümlü',
  'paslanmaz-celik': 'Paslanmaz çelik',
  gri: 'Gri',
  'platin-gri': 'Platin gri',
  kirmizi: 'Kırmızı',
  antrasit: 'Antrasit',
  pembe: 'Pembe',
  bakir: 'Bakır',
  mavi: 'Mavi',
  'mavi-mor': 'Mavi, Mor',
  celik: 'Çelik',
}

const CAPACITY_WORD_LABELS: Record<string, string> = {
  tekli: 'Tekli',
  '4lu-paket': "4'lü paket",
  set: 'Set',
}

const ENERGY_ORDER = ['A', 'B', 'C', 'D', 'E', 'F', 'G']

const thousands = new Intl.NumberFormat('tr-TR', { maximumFractionDigits: 0 })

/** Facet başlığı — kategoriye (yoksa kapasite değerlerinin birimine) göre */
export function getFacetLabel(key: FacetKey, categorySlug: string | null = null, values: readonly string[] = []): string {
  const byCategory = categorySlug ? CATEGORY_FACET_LABELS[categorySlug]?.[key] : undefined
  if (byCategory) return byCategory
  if (key === 'capacity' && values.length > 0) {
    const units = new Set(values.map((value) => /^\d+-([a-z]+)$/.exec(value)?.[1] ?? '?'))
    const [unit] = [...units]
    if (units.size === 1 && unit !== undefined && CAPACITY_UNIT_LABELS[unit]) return CAPACITY_UNIT_LABELS[unit]
  }
  return FACET_LABELS[key]
}

/** Sözlükte olmayan slug için okunabilir yedek: "ornek-deger" → "Ornek deger" */
function humanize(value: string): string {
  const text = value.replace(/-/g, ' ').trim()
  return text.charAt(0).toLocaleUpperCase('tr-TR') + text.slice(1)
}

/**
 * Facet değerinin görüntü metni. Bilinen bir kalıp/sözlük girdisi yoksa `null`.
 * Örnekler: capacity `11-kg` → "11 kg", `12000-btu` → "12.000 BTU/h", size `186-x-60-cm` → "186 x 60 cm", spinSpeed `1400-rpm` → "1400 rpm".
 */
export function lookupFacetValueLabel(key: FacetKey, value: string): string | null {
  switch (key) {
    case 'energyClass':
      return ENERGY_ORDER.includes(value) ? value : null
    case 'type':
      return TYPE_LABELS[value] ?? null
    case 'feature':
      return FEATURE_LABELS[value] ?? null
    case 'color':
      return COLOR_LABELS[value] ?? null
    case 'spinSpeed': {
      const match = /^(\d+)-rpm$/.exec(value)
      return match ? `${match[1]} rpm` : null
    }
    case 'size': {
      const pair = /^(\d+)-x-(\d+)-cm$/.exec(value)
      if (pair) return `${pair[1]} x ${pair[2]} cm`
      const single = /^(\d+)-cm$/.exec(value)
      return single ? `${single[1]} cm` : null
    }
    case 'capacity': {
      const word = CAPACITY_WORD_LABELS[value]
      if (word) return word
      const match = /^(\d+)-(kg|btu|l|kisilik|fincan)$/.exec(value)
      if (!match) return null
      const amount = Number(match[1])
      switch (match[2]) {
        case 'kg':
          return `${amount} kg`
        case 'btu':
          return `${thousands.format(amount)} BTU/h`
        case 'l':
          return `${amount} l`
        case 'kisilik':
          return `${amount} kişilik`
        default:
          return `${amount} fincan`
      }
    }
    default:
      return null
  }
}

export function getFacetValueLabel(key: FacetKey, value: string): string {
  return lookupFacetValueLabel(key, value) ?? humanize(value)
}

/** Değerdeki ilk sayı (sayısal sıralama için); yoksa null */
function leadingNumber(value: string): number | null {
  const match = /^(\d+)/.exec(value)
  return match ? Number(match[1]) : null
}

const collator = new Intl.Collator('tr', { sensitivity: 'base', numeric: true })

/**
 * Seçenek sıralaması: enerji sınıfı A→G; kapasite/sıkma/boyut sayısal artan;
 * diğerleri ürün sayısı azalan, eşitlikte etikete göre (Türkçe alfabetik).
 */
export function sortFacetOptions(key: FacetKey, options: readonly FacetOption[]): FacetOption[] {
  const copy = [...options]
  if (key === 'energyClass') {
    const rank = (value: string): number => {
      const index = ENERGY_ORDER.indexOf(value)
      return index === -1 ? ENERGY_ORDER.length : index
    }
    return copy.sort((a, b) => rank(a.value) - rank(b.value) || collator.compare(a.label, b.label))
  }
  if (key === 'capacity' || key === 'spinSpeed' || key === 'size') {
    return copy.sort((a, b) => {
      const na = leadingNumber(a.value)
      const nb = leadingNumber(b.value)
      if (na !== null && nb !== null && na !== nb) return na - nb
      if (na !== null && nb === null) return -1
      if (na === null && nb !== null) return 1
      return collator.compare(a.label, b.label)
    })
  }
  return copy.sort((a, b) => b.count - a.count || collator.compare(a.label, b.label))
}
