import type { ProductSummary } from '~/types'

/**
 * Favori işlemleri + bildirim. Misafir kullanıcının favorileri cihazda tutulur,
 * giriş yapınca hesapla birleştirilir (plugins/persistence.client.ts).
 */
export function useFavorites() {
  const store = useFavoritesStore()
  const auth = useAuthStore()
  const toast = useToast()

  const count = computed(() => store.count)

  function isFavorite(id: string): boolean {
    return store.has(id)
  }

  function toggle(product: Pick<ProductSummary, 'id'>): void {
    const added = store.toggle(product.id)
    if (!added) {
      toast.info('Ürün favorilerinizden çıkarıldı.')
      return
    }
    if (auth.isLoggedIn) {
      toast.show({
        type: 'success',
        message: 'Ürün favorilerinize eklendi.',
        action: { label: 'Favorilerim', to: '/account/favorites' },
      })
    } else {
      toast.show({
        type: 'success',
        message: 'Ürün favorilerinize eklendi. Favorilerinizi tüm cihazlarınızda görmek için giriş yapın.',
        action: { label: 'Giriş yap', to: '/login' },
      })
    }
  }

  return { isFavorite, toggle, count, store }
}
