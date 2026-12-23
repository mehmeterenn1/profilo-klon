import type { ToastInput } from '~/types'

/**
 * Toast bildirimleri için kısayollar (ui store üzerinden; ToastContainer organizması gösterir).
 * Varsayılan süre 4 sn; `show({ ..., duration: 0 })` otomatik kapanmaz.
 */
export function useToast() {
  const ui = useUiStore()

  function show(input: ToastInput): number {
    return ui.showToast(input)
  }

  function success(message: string, title?: string): number {
    return show({ type: 'success', message, title })
  }

  function error(message: string, title?: string): number {
    return show({ type: 'error', message, title })
  }

  function info(message: string, title?: string): number {
    return show({ type: 'info', message, title })
  }

  function warning(message: string, title?: string): number {
    return show({ type: 'warning', message, title })
  }

  function dismiss(id: number): void {
    ui.dismissToast(id)
  }

  return { show, success, error, info, warning, dismiss }
}
