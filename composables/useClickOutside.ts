import { getCurrentInstance, getCurrentScope, onMounted, onScopeDispose, type Ref } from 'vue'

/**
 * `target` öğesinin dışına basıldığında (fare, dokunma, kalem) `handler`'ı çağırır
 * (açılır menü, arama önerileri, popover kapatma).
 *
 * - `pointerdown` yakalama (capture) aşamasında dinlenir: içerideki öğeler olayı durdursa bile çalışır.
 * - `composedPath()` kullanıldığı için tıklamadan sonra DOM'dan kaldırılan iç öğeler yanlış pozitif üretmez.
 * - `target` null iken (kapalı menü) hiçbir şey yapmaz. Dinleyici yalnızca istemcide, bileşen monte olunca eklenir
 *   ve kapsam yok edilince kaldırılır.
 */
export function useClickOutside(target: Ref<HTMLElement | null>, handler: () => void): void {
  if (!import.meta.client) return

  let listening = false

  function onPointerDown(event: PointerEvent): void {
    const element = target.value
    if (!element) return
    const path = event.composedPath()
    if (path.includes(element)) return
    handler()
  }

  function start(): void {
    if (listening) return
    listening = true
    document.addEventListener('pointerdown', onPointerDown, true)
  }

  function stop(): void {
    if (!listening) return
    listening = false
    document.removeEventListener('pointerdown', onPointerDown, true)
  }

  if (getCurrentInstance()) onMounted(start)
  else start()

  if (getCurrentScope()) onScopeDispose(stop)
}
