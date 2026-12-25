import { getCurrentScope, onScopeDispose, watch, type Ref } from 'vue'

/**
 * `active` true iken klavye odağını `container` içinde tutar (modal, drawer, mobil menü).
 *
 * - Etkinleşince odak, kapsayıcıdaki `[autofocus]`/`[data-autofocus]` öğesine, yoksa ilk odaklanabilir
 *   öğeye, o da yoksa kapsayıcının kendisine (tabindex="-1") taşınır.
 * - Tab / Shift+Tab son ↔ ilk öğe arasında döngü yapar; odak kapsayıcı dışındaysa içeri geri alınır.
 * - Devre dışı kalınca (veya bileşen yok edilince) odak, tuzak açılmadan önceki öğeye geri verilir.
 * - İç içe tuzaklar desteklenir (yığın): yalnızca en son açılan tuzak Tab tuşunu yönetir.
 * - Üstünde daha yeni bir katman açıkken kapanan tuzak odağı geri çekmez (ör. ürün önizlemede "Sepete Ekle": pencere
 *   kapanırken mini sepet açılır); geri dönülecek öğeyi yeni katmana devreder, odak en son o kapanınca tetikleyiciye döner.
 */

const FOCUSABLE_SELECTOR = [
  'a[href]',
  'area[href]',
  'button:not([disabled])',
  'input:not([disabled]):not([type="hidden"])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  'iframe',
  'audio[controls]',
  'video[controls]',
  'summary',
  '[contenteditable]:not([contenteditable="false"])',
  '[tabindex]',
].join(',')

interface TrapEntry {
  getContainer: () => HTMLElement | null
  /** Tuzak kapanınca odağın döneceği öğe (açılmadan önce odakta olan) */
  restoreTarget: HTMLElement | null
}

const trapStack: TrapEntry[] = []

function isVisible(element: HTMLElement): boolean {
  if (element.getClientRects().length === 0) return false
  return window.getComputedStyle(element).visibility !== 'hidden'
}

function getFocusableElements(container: HTMLElement): HTMLElement[] {
  return Array.from(container.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)).filter(
    (element) => element.tabIndex >= 0 && !element.closest('[inert]') && isVisible(element),
  )
}

function onDocumentKeydown(event: KeyboardEvent): void {
  if (event.key !== 'Tab') return
  const container = trapStack[trapStack.length - 1]?.getContainer()
  if (!container) return

  const focusable = getFocusableElements(container)
  const first = focusable[0]
  const last = focusable[focusable.length - 1]
  if (!first || !last) {
    event.preventDefault()
    container.focus()
    return
  }

  const activeElement = document.activeElement
  const inside = activeElement instanceof Node && container.contains(activeElement)

  if (event.shiftKey) {
    if (!inside || activeElement === first || activeElement === container) {
      event.preventDefault()
      last.focus()
    }
  } else if (!inside || activeElement === last) {
    event.preventDefault()
    first.focus()
  }
}

function pushTrap(entry: TrapEntry): void {
  trapStack.push(entry)
  if (trapStack.length === 1) document.addEventListener('keydown', onDocumentKeydown)
}

function removeTrap(entry: TrapEntry): void {
  const index = trapStack.indexOf(entry)
  if (index !== -1) trapStack.splice(index, 1)
  if (trapStack.length === 0) document.removeEventListener('keydown', onDocumentKeydown)
}

function focusInitial(container: HTMLElement): void {
  const activeElement = document.activeElement
  if (activeElement instanceof Node && container.contains(activeElement) && activeElement !== container) return

  const preferred = container.querySelector<HTMLElement>('[autofocus], [data-autofocus]')
  const target = preferred ?? getFocusableElements(container)[0] ?? container
  if (target === container && !container.hasAttribute('tabindex')) {
    container.setAttribute('tabindex', '-1')
  }
  target.focus({ preventScroll: true })
}

export function useFocusTrap(container: Ref<HTMLElement | null>, active: Ref<boolean>): void {
  if (!import.meta.client) return

  let entry: TrapEntry | null = null

  function activate(element: HTMLElement): void {
    entry = {
      getContainer: () => container.value,
      restoreTarget: document.activeElement instanceof HTMLElement ? document.activeElement : null,
    }
    pushTrap(entry)
    focusInitial(element)
  }

  function deactivate(): void {
    if (!entry) return
    const closing = entry
    entry = null
    const newer = trapStack[trapStack.indexOf(closing) + 1]
    removeTrap(closing)

    if (newer) newer.restoreTarget = closing.restoreTarget
    else if (closing.restoreTarget?.isConnected) closing.restoreTarget.focus({ preventScroll: true })
  }

  watch(
    [() => active.value, () => container.value],
    ([isActive, element]) => {
      if (isActive && element && !entry) activate(element)
      else if ((!isActive || !element) && entry) deactivate()
    },
    { immediate: true, flush: 'post' },
  )

  if (getCurrentScope()) onScopeDispose(deactivate)
}
