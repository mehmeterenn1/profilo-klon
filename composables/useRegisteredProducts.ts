import type { RegisteredProduct, RegisteredProductInput } from '~/types'
import { loadRegisteredProductService, mapFirestoreError } from '~/services/firebase-shared'

const LOGIN_REQUIRED_MESSAGE = 'Ürünlerinizi yönetmek için giriş yapmalısınız.'

/**
 * Kullanıcının hesabına kaydettiği ürünler (Firestore users/{uid}.registeredProducts). Liste bileşenler arasında
 * paylaşılır (ProductRegistrationForm ekleyince sayfa güncellenir) ve kullanıcı değişince sıfırlanır.
 *
 * `load()` hata fırlatmaz (`error` dolar). `add/remove` hata durumunda Türkçe mesajlı Error fırlatır; ikisi de listeyi
 * sunucudaki son hâliyle değiştirir. `add` ürün zaten kayıtlıysa `false` döner. `error` örnek başına TEK alandır ve son
 * işlemin hatasını tutar: liste yükleme hatasını ayrı göstermek isteyen sayfa `load()` sonrasındaki değeri kendisi saklar.
 */
export function useRegisteredProducts() {
  const auth = useAuthStore()
  const state = useState<{ uid: string | null; items: RegisteredProduct[] }>('account-registered-products', () => ({
    uid: null,
    items: [],
  }))
  const loading = ref(false)
  const error = ref<string | null>(null)

  const products = computed<RegisteredProduct[]>(() =>
    state.value.uid === (auth.user?.uid ?? null) ? state.value.items : [],
  )

  async function requireUid(): Promise<string> {
    await auth.waitForInit()
    const uid = auth.user?.uid
    if (!uid) throw new Error(LOGIN_REQUIRED_MESSAGE)
    return uid
  }

  async function run<R>(task: (uid: string) => Promise<R>, fallback: string): Promise<R> {
    loading.value = true
    error.value = null
    try {
      const uid = await requireUid()
      return await task(uid)
    } catch (cause) {
      const message = cause instanceof Error && cause.message === LOGIN_REQUIRED_MESSAGE
        ? LOGIN_REQUIRED_MESSAGE
        : mapFirestoreError(cause, fallback)
      error.value = message
      throw new Error(message)
    } finally {
      loading.value = false
    }
  }

  async function load(): Promise<void> {
    try {
      await run(async (uid) => {
        const { listRegisteredProducts } = await loadRegisteredProductService()
        const before = state.value
        const items = await listRegisteredProducts(uid)
        // Yanıt beklenirken ürün eklendi ya da kaldırıldıysa listedeki daha yenidir
        if (state.value === before) state.value = { uid, items }
      }, 'Ürünleriniz yüklenemedi. Lütfen tekrar deneyin.')
    } catch {
      // Hata `error` ref'ine yazıldı; sayfa mesajı gösterir.
    }
  }

  function add(input: RegisteredProductInput): Promise<boolean> {
    return run(async (uid) => {
      const { addRegisteredProduct } = await loadRegisteredProductService()
      const { products: items, added } = await addRegisteredProduct(uid, input)
      state.value = { uid, items }
      return added
    }, 'Ürününüz kaydedilemedi. Lütfen tekrar deneyin.')
  }

  function remove(productId: string): Promise<void> {
    return run(async (uid) => {
      const { removeRegisteredProduct } = await loadRegisteredProductService()
      state.value = { uid, items: await removeRegisteredProduct(uid, productId) }
    }, 'Ürününüz kaldırılamadı. Lütfen tekrar deneyin.')
  }

  return { products, loading, error, load, add, remove }
}
