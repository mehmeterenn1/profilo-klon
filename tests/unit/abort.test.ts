import { afterEach, describe, expect, it, vi } from 'vitest'
import { withTimeout } from '../../utils/abort'

const LONG_MS = 60_000

function waitForAbort(signal: AbortSignal): Promise<void> {
  return new Promise((resolve) => signal.addEventListener('abort', () => resolve(), { once: true }))
}

afterEach(() => vi.unstubAllGlobals())

describe('withTimeout', () => {
  it('sinyal verilmezse yalnız süre sınırı uygulanır', async () => {
    const signal = withTimeout(undefined, 10)
    expect(signal.aborted).toBe(false)
    await waitForAbort(signal)
    expect((signal.reason as DOMException).name).toBe('TimeoutError')
  })

  it('süre dolunca, çağıran iptal etmese de kesilir', async () => {
    const signal = withTimeout(new AbortController().signal, 10)
    await waitForAbort(signal)
    expect((signal.reason as DOMException).name).toBe('TimeoutError')
  })

  it('çağıran süreden önce iptal ederse hemen kesilir', () => {
    const controller = new AbortController()
    const signal = withTimeout(controller.signal, LONG_MS)
    controller.abort('sayfa değişti')
    expect(signal.aborted).toBe(true)
    expect(signal.reason).toBe('sayfa değişti')
  })

  it('AbortSignal.timeout olmayan tarayıcıda da süre dolunca kesilir', async () => {
    vi.stubGlobal('AbortSignal', {})
    const signal = withTimeout(undefined, 10)
    expect(signal.aborted).toBe(false)
    await waitForAbort(signal)
    expect((signal.reason as DOMException).name).toBe('TimeoutError')
  })

  it('AbortSignal.any olmayan tarayıcıda çağıranın sinyali kullanılır', () => {
    const { signal } = new AbortController()
    vi.stubGlobal('AbortSignal', { timeout: () => new AbortController().signal })
    expect(withTimeout(signal, LONG_MS)).toBe(signal)
  })
})
