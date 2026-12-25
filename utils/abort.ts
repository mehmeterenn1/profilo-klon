/**
 * İstek iptali yardımcıları (saf; Vitest: tests/unit/abort.test.ts). useApi ve useModelLookup kullanır.
 */

/** Süre dolunca kesilen sinyal. `AbortSignal.timeout` olmayan tarayıcılarda (Safari < 16, Chrome < 103) zamanlayıcı kurar */
function timeoutSignal(timeoutMs: number): AbortSignal {
  if (typeof AbortSignal.timeout === 'function') return AbortSignal.timeout(timeoutMs)
  const controller = new AbortController()
  setTimeout(() => controller.abort(new DOMException('Süre doldu.', 'TimeoutError')), timeoutMs)
  return controller.signal
}

/**
 * Çağıranın iptal sinyali ile süre sınırını birleştirir; hangisi önce gelirse istek o an kesilir.
 * `AbortSignal.any` olmayan eski tarayıcılarda (Safari < 17.4, Chrome < 116) yalnız çağıranın sinyali kalır: istek süresiz
 * bekleyebilir ama hata vermez.
 */
export function withTimeout(signal: AbortSignal | null | undefined, timeoutMs: number): AbortSignal {
  const timeout = timeoutSignal(timeoutMs)
  if (!signal) return timeout
  return typeof AbortSignal.any === 'function' ? AbortSignal.any([signal, timeout]) : signal
}
