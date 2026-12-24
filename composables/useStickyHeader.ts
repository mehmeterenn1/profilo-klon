import { getCurrentInstance, getCurrentScope, onMounted, onScopeDispose, ref, type Ref } from 'vue'

/**
 * Sayfa `offset` pikselden fazla kaydırıldığında header'ın kompakt moda geçmesi için durum üretir
 * (`isCompact` = scrollY > offset).
 *
 * - Kaydırma dinleyicisi pasiftir ve okuma requestAnimationFrame ile kare başına en fazla bir kez yapılır.
 * - SSR'da ve ilk çizimde `false`; montajda mevcut kaydırma konumu hemen okunur (sayfa ortasında yenileme).
 * - Not: kompakt mod belge akışını kısaltıyorsa tek eşik, tarayıcının kaydırma sabitlemesiyle eşik çevresinde
 *   titreşime yol açabilir. AppHeader'ın sarmalayıcısı akışta yapışkandır ve küçülür; AppHeader bu yüzden iki örnekle
 *   histerezis kurar: 200px'te kompakt, yalnız sayfa başında tam boy.
 */
export function useStickyHeader(offset = 120): { isCompact: Ref<boolean> } {
  const isCompact = ref(false)

  if (!import.meta.client) return { isCompact }

  let frame = 0
  let listening = false

  function update(): void {
    frame = 0
    const compact = window.scrollY > offset
    if (compact !== isCompact.value) isCompact.value = compact
  }

  function onScroll(): void {
    if (frame === 0) frame = window.requestAnimationFrame(update)
  }

  function start(): void {
    if (listening) return
    listening = true
    update()
    window.addEventListener('scroll', onScroll, { passive: true })
  }

  function stop(): void {
    if (listening) {
      listening = false
      window.removeEventListener('scroll', onScroll)
    }
    if (frame !== 0) {
      window.cancelAnimationFrame(frame)
      frame = 0
    }
  }

  if (getCurrentInstance()) onMounted(start)
  else start()

  if (getCurrentScope()) onScopeDispose(stop)

  return { isCompact }
}
