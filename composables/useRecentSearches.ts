import { STORAGE_KEYS } from '~/utils/constants'

/** Profilo "Geçmiş aramalarınız" en çok 6 terim gösterir */
const MAX_RECENT_SEARCHES = 6
const MAX_QUERY_LENGTH = 100

function normalize(query: string): string {
  return query.trim().replace(/\s+/g, ' ').slice(0, MAX_QUERY_LENGTH)
}

function sameQuery(a: string, b: string): boolean {
  return a.toLocaleLowerCase('tr-TR') === b.toLocaleLowerCase('tr-TR')
}

/** Kayıtlı değeri doğrular: yalnız string öğeler, normalize + büyük/küçük harf duyarsız tekil, en çok 6 */
function sanitize(value: unknown): string[] {
  if (!Array.isArray(value)) return []
  const entries: unknown[] = value
  const result: string[] = []
  for (const entry of entries) {
    if (typeof entry !== 'string') continue
    const query = normalize(entry)
    if (query && !result.some((existing) => sameQuery(existing, query))) result.push(query)
  }
  return result.slice(0, MAX_RECENT_SEARCHES)
}

function readStored(): string[] {
  try {
    const raw = window.sessionStorage.getItem(STORAGE_KEYS.recentSearches)
    return raw ? sanitize(JSON.parse(raw)) : []
  } catch {
    // Bozuk JSON ya da depolama kapalı (gizli mod / engelli çerezler) → boş liste
    return []
  }
}

function writeStored(items: string[]): void {
  try {
    if (items.length === 0) window.sessionStorage.removeItem(STORAGE_KEYS.recentSearches)
    else window.sessionStorage.setItem(STORAGE_KEYS.recentSearches, JSON.stringify(items))
  } catch {
    // Depolama kapalı olabilir — liste yalnızca bu sayfa yüklemesi boyunca bellekte tutulur.
  }
}

/** Klonun önceki sürümleri listeyi localStorage'da (kalıcı) tutuyordu: kalan kayıt bir kez silinir */
function removeLegacyCopy(): void {
  try {
    window.localStorage.removeItem(STORAGE_KEYS.recentSearches)
  } catch {
    // Depolama kapalı: silinecek kayıt da yoktur
  }
}

/**
 * Son aramalar — Profilo gibi sekmeye özgü (sessionStorage; sekme kapanınca silinir), en fazla 6, en yeni önce;
 * büyük/küçük harf duyarsız tekilleştirme. Okunan veri doğrulanır (dizi değilse / string olmayan öğeler atılır).
 * Hidrasyon uyumsuzluğu olmaması için liste yalnız istemcide ve hidrasyon tamamlandıktan sonra yüklenir
 * (SSR ve ilk çizimde boş liste).
 */
export function useRecentSearches() {
  const items = useState<string[]>('recent-searches', () => [])
  const loaded = useState<boolean>('recent-searches-loaded', () => false)

  function ensureLoaded(): void {
    if (import.meta.server || loaded.value) return
    loaded.value = true
    removeLegacyCopy()
    items.value = readStored()
  }

  if (import.meta.client && !loaded.value) {
    const nuxtApp = useNuxtApp()
    if (!nuxtApp.isHydrating) ensureLoaded()
    else if (getCurrentInstance()) onMounted(ensureLoaded)
    else onNuxtReady(ensureLoaded)
  }

  function save(next: string[]): void {
    items.value = next
    if (import.meta.client) writeStored(next)
  }

  function add(q: string): void {
    const query = normalize(q)
    if (!query) return
    ensureLoaded()
    save([query, ...items.value.filter((entry) => !sameQuery(entry, query))].slice(0, MAX_RECENT_SEARCHES))
  }

  function remove(q: string): void {
    ensureLoaded()
    save(items.value.filter((entry) => !sameQuery(entry, q)))
  }

  function clear(): void {
    ensureLoaded()
    save([])
  }

  return { items, add, remove, clear }
}
