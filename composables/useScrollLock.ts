import { getCurrentScope, onScopeDispose, watch, type Ref } from 'vue'

/**
 * `active` true iken sayfa kaydırmasını kilitler (modal, drawer, mobil menü açıkken).
 *
 * - Aynı anda birden çok kilit desteklenir (sayaç): ör. drawer açıkken üstüne modal açılıp kapanınca
 *   sayfa hâlâ kilitli kalır; son kilit kalkınca eski stiller geri yüklenir.
 * - Kaydırma çubuğu kaybolunca içerik kaymasın diye body'ye çubuk genişliği kadar sağ boşluk eklenir;
 *   aynı değer `--scroll-lock-gap` CSS değişkeniyle de sunulur (sabit konumlu header için).
 * - SSR'da hiçbir şey yapmaz; bileşen/kapsam yok edilince kilit otomatik bırakılır.
 */

let lockCount = 0
let savedHtmlOverflow = ''
let savedBodyPaddingRight = ''

function acquireLock(): void {
  lockCount += 1
  if (lockCount > 1) return

  const html = document.documentElement
  const body = document.body
  const scrollbarGap = Math.max(0, window.innerWidth - html.clientWidth)

  savedHtmlOverflow = html.style.overflow
  savedBodyPaddingRight = body.style.paddingRight

  if (scrollbarGap > 0) {
    const currentPadding = Number.parseFloat(window.getComputedStyle(body).paddingRight) || 0
    body.style.paddingRight = `${currentPadding + scrollbarGap}px`
  }
  html.style.setProperty('--scroll-lock-gap', `${scrollbarGap}px`)
  html.style.overflow = 'hidden'
}

function releaseLock(): void {
  if (lockCount === 0) return
  lockCount -= 1
  if (lockCount > 0) return

  const html = document.documentElement
  html.style.overflow = savedHtmlOverflow
  html.style.removeProperty('--scroll-lock-gap')
  document.body.style.paddingRight = savedBodyPaddingRight
}

export function useScrollLock(active: Ref<boolean>): void {
  if (!import.meta.client) return

  let holding = false

  function sync(shouldLock: boolean): void {
    if (shouldLock && !holding) {
      holding = true
      acquireLock()
    } else if (!shouldLock && holding) {
      holding = false
      releaseLock()
    }
  }

  watch(() => active.value, sync, { immediate: true })

  if (getCurrentScope()) {
    onScopeDispose(() => sync(false))
  }
}
