/**
 * Durum kalıcılığı (yalnızca istemci):
 *  - Sepet, favoriler, karşılaştırma → localStorage (STORAGE_KEYS); ödeme akışı → sessionStorage ('profilo:checkout')
 *  - Depolamaya her erişim getStorage() üzerinden yapılır: site verileri engelliyse (tüm çerezler kapalı; depolama
 *    özelliğini okumak bile SecurityError fırlatır) durum yalnızca bellekte tutulur, hidrasyon yine tamamlanır.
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
 *  - Diğer sekmelerdeki değişiklikler `storage` olayıyla alınır. Oturum açık sekme yalnız kendi hesabına ait
 *    (sync-state.uid = activeUid) sepet/favori değişikliğini alır (utils/persistence.ts → resolveRemoteChange): misafir
 *    sekmenin çıkış temizliği (uid null) bu sekmenin listelerini ezip hesaba boş liste yazdırmaz, sekme kendi durumunu
 *    yeniden yazar; başka hesabın verisi (o sekmede başka kullanıcı giriş yaptı) alınmaz, karşılık da yazılmaz. Yerel
 *    veri bu hesabın değilken kendi listesi değişen sekme önce sahipliği geri alır → listeler diğer hesaba karışmaz.
 *    Başka sekmeden alınan liste geri yazılmaz (depoda zaten o ya da daha yeni değer vardır): açık kalan bir misafir
 *    sekmenin geç kalan yankısı, oturum açık sekmenin yeniden yazdığı listeyi ezip hesaba boş liste kaydettirmez.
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
import { getWebStorage, resolveRemoteChange, type WebStorageKind } from '~/utils/persistence'

const CHECKOUT_KEY = 'profilo:checkout'
const SYNC_STATE_KEY = 'profilo:sync-state'
const SYNC_DEBOUNCE_MS = 600
/**
 * Misafir sekmenin çıkış temizliğinden (sync-state.uid null) sonra oturum açık sekme kendi durumunu bu kadar sonra
 * yeniden yazar; aynı temizliğin sepet/favori yazıları yolda olsa da önce onlar uygulanır, sekmenin listesi
 * ardından gelen boş bir listeyle ezilmez. Aradaki olaylar alınmaz (karar yine 'reassert'), çağrılar birleşir.
 */
const REASSERT_DELAY_MS = 50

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

/** Depolama alanı; site verileri engelliyse null (erişim SecurityError fırlatır) → durum yalnızca bellekte tutulur */
function getStorage(kind: WebStorageKind): Storage | null {
  return getWebStorage(window, kind)
}

function readJson(storage: Storage | null, key: string): unknown {
  if (!storage) return null
  try {
    const raw = storage.getItem(key)
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}

function writeJson(storage: Storage | null, key: string, value: unknown): void {
  if (!storage) return
  try {
    storage.setItem(key, JSON.stringify(value))
  } catch {
    // Depolama kapalı/dolu (gizli mod, kota) — durum yalnızca bellekte tutulur.
  }
}

function readIds(key: string): string[] {
  const value = readJson(getStorage('localStorage'), key)
  if (!Array.isArray(value)) return []
  const entries: unknown[] = value
  return [...new Set(entries.filter((entry): entry is string => typeof entry === 'string' && entry.trim() !== ''))]
}

function readSyncState(): SyncState {
  const value = readJson(getStorage('localStorage'), SYNC_STATE_KEY)
  if (!isRecord(value)) return { uid: null, cartDirty: false, favoritesDirty: false }
  return {
    uid: typeof value.uid === 'string' && value.uid !== '' ? value.uid : null,
    cartDirty: value.cartDirty === true,
    favoritesDirty: value.favoritesDirty === true,
  }
}

function writeSyncState(state: SyncState): void {
  writeJson(getStorage('localStorage'), SYNC_STATE_KEY, state)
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
      const storage = getStorage('localStorage')
      const stored = readJson(storage, STORAGE_KEYS.cart)
      if (!isRecord(stored)) return { items: [], coupon: null }
      const couponCode = typeof stored.couponCode === 'string' ? stored.couponCode : null
      const coupon = parseCoupon(readJson(storage, STORAGE_KEYS.coupon))
      return {
        items: parseCartItems(stored.items),
        coupon: coupon && couponCode && coupon.code === couponCode ? coupon : null,
      }
    }

    function writeLocalCart(): void {
      const storage = getStorage('localStorage')
      const couponCode = cart.coupon?.code ?? null
      writeJson(storage, STORAGE_KEYS.cart, { items: cart.items, couponCode })
      if (cart.coupon) writeJson(storage, STORAGE_KEYS.coupon, cart.coupon)
      else {
        try {
          storage?.removeItem(STORAGE_KEYS.coupon)
        } catch {
          // yok say
        }
      }
    }

    function restoreCheckout(): void {
      const stored = readJson(getStorage('sessionStorage'), CHECKOUT_KEY)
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
      writeJson(getStorage('sessionStorage'), CHECKOUT_KEY, {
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
    let reassertTimer: ReturnType<typeof setTimeout> | undefined
    let cartQueue: Promise<void> = Promise.resolve()
    let favoritesQueue: Promise<void> = Promise.resolve()
    /**
     * Storage olayıyla başka sekmeden alınan listenin imzası; ardından çalışan kaydetme izleyicisi bir kez kullanır.
     * Alınan liste "dirty" işaretlenmez: bayrağı onu yazan sekmeye aittir.
     */
    let importedCartSignature: string | null = null
    let importedFavoritesSignature: string | null = null

    function currentCartSignature(): string {
      return cartSignature(cart.items, cart.coupon?.code ?? null)
    }

    function cancelTimers(): void {
      if (cartTimer !== undefined) clearTimeout(cartTimer)
      if (favoritesTimer !== undefined) clearTimeout(favoritesTimer)
      if (reassertTimer !== undefined) clearTimeout(reassertTimer)
      cartTimer = undefined
      favoritesTimer = undefined
      reassertTimer = undefined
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
        // Bayrak yalnız yerel veri hâlâ bu hesabınsa temizlenir (başka hesabın bekleyen değişikliği silinmesin)
        if (currentCartSignature() === signature && readSyncState().uid === uid) updateSyncState({ cartDirty: false })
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
        if (idsSignature(favorites.ids) === signature && readSyncState().uid === uid) updateSyncState({ favoritesDirty: false })
      })
      return favoritesQueue
    }

    function onCartChanged(): void {
      const imported = importedCartSignature !== null && currentCartSignature() === importedCartSignature
      importedCartSignature = null
      // Başka sekmeden alınan liste geri yazılmaz: depoda zaten o (ya da daha yeni) değer var. Geç kalan yankı, oturum
      // açık sekmenin yeniden yazdığı listeyi ezip hesaba boş liste kaydettirebilirdi (üç sekme: oturum + iki misafir).
      // Yerel veri bu hesabın değilse (sync-state.uid ≠ activeUid: başka hesap ya da temizlenmiş) önce sahiplik geri
      // alınır; başka hesabın sekmesi bu yazıyı almaz ('ignore'), listeler o hesaba karışmaz.
      if (!imported) {
        if (activeUid && readSyncState().uid !== activeUid) reassertLocal(activeUid)
        else writeLocalCart()
      }
      if (activeUid) {
        if (currentCartSignature() === syncedCartSignature) return
        updateSyncState({ cartDirty: true })
        if (cartTimer !== undefined) clearTimeout(cartTimer)
        cartTimer = setTimeout(() => void pushCart(), SYNC_DEBOUNCE_MS)
      } else if (!imported && readSyncState().uid !== null) {
        // Hesaba ait yerel sepet, oturum doğrulanırken bu sekmede değişti → sonraki senkronda yerel sürüm esas alınır.
        updateSyncState({ cartDirty: true })
      }
    }

    function onFavoritesChanged(): void {
      const imported = importedFavoritesSignature !== null && idsSignature(favorites.ids) === importedFavoritesSignature
      importedFavoritesSignature = null
      if (!imported) {
        if (activeUid && readSyncState().uid !== activeUid) reassertLocal(activeUid)
        else writeJson(getStorage('localStorage'), STORAGE_KEYS.favorites, favorites.ids)
      }
      if (activeUid) {
        if (idsSignature(favorites.ids) === syncedFavoritesSignature) return
        updateSyncState({ favoritesDirty: true })
        if (favoritesTimer !== undefined) clearTimeout(favoritesTimer)
        favoritesTimer = setTimeout(() => void pushFavorites(), SYNC_DEBOUNCE_MS)
      } else if (!imported && readSyncState().uid !== null) {
        updateSyncState({ favoritesDirty: true })
      }
    }

    /**
     * Bu sekmenin senkron durumunu (kendi uid'iyle), sepetini ve favorilerini localStorage'a yeniden yazar. Başka sekme
     * yerel veriyi misafir verisi sayıp temizlediğinde (storage olayında sync-state.uid null) ve yerel veri bu hesabın
     * değilken (başka hesap ya da temizlenmiş) bu sekmenin listesi değiştiğinde çağrılır; diğer sekmeler bu sekmeye uyar,
     * başka hesabın sekmesi bu yazıları almaz.
     * Senkron durumu önce yazılır → diğer oturumlu sekmeler sepet/favori olayını aldığında sahip zaten bu hesaptır.
     * "Dirty" bayrakları bu sekmenin bildiğidir (onSignedIn'deki kural): liste, Firestore'da olduğu bilinen son hâlinden
     * farklıysa (bekleyen ya da başarısız kayıt) true. Misafirin yazdığı false bekleyen değişikliği kaybettirir, her zaman
     * true ise sonraki girişte yerel kopyayı hesaptaki daha yeni veriye tercih ettirirdi. Listeleri alan misafir sekme
     * bayrakları değiştirmez (alınan liste işaretlenmez: importedCartSignature / importedFavoritesSignature) ve listeyi
     * geri yazmaz. Storage olayından gelen yeniden yazma REASSERT_DELAY_MS sonra yapılır (scheduleReassert).
     */
    function reassertLocal(uid: string): void {
      writeSyncState({
        uid,
        cartDirty: currentCartSignature() !== syncedCartSignature,
        favoritesDirty: idsSignature(favorites.ids) !== syncedFavoritesSignature,
      })
      writeLocalCart()
      writeJson(getStorage('localStorage'), STORAGE_KEYS.favorites, favorites.ids)
    }

    /** Storage olayının istediği yeniden yazma: kısa gecikmeyle, birleşik; o anki duruma göre yeniden karar verilir */
    function scheduleReassert(): void {
      if (reassertTimer !== undefined) return
      reassertTimer = setTimeout(() => {
        reassertTimer = undefined
        if (activeUid !== null && resolveRemoteChange(activeUid, readSyncState().uid) === 'reassert') reassertLocal(activeUid)
      }, REASSERT_DELAY_MS)
    }

    /** Oturum kapandı (veya süresi doldu): hesaba ait veriler cihazdan silinir */
    function onSignedOut(): void {
      const sync = readSyncState()
      const clear = sync.uid !== null
      if (clear) {
        cart.clear()
        favorites.clear()
        checkout.reset()
        checkout.lastOrderId = null
      }
      writeSyncState({ uid: null, cartDirty: false, favoritesDirty: false })
      // Boş listeler kaydetme izleyicisini beklemeden, senkron durumuyla aynı görevde yazılır: oturumu başka sekmede
      // süren hesap ("Beni hatırla" kapalı) kendi listelerini yeniden yazdığında bunlar çoktan uygulanmış olur.
      if (clear) {
        writeLocalCart()
        writeJson(getStorage('localStorage'), STORAGE_KEYS.favorites, favorites.ids)
      }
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

      // Okuma beklenmedik biçimde başarısız olsa da hidrasyon tamamlanır: "yükleniyor" durumları (mini sepet, /cart
      // iskeleti, cart.whenHydrated() bekleyen middleware'ler) takılı kalmaz; izleyiciler ve dinleyiciler yine kurulur.
      try {
        const local = readLocalCart()
        cart.replaceAll(local.items, local.coupon)
        favorites.replaceAll(readIds(STORAGE_KEYS.favorites))
        compare.replaceAll(readIds(STORAGE_KEYS.compare))
        restoreCheckout()
        catalog.loadRecentlyViewed()
        recordProductView()
      } finally {
        favorites.hydrated = true
        compare.hydrated = true
        cart.markHydrated()
        startSync()
      }
    }

    /** Kaydetme ve oturum izleyicileri, sekmeler arası dinleyiciler — hidrasyonun sonunda bir kez kurulur */
    function startSync(): void {
      // Kaydetme izleyicileri hidrasyondan sonra kurulur (boş başlangıç durumu depolamayı ezmesin).
      watch(() => [cart.items, cart.coupon], onCartChanged, { deep: true })
      watch(() => favorites.ids, onFavoritesChanged, { deep: true })
      watch(() => compare.ids, (ids) => writeJson(getStorage('localStorage'), STORAGE_KEYS.compare, ids), { deep: true })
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

      // Diğer sekmelerdeki değişiklikler (aynı tarayıcı) bu sekmeye yansıtılır. Sepet, kupon, favori ve senkron durumu
      // olaylarında karar olay anındaki sync-state.uid ile verilir (resolveRemoteChange): oturum açık sekme yalnız kendi
      // hesabına ait değişikliği alır; uid null ise (misafir sekmenin çıkış temizliği) kendi durumunu kısa gecikmeyle
      // yeniden yazar (scheduleReassert), başka hesapsa olaya karşılık hiçbir şey yazmaz (kendi listesi sonra değişirse
      // sahipliği geri alır: onCartChanged). Alınan listenin imzası saklanır → alınan liste bu sekmede "dirty"
      // işaretlenmez ve geri yazılmaz.
      window.addEventListener('storage', (event) => {
        const storage = getStorage('localStorage')
        if (!storage || event.storageArea !== storage) return
        if (event.key === STORAGE_KEYS.compare) {
          compare.replaceAll(readIds(STORAGE_KEYS.compare))
          return
        }
        const isCart = event.key === STORAGE_KEYS.cart || event.key === STORAGE_KEYS.coupon
        const isFavorites = event.key === STORAGE_KEYS.favorites
        if (!isCart && !isFavorites && event.key !== SYNC_STATE_KEY) return

        const action = resolveRemoteChange(activeUid, readSyncState().uid)
        if (action === 'reassert') scheduleReassert()
        if (action !== 'accept') return
        if (isCart) {
          const next = readLocalCart()
          cart.replaceAll(next.items, next.coupon)
          importedCartSignature = currentCartSignature()
        } else if (isFavorites) {
          favorites.replaceAll(readIds(STORAGE_KEYS.favorites))
          importedFavoritesSignature = idsSignature(favorites.ids)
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
