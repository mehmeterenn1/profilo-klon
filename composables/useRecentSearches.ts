import { STORAGE_KEYS } from '~/utils/constants'

const MAX_RECENT_SEARCHES = 6
const MAX_QUERY_LENGTH = 100

function normalize(query: string): string {
  return query.trim().replace(/\s+/g, ' ').slice(0, MAX_QUERY_LENGTH)
}

function sameQuery(a: string, b: string): boolean {
  return a.toLocaleLowerCase('tr-TR') === b.toLocaleLowerCase('tr-TR')
}

function readStored(): string[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEYS.recentSearches)
    const parsed: unknown = raw ? JSON.parse(raw) : []
    if (!Array.isArray(parsed)) return []
    const entries: unknown[] = parsed
    const result: string[] = []
    for (const entry of entries) {
      if (typeof entry !== 'string') continue
      const query = normalize(entry)
      if (query && !result.some((existing) => sameQuery(existing, query))) result.push(query)
    }
    return result.slice(0, MAX_RECENT_SEARCHES)
  } catch {
    return []
  }
}

function writeStored(items: string[]): void {
  try {
    window.localStorage.setItem(STORAGE_KEYS.recentSearches, JSON.stringify(items))
  } catch {
    // Depolama kapalı olabilir (gizli mod) — liste yalnızca bu oturumda tutulur.
  }
}

/**
 * Son aramalar (localStorage, en fazla 6, en yeni önce; büyük/küçük harf duyarsız tekilleştirme).
 * Hidrasyon uyumsuzluğu olmaması için liste, hidrasyon tamamlandıktan sonra yüklenir.
 */
export function useRecentSearches() {
  const items = useState<string[]>('recent-searches', () => [])
  const loaded = useState<boolean>('recent-searches-loaded', () => false)

  function ensureLoaded(): void {
    if (import.meta.server || loaded.value) return
    loaded.value = true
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
