/**
 * Birden çok bileşenin kullandığı küçük DOM yardımcıları. Yalnız tarayıcıda çalışır: olay işleyicisinden ya da
 * `onMounted` sonrasında çağrılır (SSR'da `window` yoktur).
 * Nuxt auto-import'una güvenmez → Vitest: tests/unit/dom.test.ts
 */
import { nextTick } from 'vue'

/** İşletim sisteminde "hareketi azalt" seçili mi? */
export function prefersReducedMotion(): boolean {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

/** Programla kaydırmanın davranışı: azaltılmış harekette anında, yoksa yumuşak */
export function scrollBehavior(): ScrollBehavior {
  return prefersReducedMotion() ? 'auto' : 'smooth'
}

/** Formdaki ilk hatalı alana (DOM sırasıyla ilk `aria-invalid="true"`) odaklanır; önce hataların çizilmesini bekler */
export async function focusFirstInvalid(form: ParentNode | null): Promise<void> {
  await nextTick()
  form?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus()
}

/**
 * Sonuç ya da uyarı panelini görünür alana getirip odaklar. Tarayıcının kendi odak kaydırması, görüntü alanından uzun
 * paneli ortaladığı için başlığı sabit üst çubuğun altında bırakabilir; gerekirse önce panelin üst kenarı hizalanır
 * (html `scroll-padding-top` üst çubuk payını bırakır), sonra odak kaydırmadan verilir. Panel zaten görünürken sayfa
 * kaydırılmaz.
 */
export function revealAndFocus(element: HTMLElement | null): void {
  if (!element) return
  const offset = Number.parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0
  const top = element.getBoundingClientRect().top
  if (top < offset || top > window.innerHeight * 0.6) {
    element.scrollIntoView({ behavior: scrollBehavior(), block: 'start' })
  }
  element.focus({ preventScroll: true })
}
