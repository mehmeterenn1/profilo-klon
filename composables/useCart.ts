import type { ProductSummary } from '~/types'
import { getMaxCartQuantity } from '~/utils/cart'

/**
 * Sepet işlemleri + kullanıcı geri bildirimi (toast, mini sepet çekmecesi).
 * Organizmalar sepet durumunu `store` üzerinden okur (store.items, store.totals, store.itemCount …).
 */
export function useCart() {
  const store = useCartStore()
  const ui = useUiStore()
  const toast = useToast()
  const { isMobile } = useBreakpoint()

  /**
   * Ürünü sepete ekler ve mini sepeti açar. Mobilde başarı bildirimi gösterilmez: tam ekran çekmece aynı bilgiyi ve
   * "Sepete Git" düğmesini verir, bildirim kargo satırını örterdi.
   */
  function add(product: ProductSummary, quantity = 1): void {
    const maxQuantity = getMaxCartQuantity(product)
    if (maxQuantity === 0) {
      toast.error('Bu ürün şu anda stokta bulunmuyor.')
      return
    }
    const { added, limited } = store.addItem(product, quantity)
    const limitMessage = `Bu üründen en fazla ${maxQuantity} adet ekleyebilirsiniz.`
    if (added === 0) {
      toast.warning(limitMessage)
      return
    }
    if (limited) {
      toast.warning(`${added} adet sepetinize eklendi. ${limitMessage}`)
    } else if (!isMobile.value) {
      toast.show({
        type: 'success',
        message: 'Ürün sepetinize eklendi',
        action: { label: 'Sepete git', to: '/cart' },
      })
    }
    ui.openDrawer('miniCart')
  }

  function remove(id: string): void {
    if (!store.hasItem(id)) return
    store.removeItem(id)
    toast.info('Ürün sepetinizden çıkarıldı.')
  }

  function updateQuantity(id: string, quantity: number): void {
    store.updateQuantity(id, quantity)
  }

  return { add, remove, updateQuantity, store }
}
