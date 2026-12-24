<script setup lang="ts">
/**
 * SearchOverlay — üstten açılan arama katmanı (docs/ARCHITECTURE.md §13.3).
 *
 * - ui.drawers.search ile açılır; DrawerShell'de 'top' yönü olmadığından kendi <Teleport> + useFocusTrap +
 *   useScrollLock + Esc kapatma mantığı vardır. Karartmaya ya da turuncu ×'e tıklamak kapatır.
 * - SearchBar (autofocus, `flyout`) + useSearchSuggestions. Gövde Profilo'daki gibi iki sütundur (<720 alt alta):
 *   - Sorgu kısayken: solda "Geçmiş aramalarınız" (useRecentSearches — sekmeye özgü, sessionStorage, en çok 6; varsa
 *     "En çok arananlar"ın YERİNE — Profilo; "Temizle" + satır başına sil düğmesi) ya da "En çok arananlar"
 *     (POPULAR_SEARCHES, 10 bağlantı: Profilo yazımıyla aranır). Sağda "En son görüntülenen ürünler"
 *     (catalog.recentlyViewed → GET /products?ids=; "Temizle").
 *   - Sorgu ≥2 karakter: solda "Öneriler" (en çok 10 anahtar kelime → /search?q=; sorgunun kendisi — Türkçe harf ve
 *     I/ı/İ/i farkı gözetmeden — listelenmez) + "Kategoriler" (en çok 3 → /category/:slug), sağda "Aramanızla eşleşen
 *     ürünler" (en çok 3 kart → /product/:id) ve "tüm sonuçları göster"; yükleniyor / hata / boş.
 *   Liste yalnız katman açıkken (istemcide) çizildiği için tarayıcı deposuna bağlı içerik hidrasyonu etkilemez.
 * - Gönderim: recent.add(q) → katman kapanır → navigateTo({ path: '/search', query: { q } }). Profilo gibi 2 karakterden
 *   kısa terimle Enter arama yapmaz: sol sütunun başında "Öneriler" başlığı altında "En az 2 karakter girin..." satırı
 *   çıkar (terim değişince kalkar; aria-live ile de duyurulur). Yazarken ayrıca bir not gösterilmez (Profilo).
 * - Klavye: arama kutusunda ↓ ilk seçeneğe iner; seçeneklerde ↑/↓ gezinir, en üstte ↑ kutuya döner.
 * - Odak hiç boşa düşmez (Faz 3 ISLEV-03): geçmişten bir arama silinince odak aynı sıradaki (yoksa bir önceki) öğenin
 *   silme düğmesine, liste boşalınca ya da bir "Temizle"den sonra arama kutusuna geçer. Esc, odak nerede olursa olsun
 *   (panel dışına/body'ye düşmüş olsa bile) katman açıkken onu kapatır: açıkken belge düzeyinde bir dinleyici eklenir.
 * - Profilo ölçüleri: karartma %30 + 16px bulanıklık; 48px #eff3f9 arama alanı (16px yazı, SearchBar `flyout`:
 *   büyüteç düğmesi yok, sağda her zaman turuncu silme düğmesi, odak yokken "Ara" etiketi). <720 kapatma alanın
 *   solundaki turuncu geri okudur; ≥720 solda koyu büyüteç simgesi, alanın sağında 48px turuncu ×. ≥1200 başlık 3 sütun
 *   (solda logo, ortada en çok 76.5rem — içinde 2rem boşlukla form —, sağda ×); gövde en çok 76.5rem, ortalı.
 *   Terim satırları 14px/20px (0.5rem iç boşluk; 36px — yalnız geçmiş aramalar ≥720 38px —, ≥1200 aralarında 4px;
 *   üzerine gelince %60 #eff3f9 zemin); sol sütunda bölümler arası <1200 1rem, ≥1200 2rem. ≥720 iki sütun Profilo'daki
 *   gibi birlikte daralır (sol: içerik genişliği, en çok 21.5rem; sağ: %100). Ürün kartı 1px açık çerçeve, 8px köşe
 *   (üzerine gelince #f9f9f9 + koyu çerçeve), <1200 1rem iç boşluk + 48×60 görsel + 14px/20px ad + 10px kod, ≥1200
 *   1.5rem + 64×80 + 16px/24px ad + 12px kod, 2 sütun.
 */
import { nextTick, onBeforeUnmount, useId } from 'vue'
import type { PaginatedResponse, ProductSummary } from '~/types'
import { POPULAR_SEARCHES } from '~/utils/constants'
import { slugify } from '~/utils/format'

/** Profilo "Aramanızla eşleşen ürünler" en çok 3 kart gösterir */
const MAX_PRODUCT_SUGGESTIONS = 3
/** Öneriler ve arama bu uzunluktan başlar (Profilo: "En az 2 karakter girin...") */
const MIN_TERM_LENGTH = 2

type OverlayProduct = Pick<ProductSummary, 'id' | 'name' | 'image'>

const ui = useUiStore()
const catalog = useCatalogStore()
const route = useRoute()
const api = useApi()
const recent = useRecentSearches()
const recentItems = recent.items

const query = ref('')
const { suggestions, pending, error } = useSearchSuggestions(query)

const isOpen = computed(() => ui.drawers.search)
const panel = ref<HTMLElement | null>(null)
const titleId = useId()

useFocusTrap(panel, isOpen)
useScrollLock(isOpen)

const term = computed(() => query.value.trim())
const showSuggestions = computed(() => term.value.length >= MIN_TERM_LENGTH)
/** Kısa terimle Enter'a basıldı: "Öneriler" altında "En az 2 karakter girin..." satırı (terim değişince kalkar) */
const shortSubmitted = ref(false)
watch(query, () => {
  shortSubmitted.value = false
})
const products = computed<OverlayProduct[]>(() => (suggestions.value?.products ?? []).slice(0, MAX_PRODUCT_SUGGESTIONS))
const categories = computed(() => suggestions.value?.categories ?? [])
/** Sorgunun kendisi öneri olarak gösterilmez — API gibi Türkçe harf ve I/ı/İ/i farkı gözetilmeden karşılaştırılır */
const keywords = computed(() => {
  const own = slugify(term.value)
  return (suggestions.value?.keywords ?? []).filter((keyword) => slugify(keyword) !== own)
})
const hasSuggestions = computed(() => products.value.length + categories.value.length + keywords.value.length > 0)
const isEmptyResult = computed(() => showSuggestions.value && !pending.value && !error.value && suggestions.value !== null && !hasSuggestions.value)

/** Öneri sütunları (eski sonuçlar yeni sorgu yüklenirken soluk kalır) */
const showResults = computed(() => showSuggestions.value && !error.value && hasSuggestions.value)
/** Geçmiş / en çok arananlar sütunu: sorgu kısayken ya da öneri çıkmadığında */
const showDiscover = computed(() => !showSuggestions.value || isEmptyResult.value)

/** Ekran okuyucu için sonuç özeti (aria-live) */
const statusMessage = computed(() => {
  if (shortSubmitted.value) return 'En az 2 karakter girin...'
  if (!showSuggestions.value) return ''
  if (pending.value) return 'Öneriler yükleniyor'
  if (error.value) return error.value
  if (suggestions.value === null) return ''
  const total = products.value.length + categories.value.length + keywords.value.length
  return total > 0 ? `${total} öneri bulundu` : 'Öneri bulunamadı'
})

// ---- En son görüntülenen ürünler (yalnız katman açıkken, istemcide) ----
const recentProducts = ref<OverlayProduct[]>([])
let recentRequest = 0

/** catalog.recentlyViewed sırasıyla ürün özetlerini getirir; katalogda artık olmayan kodlar atlanır */
async function loadRecentProducts(): Promise<void> {
  const ids = [...catalog.recentlyViewed]
  const request = ++recentRequest
  if (ids.length === 0) {
    recentProducts.value = []
    return
  }
  try {
    const response = await api<PaginatedResponse<ProductSummary>>('/products', {
      query: { ids: ids.join(','), limit: ids.length },
    })
    if (request !== recentRequest) return
    const byId = new Map<string, ProductSummary>(
      response.data.map((product): [string, ProductSummary] => [product.id.toUpperCase(), product]),
    )
    recentProducts.value = ids.flatMap((id) => {
      const product = byId.get(id.toUpperCase())
      return product ? [{ id: product.id, name: product.name, image: product.image }] : []
    })
  } catch {
    // Liste isteğe bağlı bir kolaylıktır: hata olursa bölüm gösterilmez.
    if (request === recentRequest) recentProducts.value = []
  }
}

watch(
  () => (isOpen.value ? catalog.recentlyViewed.join(',') : null),
  (key) => {
    if (key !== null) void loadRecentProducts()
  },
  { immediate: true },
)

// Açılınca: arama sayfasındaysak mevcut sorguyla doldur; kapanınca sıfırla.
watch(isOpen, (open) => {
  if (open) {
    const current = route.path === '/search' && typeof route.query.q === 'string' ? route.query.q : ''
    query.value = current
  } else {
    query.value = ''
  }
})

function close(): void {
  ui.closeDrawer('search')
}

function focusSearchInput(): void {
  panel.value?.querySelector<HTMLInputElement>('input[type="search"]')?.focus()
}

/** Geçmişten arama sil: silinen satırla birlikte DOM'dan kalkan odak, sıradaki silme düğmesine (yoksa kutuya) taşınır */
async function removeRecent(item: string): Promise<void> {
  const index = recentItems.value.indexOf(item)
  recent.remove(item)
  await nextTick()
  const buttons = Array.from(panel.value?.querySelectorAll<HTMLElement>('.search-overlay__recent-remove') ?? [])
  const next = buttons[Math.min(Math.max(index, 0), buttons.length - 1)]
  if (next) next.focus()
  else focusSearchInput()
}

/** Arama geçmişini temizle: bölüm "En çok arananlar"a döner → odak arama kutusuna */
async function clearRecent(): Promise<void> {
  recent.clear()
  await nextTick()
  focusSearchInput()
}

/** Son görüntülenen ürünleri temizle: bölüm DOM'dan kalkar → odak arama kutusuna */
async function clearRecentProducts(): Promise<void> {
  catalog.clearRecentlyViewed()
  recentProducts.value = []
  await nextTick()
  focusSearchInput()
}

/**
 * Belge düzeyinde Esc (yalnız katman açıkken bağlı): odak panel dışına düşmüşse panelin kendi işleyicisi çalışmaz.
 * Panel içinden gelen ya da başka bir katmanın zaten işlediği (defaultPrevented) olaylara dokunmaz.
 */
function onDocumentKeydown(event: KeyboardEvent): void {
  if (event.key !== 'Escape' || event.defaultPrevented) return
  const container = panel.value
  if (container && event.target instanceof Node && container.contains(event.target)) return
  event.preventDefault()
  close()
}

watch(
  isOpen,
  (open) => {
    if (!import.meta.client) return
    if (open) document.addEventListener('keydown', onDocumentKeydown)
    else document.removeEventListener('keydown', onDocumentKeydown)
  },
  { immediate: true },
)

onBeforeUnmount(() => {
  document.removeEventListener('keydown', onDocumentKeydown)
})

async function submit(value: string): Promise<void> {
  const q = value.trim()
  if (!q) return
  // Profilo: kısa terimle arama yapılmaz, katman açık kalır ve uyarı satırı çıkar
  if (q.length < MIN_TERM_LENGTH) {
    shortSubmitted.value = true
    return
  }
  recent.add(q)
  close()
  await navigateTo({ path: '/search', query: { q } })
}

function onSuggestionSelect(): void {
  if (term.value) recent.add(term.value)
  close()
}

function onKeydown(event: KeyboardEvent): void {
  if (event.key === 'Escape' && !event.defaultPrevented) {
    event.preventDefault()
    event.stopPropagation()
    close()
    return
  }
  if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return

  const container = panel.value
  const target = event.target
  if (!container || !(target instanceof HTMLElement)) return
  const options = Array.from(container.querySelectorAll<HTMLElement>('[data-search-option]'))
  if (options.length === 0) return

  if (target instanceof HTMLInputElement) {
    if (event.key === 'ArrowDown') {
      event.preventDefault()
      options[0]?.focus()
    }
    return
  }

  const index = options.indexOf(target)
  if (index === -1) return
  event.preventDefault()
  if (event.key === 'ArrowDown') {
    options[Math.min(index + 1, options.length - 1)]?.focus()
  } else if (index === 0) {
    container.querySelector<HTMLInputElement>('input[type="search"]')?.focus()
  } else {
    options[index - 1]?.focus()
  }
}

/** Hazır bir terime (anahtar kelime, geçmiş arama) tıklandığında: geçmişe ekle ve katmanı kapat */
function onTermSelect(value: string): void {
  recent.add(value)
  close()
}
</script>

<template>
  <Teleport to="#teleports">
    <Transition name="fade">
      <div v-if="isOpen" class="search-overlay__backdrop" aria-hidden="true" @click="close" />
    </Transition>

    <Transition name="search-overlay">
      <div
        v-if="isOpen"
        ref="panel"
        class="search-overlay"
        role="dialog"
        aria-modal="true"
        :aria-labelledby="titleId"
        tabindex="-1"
        @keydown="onKeydown"
      >
        <div class="search-overlay__inner">
          <div class="search-overlay__head">
            <h2 :id="titleId" class="visually-hidden">Sitede ara</h2>
            <BaseLogo size="sm" class="search-overlay__logo" />
            <SearchBar
              v-model="query"
              class="search-overlay__bar"
              size="md"
              variant="flyout"
              autofocus
              :loading="pending && showSuggestions"
              placeholder="Aramak istediğiniz kelimeyi yazın..."
              @submit="submit"
            >
              <template #leading>
                <!-- Mobil (Profilo): kapatma, alanın solundaki turuncu geri okudur -->
                <button type="button" class="search-overlay__back" aria-label="Aramayı kapat" @click="close">
                  <BaseIcon name="arrow-left" :size="16" />
                </button>
                <BaseIcon name="search" :size="16" class="search-overlay__field-icon" />
              </template>
            </SearchBar>
            <BaseIconButton icon="close" label="Aramayı kapat" size="lg" class="search-overlay__close" @click="close" />
          </div>

          <p class="visually-hidden" role="status" aria-live="polite">{{ statusMessage }}</p>

          <div class="search-overlay__body">
            <AlertBox v-if="showSuggestions && error" variant="error" class="search-overlay__alert">
              {{ error }}
            </AlertBox>

            <div v-else-if="showSuggestions && pending && !hasSuggestions" class="search-overlay__loading">
              <BaseSpinner size="md" label="Öneriler yükleniyor" />
              <span aria-hidden="true">Öneriler yükleniyor…</span>
            </div>

            <div v-else-if="isEmptyResult" class="search-overlay__empty">
              <p class="search-overlay__empty-title">"{{ term }}" için öneri bulunamadı.</p>
              <p class="search-overlay__empty-text">
                Yine de aramayı başlatabilir ya da aşağıdaki popüler aramalardan birini deneyebilirsiniz.
              </p>
              <BaseButton variant="outline" size="sm" icon-right="arrow-right" @click="submit(term)">
                "{{ term }}" için tüm sonuçlar
              </BaseButton>
            </div>

            <!-- Öneriler: solda anahtar kelimeler + kategoriler, sağda eşleşen ürünler -->
            <div
              v-if="showResults"
              class="search-overlay__columns"
              :class="{ 'search-overlay__columns--stale': pending }"
            >
              <div v-if="keywords.length + categories.length > 0" class="search-overlay__aside">
                <section v-if="keywords.length > 0" class="search-overlay__group">
                  <div class="search-overlay__group-head">
                    <h3 class="search-overlay__group-title">Öneriler</h3>
                  </div>
                  <ul class="search-overlay__terms">
                    <li v-for="keyword in keywords" :key="keyword">
                      <NuxtLink
                        :to="{ path: '/search', query: { q: keyword } }"
                        class="search-overlay__term"
                        data-search-option
                        @click="onTermSelect(keyword)"
                      >
                        {{ keyword }}
                      </NuxtLink>
                    </li>
                  </ul>
                </section>

                <section v-if="categories.length > 0" class="search-overlay__group">
                  <div class="search-overlay__group-head">
                    <h3 class="search-overlay__group-title">Kategoriler</h3>
                  </div>
                  <ul class="search-overlay__terms">
                    <li v-for="category in categories" :key="category.slug">
                      <NuxtLink
                        :to="`/category/${category.slug}`"
                        class="search-overlay__term"
                        data-search-option
                        @click="onSuggestionSelect"
                      >
                        {{ category.name }}
                      </NuxtLink>
                    </li>
                  </ul>
                </section>

                <button
                  v-if="products.length === 0"
                  type="button"
                  class="search-overlay__all"
                  data-search-option
                  @click="submit(term)"
                >
                  <span>"{{ term }}" için tüm sonuçları göster</span>
                  <BaseIcon name="arrow-right" :size="16" />
                </button>
              </div>

              <section v-if="products.length > 0" class="search-overlay__main">
                <div class="search-overlay__group-head">
                  <h3 class="search-overlay__group-title">Aramanızla eşleşen ürünler</h3>
                </div>
                <ul class="search-overlay__cards">
                  <li v-for="product in products" :key="product.id">
                    <NuxtLink
                      :to="`/product/${product.id}`"
                      class="search-overlay__card"
                      data-search-option
                      @click="onSuggestionSelect"
                    >
                      <span class="search-overlay__card-media">
                        <BaseImage :src="product.image" alt="" ratio="4/5" fit="contain" />
                      </span>
                      <span class="search-overlay__card-text">
                        <span class="search-overlay__card-name">{{ product.name }}</span>
                        <span class="search-overlay__card-code">{{ product.id }}</span>
                      </span>
                    </NuxtLink>
                  </li>
                </ul>
                <button type="button" class="search-overlay__all" data-search-option @click="submit(term)">
                  <span>"{{ term }}" için tüm sonuçları göster</span>
                  <BaseIcon name="arrow-right" :size="16" />
                </button>
              </section>
            </div>

            <!-- Sorgu kısayken: geçmiş aramalar ya da en çok arananlar + en son görüntülenen ürünler -->
            <div v-if="showDiscover" class="search-overlay__columns">
              <div class="search-overlay__aside">
                <!-- Profilo: kısa terimle Enter → "Öneriler" başlığı altında bağlantısız uyarı satırı -->
                <section v-if="shortSubmitted && !showSuggestions" class="search-overlay__group">
                  <div class="search-overlay__group-head">
                    <h3 class="search-overlay__group-title">Öneriler</h3>
                  </div>
                  <p class="search-overlay__hint">En az 2 karakter girin...</p>
                </section>

                <section v-if="recentItems.length > 0" class="search-overlay__group search-overlay__group--history">
                  <div class="search-overlay__group-head">
                    <h3 class="search-overlay__group-title">Geçmiş aramalarınız</h3>
                    <button type="button" class="search-overlay__clear" @click="clearRecent">Temizle</button>
                  </div>
                  <ul class="search-overlay__terms">
                    <li v-for="item in recentItems" :key="item" class="search-overlay__history-item">
                      <NuxtLink
                        :to="{ path: '/search', query: { q: item } }"
                        class="search-overlay__term"
                        data-search-option
                        @click="onTermSelect(item)"
                      >
                        {{ item }}
                      </NuxtLink>
                      <BaseIconButton
                        icon="close"
                        size="sm"
                        :label="`${item} aramasını geçmişten kaldır`"
                        class="search-overlay__recent-remove"
                        @click="removeRecent(item)"
                      />
                    </li>
                  </ul>
                </section>

                <section v-else class="search-overlay__group">
                  <div class="search-overlay__group-head">
                    <h3 class="search-overlay__group-title">En çok arananlar</h3>
                  </div>
                  <ul class="search-overlay__terms">
                    <li v-for="item in POPULAR_SEARCHES" :key="item.label">
                      <NuxtLink
                        :to="{ path: '/search', query: { q: item.query } }"
                        class="search-overlay__term"
                        data-search-option
                        @click="onTermSelect(item.query)"
                      >
                        {{ item.label }}
                      </NuxtLink>
                    </li>
                  </ul>
                </section>
              </div>

              <section v-if="!showSuggestions && recentProducts.length > 0" class="search-overlay__main">
                <div class="search-overlay__group-head">
                  <h3 class="search-overlay__group-title">En son görüntülenen ürünler</h3>
                  <button type="button" class="search-overlay__clear" @click="clearRecentProducts">Temizle</button>
                </div>
                <ul class="search-overlay__cards">
                  <li v-for="product in recentProducts" :key="product.id">
                    <NuxtLink :to="`/product/${product.id}`" class="search-overlay__card" data-search-option @click="close">
                      <span class="search-overlay__card-media">
                        <BaseImage :src="product.image" alt="" ratio="4/5" fit="contain" />
                      </span>
                      <span class="search-overlay__card-text">
                        <span class="search-overlay__card-name">{{ product.name }}</span>
                        <span class="search-overlay__card-code">{{ product.id }}</span>
                      </span>
                    </NuxtLink>
                  </li>
                </ul>
              </section>
            </div>
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<style scoped>
/* Profilo: %30 karartma + 16px bulanıklık */
.search-overlay__backdrop {
  position: fixed;
  inset: 0;
  z-index: var(--z-overlay);
  background: var(--color-overlay-search);
  -webkit-backdrop-filter: blur(var(--blur-overlay));
  backdrop-filter: blur(var(--blur-overlay));
}

.search-overlay {
  position: fixed;
  top: 0;
  right: 0;
  left: 0;
  z-index: var(--z-drawer);
  display: flex;
  flex-direction: column;
  max-height: 100dvh;
  padding-right: var(--scroll-lock-gap, 0px);
  background: var(--color-surface);
  box-shadow: var(--shadow-lg);
  outline: none;
}

.search-overlay__inner {
  display: flex;
  flex-direction: column;
  width: 100%;
  min-height: 0;
  max-width: calc(var(--container-wide) + 2 * var(--container-wide-pad));
  margin-inline: auto;
  padding: var(--space-4) var(--container-wide-pad) 0;
}

.search-overlay__head {
  display: flex;
  flex-shrink: 0;
  align-items: center;
  gap: var(--space-2);
  padding-bottom: var(--space-2);
}

/* Logo yalnız ≥1200'de (Profilo) */
.search-overlay__head .search-overlay__logo {
  display: none;
}

.search-overlay__bar {
  flex: 1 1 auto;
  min-width: 0;
}

/* Profilo arama alanı: 48px, #eff3f9 zemin, çerçevesiz; hover/odakta #cddaeb, odakta 1px turuncu çerçeve.
   Yer tutucu ve "Ara" etiketinin görünürlüğü SearchBar `flyout` varyantındadır. */
.search-overlay__head .search-overlay__bar :deep(.base-input__field) {
  border-color: transparent;
  background: var(--color-surface-alt);
  line-height: 1.5rem;
}

.search-overlay__head .search-overlay__bar :deep(.base-input__field::placeholder) {
  color: var(--color-text);
}

@media (hover: hover) {
  .search-overlay__head .search-overlay__bar :deep(.base-input__field:hover:not(:focus)) {
    border-color: transparent;
    background: var(--color-accent-soft);
  }
}

.search-overlay__head .search-overlay__bar :deep(.base-input__field:focus) {
  border-color: var(--color-primary-dark);
  background: var(--color-accent-soft);
  box-shadow: none;
}

/* Mobilde (Profilo) dışarıdaki × yok: kapatma alanın solundaki geri okudur; ≥720'de × görünür */
.search-overlay__head .search-overlay__close {
  --ib-icon: 1.25rem;

  display: none;
  flex-shrink: 0;
  border-radius: var(--radius-sm);
  color: var(--color-primary);
}

/* Alanın solundaki yuva: mobilde turuncu geri oku (24×48), ≥720 koyu büyüteç simgesi (yalnız görsel) */
.search-overlay__back {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 1.5rem;
  height: 3rem;
  padding: 0 var(--space-1);
  border-radius: var(--radius-sm);
  color: var(--color-primary);
  transition: color var(--transition-profilo);
}

@media (hover: hover) {
  .search-overlay__back:hover {
    color: var(--color-primary-dark);
  }
}

.search-overlay__back:focus-visible {
  outline: none;
  box-shadow: var(--focus-ring);
}

.search-overlay__field-icon {
  display: none;
  box-sizing: content-box;
  padding-inline: var(--space-1);
  color: var(--color-text);
}

@media (hover: hover) {
  .search-overlay__head .search-overlay__close.base-icon-button--ghost:hover {
    background: var(--color-primary-soft);
    color: var(--color-primary-dark);
  }
}

/* Profilo <720: katman açılınca kendi kaydırma alanı (arama kutusu odaklanırken) 20px kayar — kutunun üstü ekran dışında
   kalır, ilk başlık y=84, ilk satır y=116. Klon kutuyu tam gösterir (başlık şeridi 72px) ve gövdeyi 0.75rem aşağıdan
   başlatır: başlık ve listeler Profilo'yla aynı yerde (y=84 / 116); altta 2rem */
.search-overlay__body {
  flex: 1 1 auto;
  min-height: 0;
  margin-inline: calc(var(--gutter) * -1);
  padding: var(--space-3) var(--gutter) var(--space-8);
  overflow-y: auto;
  overscroll-behavior: contain;
}

/* ---- Sütunlar: <720 alt alta (1.5rem), ≥720 yan yana (2rem) ---- */
.search-overlay__columns {
  display: flex;
  flex-direction: column;
  gap: var(--space-6);
  transition: opacity var(--transition-fast);
}

.search-overlay__columns--stale {
  opacity: 0.6;
}

/* Sol sütun: satırların 0.5rem iç boşluğu sütun kutusunu metin kenarının 0.5rem dışına taşır (Profilo). Bölümler
   (öneriler / kategoriler) arası Profilo'daki gibi <1200 1rem, ≥1200 2rem */
.search-overlay__aside {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
  min-width: 0;
  margin-inline-start: calc(var(--space-2) * -1);
}

/* Bölüm: başlık satırı + liste; <1200 0.5rem, ≥1200 1rem aralık */
.search-overlay__group {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
  min-width: 0;
}

.search-overlay__group-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-4);
}

.search-overlay__aside .search-overlay__group-head {
  padding-left: var(--space-2);
}

/* Profilo bölüm başlıkları 16px/24px 600 */
.search-overlay__group-title {
  min-width: 0;
  color: var(--color-text);
  font-size: var(--fs-md);
  font-weight: var(--fw-semibold);
  line-height: 1.5rem;
}

/* Profilo "Temizle": 12px/16px turuncu metin, %40 turuncu ince alt çizgi (6px aşağıda); dokunma alanı ::after ile
   40×55px (kartların üstüne taşmaz: başlık ile ızgara arası en az 0.5rem) */
.search-overlay__clear {
  position: relative;
  flex-shrink: 0;
  color: var(--color-primary);
  font-size: var(--fs-xs);
  line-height: 1rem;
  text-decoration: underline;
  text-decoration-color: var(--color-link-underline);
  text-decoration-thickness: 0.03125rem;
  text-underline-offset: 0.375rem;
  transition:
    color var(--transition-profilo),
    text-decoration-color var(--transition-profilo);
}

.search-overlay__clear::after {
  content: '';
  position: absolute;
  inset: -0.75rem -0.5rem;
}

@media (hover: hover) {
  .search-overlay__clear:hover {
    color: var(--color-primary-dark);
    text-decoration-color: var(--color-primary-dark);
  }
}

.search-overlay__clear:active {
  color: var(--color-primary-pressed);
}

/* ---- Terim satırları (en çok arananlar, geçmiş, öneriler, kategoriler): 14px/20px, 0.5rem iç boşluk, 4px köşe;
   Profilo'da üzerine gelince alt çizgi yok, satır %60 #eff3f9 zemin alır ---- */
.search-overlay__terms {
  display: flex;
  flex-direction: column;
}

.search-overlay__term {
  display: flex;
  align-items: center;
  width: 100%;
  min-height: 2.25rem;
  padding: var(--space-2);
  border-radius: var(--radius-sm);
  color: var(--color-text);
  font-size: var(--fs-sm);
  line-height: 1.25rem;
  text-align: left;
  overflow-wrap: anywhere;
  transition: background-color var(--transition-profilo);
}

@media (hover: hover) {
  .search-overlay__term:hover {
    background: color-mix(in srgb, var(--color-surface-alt) 60%, transparent);
  }
}

.search-overlay__term:active {
  background: var(--color-surface-alt);
}

/* Geçmiş aramada satır + sil düğmesi (klon: tek tek silme) */
.search-overlay__history-item {
  display: flex;
  align-items: center;
  gap: var(--space-1);
}

.search-overlay__history-item .search-overlay__term {
  flex: 1 1 auto;
  min-width: 0;
}

.search-overlay__history-item .search-overlay__recent-remove {
  flex-shrink: 0;
  color: var(--color-text-muted);
}

/* "En az 2 karakter girin..." (Profilo): terim satırı ölçüsünde ama bağlantı değil — 36px, 0.5rem iç boşluk, 14px/20px */
.search-overlay__hint {
  display: flex;
  align-items: center;
  min-height: 2.25rem;
  padding: var(--space-2);
  color: var(--color-text);
  font-size: var(--fs-sm);
  line-height: 1.25rem;
}

/* ---- Sağ sütun: eşleşen / en son görüntülenen ürün kartları ---- */
.search-overlay__main {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
  min-width: 0;
}

.search-overlay__cards {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: var(--space-4);
}

/* Profilo kartı: beyaz zemin, 1px açık mavi-gri çerçeve, 8px köşe; görsel + ad (2 satır) + ürün kodu.
   Üzerine gelince #f9f9f9 zemin + koyulaşan çerçeve (0.6s geçiş) */
.search-overlay__card {
  display: flex;
  align-items: flex-start;
  gap: var(--space-4);
  height: 100%;
  padding: var(--space-4);
  border: 1px solid var(--color-border-soft);
  border-radius: var(--radius-md);
  background: var(--color-surface);
  color: var(--color-brand);
  transition:
    background-color var(--transition-profilo),
    border-color var(--transition-profilo);
}

@media (hover: hover) {
  .search-overlay__card:hover {
    border-color: var(--color-card-line-hover);
    background: var(--color-surface-muted);
  }
}

.search-overlay__card:active {
  border-color: var(--color-card-line-active);
  background: var(--color-surface-muted);
}

.search-overlay__card:focus-visible {
  border-radius: var(--radius-md);
}

.search-overlay__card-media {
  flex: 0 0 3rem;
  width: 3rem;
}

.search-overlay__card-media :deep(.base-image) {
  width: 100%;
}

.search-overlay__card-text {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
  min-width: 0;
}

.search-overlay__card-name {
  display: -webkit-box;
  overflow: hidden;
  font-size: var(--fs-sm);
  font-weight: var(--fw-semibold);
  line-height: 1.25rem;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
  line-clamp: 2;
}

.search-overlay__card-code {
  font-size: 0.625rem;
  line-height: 0.75rem;
  opacity: 0.8;
}

/* "tüm sonuçları göster" (klon kolaylığı): turuncu metin bağlantısı */
.search-overlay__all {
  display: inline-flex;
  align-items: center;
  align-self: flex-start;
  gap: var(--space-2);
  min-height: 2.75rem;
  padding: var(--space-2) 0;
  border-radius: var(--radius-sm);
  color: var(--color-primary-strong);
  font-size: var(--fs-sm);
  font-weight: var(--fw-semibold);
  line-height: 1.25rem;
  text-align: left;
}

.search-overlay__aside .search-overlay__all {
  padding-inline: var(--space-2);
}

.search-overlay__all span {
  overflow-wrap: anywhere;
}

@media (hover: hover) {
  .search-overlay__all:hover {
    color: var(--color-primary-dark);
    text-decoration: underline;
  }
}

/* ---- Yükleniyor / hata / boş ---- */
.search-overlay__loading {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  min-height: 4rem;
  color: var(--color-text-secondary);
}

.search-overlay__alert {
  margin-bottom: var(--space-4);
}

.search-overlay__empty {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: var(--space-2);
  padding-bottom: var(--space-6);
  margin-bottom: var(--space-6);
  border-bottom: 1px solid var(--color-border);
}

.search-overlay__empty-title {
  font-size: var(--fs-lg);
  font-weight: var(--fw-semibold);
  overflow-wrap: anywhere;
}

.search-overlay__empty-text {
  margin-bottom: var(--space-2);
  color: var(--color-text-secondary);
}

/* ---- Geçiş: üstten kayma ---- */
.search-overlay-enter-active,
.search-overlay-leave-active {
  transition:
    transform 280ms cubic-bezier(0.22, 1, 0.36, 1),
    opacity 200ms ease;
}

.search-overlay-enter-from,
.search-overlay-leave-to {
  opacity: 0;
  transform: translateY(-1.5rem);
}

@media (min-width: 720px) {
  .search-overlay {
    max-height: 85dvh;
  }

  /* Profilo ≥720: başlık 2rem iç boşluk */
  .search-overlay__inner {
    padding: var(--space-8) var(--space-8) 0;
  }

  .search-overlay__head {
    gap: var(--space-4);
  }

  .search-overlay__head .search-overlay__close {
    display: inline-flex;
  }

  .search-overlay__back {
    display: none;
  }

  .search-overlay__field-icon {
    display: block;
  }

  /* Profilo ≥720: ilk başlık, başlık şeridinin 2.5rem altında (y=128); altta 3rem */
  .search-overlay__body {
    margin-inline: calc(var(--space-8) * -1);
    padding: var(--space-10) var(--space-8) var(--space-12);
  }

  /* Profilo: iki sütun da `flex: 0 1 auto`; sol sütun içerik genişliğinden (en çok 21.5rem), sağ sütun `width: 100%`
     ile başlar ve sığmayan kısım iki sütundan başlangıç genişlikleri oranında düşülür. Uzun önerilerde sol sütun bu
     yüzden içerikten dardır (ör. 1440'ta 316.8 → 242.4px, 1024'te 230.8px, 768'de 198.8px); aralarında 2rem. */
  .search-overlay__columns {
    flex-direction: row;
    align-items: flex-start;
    gap: var(--space-8);
  }

  .search-overlay__aside {
    flex: 0 1 auto;
    max-width: 21.5rem;
  }

  /* Profilo: geçmiş arama satırları (sil düğmeli) ≥720'de 38px; en çok arananlar, öneriler ve kategoriler her
     genişlikte 36px (temel kural) */
  .search-overlay__history-item .search-overlay__term {
    min-height: 2.375rem;
  }

  /* Başlangıç genişliği %100 + 0.5rem: sol sütunun -0.5rem dış boşluğu kapsayıcıyı Profilo'dakinden 0.5rem dar
     bıraktığı için eklenir — daralma payı ve sütun genişlikleri böylece Profilo'yla birebir aynı hesaplanır */
  .search-overlay__main {
    flex: 0 1 calc(100% + var(--space-2));
    gap: var(--space-4);
  }

  /* 720–1199: kartlar başlığın 0.5rem içinden başlar */
  .search-overlay__cards {
    padding-left: var(--space-2);
  }
}

/* ≥1200 (Profilo): başlık tam genişlikte 3 sütun — solda logo, ortada en çok 76.5rem'lik alan (içinde 2rem boşlukla
   en çok 72.5rem form), sağda ×; gövde en çok 76.5rem, ortalı, 2rem iç boşluk, başlık şeridinin 3.5rem altında (y=144).
   Kartlar 2 sütun, 1.5rem iç boşluk, 64×80 görsel, 16px/24px ad, 12px/16px kod. */
@media (min-width: 1200px) {
  .search-overlay__inner {
    max-width: none;
    padding: var(--space-8) var(--space-12) 0;
  }

  .search-overlay__head {
    display: grid;
    grid-template-columns: minmax(11.25rem, 1fr) minmax(0, 76.5rem) minmax(3rem, 1fr);
    gap: 0;
  }

  /* Profilo: başlıktaki logo 180×40 */
  .search-overlay__head .search-overlay__logo {
    --logo-width: 11.25rem;

    display: inline-flex;
    align-self: center;
    justify-self: start;
    height: 2.5rem;
  }

  .search-overlay__head .search-overlay__bar {
    grid-column: 2;
    width: auto;
    margin-inline: var(--space-8);
  }

  .search-overlay__head .search-overlay__close {
    grid-column: 3;
    justify-self: end;
  }

  .search-overlay__body {
    width: 100%;
    max-width: 76.5rem;
    margin-inline: auto;
    padding: 3.5rem var(--space-8) var(--space-16);
  }

  .search-overlay__aside {
    gap: var(--space-8);
  }

  .search-overlay__group {
    gap: var(--space-4);
  }

  .search-overlay__terms {
    gap: var(--space-1);
  }

  .search-overlay__cards {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    padding: var(--space-2) 0 0;
  }

  .search-overlay__card {
    gap: var(--space-6);
    padding: var(--space-6);
  }

  .search-overlay__card-media {
    flex-basis: 4rem;
    width: 4rem;
  }

  .search-overlay__card-name {
    font-size: var(--fs-md);
    line-height: 1.5rem;
  }

  .search-overlay__card-code {
    font-size: var(--fs-xs);
    line-height: 1rem;
  }
}
</style>
