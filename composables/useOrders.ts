import type { Order } from '~/types'
import { loadOrderService, mapFirestoreError } from '~/services/firebase-shared'

/**
 * Kullanıcının siparişleri (Firestore orders, en yeni önce).
 * `load()` ve `getById()` hata fırlatmaz; hata mesajı `error` ref'ine yazılır.
 */
export function useOrders() {
  const auth = useAuthStore()
  const orders = ref<Order[]>([])
  const loading = ref(false)
  const error = ref<string | null>(null)

  async function currentUid(): Promise<string | null> {
    await auth.waitForInit()
    return auth.user?.uid ?? null
  }

  async function load(): Promise<void> {
    loading.value = true
    error.value = null
    try {
      const uid = await currentUid()
      if (!uid) {
        orders.value = []
        error.value = 'Siparişlerinizi görmek için giriş yapmalısınız.'
        return
      }
      const { listOrders } = await loadOrderService()
      orders.value = await listOrders(uid)
    } catch (cause) {
      error.value = mapFirestoreError(cause, 'Siparişleriniz yüklenemedi. Lütfen tekrar deneyin.')
    } finally {
      loading.value = false
    }
  }

  /** Tek sipariş; bulunamazsa veya kullanıcıya ait değilse null */
  async function getById(id: string): Promise<Order | null> {
    const cached = orders.value.find((order) => order.id === id)
    if (cached) return cached
    loading.value = true
    error.value = null
    try {
      const uid = await currentUid()
      if (!uid) {
        error.value = 'Sipariş detayını görmek için giriş yapmalısınız.'
        return null
      }
      const { getOrder } = await loadOrderService()
      const order = await getOrder(id)
      return order && order.userId === uid ? order : null
    } catch (cause) {
      error.value = mapFirestoreError(cause, 'Sipariş bilgileri yüklenemedi. Lütfen tekrar deneyin.')
      return null
    } finally {
      loading.value = false
    }
  }

  return { orders, loading, error, load, getById }
}
