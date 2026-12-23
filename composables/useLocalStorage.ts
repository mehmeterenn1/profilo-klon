import { getCurrentInstance, getCurrentScope, onMounted, onScopeDispose, ref, toRaw, watch, type Ref } from 'vue'
import { tryUseNuxtApp } from '#app'

/**
 * localStorage'a bağlı, JSON ile serileştirilen reaktif değer.
 *
 * - SSR'da ve ilk (hidrasyon) çizimde `defaultValue` döner → sunucu/istemci çıktısı aynı kalır.
 * - Kayıtlı değer `onMounted`'da okunur; sonraki her değişiklik (iç içe mutasyonlar dahil) `watch` ile yazılır.
 * - Aynı anahtarı kullanan diğer sekmeler (`storage` olayı) ve aynı sekmedeki diğer örnekler eşitlenir.
 * - Bozuk JSON, beklenen şekle uymayan veri veya erişilemeyen depolama (gizli mod, kota) → varsayılan değer.
 * - Değer `undefined` yapılırsa anahtar silinir.
 */

export interface UseLocalStorageOptions<T> {
  /**
   * Okunan verinin beklenen tipte olduğunu doğrulayan tip koruyucu.
   * Verilmezse varsayılan değerle aynı "tür" (dizi / nesne / string / sayı / boolean) olması yeterli sayılır.
   */
  validate?: (value: unknown) => value is T
}

interface SyncEventDetail {
  key: string
  source: object
}

const SYNC_EVENT = 'profilo:local-storage'

function isSyncEventDetail(value: unknown): value is SyncEventDetail {
  return typeof value === 'object' && value !== null && 'key' in value && 'source' in value
}

function cloneValue<T>(value: T): T {
  if (value === null || typeof value !== 'object') return value
  try {
    return structuredClone(toRaw(value))
  } catch {
    return value
  }
}

/** Varsayılan doğrulama: üst düzey tür varsayılan değerle uyumlu mu? */
function matchesDefaultShape<T>(value: unknown, defaultValue: T): value is T {
  if (defaultValue === null || defaultValue === undefined) return value !== undefined
  if (Array.isArray(defaultValue)) return Array.isArray(value)
  if (typeof defaultValue === 'object') return typeof value === 'object' && value !== null && !Array.isArray(value)
  return typeof value === typeof defaultValue
}

export function useLocalStorage<T>(key: string, defaultValue: T, options: UseLocalStorageOptions<T> = {}): Ref<T> {
  // ref<T>() iç içe ref'leri açtığı (UnwrapRef) için tip burada Ref<T>'ye daraltılır; T JSON-uyumlu düz veridir.
  const state = ref(cloneValue(defaultValue)) as Ref<T>

  if (!import.meta.client) return state

  const token: object = {}
  const isValid = (value: unknown): value is T =>
    options.validate ? options.validate(value) : matchesDefaultShape(value, defaultValue)

  let ready = false

  function readStored(): void {
    let raw: string | null
    try {
      raw = window.localStorage.getItem(key)
    } catch {
      return
    }

    if (raw === null) {
      state.value = cloneValue(defaultValue)
      return
    }

    try {
      const parsed: unknown = JSON.parse(raw)
      state.value = isValid(parsed) ? parsed : cloneValue(defaultValue)
    } catch {
      state.value = cloneValue(defaultValue)
    }
  }

  function writeStored(value: T): void {
    try {
      const storage = window.localStorage
      const stored = storage.getItem(key)

      if (value === undefined) {
        if (stored === null) return
        storage.removeItem(key)
      } else {
        const serialized = JSON.stringify(value)
        if (serialized === stored) return
        // Hiç kayıt yokken varsayılanı yazmaya gerek yok
        if (stored === null && serialized === JSON.stringify(defaultValue)) return
        storage.setItem(key, serialized)
      }

      const detail: SyncEventDetail = { key, source: token }
      window.dispatchEvent(new CustomEvent(SYNC_EVENT, { detail }))
    } catch {
      // Kota dolu / depolama kapalı: değer yalnızca bellekte kalır
    }
  }

  function onStorage(event: StorageEvent): void {
    if (event.storageArea !== window.localStorage) return
    if (event.key === key || event.key === null) readStored()
  }

  function onSameTabSync(event: Event): void {
    if (!(event instanceof CustomEvent)) return
    const detail: unknown = event.detail
    if (isSyncEventDetail(detail) && detail.key === key && detail.source !== token) readStored()
  }

  function start(): void {
    if (ready) return
    readStored()
    ready = true
    window.addEventListener('storage', onStorage)
    window.addEventListener(SYNC_EVENT, onSameTabSync)
  }

  watch(
    state,
    (value) => {
      if (ready) writeStored(value)
    },
    { deep: true },
  )

  if (getCurrentInstance()) {
    onMounted(start)
  } else {
    const nuxtApp = tryUseNuxtApp()
    if (nuxtApp?.isHydrating) nuxtApp.hooks.hookOnce('app:suspense:resolve', start)
    else start()
  }

  if (getCurrentScope()) {
    onScopeDispose(() => {
      window.removeEventListener('storage', onStorage)
      window.removeEventListener(SYNC_EVENT, onSameTabSync)
    })
  }

  return state
}
