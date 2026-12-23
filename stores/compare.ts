/**
 * Karşılaştırma listesi (en fazla MAX_COMPARE_ITEMS = 3 ürün). Yalnızca localStorage'da tutulur.
 */
import { MAX_COMPARE_ITEMS } from '~/utils/constants'

export const useCompareStore = defineStore('compare', () => {
  const ids = ref<string[]>([])
  /** localStorage'dan yükleme tamamlandı mı */
  const hydrated = ref(false)

  const count = computed(() => ids.value.length)
  const isFull = computed(() => ids.value.length >= MAX_COMPARE_ITEMS)

  function has(id: string): boolean {
    return ids.value.includes(id)
  }

  function remove(id: string): void {
    ids.value = ids.value.filter((entry) => entry !== id)
  }

  /** Listeye ekler/çıkarır; liste doluysa 'limit' döner (eklenmez) */
  function toggle(id: string): 'added' | 'removed' | 'limit' {
    if (has(id)) {
      remove(id)
      return 'removed'
    }
    if (isFull.value) return 'limit'
    ids.value = [...ids.value, id]
    return 'added'
  }

  function clear(): void {
    ids.value = []
  }

  function replaceAll(next: string[]): void {
    ids.value = [...new Set(next.filter((id) => typeof id === 'string' && id.trim() !== ''))].slice(0, MAX_COMPARE_ITEMS)
  }

  return { ids, hydrated, count, isFull, has, toggle, remove, clear, replaceAll }
})
