import { customRef, onScopeDispose, watch, type Ref } from 'vue'

/**
 * Kaynak ref'in gecikmeli (debounce) kopyası: kaynak `delay` ms boyunca değişmeden kalınca güncellenir.
 * Örn. arama kutusu → öneri isteği: `const debouncedQuery = useDebouncedRef(query, 300)`.
 * Bekleyen zamanlayıcı, çağıran bileşen/kapsam yok edilince temizlenir.
 */
export function useDebouncedRef<T>(source: Ref<T>, delay = 300): Ref<T> {
  let current = source.value
  let timer: ReturnType<typeof setTimeout> | undefined

  const debounced = customRef<T>((track, trigger) => ({
    get() {
      track()
      return current
    },
    set(value) {
      current = value
      trigger()
    },
  }))

  function clear(): void {
    if (timer !== undefined) {
      clearTimeout(timer)
      timer = undefined
    }
  }

  watch(source, (value) => {
    clear()
    if (delay <= 0) {
      debounced.value = value
      return
    }
    timer = setTimeout(() => {
      timer = undefined
      debounced.value = value
    }, delay)
  })

  onScopeDispose(clear)

  return debounced
}
