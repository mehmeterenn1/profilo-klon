/**
 * Favori ürünler (ürün kimlikleri). Misafirde localStorage'da, oturum açılınca Firestore favorites/{uid}
 * ile birleştirilip senkron tutulur (plugins/persistence.client.ts).
 */
export const useFavoritesStore = defineStore('favorites', () => {
  const ids = ref<string[]>([])
  /** localStorage'dan yükleme tamamlandı mı */
  const hydrated = ref(false)

  const count = computed(() => ids.value.length)

  function has(id: string): boolean {
    return ids.value.includes(id)
  }

  function add(id: string): void {
    if (!id || has(id)) return
    ids.value = [id, ...ids.value]
  }

  function remove(id: string): void {
    ids.value = ids.value.filter((entry) => entry !== id)
  }

  /** Favori durumunu değiştirir; yeni durumu döndürür (true = favorilerde) */
  function toggle(id: string): boolean {
    if (has(id)) {
      remove(id)
      return false
    }
    add(id)
    return true
  }

  function clear(): void {
    ids.value = []
  }

  function replaceAll(next: string[]): void {
    ids.value = [...new Set(next.filter((id) => typeof id === 'string' && id.trim() !== ''))]
  }

  return { ids, hydrated, count, has, add, remove, toggle, clear, replaceAll }
})
