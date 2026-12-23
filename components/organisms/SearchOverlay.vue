<script setup lang="ts">
/**
 * SearchOverlay — üstten açılan arama katmanı (docs/ARCHITECTURE.md §13.3).
 *
 * - ui.drawers.search ile açılır; DrawerShell'de 'top' yönü olmadığından kendi <Teleport> + useFocusTrap +
 *   useScrollLock + Esc kapatma mantığı vardır. Karartmaya ya da turuncu ×'e tıklamak kapatır.
 * - SearchBar (autofocus, lg) + useSearchSuggestions: ürün önerileri (küçük görsel + ad + fiyat → /product/:id),
 *   kategori önerileri (→ /category/:slug), anahtar kelimeler (→ /search?q=); yükleniyor göstergesi, hata mesajı.
 * - Sorgu kısayken: son aramalar (useRecentSearches; tek tek sil / temizle) ve popüler aramalar.
 * - Gönderim: recent.add(q) → katman kapanır → navigateTo({ path: '/search', query: { q } }).
 * - Klavye: arama kutusunda ↓ ilk öneriye iner; önerilerde ↑/↓ gezinir, en üstte ↑ kutuya döner.
 * - Odak hiç boşa düşmez (Faz 3 ISLEV-03): son aramadan bir öğe silinince odak aynı sıradaki (yoksa bir önceki) öğenin
 *   silme düğmesine, liste boşalınca ya da "Temizle"den sonra arama kutusuna geçer. Esc, odak nerede olursa olsun
 *   (panel dışına/body'ye düşmüş olsa bile) katman açıkken onu kapatır: açıkken belge düzeyinde bir dinleyici eklenir.
 */
import { nextTick, onBeforeUnmount, useId } from 'vue'

const POPULAR_SEARCHES = ['çamaşır makinesi', 'buzdolabı', 'bulaşık makinesi', 'Türk kahve makinesi', 'klima'] as const

const ui = useUiStore()
const route = useRoute()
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
const showSuggestions = computed(() => term.value.length >= 2)
const products = computed(() => suggestions.value?.products ?? [])
const categories = computed(() => suggestions.value?.categories ?? [])
const keywords = computed(() =>
  (suggestions.value?.keywords ?? []).filter((keyword) => keyword.toLocaleLowerCase('tr-TR') !== term.value.toLocaleLowerCase('tr-TR')),
)
const hasSuggestions = computed(() => products.value.length + categories.value.length + keywords.value.length > 0)
const isEmptyResult = computed(() => showSuggestions.value && !pending.value && !error.value && suggestions.value !== null && !hasSuggestions.value)

/** Ekran okuyucu için sonuç özeti (aria-live) */
const statusMessage = computed(() => {
  if (!showSuggestions.value) return ''
  if (pending.value) return 'Öneriler yükleniyor'
  if (error.value) return error.value
  if (suggestions.value === null) return ''
  const total = products.value.length + categories.value.length + keywords.value.length
  return total > 0 ? `${total} öneri bulundu` : 'Öneri bulunamadı'
})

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

/** Son aramadan öğe sil: silinen satırla birlikte DOM'dan kalkan odak, sıradaki silme düğmesine (yoksa kutuya) taşınır */
async function removeRecent(item: string): Promise<void> {
  const index = recentItems.value.indexOf(item)
  recent.remove(item)
  await nextTick()
  const buttons = Array.from(panel.value?.querySelectorAll<HTMLElement>('.search-overlay__recent-remove') ?? [])
  const next = buttons[Math.min(Math.max(index, 0), buttons.length - 1)]
  if (next) next.focus()
  else focusSearchInput()
}

/** Geçmişi temizle: bölüm DOM'dan kalkar → odak arama kutusuna */
async function clearRecent(): Promise<void> {
  recent.clear()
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

/** Hazır bir terime (anahtar kelime, son arama) tıklandığında: geçmişe ekle ve katmanı kapat */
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
            <SearchBar
              v-model="query"
              class="search-overlay__bar"
              size="lg"
              autofocus
              :loading="pending && showSuggestions"
              placeholder="Ürün veya model kodu arayın"
              @submit="submit"
            />
            <BaseIconButton icon="close" label="Aramayı kapat" class="search-overlay__close" @click="close" />
          </div>

          <p class="visually-hidden" role="status" aria-live="polite">{{ statusMessage }}</p>

          <div class="search-overlay__body">
            <!-- Öneriler -->
            <template v-if="showSuggestions">
              <AlertBox v-if="error" variant="error" class="search-overlay__alert">
                {{ error }}
              </AlertBox>

              <div v-else-if="pending && !hasSuggestions" class="search-overlay__loading">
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

              <div v-else-if="hasSuggestions" class="search-overlay__results" :class="{ 'search-overlay__results--stale': pending }">
                <section v-if="products.length > 0" class="search-overlay__group search-overlay__group--products">
                  <h3 class="search-overlay__group-title">Ürünler</h3>
                  <ul class="search-overlay__products">
                    <li v-for="product in products" :key="product.id">
                      <NuxtLink
                        :to="`/product/${product.id}`"
                        class="search-overlay__product"
                        data-search-option
                        @click="onSuggestionSelect"
                      >
                        <span class="search-overlay__thumb">
                          <BaseImage :src="product.image" alt="" ratio="1/1" fit="contain" />
                        </span>
                        <span class="search-overlay__product-text">
                          <span class="search-overlay__product-name">{{ product.name }}</span>
                          <span class="search-overlay__product-meta">
                            <span class="search-overlay__product-code">{{ product.id }}</span>
                            <BasePrice :amount="product.price" variant="small" class="search-overlay__product-price" />
                          </span>
                        </span>
                      </NuxtLink>
                    </li>
                  </ul>
                </section>

                <div class="search-overlay__side">
                  <section v-if="categories.length > 0" class="search-overlay__group">
                    <h3 class="search-overlay__group-title">Kategoriler</h3>
                    <ul class="search-overlay__links">
                      <li v-for="category in categories" :key="category.slug">
                        <NuxtLink
                          :to="`/category/${category.slug}`"
                          class="search-overlay__link"
                          data-search-option
                          @click="onSuggestionSelect"
                        >
                          <BaseIcon name="grid" :size="18" class="search-overlay__link-icon" />
                          <span>{{ category.name }}</span>
                        </NuxtLink>
                      </li>
                    </ul>
                  </section>

                  <section v-if="keywords.length > 0" class="search-overlay__group">
                    <h3 class="search-overlay__group-title">Aramanızı tamamlayın</h3>
                    <ul class="search-overlay__links">
                      <li v-for="keyword in keywords" :key="keyword">
                        <NuxtLink
                          :to="{ path: '/search', query: { q: keyword } }"
                          class="search-overlay__link"
                          data-search-option
                          @click="onTermSelect(keyword)"
                        >
                          <BaseIcon name="search" :size="18" class="search-overlay__link-icon" />
                          <span>{{ keyword }}</span>
                        </NuxtLink>
                      </li>
                    </ul>
                  </section>

                  <button type="button" class="search-overlay__all" data-search-option @click="submit(term)">
                    <span>"{{ term }}" için tüm sonuçları göster</span>
                    <BaseIcon name="arrow-right" :size="18" />
                  </button>
                </div>
              </div>
            </template>

            <!-- Son aramalar + popüler aramalar -->
            <div v-if="!showSuggestions || isEmptyResult" class="search-overlay__discover">
              <section v-if="recentItems.length > 0 && !showSuggestions" class="search-overlay__group">
                <div class="search-overlay__group-head">
                  <h3 class="search-overlay__group-title">Son aramalarınız</h3>
                  <button type="button" class="search-overlay__clear" @click="clearRecent">Temizle</button>
                </div>
                <ul class="search-overlay__recent">
                  <li v-for="item in recentItems" :key="item" class="search-overlay__recent-item">
                    <NuxtLink
                      :to="{ path: '/search', query: { q: item } }"
                      class="search-overlay__recent-link"
                      data-search-option
                      @click="onTermSelect(item)"
                    >
                      <BaseIcon name="clock" :size="18" class="search-overlay__link-icon" />
                      <span>{{ item }}</span>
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

              <section class="search-overlay__group">
                <div class="search-overlay__group-head">
                  <h3 class="search-overlay__group-title">Popüler aramalar</h3>
                </div>
                <ul class="search-overlay__chips">
                  <li v-for="item in POPULAR_SEARCHES" :key="item">
                    <button type="button" class="search-overlay__chip" data-search-option @click="submit(item)">
                      <BaseIcon name="search" :size="16" />
                      <span>{{ item }}</span>
                    </button>
                  </li>
                </ul>
              </section>

              <p v-if="!showSuggestions && term.length === 1" class="search-overlay__hint">
                Öneri görmek için en az 2 karakter yazın.
              </p>
            </div>
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<style scoped>
.search-overlay__backdrop {
  position: fixed;
  inset: 0;
  z-index: var(--z-overlay);
  background: var(--color-overlay);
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
  padding: var(--space-3) var(--container-wide-pad) 0;
}

.search-overlay__head {
  display: flex;
  flex-shrink: 0;
  align-items: center;
  gap: var(--space-2);
  padding-bottom: var(--space-3);
}

.search-overlay__bar {
  flex: 1 1 auto;
  min-width: 0;
}

.search-overlay__head .search-overlay__close {
  flex-shrink: 0;
  margin-right: calc(var(--space-2) * -1);
  color: var(--color-primary);
}

.search-overlay__body {
  flex: 1 1 auto;
  min-height: 0;
  margin-inline: calc(var(--gutter) * -1);
  padding: var(--space-2) var(--gutter) var(--space-8);
  overflow-y: auto;
  overscroll-behavior: contain;
}

/* ---- Gruplar ---- */
.search-overlay__group + .search-overlay__group {
  margin-top: var(--space-6);
}

.search-overlay__group-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-4);
  /* "Temizle" düğmesi olan ve olmayan başlıklar aynı hizada dursun */
  min-height: 2.75rem;
}

.search-overlay__group-title {
  margin-bottom: var(--space-2);
  color: var(--color-text-secondary);
  font-size: var(--fs-sm);
  font-weight: var(--fw-semibold);
  letter-spacing: 0.01em;
}

.search-overlay__group-head .search-overlay__group-title {
  margin-bottom: 0;
}

.search-overlay__clear {
  min-height: 2.75rem;
  padding-inline: var(--space-2);
  color: var(--color-primary-strong);
  font-size: var(--fs-sm);
  font-weight: var(--fw-semibold);
}

@media (hover: hover) {
  .search-overlay__clear:hover {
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

/* ---- Sonuçlar ---- */
.search-overlay__results {
  display: grid;
  gap: var(--space-6);
  transition: opacity var(--transition-fast);
}

.search-overlay__results--stale {
  opacity: 0.6;
}

.search-overlay__products {
  display: flex;
  flex-direction: column;
}

.search-overlay__product {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  min-height: 4rem;
  padding: var(--space-2);
  border-radius: var(--radius-sm);
  color: var(--color-text);
  transition: background-color var(--transition-fast);
}

.search-overlay__product:hover,
.search-overlay__product:focus-visible {
  background: var(--color-surface-alt);
}

.search-overlay__thumb {
  flex-shrink: 0;
  width: 3.5rem;
  padding: var(--space-1);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-sm);
  background: var(--color-surface);
}

.search-overlay__product-text {
  display: flex;
  flex-direction: column;
  gap: 0.125rem;
  min-width: 0;
}

.search-overlay__product-name {
  color: var(--color-brand);
  font-weight: var(--fw-semibold);
  line-height: var(--lh-tight);
  overflow-wrap: anywhere;
}

.search-overlay__product-meta {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: var(--space-1) var(--space-3);
}

.search-overlay__product-code {
  color: var(--color-text-muted);
  font-size: var(--fs-xs);
}

.search-overlay__product-price {
  color: var(--color-text);
  font-weight: var(--fw-semibold);
}

.search-overlay__links {
  display: flex;
  flex-direction: column;
}

.search-overlay__link {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  min-height: 2.75rem;
  padding: var(--space-2);
  border-radius: var(--radius-sm);
  color: var(--color-text);
  transition:
    background-color var(--transition-fast),
    color var(--transition-fast);
}

.search-overlay__link:hover,
.search-overlay__link:focus-visible {
  background: var(--color-surface-alt);
  color: var(--color-brand);
}

.search-overlay__link-icon {
  flex-shrink: 0;
  color: var(--color-text-muted);
}

.search-overlay__all {
  display: inline-flex;
  align-items: center;
  gap: var(--space-2);
  min-height: 2.75rem;
  margin-top: var(--space-4);
  padding: var(--space-2);
  border-radius: var(--radius-sm);
  color: var(--color-primary-strong);
  font-weight: var(--fw-semibold);
  text-align: left;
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

/* ---- Son aramalar ---- */
.search-overlay__recent {
  display: flex;
  flex-direction: column;
}

.search-overlay__recent-item {
  display: flex;
  align-items: center;
  gap: var(--space-1);
  border-bottom: 1px solid var(--color-border);
}

.search-overlay__recent-link {
  display: flex;
  flex: 1 1 auto;
  align-items: center;
  gap: var(--space-3);
  min-width: 0;
  min-height: 3rem;
  padding: var(--space-2);
  border-radius: var(--radius-sm);
  color: var(--color-text);
  overflow-wrap: anywhere;
}

.search-overlay__recent-link:hover,
.search-overlay__recent-link:focus-visible {
  color: var(--color-brand);
}

.search-overlay__recent-item .search-overlay__recent-remove {
  color: var(--color-text-muted);
}

/* ---- Popüler aramalar ---- */
.search-overlay__chips {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-2);
}

.search-overlay__chip {
  display: inline-flex;
  align-items: center;
  gap: var(--space-2);
  min-height: 2.75rem;
  padding: var(--space-2) var(--space-4);
  border: 1px solid var(--color-border-strong);
  border-radius: var(--radius-pill);
  background: var(--color-surface);
  color: var(--color-text);
  font-size: var(--fs-sm);
  transition:
    border-color var(--transition-fast),
    color var(--transition-fast),
    background-color var(--transition-fast);
}

.search-overlay__chip:hover,
.search-overlay__chip:focus-visible {
  border-color: var(--color-brand);
  background: var(--color-surface-alt);
  color: var(--color-brand);
}

.search-overlay__hint {
  margin-top: var(--space-4);
  color: var(--color-text-secondary);
  font-size: var(--fs-sm);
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

  .search-overlay__inner {
    padding-top: var(--space-6);
  }

  .search-overlay__head {
    gap: var(--space-4);
    padding-bottom: var(--space-4);
  }

  .search-overlay__results {
    grid-template-columns: minmax(0, 3fr) minmax(0, 2fr);
    gap: var(--space-8);
  }

  .search-overlay__discover {
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
    gap: var(--space-8);
  }

  .search-overlay__discover .search-overlay__group + .search-overlay__group {
    margin-top: 0;
  }

  .search-overlay__hint {
    grid-column: 1 / -1;
    margin-top: 0;
  }
}

@media (min-width: 1200px) {
  .search-overlay__inner {
    padding-top: var(--space-8);
  }

  .search-overlay__body {
    padding-bottom: var(--space-10);
  }
}
</style>
