import type { Address, AddressInput } from '~/types'
import { loadAddressService, mapFirestoreError } from '~/services/firebase-shared'
import { normalizeAddressInput, sortAddresses } from '~/utils/address'

const LOGIN_REQUIRED_MESSAGE = 'Adreslerinizi yönetmek için giriş yapmalısınız.'

/**
 * Kullanıcının adres defteri (Firestore addresses). Liste bileşenler arasında paylaşılır
 * (AddressFormModal kaydedince hesap sayfası ve ödeme adımı güncellenir) ve kullanıcı değişince sıfırlanır.
 *
 * `load()` hata fırlatmaz (`error` dolar). `create/update/remove/setDefault` hata durumunda
 * Türkçe mesajlı Error fırlatır (çağıran toast gösterir). `error` örnek başına TEK alandır ve son işlemin hatasını
 * tutar: liste yükleme hatasını ayrı göstermek isteyen sayfa `load()` sonrasındaki değeri kendisi saklar.
 * `create` aynı içerikte kayıtlı adres varsa yenisini açmaz, mevcut adresi döndürür (zaman aşımı sonrası yeniden deneme).
 */
export function useAddresses() {
  const auth = useAuthStore()
  const state = useState<{ uid: string | null; items: Address[] }>('account-addresses', () => ({ uid: null, items: [] }))
  const loading = ref(false)
  const error = ref<string | null>(null)

  const addresses = computed<Address[]>(() => (state.value.uid === (auth.user?.uid ?? null) ? state.value.items : []))
  const defaultAddress = computed<Address | null>(
    () => addresses.value.find((address) => address.isDefault) ?? addresses.value[0] ?? null,
  )

  function setItems(uid: string, items: Address[]): void {
    state.value = { uid, items: sortAddresses(items) }
  }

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
        const { listAddresses } = await loadAddressService()
        setItems(uid, await listAddresses(uid))
      }, 'Adresleriniz yüklenemedi. Lütfen tekrar deneyin.')
    } catch {
      // Hata `error` ref'ine yazıldı; liste sayfası mesajı gösterir.
    }
  }

  function create(input: AddressInput): Promise<Address> {
    return run(async (uid) => {
      const { createAddress } = await loadAddressService()
      const created = await createAddress(uid, input)
      // Servis aynı içerikteki mevcut adresi döndürmüş olabilir (yinelenen kayıt önleme) → listede iki kez yer almaz.
      const others = (state.value.uid === uid ? state.value.items : [])
        .filter((address) => address.id !== created.id)
        .map((address) => (created.isDefault ? { ...address, isDefault: false } : address))
      setItems(uid, [created, ...others])
      return created
    }, 'Adres kaydedilemedi. Lütfen tekrar deneyin.')
  }

  function update(id: string, input: AddressInput): Promise<void> {
    return run(async (uid) => {
      const { updateAddress } = await loadAddressService()
      await updateAddress(id, input)
      const saved = normalizeAddressInput(input)
      const items = (state.value.uid === uid ? state.value.items : []).map((address) => {
        if (address.id === id) return { ...address, ...saved }
        return saved.isDefault ? { ...address, isDefault: false } : address
      })
      setItems(uid, items)
    }, 'Adres güncellenemedi. Lütfen tekrar deneyin.')
  }

  function setDefault(id: string): Promise<void> {
    return run(async (uid) => {
      const { setDefaultAddress } = await loadAddressService()
      await setDefaultAddress(uid, id)
      const items = (state.value.uid === uid ? state.value.items : []).map((address) => ({
        ...address,
        isDefault: address.id === id,
      }))
      setItems(uid, items)
    }, 'Varsayılan adres değiştirilemedi. Lütfen tekrar deneyin.')
  }

  /** Adresi siler; silinen varsayılan adresse en yeni adres varsayılan yapılır */
  function remove(id: string): Promise<void> {
    return run(async (uid) => {
      const { deleteAddress, setDefaultAddress } = await loadAddressService()
      const current = state.value.uid === uid ? state.value.items : []
      const removed = current.find((address) => address.id === id)
      await deleteAddress(id)
      let rest = current.filter((address) => address.id !== id)
      const nextDefault = removed?.isDefault ? sortAddresses(rest)[0] : undefined
      if (nextDefault) {
        try {
          await setDefaultAddress(uid, nextDefault.id)
          rest = rest.map((address) => ({ ...address, isDefault: address.id === nextDefault.id }))
        } catch (cause) {
          console.warn('[addresses] Yeni varsayılan adres atanamadı:', cause)
        }
      }
      setItems(uid, rest)
    }, 'Adres silinemedi. Lütfen tekrar deneyin.')
  }

  return { addresses, defaultAddress, loading, error, load, create, update, remove, setDefault }
}
