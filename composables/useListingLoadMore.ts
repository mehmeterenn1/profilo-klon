import { nextTick, ref, watch, type Ref } from 'vue'

/**
 * Listeleme sayfalarındaki "Daha fazla görüntüle" (ListingLoadMore) durumu.
 *
 * - `onLoadMore()` → `loadMore()` (useProductFilters: URL'deki `page` + 1 → sayfa ilk `page × pageSize` ürünü ister).
 *   Liste yeniden çekilirken `loadingMore` true kalır: sayfa ızgarayı soluklaştırmaz (`loading && !loadingMore`), yalnız
 *   düğme bekleme durumuna geçer. Önceki ürünler yeni liste gelene kadar görünür kalır (useProducts).
 * - Odak düğmede kalır; son sayfa yüklenip düğme kalktıysa odak ilk yeni ürün kartına taşınır (klavye kullanıcısı
 *   listenin başına düşmez).
 *
 * @param options.pending   ürün isteği sürüyor mu (useProducts `pending`)
 * @param options.count     gösterilen ürün sayısı
 * @param options.loadMore  useProductFilters `loadMore`
 * @param options.container ürün ızgarasını içeren öğe (odak hedefi burada aranır)
 */
export function useListingLoadMore(options: {
  pending: Readonly<Ref<boolean>>
  count: Readonly<Ref<number>>
  loadMore: () => Promise<void>
  container: Readonly<Ref<HTMLElement | null>>
}) {
  const loadingMore = ref(false)
  let previousCount = 0

  /** Odak kaybolduysa (düğme kalktı) ilk yeni kartın ilk bağlantısına/düğmesine taşınır */
  function restoreFocus(): void {
    const active = document.activeElement
    if (active instanceof HTMLElement && active !== document.body && active.isConnected) return
    const items = options.container.value?.querySelectorAll<HTMLElement>('.product-grid__item')
    const target = items?.[previousCount]?.querySelector<HTMLElement>('a[href], button:not([disabled])')
    target?.focus({ preventScroll: true })
  }

  function finish(): void {
    loadingMore.value = false
    void nextTick(restoreFocus)
  }

  watch(options.pending, (pending) => {
    if (!pending && loadingMore.value) finish()
  })

  async function onLoadMore(): Promise<void> {
    if (loadingMore.value) return
    loadingMore.value = true
    previousCount = options.count.value
    try {
      await options.loadMore()
    } finally {
      // İstek başlamadıysa (ör. aynı sorgu önbellekten geldi) bekleme durumu hemen kalkar
      if (!options.pending.value) finish()
    }
  }

  return { loadingMore, onLoadMore }
}
