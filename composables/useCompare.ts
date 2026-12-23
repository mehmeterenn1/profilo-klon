import type { ProductSummary } from '~/types'
import { MAX_COMPARE_ITEMS } from '~/utils/constants'

/**
 * Karşılaştırma listesi işlemleri + bildirim (en fazla MAX_COMPARE_ITEMS = 3 ürün).
 * Liste doluyken eklenmek istenirse uyarı gösterilir; CompareBar organizması listeyi alt çubukta gösterir.
 */
export function useCompare() {
  const store = useCompareStore()
  const toast = useToast()

  const count = computed(() => store.count)
  const isFull = computed(() => store.isFull)

  function isCompared(id: string): boolean {
    return store.has(id)
  }

  function toggle(product: Pick<ProductSummary, 'id'>): void {
    const result = store.toggle(product.id)
    if (result === 'limit') {
      toast.warning(
        `En fazla ${MAX_COMPARE_ITEMS} ürünü karşılaştırabilirsiniz. Yeni ürün eklemek için listeden bir ürünü çıkarın.`,
      )
    } else if (result === 'added') {
      toast.show({
        type: 'success',
        message: 'Ürün karşılaştırma listesine eklendi.',
        action: { label: 'Karşılaştır', to: '/compare' },
      })
    } else {
      toast.info('Ürün karşılaştırma listesinden çıkarıldı.')
    }
  }

  return { isCompared, toggle, count, isFull, store }
}
