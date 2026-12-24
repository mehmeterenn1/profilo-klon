/**
 * Durum kalıcılığı (yalnızca istemci):
 *  - Sepet, favoriler, karşılaştırma → localStorage (STORAGE_KEYS); ödeme akışı → sessionStorage ('profilo:checkout')
 *  - SSR ile gelen sayfalarda store'lar Vue hidrasyonu TAMAMEN bittikten sonra (`app:suspense:resolve`) doldurulur;
 *    böylece sunucu HTML'i ile hidrasyon çizimi aynı kalır. (`app:mounted` yeterli değildir: `await useAsyncData`
 *    kullanan async sayfaların Suspense hidrasyonu ondan SONRA biter → favori/karşılaştırma/sepet durumuna bağlı
 *    öğelerde "Hydration mismatch" olur.) SSR'sız (CSR) rotalarda hemen yapılır.
 *  - Oturum açılınca Firestore'daki sepet/favoriler yerel misafir verisiyle birleştirilir (sepet adetleri toplanır,
 *    ürün başına en fazla 5; favoriler birleşim) ve hesaba yazılır; oturum açıkken değişiklikler 600 ms debounce ile
 *    Firestore'a kaydedilir. Çıkışta yerel sepet ve favoriler temizlenir.
 *  - Firestore hataları kullanıcıyı engellemez (console.warn); yerel durum her zaman çalışır.
 *  - Sepet/favori servisleri (Firebase SDK'sı) yalnız oturum açıkken, ilk senkronda dinamik yüklenir.
 *  - Son görüntülenen ürünler (catalog.recentlyViewed, arama katmanında listelenir): ürün detayı her açıldığında
 *    (`page:finish`; SSR ile gelen ilk sayfada hidrasyondan sonra) kod başa eklenir; 404 hata sayfası sayılmaz.
 *
 * 'profilo:sync-state' = { uid, cartDirty, favoritesDirty }: yerel verinin hangi hesaba ait olduğunu ve
 * henüz Firestore'a yazılmamış değişiklik olup olmadığını tutar (sayfa yenilenince sepetin iki katına
 * çıkmasını ve oturumu kapanmış kullanıcının verisinin cihazda kalmasını önler).
 */
import type { CartItem, CheckoutStep, Coupon, ShippingMethod, ShippingMethodId } from '~/types'
// Yalnız tip: derlemede silinir (servis modülleri Firebase SDK'sını içerir, ilk sayfa paketine girmemeli).
import type { loadCart } from '~/services/cart.service'
import { loadCartService, loadFavoritesService } from '~/services/firebase-shared'
import { readAddressSnapshot } from '~/utils/address'
import { mergeCartItems, parseCartItems, parseCoupon } from '~/utils/cart'
import { STORAGE_KEYS } from '~/utils/constants'

const CHECKOUT_KEY = 'profilo:checkout'
const SYNC_STATE_KEY = 'profilo:sync-state'
const SYNC_DEBOUNCE_MS = 600

const CHECKOUT_STEPS: readonly CheckoutStep[] = ['address', 'shipping', 'payment']
const SHIPPING_METHOD_IDS: readonly ShippingMethodId[] = ['standard', 'express', 'scheduled']

interface SyncState {
  /** Yerel sepet/favorilerin ait olduğu hesap (misafir verisi: null) */
  uid: string | null
  cartDirty: boolean
  favoritesDirty: boolean
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function readJson(storage: Storage, key: string): unknown {
  try {
    const raw = storage.getItem(key)
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}

function writeJson(storage: Storage, key: string, value: unknown): void {
  try {
    storage.setItem(key, JSON.stringify(value))
  } catch {
    // Depolama kapalı/dolu (gizli mod, kota) — durum yalnızca bellekte tutulur.
  }
}

function readIds(key: string): string[] {
  const value = readJson(window.localStorage, key)
  if (!Array.isArray(value)) return []
  const entries: unknown[] = value
  return [...new Set(entries.filter((entry): entry is string => typeof entry === 'string' && entry.trim() !== ''))]
}

function readSyncState(): SyncState {
  const value = readJson(window.localStorage, SYNC_STATE_KEY)
  if (!isRecord(value)) return { uid: null, cartDirty: false, favoritesDirty: false }
  return {
    uid: typeof value.uid === 'string' && value.uid !== '' ? value.uid : null,
    cartDirty: value.cartDirty === true,
    favoritesDirty: value.favoritesDirty === true,
  }
}

function writeSyncState(state: SyncState): void {
  writeJson(window.localStorage, SYNC_STATE_KEY, state)
}

function updateSyncState(patch: Partial<SyncState>): void {
  writeSyncState({ ...readSyncState(), ...patch })
}

function readShippingMethod(value: unknown): ShippingMethod | null {
  if (!isRecord(value)) return null
  const id = SHIPPING_METHOD_IDS.find((entry) => entry === value.id)
  if (!id || typeof value.label !== 'string' || typeof value.price !== 'number' || !Number.isFinite(value.price)) return null
  return {
    id,
    label: value.label,
    description: typeof value.description === 'string' ? value.description : '',
    price: value.price,
    freeOver: typeof value.freeOver === 'number' && Number.isFinite(value.freeOver) ? value.freeOver : null,
    estimatedDays: typeof value.estimatedDays === 'string' ? value.estimatedDays : '',
  }
}

function cartSignature(items: readonly CartItem[], couponCode: string | null): string {
  return JSON.stringify({ items, couponCode })
}

function idsSignature(ids: readonly string[]): string {
  return JSON.stringify([...ids].sort())
}

export default defineNuxtPlugin({
  name: 'profilo:persistence',
  setup(nuxtApp) {
    // Store'lar Nuxt bağlamı varken (eklenti kurulumu sırasında) oluşturulur.
    const auth = useAuthStore()
    const cart = useCartStore()
    const favorites = useFavoritesStore()
    const compare = useCompareStore()
    const checkout = useCheckoutStore()
    const catalog = useCatalogStore()

    // ── yerel okuma/yazma ────────────────────────────────────────────────────
    function readLocalCart(): { items: CartItem[]; coupon: Coupon | null } {
      const stored = readJson(window.localStorage, STORAGE_KEYS.cart)
      if (!isRecord(stored)) return { items: [], coupon: null }
      const couponCode = typeof stored.couponCode === 'string' ? stored.couponCode : null
      const coupon = parseCoupon(readJson(window.localStorage, STORAGE_KEYS.coupon))
      return {
        items: parseCartItems(stored.items),
        coupon: coupon && couponCode && coupon.code === couponCode ? coupon : null,
      }
    }

    function writeLocalCart(): void {
      const couponCode = cart.coupon?.code ?? null
      writeJson(window.localStorage, STORAGE_KEYS.cart, { items: cart.items, couponCode })
      if (cart.coupon) writeJson(window.localStorage, STORAGE_KEYS.coupon, cart.coupon)
      else {
        try {
          window.localStorage.removeItem(STORAGE_KEYS.coupon)
        } catch {
          // yok say
        }
      }
    }

    function restoreCheckout(): void {
      const stored = readJson(window.sessionStorage, CHECKOUT_KEY)
      if (!isRecord(stored)) return
      const shipping = readAddressSnapshot(stored.shippingAddress)
      const billing = readAddressSnapshot(stored.billingAddress)
      checkout.shippingAddress = shipping
      checkout.billingAddress = billing
      checkout.billingSameAsShipping = stored.billingSameAsShipping !== false || billing === null
      checkout.shippingMethod = readShippingMethod(stored.shippingMethod)
      const installments = Number(stored.installments)
      checkout.installments = Number.isInteger(installments) && installments >= 1 ? installments : 1
      const completed: unknown[] = Array.isArray(stored.completed) ? stored.completed : []
      checkout.completed = CHECKOUT_STEPS.filter((step) => completed.includes(step))
      checkout.lastOrderId = typeof stored.lastOrderId === 'string' && stored.lastOrderId ? stored.lastOrderId : null
    }

    function writeCheckout(): void {
      writeJson(window.sessionStorage, CHECKOUT_KEY, {
        shippingAddress: checkout.shippingAddress,
        billingAddress: checkout.billingAddress,
        billingSameAsShipping: checkout.billingSameAsShipping,
        shippingMethod: checkout.shippingMethod,
        installments: checkout.installments,
        completed: checkout.completed,
        lastOrderId: checkout.lastOrderId,
      })
    }

    // ── Firestore senkronu ───────────────────────────────────────────────────
    /** Senkronun yapıldığı hesap (birleştirme tamamlanınca atanır) */
    let activeUid: string | null = null
    let sessionToken = 0
    /** Firestore'da olduğu bilinen son durumun imzası */
    let syncedCartSignature: string | null = null
    let syncedFavoritesSignature: string | null = null
    let cartTimer: ReturnType<typeof setTimeout> | undefined
    let favoritesTimer: ReturnType<typeof setTimeout> | undefined
    let cartQueue: Promise<void> = Promise.resolve()
    let favoritesQueue: Promise<void> = Promise.resolve()

    function currentCartSignature(): string {
      return cartSignature(cart.items, cart.coupon?.code ?? null)
    }

    function cancelTimers(): void {
      if (cartTimer !== undefined) clearTimeout(cartTimer)
      if (favoritesTimer !== undefined) clearTimeout(favoritesTimer)
      cartTimer = undefined
      favoritesTimer = undefined
    }

    function pushCart(): Promise<void> {
      if (cartTimer !== undefined) clearTimeout(cartTimer)
      cartTimer = undefined
      cartQueue = cartQueue.then(async () => {
        const uid = activeUid
        if (!uid) return
        const items: CartItem[] = JSON.parse(JSON.stringify(cart.items))
        const couponCode = cart.coupon?.code ?? null
        const signature = cartSignature(items, couponCode)
        if (signature !== syncedCartSignature) {
          try {
            const { saveCart } = await loadCartService()
            await saveCart(uid, items, couponCode)
          } catch (error) {
            console.warn('[persistence] Sepet hesabınıza kaydedilemedi (yerel sepet korunuyor):', error)
            return
          }
          if (activeUid !== uid) return
          syncedCartSignature = signature
        }
        if (currentCartSignature() === signature) updateSyncState({ cartDirty: false })
      })
      return cartQueue
    }

    function pushFavorites(): Promise<void> {
      if (favoritesTimer !== undefined) clearTimeout(favoritesTimer)
      favoritesTimer = undefined
      favoritesQueue = favoritesQueue.then(async () => {
        const uid = activeUid
        if (!uid) return
        const ids = [...favorites.ids]
        const signature = idsSignature(ids)
        if (signature !== syncedFavoritesSignature) {
          try {
            const { saveFavorites } = await loadFavoritesService()
            await saveFavorites(uid, ids)
          } catch (error) {
            console.warn('[persistence] Favoriler hesabınıza kaydedilemedi (yerel liste korunuyor):', error)
            return
          }
          if (activeUid !== uid) return
          syncedFavoritesSignature = signature
        }
        if (idsSignature(favorites.ids) === signature) updateSyncState({ favoritesDirty: false })
      })
      return favoritesQueue
    }

    function onCartChanged(): void {
      writeLocalCart()
      if (activeUid) {
        if (currentCartSignature() === syncedCartSignature) return
        updateSyncState({ cartDirty: true })
        if (cartTimer !== undefined) clearTimeout(cartTimer)
        cartTimer = setTimeout(() => void pushCart(), SYNC_DEBOUNCE_MS)
      } else if (readSyncState().uid !== null) {
        // Hesaba ait yerel sepet, oturum doğrulanırken değişti → sonraki senkronda yerel sürüm esas alınır.
        updateSyncState({ cartDirty: true })
      }
    }

    function onFavoritesChanged(): void {
      writeJson(window.localStorage, STORAGE_KEYS.favorites, favorites.ids)
      if (activeUid) {
        if (idsSignature(favorites.ids) === syncedFavoritesSignature) return
        updateSyncState({ favoritesDirty: true })
        if (favoritesTimer !== undefined) clearTimeout(favoritesTimer)
        favoritesTimer = setTimeout(() => void pushFavorites(), SYNC_DEBOUNCE_MS)
      } else if (readSyncState().uid !== null) {
        updateSyncState({ favoritesDirty: true })
      }
    }

    /** Oturum kapandı (veya süresi doldu): hesaba ait veriler cihazdan silinir */
    function onSignedOut(): void {
      const sync = readSyncState()
      if (sync.uid !== null) {
        cart.clear()
        favorites.clear()
        checkout.reset()
        checkout.lastOrderId = null
      }
      writeSyncState({ uid: null, cartDirty: false, favoritesDirty: false })
    }

    /** Oturum açıldı: Firestore verisi yüklenir, yerel veriyle birleştirilir ve hesaba yazılır */
    async function onSignedIn(uid: string, token: number): Promise<void> {
      let remote: [Awaited<ReturnType<typeof loadCart>>, string[]]
      try {
        const [cartService, favoritesService] = await Promise.all([loadCartService(), loadFavoritesService()])
        remote = await Promise.all([cartService.loadCart(uid), favoritesService.loadFavorites(uid)])
      } catch (error) {
        // Firestore'a ulaşılamadı: yerel durumla devam edilir, bu oturumda hesaba yazılmaz.
        console.warn('[persistence] Hesaptaki sepet/favoriler yüklenemedi; yalnızca yerel veriler kullanılıyor:', error)
        return
      }
      if (token !== sessionToken) return
      const [remoteCart, remoteFavorites] = remote

      const sync = readSyncState()
      const ownsLocal = sync.uid === uid
      const foreignLocal = sync.uid !== null && sync.uid !== uid

      // Sepet
      let items: CartItem[]
      let coupon: Coupon | null = cart.coupon
      if (ownsLocal) {
        const preferLocal = sync.cartDirty || remoteCart === null
        items = preferLocal ? cart.items : remoteCart?.items ?? []
        if (!preferLocal && coupon && coupon.code !== remoteCart?.couponCode) coupon = null
      } else if (foreignLocal) {
        items = remoteCart?.items ?? []
        coupon = null
      } else {
        items = remoteCart ? mergeCartItems(remoteCart.items, cart.items) : cart.items
      }

      // Favoriler
      let favoriteIds: string[]
      if (ownsLocal) favoriteIds = sync.favoritesDirty ? favorites.ids : remoteFavorites
      else if (foreignLocal) favoriteIds = remoteFavorites
      else favoriteIds = [...new Set([...favorites.ids, ...remoteFavorites])]

      cart.replaceAll(items, coupon)
      favorites.replaceAll(favoriteIds)

      activeUid = uid
      syncedCartSignature = remoteCart ? cartSignature(parseCartItems(remoteCart.items), remoteCart.couponCode) : null
      syncedFavoritesSignature = idsSignature(remoteFavorites)
      writeSyncState({
        uid,
        cartDirty: currentCartSignature() !== syncedCartSignature,
        favoritesDirty: idsSignature(favorites.ids) !== syncedFavoritesSignature,
      })
      await Promise.all([pushCart(), pushFavorites()])
    }

    function handleSession(uid: string | null): void {
      const token = ++sessionToken
      cancelTimers()
      activeUid = null
      syncedCartSignature = null
      syncedFavoritesSignature = null
      if (uid === null) {
        onSignedOut()
        return
      }
      void onSignedIn(uid, token)
    }

    // ── hidrasyon ────────────────────────────────────────────────────────────
    let hydrated = false

    function hydrate(): void {
      if (hydrated) return
      hydrated = true

      const local = readLocalCart()
      cart.replaceAll(local.items, local.coupon)
      favorites.replaceAll(readIds(STORAGE_KEYS.favorites))
      compare.replaceAll(readIds(STORAGE_KEYS.compare))
      restoreCheckout()
      catalog.loadRecentlyViewed()
      recordProductView()

      favorites.hydrated = true
      compare.hydrated = true
      cart.markHydrated()

      // Kaydetme izleyicileri hidrasyondan sonra kurulur (boş başlangıç durumu depolamayı ezmesin).
      watch(() => [cart.items, cart.coupon], onCartChanged, { deep: true })
      watch(() => favorites.ids, onFavoritesChanged, { deep: true })
      watch(() => compare.ids, (ids) => writeJson(window.localStorage, STORAGE_KEYS.compare, ids), { deep: true })
      watch(
        () => [
          checkout.shippingAddress,
          checkout.billingAddress,
          checkout.billingSameAsShipping,
          checkout.shippingMethod,
          checkout.installments,
          checkout.completed,
          checkout.lastOrderId,
        ],
        writeCheckout,
        { deep: true },
      )

      // Oturum durumu: 'authenticated' → uid, 'guest' → null; 'idle' / 'loading' / 'unavailable' → beklenir.
      watch(
        () => {
          if (auth.status === 'authenticated') return auth.user?.uid ?? undefined
          if (auth.status === 'guest') return null
          return undefined
        },
        (uid) => {
          if (uid !== undefined) handleSession(uid)
        },
        { immediate: true },
      )

      // Diğer sekmelerdeki değişiklikler (aynı tarayıcı) bu sekmeye yansıtılır.
      window.addEventListener('storage', (event) => {
        if (event.storageArea !== window.localStorage) return
        if (event.key === STORAGE_KEYS.cart || event.key === STORAGE_KEYS.coupon) {
          const next = readLocalCart()
          cart.replaceAll(next.items, next.coupon)
        } else if (event.key === STORAGE_KEYS.favorites) {
          favorites.replaceAll(readIds(STORAGE_KEYS.favorites))
        } else if (event.key === STORAGE_KEYS.compare) {
          compare.replaceAll(readIds(STORAGE_KEYS.compare))
        }
      })

      // Sayfa kapanırken bekleyen kayıtlar hemen gönderilir (en iyi çaba; yazılamazsa "dirty" bayrağı kalır).
      window.addEventListener('pagehide', () => {
        if (cartTimer !== undefined) void pushCart()
        if (favoritesTimer !== undefined) void pushFavorites()
      })
    }

    // ── son görüntülenen ürünler ─────────────────────────────────────────────
    const router = useRouter()

    /** Ürün detayındaysak (hata sayfası değil) ürün kodunu son görüntülenenlerin başına ekler (katalogdaki gibi büyük harf) */
    function recordProductView(): void {
      const current = router.currentRoute.value
      if (current.name !== 'product-id' || nuxtApp.payload.error) return
      const raw = current.params.id
      const id = (Array.isArray(raw) ? raw[0] : raw)?.trim().toUpperCase()
      if (id) catalog.addRecentlyViewed(id)
    }

    // İlk (SSR) sayfa hydrate() içinde sayılır; sonraki her sayfa geçişi burada.
    nuxtApp.hook('page:finish', () => {
      if (hydrated) recordProductView()
    })

    // ── başlatma ─────────────────────────────────────────────────────────────
    if (nuxtApp.payload.serverRendered && nuxtApp.isHydrating) {
      // Kök + sayfa + layout Suspense'lerinin hepsi çözülünce (deferHydration sayacı 0) bir kez çağrılır.
      nuxtApp.hooks.hookOnce('app:suspense:resolve', hydrate)
    } else {
      hydrate()
    }
  },
})
