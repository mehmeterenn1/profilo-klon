/**
 * Arayüz durumu: toast bildirimleri, modal pencereler, çekmeceler (drawer) ve onay diyaloğu.
 * Global overlay organizmaları (ToastContainer, NavDrawer, MiniCartDrawer, LoginModal, ConfirmDialog …) bu store'dan okur.
 */
import type { DrawerName, ModalName, ModalPayloads, Toast, ToastInput } from '~/types'

/** Toast varsayılan görünme süresi (ms) */
const DEFAULT_TOAST_DURATION = 4000
/** Aynı anda gösterilecek en fazla toast; fazlası en eskiden başlayarak kapatılır */
const MAX_VISIBLE_TOASTS = 4

function closedDrawers(): Record<DrawerName, boolean> {
  return { miniCart: false, nav: false, filter: false, search: false }
}

export const useUiStore = defineStore('ui', () => {
  // ── state ────────────────────────────────────────────────────────────────
  const toasts = ref<Toast[]>([])
  const activeModal = ref<ModalName | null>(null)
  /**
   * Modal adı → açılırken verilen veri (yalnızca aktif modalınki dolu tutulur).
   * Bilinçli olarak store dışına verilmez: 'confirm' verisi fonksiyon içerir ve SSR yüküne serileştirilmemelidir.
   */
  const modalPayloads = shallowRef<Partial<ModalPayloads>>({})
  const drawers = ref<Record<DrawerName, boolean>>(closedDrawers())
  const navSection = ref<string | null>(null)
  /**
   * Header'ı gizleten sayfa çubukları (Profilo: listelemede filtre çubuğu sabitlenince, ürün sayfasında yapışkan ürün
   * çubuğu görününce kompakt header yukarı kayar). Her çubuk kendi anahtarıyla bildirir, ayrılırken (unmount) geri alır.
   */
  const headerHiders = ref<string[]>([])

  // ── getters ──────────────────────────────────────────────────────────────
  /** Aktif modalın verisi (tür daraltması için getModalPayload(name) tercih edilir) */
  const modalPayload = computed(() => (activeModal.value ? (modalPayloads.value[activeModal.value] ?? null) : null))
  const isAnyDrawerOpen = computed(() => Object.values(drawers.value).some(Boolean))
  const isOverlayOpen = computed(() => activeModal.value !== null || isAnyDrawerOpen.value)
  /** En az bir sayfa çubuğu header'ın gizlenmesini istiyor (AppHeader yalnız kompakt moddayken uygular) */
  const isHeaderHidden = computed(() => headerHiders.value.length > 0)

  // ── toasts ───────────────────────────────────────────────────────────────
  let toastSequence = 0
  const toastTimers = new Map<number, ReturnType<typeof setTimeout>>()

  function dismissToast(id: number): void {
    const timer = toastTimers.get(id)
    if (timer !== undefined) {
      clearTimeout(timer)
      toastTimers.delete(id)
    }
    toasts.value = toasts.value.filter((toast) => toast.id !== id)
  }

  function showToast(input: ToastInput): number {
    const id = ++toastSequence
    const duration = input.duration ?? DEFAULT_TOAST_DURATION
    const toast: Toast = { id, type: input.type, message: input.message, duration }
    if (input.title) toast.title = input.title
    if (input.action) toast.action = { ...input.action }
    toasts.value = [...toasts.value, toast]

    const overflow = toasts.value.length - MAX_VISIBLE_TOASTS
    if (overflow > 0) toasts.value.slice(0, overflow).forEach((old) => dismissToast(old.id))

    // Zamanlayıcı yalnızca istemcide kurulur (SSR'da bekleyen zamanlayıcı bırakılmaz).
    if (import.meta.client && duration > 0) {
      toastTimers.set(id, setTimeout(() => dismissToast(id), duration))
    }
    return id
  }

  // ── onay diyaloğu (confirm) ──────────────────────────────────────────────
  let confirmResolver: ((result: boolean) => void) | null = null

  function settleConfirm(result: boolean): void {
    const resolver = confirmResolver
    confirmResolver = null
    resolver?.(result)
  }

  // ── modallar ─────────────────────────────────────────────────────────────
  function openModal<N extends ModalName>(name: N, payload: ModalPayloads[N]): void {
    // Başka bir modal açılırsa bekleyen onay "vazgeç" olarak sonuçlanır.
    if (activeModal.value === 'confirm' && name !== 'confirm') settleConfirm(false)
    const next: Partial<ModalPayloads> = {}
    next[name] = payload
    modalPayloads.value = next
    activeModal.value = name
  }

  function closeModal(): void {
    if (activeModal.value === 'confirm') settleConfirm(false)
    activeModal.value = null
    modalPayloads.value = {}
  }

  /** Belirli bir modalın verisi — modal açık değilse null (tip güvenli okuma) */
  function getModalPayload<N extends ModalName>(name: N): ModalPayloads[N] | null {
    if (activeModal.value !== name) return null
    return modalPayloads.value[name] ?? null
  }

  /**
   * Onay modalını açar; kullanıcının kararıyla çözülen Promise döndürür.
   * ConfirmDialog organizması "Onayla" için ui.resolveConfirm(true) (veya payload.onConfirm()),
   * "Vazgeç"/ESC için ui.resolveConfirm(false) ya da ui.closeModal() çağırır.
   */
  function confirm(options: { title: string; message: string; confirmLabel?: string }): Promise<boolean> {
    settleConfirm(false)
    return new Promise<boolean>((resolve) => {
      confirmResolver = resolve
      openModal('confirm', {
        title: options.title,
        message: options.message,
        confirmLabel: options.confirmLabel ?? 'Onayla',
        onConfirm: () => resolveConfirm(true),
      })
    })
  }

  /** Bekleyen onayı sonuçlandırır ve onay modalını kapatır */
  function resolveConfirm(result: boolean): void {
    settleConfirm(result)
    if (activeModal.value === 'confirm') {
      activeModal.value = null
      modalPayloads.value = {}
    }
  }

  // ── çekmeceler ───────────────────────────────────────────────────────────
  /** Bir çekmece açılınca diğerleri kapanır (aynı anda tek çekmece) */
  function openDrawer(name: DrawerName): void {
    const next = closedDrawers()
    next[name] = true
    drawers.value = next
    if (name !== 'nav') navSection.value = null
  }

  function closeDrawer(name: DrawerName): void {
    drawers.value[name] = false
    if (name === 'nav') navSection.value = null
  }

  function toggleDrawer(name: DrawerName): void {
    if (drawers.value[name]) closeDrawer(name)
    else openDrawer(name)
  }

  /** Menü çekmecesini açar; `section` verilirse ilgili L1 bölümü (ör. "Ürünler") açık gelir */
  function openNav(section?: string): void {
    openDrawer('nav')
    navSection.value = section ?? null
  }

  // ── header gizleme ───────────────────────────────────────────────────────
  function hideHeader(key: string): void {
    if (!headerHiders.value.includes(key)) headerHiders.value = [...headerHiders.value, key]
  }

  function showHeader(key: string): void {
    if (headerHiders.value.includes(key)) headerHiders.value = headerHiders.value.filter((item) => item !== key)
  }

  /** Tüm çekmeceleri ve modalı kapatır (gezinmede ui-reset middleware'i çağırır); toast'lar kalır */
  function closeAll(): void {
    drawers.value = closedDrawers()
    navSection.value = null
    if (activeModal.value !== null) closeModal()
  }

  return {
    toasts,
    activeModal,
    drawers,
    navSection,
    modalPayload,
    isAnyDrawerOpen,
    isOverlayOpen,
    isHeaderHidden,
    showToast,
    dismissToast,
    openModal,
    closeModal,
    getModalPayload,
    confirm,
    resolveConfirm,
    openDrawer,
    closeDrawer,
    toggleDrawer,
    openNav,
    hideHeader,
    showHeader,
    closeAll,
  }
})
