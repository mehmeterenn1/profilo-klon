/**
 * İstek iptali yardımcıları (saf; Vitest: tests/unit/abort.test.ts). useApi ve useModelLookup kullanır.
 */

/**
 * Çağıranın iptal sinyali ile süre sınırını birleştirir; hangisi önce gelirse istek o an kesilir.
 * `AbortSignal.any` olmayan eski tarayıcılarda (Safari < 17.4, Chrome < 116) yalnız çağıranın sinyali kalır: istek süresiz
 * bekleyebilir ama hata vermez.
 */
export function withTimeout(signal: AbortSignal | null | undefined, timeoutMs: number): AbortSignal {
  const timeout = AbortSignal.timeout(timeoutMs)
  if (!signal) return timeout
  return typeof AbortSignal.any === 'function' ? AbortSignal.any([signal, timeout]) : signal
}
