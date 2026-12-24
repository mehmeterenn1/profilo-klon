/**
 * Kaydırma sabitlemesini (CSS scroll anchoring) kısa süre kapatır: programla yapılan anlık bir kaydırmanın ardından
 * yapışkan header küçülünce içerik yerinde tutulmasın, küçülme kadar yukarı kaysın.
 * Saf TypeScript (Nuxt auto-import'una güvenmez) → Vitest: tests/unit/scroll-anchoring.test.ts
 *
 * AppHeader 200px'i geçince kompakt moda küçülür; belge akışı mobilde 40, tablette 52, masaüstünde 72px kısalır.
 * - Kullanıcı kaydırırken tarayıcının sabitlemesi görünen içeriği yerinde tutar; eşikte içerik sıçramaz. Bu davranış
 *   korunur.
 * - Programla yapılan anlık atlamaların hedefi tam boy header'a göre hesaplanır: yeni sayfada çapa, geri/ileri ile
 *   kayıtlı konum, azaltılmış harekette sayfa içi çapa, çapalı bağlantıyla ya da yenilemeyle sayfa ortasında açılış.
 *   Sabitleme açık kalsaydı çapa hedefi tam boy header'ın payıyla, kompakt header'ın 40 / 52 / 72px aşağısında kalırdı.
 *   Kayıtlı konum da kaydedildiği görünümden o kadar kaymış olurdu.
 * - Sabitleme kapalıyken içerik küçülme kadar yukarı kayar: çapa hedefi kompakt header'ın altına oturur, kayıtlı konum
 *   kaydedildiği görünümle aynı olur. Yumuşak kaydırmada da sonuç aynıdır; Safari'de sabitleme zaten yoktur.
 * - Belgenin kaydırıcısında değer hem `<html>` hem `<body>` üzerine yazılır (`holdDocumentScrollAnchoring`). Edge'de
 *   ölçüldü: yalnız `<html>`'de bazı sayfa ve genişliklerde telafi yine yapıldı, ikisinde birden hiç yapılmadı (olası
 *   neden: Chromium bu değeri `overflow` gibi, `<html>`'de `overflow: visible` iken `<body>`'den görünüm alanına aktarır).
 *
 * Header yüksekliği geçişsiz değişir. Küçülme kaydırma olayından sonraki 1–2 karede uygulanır; sabitleme `frames` kare
 * sonra (varsayılan 3) geri açılır. Üst üste çağrılarda en son çağrının süresi geçerlidir ve süre dolunca o ana kadar
 * tutulan bütün kökler serbest kalır.
 */

/** Satır içi stili değiştirilebilen kök öğe: tarayıcıda `<html>` / `<body>`, testlerde sahte nesne */
export interface ScrollAnchoringRoot {
  readonly style: Pick<CSSStyleDeclaration, 'setProperty' | 'removeProperty'>
}

/** Bir sonraki kareye iş planlar: tarayıcıda requestAnimationFrame, testlerde elle ilerletilen kuyruk */
export type FrameScheduler = (callback: () => void) => void

const requestFrame: FrameScheduler = (callback) => {
  window.requestAnimationFrame(() => callback())
}

let holdToken = 0
/** Süresi dolmamış çağrıların tuttuğu kökler: son çağrının süresi dolunca hepsi serbest bırakılır */
const heldRoots = new Set<ScrollAnchoringRoot>()

/**
 * `roots` üzerinde `overflow-anchor: none` uygular ve `frames` kare sonra satır içi değeri kaldırır.
 * Bekleme sürerken gelen yeni çağrı süreyi yeniden başlatır; eski çağrının sonu değeri kaldırmaz.
 */
export function holdScrollAnchoring(
  roots: readonly ScrollAnchoringRoot[],
  frames = 3,
  schedule: FrameScheduler = requestFrame,
): void {
  const token = ++holdToken
  for (const root of roots) {
    root.style.setProperty('overflow-anchor', 'none')
    heldRoots.add(root)
  }
  let remaining = Math.max(1, Math.floor(frames))
  const tick = (): void => {
    remaining -= 1
    if (remaining > 0) {
      schedule(tick)
      return
    }
    if (token !== holdToken) return
    for (const root of heldRoots) root.style.removeProperty('overflow-anchor')
    heldRoots.clear()
  }
  schedule(tick)
}

/** Belgenin kaydırıcısı için `<html>` + `<body>` üzerinde sabitlemeyi kapatır (yalnız tarayıcıda çağrılır). */
export function holdDocumentScrollAnchoring(frames = 3): void {
  const roots: ScrollAnchoringRoot[] = [document.documentElement]
  if (document.body) roots.push(document.body)
  holdScrollAnchoring(roots, frames)
}
