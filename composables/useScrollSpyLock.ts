import { getCurrentScope, onScopeDispose } from 'vue'

/** `scrollend` olayını vermeyen tarayıcıda (ya da kaydırma hiç başlamazsa) kilidin kalkacağı süre */
const RELEASE_TIMEOUT_MS = 1500

/**
 * Bölüm sekmesine tıklanınca başlayan yumuşak kaydırma bitene kadar "okunan bölüm" izlemesini durdurur: yol üstündeki
 * sekmeler sırayla yanıp sönmez, şerit de tıklanan sekmeden uzaklaşmaz (ürün çubuğu, satın alma rehberi).
 *
 * - `lock()` tıklama işleyicisinden çağrılır; izleyen kod `isLocked()` iken etkin sekmeyi değiştirmez.
 * - Kilit `scrollend` olayında, en geç 1,5 sn sonra kalkar ve `onRelease` çağrılır (ör. okunan bölümü yeniden hesaplamak).
 */
export function useScrollSpyLock(onRelease?: () => void): { isLocked: () => boolean; lock: () => void } {
  let locked = false
  let timer: ReturnType<typeof setTimeout> | undefined

  function clear(): void {
    locked = false
    clearTimeout(timer)
    if (import.meta.client) window.removeEventListener('scrollend', release)
  }

  function release(): void {
    clear()
    onRelease?.()
  }

  function lock(): void {
    clear()
    locked = true
    window.addEventListener('scrollend', release, { once: true })
    timer = setTimeout(release, RELEASE_TIMEOUT_MS)
  }

  if (getCurrentScope()) onScopeDispose(clear)

  return { isLocked: () => locked, lock }
}
