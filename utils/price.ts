/**
 * Fiyat gösterimi yardımcısı — saf fonksiyon (Nuxt auto-import'una güvenmez; Vitest ile test edilir: tests/unit/price.test.ts).
 *
 * İndirim mantığı tek yerde: ProductPrice molekülü ve ProductCard (moleküller birbirini kullanmaz, ikisi de fiyatı
 * BasePrice / BaseBadge atomlarıyla çizer) bu fonksiyonla aynı eski fiyat / indirim oranı kararını verir.
 */

/**
 * Fiyat bloğunda gösterilecek değerler.
 * - `current`: güncel fiyat (sayı değilse veya negatifse 0)
 * - `previous`: üstü çizili eski fiyat — yalnızca güncel fiyattan büyükse, aksi halde null (indirim yok sayılır)
 * - `rate`: tam sayı indirim yüzdesi (1-99) — `discountRate` verilmişse o, yoksa eski/yeni fiyattan hesaplanır; indirim yoksa null
 */
export function resolvePriceDisplay(
  price: number,
  oldPrice?: number | null,
  discountRate?: number | null,
): { current: number; previous: number | null; rate: number | null } {
  const current = Number.isFinite(price) ? Math.max(0, price) : 0
  const previous = typeof oldPrice === 'number' && Number.isFinite(oldPrice) && oldPrice > current ? oldPrice : null
  if (previous === null) return { current, previous: null, rate: null }

  if (typeof discountRate === 'number' && Number.isFinite(discountRate) && discountRate > 0) {
    return { current, previous, rate: Math.min(99, Math.max(1, Math.round(discountRate))) }
  }
  const derived = Math.round((1 - current / previous) * 100)
  return { current, previous, rate: derived > 0 ? Math.min(99, derived) : null }
}
