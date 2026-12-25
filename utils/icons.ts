/**
 * İkon seti — tüm arayüz ikonlarının tek kaynağı.
 *
 * - 24×24 viewBox. Varsayılan çizim: `stroke="currentColor"`, `stroke-width` 1.75, `fill="none"`,
 *   `stroke-linecap/linejoin="round"`. `FILLED_ICONS` kümesindekiler dolgu ile çizilir
 *   (`fill="currentColor"`, `stroke="none"`).
 * - Her ikon bir veya birden çok SVG `path d` dizesidir. Daire / yuvarlatılmış dikdörtgen / yıldız gibi şekiller
 *   aşağıdaki küçük geometri yardımcılarıyla path'e çevrilir (ayrı `<circle>`/`<rect>` etiketi gerekmez).
 * - Path'ler bu proje için çizilmiştir (Lucide/Feather çizgi stiline benzer; bir setten kopyalanmamıştır).
 *   Sosyal medya ikonları markaların sadeleştirilmiş tek renkli yorumlarıdır.
 * - Dolgu ikonlarındaki delikler (instagram, youtube, linkedin, x-social, star-half) ters yönde çizilmiştir;
 *   hem `nonzero` hem `evenodd` dolgu kuralında doğru görünür.
 * - Saf TypeScript modülüdür; Nuxt auto-import'una güvenmez (Vitest ile test edilebilir).
 *
 * Kullanım:
 *   Molekül/organizma → <BaseIcon name="cart" />
 *   Atom (BaseIcon'u kullanamaz) →
 *     <svg v-bind="iconSvgAttrs('cart')" aria-hidden="true" focusable="false">
 *       <path v-for="(d, i) in iconPaths('cart')" :key="i" :d="d" />
 *     </svg>
 *   Tip (auto-import edilmez): import type { IconName } from '~/utils/icons'
 *
 * Yeni ikon gerekirse bu dosyaya EKLENİR; mevcut ikonlar değiştirilmez. Hiçbir yerde kullanılmayan bir ikon ancak
 * tüm kullanımlar (dinamik `:name` / `:icon` bağları, `icon:` alanlı veri dosyaları, testler) tarandıktan sonra
 * kaldırılır; docs/ARCHITECTURE.md §7'deki zorunlu adlar listesinden çıkarılacaksa önce o liste güncellenir.
 */

type Point = readonly [number, number]

// ---------------------------------------------------------------------------
// Geometri yardımcıları (yalnızca bu modülde; dışa aktarılmaz)
// ---------------------------------------------------------------------------

/** Sayıyı en fazla 2 ondalıkla yazar (kısa ve kararlı path dizeleri için). */
function n(value: number): string {
  const rounded = Math.round(value * 100) / 100
  return Object.is(rounded, -0) ? '0' : String(rounded)
}

function polar(radius: number, degrees: number, cx = 12, cy = 12): Point {
  const rad = (degrees * Math.PI) / 180
  return [cx + radius * Math.cos(rad), cy + radius * Math.sin(rad)]
}

/** Tam daire. `ccw` → saat yönünün tersine çizilir (dolgu ikonlarında delik açmak için). */
function circle(cx: number, cy: number, r: number, ccw = false): string {
  const sweep = ccw ? 0 : 1
  return `M${n(cx - r)} ${n(cy)}a${n(r)} ${n(r)} 0 1 ${sweep} ${n(2 * r)} 0a${n(r)} ${n(r)} 0 1 ${sweep} ${n(-2 * r)} 0z`
}

/** Köşeleri yuvarlatılmış dikdörtgen (saat yönünde; `ccw` → ters yön). */
function rect(x: number, y: number, w: number, h: number, r = 0, ccw = false): string {
  const rr = Math.max(0, Math.min(r, w / 2, h / 2))
  if (rr === 0) {
    return ccw ? `M${n(x)} ${n(y)}v${n(h)}h${n(w)}v${n(-h)}z` : `M${n(x)} ${n(y)}h${n(w)}v${n(h)}h${n(-w)}z`
  }
  const arc = `a${n(rr)} ${n(rr)} 0 0 ${ccw ? 0 : 1} `
  const iw = n(w - 2 * rr)
  const ih = n(h - 2 * rr)
  const niw = n(-(w - 2 * rr))
  const nih = n(-(h - 2 * rr))
  if (!ccw) {
    return (
      `M${n(x + rr)} ${n(y)}h${iw}${arc}${n(rr)} ${n(rr)}v${ih}${arc}${n(-rr)} ${n(rr)}` +
      `h${niw}${arc}${n(-rr)} ${n(-rr)}v${nih}${arc}${n(rr)} ${n(-rr)}z`
    )
  }
  return (
    `M${n(x + rr)} ${n(y)}${arc}${n(-rr)} ${n(rr)}v${ih}${arc}${n(rr)} ${n(rr)}` +
    `h${iw}${arc}${n(rr)} ${n(-rr)}v${nih}${arc}${n(-rr)} ${n(-rr)}z`
  )
}

/** Düz kenarlı kapalı çokgen. */
function polygon(points: readonly Point[]): string {
  return `${points.map(([x, y], i) => `${i === 0 ? 'M' : 'L'}${n(x)} ${n(y)}`).join('')}z`
}

/**
 * Köşeleri yuvarlatılmış kapalı çokgen. Dışbükey ve içbükey köşeleri destekler
 * (yay yönü köşedeki dönüş yönünden hesaplanır). `radius` tek değer ya da köşe başına dizi olabilir.
 */
function roundedPolygon(points: readonly Point[], radius: number | readonly number[]): string {
  const count = points.length
  let d = ''
  for (let i = 0; i < count; i++) {
    const [px, py] = points[(i - 1 + count) % count]
    const [vx, vy] = points[i]
    const [nx, ny] = points[(i + 1) % count]
    const r = typeof radius === 'number' ? radius : (radius[i] ?? 0)
    const ax = px - vx
    const ay = py - vy
    const bx = nx - vx
    const by = ny - vy
    const la = Math.hypot(ax, ay)
    const lb = Math.hypot(bx, by)
    const angle = Math.acos(Math.min(1, Math.max(-1, (ax * bx + ay * by) / (la * lb))))
    const t = r > 0 ? Math.min(r / Math.tan(angle / 2), la / 2, lb / 2) : 0
    d += `${i === 0 ? 'M' : 'L'}${n(vx + (ax / la) * t)} ${n(vy + (ay / la) * t)}`
    if (t > 0) {
      const effective = t * Math.tan(angle / 2)
      const turn = (vx - px) * (ny - vy) - (vy - py) * (nx - vx)
      d += `A${n(effective)} ${n(effective)} 0 0 ${turn > 0 ? 1 : 0} ${n(vx + (bx / lb) * t)} ${n(vy + (by / lb) * t)}`
    }
  }
  return `${d}z`
}

/** Merkezden dışa doğru eşit aralıklı kısa çizgiler (güneş ışınları vb.). */
function rays(count: number, from: number, to: number, startDegrees = -90): string[] {
  return Array.from({ length: count }, (_, i) => {
    const deg = startDegrees + (360 / count) * i
    const [x1, y1] = polar(from, deg)
    const [x2, y2] = polar(to, deg)
    return `M${n(x1)} ${n(y1)}L${n(x2)} ${n(y2)}`
  })
}

/** [a, b, a, b, ...] — köşe başına yarıçap dizileri için. */
function alternate(a: number, b: number, count: number): number[] {
  return Array.from({ length: count }, (_, i) => (i % 2 === 0 ? a : b))
}

/** Beş köşeli yıldız (saat yönünde, tepe noktası üstte). Görsel olarak dikeyde ortalanmıştır. */
const STAR_CENTER_Y = 12.95
function starPoints(outer: number, inner: number): Point[] {
  return Array.from({ length: 10 }, (_, i) => polar(i % 2 === 0 ? outer : inner, -90 + i * 36, 12, STAR_CENTER_Y))
}

/** Kalp; `scale` > 1 dolgu sürümünü çizgili sürümle aynı görsel boyuta getirir. */
function heartPath(scale = 1): string {
  const p = (x: number, y: number): string => `${n(12 + (x - 12) * scale)} ${n(12.5 + (y - 12.5) * scale)}`
  return (
    `M${p(12, 20.25)}C${p(9.6, 18.6)} ${p(3.5, 14.6)} ${p(3.5, 9.4)}` +
    `C${p(3.5, 6.7)} ${p(5.5, 4.75)} ${p(8, 4.75)}` +
    `C${p(9.7, 4.75)} ${p(11.2, 5.7)} ${p(12, 7.1)}` +
    `C${p(12.8, 5.7)} ${p(14.3, 4.75)} ${p(16, 4.75)}` +
    `C${p(18.5, 4.75)} ${p(20.5, 6.7)} ${p(20.5, 9.4)}` +
    `C${p(20.5, 14.6)} ${p(14.4, 18.6)} ${p(12, 20.25)}z`
  )
}

/** 8 dişli çark (ayarlar ikonu). */
function gearPath(): string {
  const points: Point[] = []
  for (let i = 0; i < 8; i++) {
    const a = -90 + i * 45
    points.push(polar(7.3, a - 13), polar(9.6, a - 8.5), polar(9.6, a + 8.5), polar(7.3, a + 13))
  }
  return roundedPolygon(points, 0.6)
}

/** Kar tanesi kollarının uçlarındaki "V" çentikleri. */
function snowflakeChevrons(): string[] {
  return Array.from({ length: 6 }, (_, i) => {
    const deg = -90 + i * 60
    // Kol üzerinde orta noktadan dışa (uca doğru) açılan "V" dallar
    const [ax, ay] = polar(5.5, deg)
    const [lx, ly] = polar(3, deg - 45, ax, ay)
    const [rx, ry] = polar(3, deg + 45, ax, ay)
    return `M${n(lx)} ${n(ly)}L${n(ax)} ${n(ay)}L${n(rx)} ${n(ry)}`
  })
}

// Birden çok ikonda ortak kullanılan şekiller
const RING = circle(12, 12, 9.5)
const EYE_OUTLINE = 'M2.5 12C4.6 7.8 8 5.5 12 5.5s7.4 2.3 9.5 6.5c-2.1 4.2-5.5 6.5-9.5 6.5S4.6 16.2 2.5 12z'
const STAR_OUTLINE = roundedPolygon(starPoints(9.75, 4.65), alternate(0.5, 0, 10))
const STAR_SOLID = roundedPolygon(starPoints(10.6, 5.05), alternate(1, 0.3, 10))
const STAR_HOLE = polygon([...starPoints(6.75, 3.2)].reverse())
const STAR_LEFT_HALF = polygon([0, 9, 8, 7, 6, 5].map((i) => starPoints(8.5, 4.05)[i]))

// ---------------------------------------------------------------------------
// İkonlar
// ---------------------------------------------------------------------------

export const ICONS = {
  // Gezinme
  menu: ['M3 6h18', 'M3 12h18', 'M3 18h18'],
  /**
   * Profilo masaüstü hamburgeri: sola yaslı kademeli çizgiler. 1.5 çizgi kalınlığında yuvarlak uçlarla birlikte
   * 16/11/12 birim (x=4'ten başlar) → 24px'te 16/11/12 px.
   */
  'menu-start': ['M4.75 6h14.5', 'M4.75 12h9.5', 'M4.75 18h10.5'],
  /**
   * Profilo mobil hamburgeri: sağa yaslı kademeli çizgiler. 1.5 çizgi kalınlığında yuvarlak uçlarla birlikte
   * 14.25/9.5/10.75 birim (x=20'de biter) → 20px'te ≈12/8/9 px.
   */
  'menu-end': ['M6.5 6h12.75', 'M11.25 12h8', 'M10 18h9.25'],
  close: ['M18 6 6 18', 'M6 6l12 12'],
  search: [circle(11, 11, 7), 'M20.5 20.5l-4.6-4.6'],
  user: [circle(12, 7.75, 4), 'M4.5 20.75a7.5 7.5 0 0 1 15 0'],
  cart: [
    'M2.5 3.5h2.3l2.6 11.3a1.5 1.5 0 0 0 1.46 1.2h8.6a1.5 1.5 0 0 0 1.45-1.12L20.9 7.5H5.72',
    circle(9.5, 19.75, 1.25),
    circle(17.5, 19.75, 1.25),
  ],
  heart: [heartPath()],
  'heart-filled': [heartPath(1.1)],
  'chevron-left': ['M15 18l-6-6 6-6'],
  'chevron-right': ['M9 18l6-6-6-6'],
  /**
   * Profilo slider okları (CarouselControls / SliderTrack): genel chevron'dan uzun ince ok — orta çizgisi
   * 8.25 × 16.5 birim (uçlar y=3.75 ve 20.25, sivri uç x=7.25); 32px düğmede 16px, 48px düğmede 20px çizilir.
   */
  'chevron-left-long': ['M15.5 3.75 7.25 12l8.25 8.25'],
  'chevron-right-long': ['M8.5 3.75 16.75 12 8.5 20.25'],
  'chevron-down': ['M6 9l6 6 6-6'],
  'chevron-up': ['M18 15l-6-6-6 6'],
  /** Seçici (Profilo "Sıralama" düğmesi): üstte yukarı, altta aşağı chevron */
  'chevron-up-down': ['M8 9.5l4-4 4 4', 'M8 14.5l4 4 4-4'],
  'arrow-left': ['M19 12H5', 'M12 19l-7-7 7-7'],
  'arrow-right': ['M5 12h14', 'M12 5l7 7-7 7'],
  'arrow-up': ['M12 19V5', 'M5 12l7-7 7 7'],
  'arrow-down': ['M12 5v14', 'M19 12l-7 7-7-7'],
  plus: ['M12 5v14', 'M5 12h14'],
  minus: ['M5 12h14'],
  check: ['M4 12l5.25 5.25L20 6.5'],

  // Durum / geri bildirim
  'check-circle': [RING, 'M8 12.25l2.75 2.75 5.25-5.5'],
  info: [RING, 'M12 16.5v-5', 'M12 8h.01'],
  'alert-circle': [RING, 'M12 7.5v5.25', 'M12 16.25h.01'],
  'alert-triangle': [roundedPolygon([[12, 1.6], [22.7, 20.6], [1.3, 20.6]], 2), 'M12 9v4.5', 'M12 17h.01'],
  'x-circle': [RING, 'M15 9l-6 6', 'M9 9l6 6'],
  'help-circle': [RING, 'M9.4 9.2a2.75 2.75 0 0 1 5.35.9c0 1.85-2.75 2.4-2.75 3.9', 'M12 17.25h.01'],
  loader: ['M21 12a9 9 0 1 1-9-9'],

  // Puan
  star: [STAR_OUTLINE],
  'star-filled': [STAR_SOLID],
  'star-half': [`${STAR_SOLID}${STAR_HOLE}`, STAR_LEFT_HALF],

  // İşlemler
  trash: [
    'M3.5 6.5h17',
    'M18.5 6.5l-.85 12.6a2 2 0 0 1-2 1.9h-7.3a2 2 0 0 1-2-1.9L5.5 6.5',
    'M9 6.5V5a1.75 1.75 0 0 1 1.75-1.75h2.5A1.75 1.75 0 0 1 15 5v1.5',
    'M10 11v5.5',
    'M14 11v5.5',
  ],
  edit: ['M4.6 16.65 16.64 4.62a1.95 1.95 0 0 1 2.75 2.75L7.35 19.4 3.5 20.5z', 'M14.5 6.75l2.75 2.75'],
  eye: [EYE_OUTLINE, circle(12, 12, 3)],
  'eye-off': [EYE_OUTLINE, circle(12, 12, 3), 'M3.5 3.5l17 17'],
  filter: ['M3.5 4.5h17l-6.5 7.75v6.25l-4 2v-8.25z'],
  sort: ['M7 20V4', 'M3.5 7.5 7 4l3.5 3.5', 'M17 4v16', 'M13.5 16.5 17 20l3.5-3.5'],
  download: ['M12 3.5v12', 'M7 10.5l5 5 5-5', 'M20.5 15.5v3a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2v-3'],
  'external-link': [
    'M14 3.5h6.5V10',
    'M20.5 3.5 11 13',
    'M18 13.5v5a2 2 0 0 1-2 2H5.5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h5',
  ],
  refresh: [
    'M3.5 12a8.5 8.5 0 0 1 14.75-5.75L20.5 8.5',
    'M20.5 3.5v5h-5',
    'M20.5 12a8.5 8.5 0 0 1-14.75 5.75L3.5 15.5',
    'M3.5 20.5v-5h5',
  ],
  'zoom-in': [circle(11, 11, 7), 'M20.5 20.5l-4.6-4.6', 'M11 8v6', 'M8 11h6'],
  share: [
    circle(18, 5.5, 2.75),
    circle(6, 12, 2.75),
    circle(18, 18.5, 2.75),
    'M8.42 10.69l7.16-3.88',
    'M8.42 13.31l7.16 3.88',
  ],
  compare: ['M4 8h15', 'M15.5 4.5 19 8l-3.5 3.5', 'M20 16H5', 'M8.5 12.5 5 16l3.5 3.5'],
  logout: ['M9.5 20.5h-4a2 2 0 0 1-2-2v-13a2 2 0 0 1 2-2h4', 'M10 12h10.5', 'M16.5 7.5 21 12l-4.5 4.5'],
  settings: [gearPath(), circle(12, 12, 3)],
  grid: [rect(3.5, 3.5, 7, 7, 1.5), rect(13.5, 3.5, 7, 7, 1.5), rect(3.5, 13.5, 7, 7, 1.5), rect(13.5, 13.5, 7, 7, 1.5)],
  list: ['M8.5 6h12', 'M8.5 12h12', 'M8.5 18h12', 'M4 6h.01', 'M4 12h.01', 'M4 18h.01'],
  'thumbs-up': [
    'M7.5 10.5 10.9 3.6a.9.9 0 0 1 .95-.5 2.6 2.6 0 0 1 2.2 3.05L13.5 9.25h5.75a1.9 1.9 0 0 1 1.85 2.3l-1.6 7.5a2.2 2.2 0 0 1-2.15 1.7H7.5z',
    'M7.5 10.5H4a1 1 0 0 0-1 1v8.25a1 1 0 0 0 1 1h3.5',
  ],
  'thumbs-down': [
    'M7.5 13.5 10.9 20.4a.9.9 0 0 0 .95.5 2.6 2.6 0 0 0 2.2-3.05L13.5 14.75h5.75a1.9 1.9 0 0 0 1.85-2.3l-1.6-7.5a2.2 2.2 0 0 0-2.15-1.7H7.5z',
    'M7.5 13.5H4a1 1 0 0 1-1-1V4.25a1 1 0 0 1 1-1h3.5',
  ],
  flag: [
    'M4.5 21.5V3.75',
    'M4.5 4.5c1.5-1 3-1.25 4.5-1.25 3 0 4.5 2 7.5 2 1.25 0 2.5-.3 3.5-.75v9.75c-1 .45-2.25.75-3.5.75-3 0-4.5-2-7.5-2-1.5 0-3 .25-4.5 1.25',
  ],
  message: ['M3.5 5.5a1.75 1.75 0 0 1 1.75-1.75h13.5a1.75 1.75 0 0 1 1.75 1.75v10a1.75 1.75 0 0 1-1.75 1.75H8L3.5 21z'],
  /**
   * İki konuşma balonu (canlı destek / sohbet). Bilgi kartlarında (InfoCardsSection) 2 birim çizgiyle çizilir;
   * Profilo ikonu gibi 24 birimlik alanın 1–23 aralığını doldurur: önde sol üstte kuyruğu sol altta balon, arkada
   * sağ altta kuyruğu sağ altta balon.
   */
  messages: [
    'M4 2h10a2 2 0 0 1 2 2v5.5a2 2 0 0 1-2 2H6.5L2 15V4a2 2 0 0 1 2-2z',
    'M18 8.5h2a2 2 0 0 1 2 2V22l-3.5-3.5H10a2 2 0 0 1-2-2V15',
  ],
  /** Küre (dünya / web sitesi) — bilgi kartlarında 2 birim çizgiyle 1–23 aralığını doldurur (Profilo oranı) */
  globe: [circle(12, 12, 10), 'M2 12h20', 'M12 2c2.75 2.75 4 6.25 4 10s-1.25 7.25-4 10c-2.75-2.75-4-6.25-4-10s1.25-7.25 4-10z'],
  /** Sola bakan silme tuşu (⌫) — arama kutusunu temizle düğmesi (Profilo arama katmanı) */
  backspace: ['M8.5 5H20a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H8.5L3 12z', 'M11.5 9.5l5 5', 'M16.5 9.5l-5 5'],
  /**
   * Bilgi kartı kişi ikonu (InfoCardsSection "Kampanyalar"): `user`'dan iri baş ve geniş omuz yayı — 2 birim çizgiyle
   * Profilo ikonu gibi 3–21 × 2–22 alanını doldurur. (`user` başlık / hesap menülerinde aynen kalır.)
   */
  person: [circle(12, 7.5, 4.5), 'M4 21a8 7 0 0 1 16 0'],
  /**
   * Bilgi kartı konum ikonu (InfoCardsSection "Yetkili Satıcılar"): `map-pin`'den iri iğne ve iç halka — 2 birim
   * çizgiyle Profilo ikonu gibi 3–21 × 1–23 alanını doldurur. (`map-pin` diğer kullanımlarda aynen kalır.)
   */
  location: ['M12 22.25s-8-6.75-8-12.25a8 8 0 0 1 16 0c0 5.5-8 12.25-8 12.25z', circle(12, 10, 3)],
  image: [rect(3, 3.5, 18, 17, 2), circle(8.75, 9, 1.75), 'M21 15l-3.9-3.9a1.5 1.5 0 0 0-2.12 0L6 20'],

  // Ticaret
  home: ['M3 10.75 12 3.25l9 7.5', 'M5.5 8.75V19.5a1 1 0 0 0 1 1h3.75V15h3.5v5.5h3.75a1 1 0 0 0 1-1V8.75'],
  truck: [
    'M5 17.5H3.5a1 1 0 0 1-1-1v-10a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v11',
    'M9 17.5h6.5',
    'M14.5 9h3.69a1 1 0 0 1 .8.4l2.31 3.08a1 1 0 0 1 .2.6v3.42a1 1 0 0 1-1 1h-1',
    circle(7, 17.5, 2),
    circle(17.5, 17.5, 2),
  ],
  'credit-card': [rect(2.5, 5, 19, 14, 2), 'M2.5 10h19', 'M6.5 15h4'],
  lock: [rect(4.5, 10.5, 15, 10.5, 2), 'M8 10.5v-3a4 4 0 0 1 8 0v3', 'M12 14.75v2'],
  shield: ['M12 21.5c-4.6-1.65-7.5-4.75-7.5-9.5V5.75L12 2.75l7.5 3V12c0 4.75-2.9 7.85-7.5 9.5z'],
  /** Çerez tercihleri düğmesi (Profilo: her sayfanın sol altında) */
  'hexagon-check': [
    roundedPolygon([[12, 2.25], [20.5, 7.1], [20.5, 16.9], [12, 21.75], [3.5, 16.9], [3.5, 7.1]], 1.5),
    'M8.25 12.25l2.6 2.6 5-5.35',
  ],
  package: [
    'M12 2.75l8.5 4.5v9.5L12 21.25l-8.5-4.5v-9.5z',
    'M3.5 7.25 12 11.75l8.5-4.5',
    'M12 11.75v9.5',
    'M7.75 5l8.5 4.5',
  ],
  gift: [
    rect(3, 8, 18, 4, 1),
    'M12 8v13',
    'M19.5 12v7.5a1.5 1.5 0 0 1-1.5 1.5H6a1.5 1.5 0 0 1-1.5-1.5V12',
    'M12 8C11 5.25 9.5 3.5 7.75 3.5a2.25 2.25 0 0 0 0 4.5',
    'M12 8c1-2.75 2.5-4.5 4.25-4.5a2.25 2.25 0 0 1 0 4.5',
  ],
  tag: [
    'M3 4.5v6.38a1.5 1.5 0 0 0 .44 1.06l8.62 8.62a1.5 1.5 0 0 0 2.12 0l6.38-6.38a1.5 1.5 0 0 0 0-2.12L11.94 3.44A1.5 1.5 0 0 0 10.88 3H4.5A1.5 1.5 0 0 0 3 4.5z',
    circle(7.5, 7.5, 1.25),
  ],
  percent: ['M18.5 5.5l-13 13', circle(7, 7, 2.25), circle(17, 17, 2.25)],
  store: [
    'M3 7.5 4.5 3.5h15L21 7.5',
    'M3 7.5a2.25 2.25 0 0 0 4.5 0 2.25 2.25 0 0 0 4.5 0 2.25 2.25 0 0 0 4.5 0 2.25 2.25 0 0 0 4.5 0',
    'M4.5 10v9.5a1 1 0 0 0 1 1h13a1 1 0 0 0 1-1V10',
    'M9.75 20.5V16a1 1 0 0 1 1-1h2.5a1 1 0 0 1 1 1v4.5',
  ],
  award: [circle(12, 9, 6), 'M8.5 13.9 7.5 21.5l4.5-2.5 4.5 2.5-1-7.6'],
  // Zil (ürün detayı "Ek Garanti Fırsatları"): kubbe + etek, alt dil, üst halka
  bell: ['M6.5 16.5V11a5.5 5.5 0 0 1 11 0v5.5l1.75 1.5H4.75z', 'M10 20.5a2.1 2.1 0 0 0 4 0', 'M12 3.25v2.25'],

  // İletişim
  phone: [
    'M8.5 3.5H6.25A2.25 2.25 0 0 0 4 5.85C4.55 13.9 10.1 19.45 18.15 20a2.25 2.25 0 0 0 2.35-2.25V15.5a1.5 1.5 0 0 0-1.15-1.46l-2.9-.7a1.5 1.5 0 0 0-1.42.4l-1.28 1.28a12.2 12.2 0 0 1-5.27-5.27l1.28-1.28a1.5 1.5 0 0 0 .4-1.42l-.7-2.9A1.5 1.5 0 0 0 8.5 3.5z',
  ],
  mail: [rect(2.75, 5, 18.5, 14, 2), 'M3.25 7l8.75 6 8.75-6'],
  'map-pin': ['M12 21.5s7-6.15 7-11.5a7 7 0 0 0-14 0c0 5.35 7 11.5 7 11.5z', circle(12, 10, 2.5)],
  headset: [
    'M3.5 13v-1a8.5 8.5 0 0 1 17 0v1',
    rect(3.5, 12, 4, 6.5, 1.5),
    rect(16.5, 12, 4, 6.5, 1.5),
    'M18.5 18.5a3 3 0 0 1-3 3H13',
  ],
  calendar: [rect(3.5, 5, 17, 16, 2), 'M3.5 10h17', 'M8 3v4', 'M16 3v4'],
  clock: [RING, 'M12 7v5l3.25 2.25'],
  'file-text': [
    'M14 2.75H6.5a2 2 0 0 0-2 2v14.5a2 2 0 0 0 2 2h11a2 2 0 0 0 2-2V8.25z',
    'M14 2.75v4.5a1 1 0 0 0 1 1h4.5',
    'M8.5 13h7',
    'M8.5 17h7',
    'M8.5 9h2',
  ],
  wifi: [
    'M12 18.5h.01',
    'M8.82 15.32a4.5 4.5 0 0 1 6.36 0',
    'M5.64 12.14a9 9 0 0 1 12.72 0',
    'M2.45 8.95a13.5 13.5 0 0 1 19.1 0',
  ],

  // Ürün özellikleri
  bolt: ['M13.5 2.5 4 13.5h7l-1 8 9.5-11h-7z'],
  leaf: ['M5 19C3.5 11 9 4.5 20 4c-.5 10-7 15.5-15 15z', 'M3.5 20.5 13.5 10.5'],
  droplet: ['M12 2.75c-2.75 4-6.5 7.75-6.5 11.75a6.5 6.5 0 0 0 13 0c0-4-3.75-7.75-6.5-11.75z'],
  snowflake: ['M12 2.5v19', 'M3.77 7.25l16.46 9.5', 'M3.77 16.75l16.46-9.5', ...snowflakeChevrons()],
  flame: [
    'M12 21.5a6.5 6.5 0 0 1-6.5-6.5c0-2.2 1-3.9 2.25-5.2.2 1.6 1 2.7 2.25 3.2C9.5 9.5 10.25 5.5 13.5 2.5c.5 3 2.25 4.75 3.75 6.5 1.25 1.5 1.25 3.6 1.25 6a6.5 6.5 0 0 1-6.5 6.5z',
  ],
  wrench: [
    'M20.49 5.99 17.52 8.96 15.04 6.48 18.01 3.51A5.25 5.25 0 0 0 11.08 10.65L3.66 18.08A1.6 1.6 0 0 0 5.92 20.34L13.35 12.92A5.25 5.25 0 0 0 20.49 5.99z',
  ],
  cookie: [
    'M12 2.75a9.25 9.25 0 1 0 9.25 9.25 3.75 3.75 0 0 1-4.5-4.5A3.75 3.75 0 0 1 12 2.75z',
    'M8.5 9h.01',
    'M12.5 12.5h.01',
    'M8 15.5h.01',
    'M15.5 16h.01',
  ],
  sun: [circle(12, 12, 4), ...rays(8, 6.75, 9.25)],
  moon: ['M20.5 14.5A8.5 8.5 0 1 1 9.5 3.5a9 9 0 0 0 11 11z'],

  // Sosyal medya / marka (dolgu)
  facebook: ['M10 21.5v-8.25H7.75V10.5H10V8c0-2.9 1.75-4.5 4.5-4.5h2v3h-1.75c-1.15 0-1.5.6-1.5 1.6v2.4h3l-.4 2.75h-2.6v8.25z'],
  instagram: [
    `${rect(2.5, 2.5, 19, 19, 5.5)}${rect(4.25, 4.25, 15.5, 15.5, 3.75, true)}`,
    `${circle(12, 12, 4.75)}${circle(12, 12, 3, true)}`,
    circle(17.1, 6.9, 1.15),
  ],
  youtube: [`${rect(1.5, 5, 21, 14, 4)}M10 8.75v6.5L15.5 12z`],
  'x-social': [
    'M2.75 3.25h5.5l13 17.5h-5.5zM5.39 4.65 16.31 19.35h2.3L7.69 4.65z',
    'M19.4 3.25h2l-7.65 7.97-.88-1.17z',
    'M10.25 12.77l.88 1.18-6.53 6.8h-2z',
  ],
  linkedin: [
    `${rect(2.5, 2.5, 19, 19, 2.5)}${circle(7.4, 7.3, 1.5, true)}M6.1 9.6V17.9H8.7V9.6Z` +
      'M10.4 9.6V17.9H12.9V13.3C12.9 12.3 13.4 11.7 14.2 11.7C15 11.7 15.4 12.3 15.4 13.2V17.9H17.9V12.6C17.9 10.5 17 9.4 15.4 9.4C14.3 9.4 13.3 9.9 12.8 10.7V9.6Z',
  ],
  google: ['M21.34 10.25A9.5 9.5 0 1 1 19.06 5.64L16.53 7.92A6.1 6.1 0 1 0 17.91 13.5H12V10.25z'],
} as const satisfies Record<string, readonly string[]>

export type IconName = keyof typeof ICONS

/** Çizgi yerine dolgu ile çizilen ikonlar (fill="currentColor", stroke="none"). */
export const FILLED_ICONS: ReadonlySet<IconName> = new Set<IconName>([
  'heart-filled',
  'star-filled',
  'star-half',
  'facebook',
  'instagram',
  'youtube',
  'x-social',
  'linkedin',
  'google',
])

/** Varsayılan çizgi kalınlığı (24px'te). */
export const ICON_STROKE_WIDTH = 1.75

export const ICON_VIEWBOX = '0 0 24 24'

/** Bir ikonun `path d` dizeleri. */
export function iconPaths(name: IconName): readonly string[] {
  return ICONS[name]
}

export function isFilledIcon(name: IconName): boolean {
  return FILLED_ICONS.has(name)
}

/** Veri kaynaklı (string) ikon adlarını daraltmak için tip koruyucu — örn. `ProductBadge.icon`, `NavItem.icon`. */
export function isIconName(value: unknown): value is IconName {
  return typeof value === 'string' && Object.prototype.hasOwnProperty.call(ICONS, value)
}

/** `<svg>` etiketine `v-bind` ile verilecek sunum öznitelikleri (dolgu/çizgi ayrımı dahil). */
export interface IconSvgAttrs {
  viewBox: string
  fill: 'none' | 'currentColor'
  stroke: 'none' | 'currentColor'
  'stroke-width'?: number
  'stroke-linecap'?: 'round'
  'stroke-linejoin'?: 'round'
}

export function iconSvgAttrs(name: IconName, strokeWidth: number = ICON_STROKE_WIDTH): IconSvgAttrs {
  if (FILLED_ICONS.has(name)) {
    return { viewBox: ICON_VIEWBOX, fill: 'currentColor', stroke: 'none' }
  }
  return {
    viewBox: ICON_VIEWBOX,
    fill: 'none',
    stroke: 'currentColor',
    'stroke-width': strokeWidth,
    'stroke-linecap': 'round',
    'stroke-linejoin': 'round',
  }
}
