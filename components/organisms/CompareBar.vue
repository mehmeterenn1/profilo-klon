<script setup lang="ts">
/**
 * CompareBar — karşılaştırma listesi doluyken altta sabit duran çubuk (docs/ARCHITECTURE.md §13.3).
 *
 * - `compare.count > 0` iken görünür; /compare (ve sade ödeme akışı: /checkout, /order-confirmation) rotalarında gizlidir.
 * - Seçilen ürünlerin küçük görselleri + adları (`GET /products?ids=a,b,c&limit=48`, yalnız istemcide; yalnız önbellekte
 *   olmayan kodlar istenir, liste değişince yeniden çekilir; yükleniyor/hata durumları sessizdir → iskelet / ürün kodu),
 *   boş yuvalar ("Ürün ekleyin"), tek tek kaldırma (`compare.remove`), "Temizle" (`compare.clear` + bilgi toast'ı),
 *   "Karşılaştır (N/3)" → /compare (N < 2 iken devre dışı + ipucu).
 * - Mobilde kompakt: başlık + sayaç/ipucu + "Temizle" ikonu + "Karşılaştır" düğmesi (yuvalar gizli).
 * - Karşılaştırma durumu localStorage'dan istemcide yüklendiği için SSR/hidrasyonda çizilmez (`useHydrated`).
 * - Alt sabit katman koordinasyonu: CookieBanner görünürse onun üstünde durur (`--cookie-banner-height`);
 *   kendi yüksekliğini `--compare-bar-height` olarak yayınlar (BackToTop / ToastContainer bunun üstüne çıkar);
 *   akıştaki boşluk öğesi sayfa sonunun çubuk altında kalmasını önler.
 */
import { useId } from 'vue'
import type { PaginatedResponse, ProductSummary } from '~/types'
import { MAX_COMPARE_ITEMS } from '~/utils/constants'

interface CompareSlot {
  key: string
  id: string | null
}

const OFFSET_VAR = '--compare-bar-height'
const HIDDEN_ROUTE_PREFIXES = ['/compare', '/checkout', '/order-confirmation'] as const

const compare = useCompareStore()
const route = useRoute()
const api = useApi()
const toast = useToast()
const hydrated = useHydrated()

const titleId = useId()
const hintId = useId()

const hiddenOnRoute = computed(() =>
  HIDDEN_ROUTE_PREFIXES.some((prefix) => route.path === prefix || route.path.startsWith(`${prefix}/`)),
)
const visible = computed(() => hydrated.value && compare.count > 0 && !hiddenOnRoute.value)
const canCompare = computed(() => compare.count >= 2)

const slots = computed<CompareSlot[]>(() =>
  Array.from({ length: MAX_COMPARE_ITEMS }, (_, index) => {
    const id = compare.ids[index] ?? null
    return { key: id ?? `empty-${index}`, id }
  }),
)

// ── Ürün özetleri (yalnız istemci, önbellekli) ────────────────────────────
/** Kod → ürün özeti; `null` = API'de bulunamadı */
const products = shallowRef<Record<string, ProductSummary | null>>({})
/** Son istek başarısız oldu mu (yuvalar iskelet yerine ürün koduyla gösterilir) */
const loadFailed = ref(false)
let requestSeq = 0

async function loadProducts(ids: readonly string[]): Promise<void> {
  const missing = ids.filter((id) => !(id in products.value))
  if (missing.length === 0) return
  const seq = ++requestSeq
  try {
    const response = await api<PaginatedResponse<ProductSummary>>('/products', {
      query: { ids: missing.join(','), limit: 48 },
    })
    const next = { ...products.value }
    for (const product of response.data) next[product.id] = product
    for (const id of missing) if (!(id in next)) next[id] = null
    products.value = next
    if (seq === requestSeq) loadFailed.value = false
  } catch {
    // Sessiz: çubuk ürün koduyla çalışmaya devam eder; liste değişince yeniden denenir
    if (seq === requestSeq) loadFailed.value = true
  }
}

watch(
  [visible, () => compare.ids.join(',')],
  ([isVisible]) => {
    if (import.meta.client && isVisible) void loadProducts(compare.ids)
  },
  { immediate: true },
)

function productOf(id: string): ProductSummary | null {
  return products.value[id] ?? null
}

/** Ürün yüklenmedi ve hâlâ bekleniyor mu (iskelet) */
function isPending(id: string): boolean {
  return !(id in products.value) && !loadFailed.value
}

function displayName(id: string): string {
  const product = productOf(id)
  return product?.nameParts[0] ?? product?.name ?? `Ürün ${id}`
}

function fullName(id: string): string {
  return productOf(id)?.name ?? id
}

// ── Eylemler ──────────────────────────────────────────────────────────────
const barRef = ref<HTMLElement | null>(null)

function focusMainContent(): void {
  document.getElementById('main')?.focus({ preventScroll: true })
}

async function removeItem(id: string, index: number): Promise<void> {
  compare.remove(id)
  await nextTick()
  const bar = barRef.value
  if (!bar || !visible.value) {
    focusMainContent()
    return
  }
  const buttons = bar.querySelectorAll<HTMLElement>('.compare-bar__remove')
  const next = buttons.length > 0 ? buttons[Math.min(index, buttons.length - 1)] : undefined
  const target = next ?? bar.querySelector<HTMLElement>('.compare-bar__primary')
  target?.focus()
}

function clearAll(): void {
  compare.clear()
  toast.info('Karşılaştırma listesi temizlendi.')
  void nextTick(focusMainContent)
}

// ── Alt sabit katman koordinasyonu ────────────────────────────────────────
let observer: ResizeObserver | null = null

function publishHeight(element: HTMLElement | null): void {
  const root = document.documentElement.style
  if (element) root.setProperty(OFFSET_VAR, `${element.offsetHeight}px`)
  else root.removeProperty(OFFSET_VAR)
}

watch(
  barRef,
  (element) => {
    if (!import.meta.client) return
    observer?.disconnect()
    observer = null
    publishHeight(element)
    if (element && typeof ResizeObserver !== 'undefined') {
      observer = new ResizeObserver(() => publishHeight(element))
      observer.observe(element)
    }
  },
  { flush: 'post' },
)

onBeforeUnmount(() => {
  observer?.disconnect()
  observer = null
  document.documentElement.style.removeProperty(OFFSET_VAR)
})
</script>

<template>
  <div class="compare-bar-host">
    <!-- Sayfa sonu çubuğun altında kalmasın: çubuk yüksekliği kadar akış boşluğu -->
    <div v-if="visible" class="compare-bar__spacer" aria-hidden="true" />

    <Transition name="compare-bar">
      <section v-if="visible" ref="barRef" class="compare-bar" :aria-labelledby="titleId">
        <div class="compare-bar__inner container-wide">
          <div class="compare-bar__summary">
            <BaseIcon name="compare" :size="22" class="compare-bar__summary-icon" />
            <div class="compare-bar__summary-text">
              <h2 :id="titleId" class="compare-bar__title">
                <span class="compare-bar__title-long">Karşılaştırma listesi</span>
                <span class="compare-bar__title-short">Karşılaştırma</span>
              </h2>
              <p class="compare-bar__status">
                <span class="compare-bar__count" :class="{ 'compare-bar__count--with-hint': !canCompare }">
                  {{ compare.count }}/{{ MAX_COMPARE_ITEMS }} ürün seçildi
                </span>
                <span v-if="!canCompare" :id="hintId" class="compare-bar__hint">
                  Karşılaştırmak için en az 2 ürün seçin.
                </span>
              </p>
            </div>
          </div>

          <ul class="compare-bar__slots" aria-label="Karşılaştırılacak ürünler">
            <li
              v-for="(slot, index) in slots"
              :key="slot.key"
              class="compare-bar__slot"
              :class="{ 'compare-bar__slot--empty': !slot.id }"
            >
              <template v-if="slot.id">
                <NuxtLink :to="`/product/${encodeURIComponent(slot.id)}`" class="compare-bar__product" :title="fullName(slot.id)">
                  <span class="compare-bar__thumb">
                    <BaseSkeleton v-if="isPending(slot.id)" variant="rect" width="100%" height="100%" />
                    <BaseImage
                      v-else-if="productOf(slot.id)"
                      :src="productOf(slot.id)?.image ?? ''"
                      alt=""
                      ratio="1/1"
                      fit="contain"
                      width="56"
                      height="56"
                    />
                    <BaseIcon v-else name="image" :size="22" class="compare-bar__thumb-fallback" />
                  </span>
                  <span class="compare-bar__product-text">
                    <BaseSkeleton v-if="isPending(slot.id)" :lines="2" height="0.75rem" />
                    <template v-else>
                      <span class="compare-bar__product-name">{{ displayName(slot.id) }}</span>
                      <span class="compare-bar__product-code">{{ slot.id }}</span>
                    </template>
                  </span>
                </NuxtLink>
                <BaseIconButton
                  icon="close"
                  size="sm"
                  :label="`Karşılaştırmadan çıkar: ${fullName(slot.id)}`"
                  class="compare-bar__remove"
                  @click="removeItem(slot.id, index)"
                />
              </template>
              <span v-else class="compare-bar__placeholder">
                <BaseIcon name="plus" :size="18" />
                <span class="compare-bar__placeholder-text">Ürün ekleyin</span>
              </span>
            </li>
          </ul>

          <div class="compare-bar__actions">
            <BaseButton variant="link" class="compare-bar__clear compare-bar__clear--text" @click="clearAll">
              Temizle
            </BaseButton>
            <BaseIconButton
              icon="trash"
              label="Karşılaştırma listesini temizle"
              class="compare-bar__clear compare-bar__clear--icon"
              @click="clearAll"
            />
            <BaseButton
              to="/compare"
              :disabled="!canCompare"
              class="compare-bar__primary"
              :aria-describedby="canCompare ? undefined : hintId"
            >
              Karşılaştır ({{ compare.count }}/{{ MAX_COMPARE_ITEMS }})
            </BaseButton>
          </div>
        </div>
      </section>
    </Transition>
  </div>
</template>

<style scoped>
.compare-bar__spacer {
  height: var(--compare-bar-height, 0px);
}

.compare-bar {
  position: fixed;
  right: 0;
  bottom: var(--cookie-banner-height, 0px);
  left: 0;
  z-index: calc(var(--z-header) + 1);
  border-top: 1px solid var(--color-border);
  background: var(--color-surface);
  color: var(--color-text);
  box-shadow: var(--shadow-lg);
  transition: bottom var(--transition);
}

.compare-bar__inner {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  min-height: 4rem;
  padding-block: var(--space-2);
  padding-bottom: max(var(--space-2), env(safe-area-inset-bottom, 0px));
}

/* ---- Özet: başlık + sayaç / ipucu ---- */
.compare-bar__summary {
  display: flex;
  flex: 1 1 auto;
  align-items: center;
  gap: var(--space-3);
  min-width: 0;
}

.compare-bar__summary-icon {
  display: none;
  flex-shrink: 0;
  color: var(--color-brand);
}

.compare-bar__summary-text {
  display: flex;
  flex-direction: column;
  gap: 0.125rem;
  min-width: 0;
}

.compare-bar__title {
  margin: 0;
  color: var(--color-text);
  font-size: var(--fs-md);
  font-weight: var(--fw-semibold);
  line-height: var(--lh-tight);
}

.compare-bar__title-long {
  display: none;
}

.compare-bar__status {
  display: flex;
  flex-direction: column;
  color: var(--color-text-secondary);
  font-size: var(--fs-xs);
  line-height: 1.35;
}

.compare-bar__count {
  font-variant-numeric: tabular-nums;
}

/* Dar ekranda ipucu varken sayaç gizlenir (sayaç "Karşılaştır (N/3)" düğmesinde de yazar) */
.compare-bar__count--with-hint {
  display: none;
}

/* Küçük punto turuncu metin: primary-dark beyaz zeminde ≥4.5:1 kontrast verir (primary-strong ~3.8:1) */
.compare-bar__hint {
  color: var(--color-primary-dark);
  font-weight: var(--fw-semibold);
}

/* ---- Yuvalar: mobilde gizli, tablette küçük görseller, masaüstünde görsel + ad ---- */
.compare-bar__slots {
  display: none;
  margin: 0;
  padding: 0;
  list-style: none;
}

.compare-bar__slot {
  position: relative;
  display: flex;
  align-items: center;
  min-width: 0;
  min-height: 4rem;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-sm);
  background: var(--color-surface);
}

.compare-bar__slot--empty {
  justify-content: center;
  border: 1px dashed var(--color-border-strong);
  background: var(--color-surface-muted);
}

.compare-bar__product {
  display: flex;
  flex: 1 1 auto;
  align-items: center;
  gap: var(--space-2);
  min-width: 0;
  padding: var(--space-2) 0 var(--space-2) var(--space-2);
  border-radius: var(--radius-sm);
  color: inherit;
  text-decoration: none;
}

.compare-bar__thumb {
  display: flex;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
  width: 3rem;
  height: 3rem;
  overflow: hidden;
  border-radius: calc(var(--radius-sm) / 2);
  background: var(--color-surface);
}

.compare-bar__thumb-fallback {
  color: var(--color-text-muted);
}

/* Tablette yalnız ekran okuyucuya (bağlantının adı kalsın); masaüstünde görünür */
.compare-bar__product-text,
.compare-bar__placeholder-text {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip: rect(0 0 0 0);
  white-space: nowrap;
}

.compare-bar__product-name {
  display: -webkit-box;
  overflow: hidden;
  color: var(--color-brand);
  font-size: var(--fs-sm);
  font-weight: var(--fw-semibold);
  line-height: var(--lh-tight);
  overflow-wrap: anywhere;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
  line-clamp: 2;
}

.compare-bar__product-code {
  overflow: hidden;
  color: var(--color-text-secondary);
  font-size: var(--fs-xs);
  line-height: var(--lh-normal);
  text-overflow: ellipsis;
  white-space: nowrap;
}

@media (hover: hover) {
  .compare-bar__product:hover .compare-bar__product-name {
    color: var(--color-brand-dark);
    text-decoration: underline;
    text-underline-offset: 0.15em;
  }
}

.compare-bar__slot .compare-bar__remove {
  flex-shrink: 0;
  margin-right: var(--space-1);
  color: var(--color-text-secondary);
}

.compare-bar__placeholder {
  display: inline-flex;
  align-items: center;
  gap: var(--space-1);
  padding: var(--space-2);
  color: var(--color-text-secondary);
  font-size: var(--fs-sm);
  font-weight: var(--fw-semibold);
}

/* ---- Eylemler ---- */
.compare-bar__actions {
  display: flex;
  flex-shrink: 0;
  align-items: center;
  gap: var(--space-1);
}

.compare-bar__actions .compare-bar__clear--text {
  display: none;
}

.compare-bar__actions .compare-bar__clear--icon {
  color: var(--color-text-secondary);
}

/* BaseButton md (Profilo M, 1.5rem yatay boşluk): 375'te de başlıkla aynı satıra sığar */
.compare-bar__actions .compare-bar__primary {
  white-space: nowrap;
}

/* ---- Geçiş: alttan kayarak girer/çıkar ---- */
.compare-bar-enter-active,
.compare-bar-leave-active {
  transition:
    transform 300ms cubic-bezier(0.22, 1, 0.36, 1),
    opacity var(--transition);
}

.compare-bar-enter-from,
.compare-bar-leave-to {
  opacity: 0;
  transform: translateY(100%);
}

/* ---- Tablet: küçük görsel yuvaları ---- */
@media (min-width: 720px) {
  .compare-bar__inner {
    gap: var(--space-4);
    min-height: 5rem;
    padding-block: var(--space-3);
    padding-bottom: max(var(--space-3), env(safe-area-inset-bottom, 0px));
  }

  .compare-bar__summary {
    flex: 1 1 9rem;
  }

  .compare-bar__slots {
    display: flex;
    flex: 0 1 auto;
    gap: var(--space-2);
    min-width: 0;
  }

  .compare-bar__slot {
    flex: 0 1 auto;
  }

  .compare-bar__slot--empty {
    width: 5.5rem;
  }

  .compare-bar__actions {
    gap: var(--space-2);
  }
}

/* ---- Masaüstü: başlık + görsel/ad yuvaları + "Temizle" metni ---- */
@media (min-width: 1200px) {
  .compare-bar__inner {
    gap: var(--space-6);
  }

  .compare-bar__summary {
    flex: 0 1 12rem;
  }

  .compare-bar__summary-icon {
    display: block;
  }

  .compare-bar__title-long {
    display: inline;
  }

  .compare-bar__title-short {
    display: none;
  }

  .compare-bar__count--with-hint {
    display: inline;
  }

  .compare-bar__slots {
    flex: 1 1 auto;
    gap: var(--space-3);
  }

  .compare-bar__slot {
    flex: 1 1 0;
  }

  .compare-bar__slot--empty {
    width: auto;
  }

  .compare-bar__product-text,
  .compare-bar__placeholder-text {
    position: static;
    width: auto;
    height: auto;
    overflow: visible;
    clip: auto;
    white-space: normal;
  }

  .compare-bar__product-text {
    display: flex;
    flex: 1 1 auto;
    flex-direction: column;
    min-width: 0;
  }

  .compare-bar__actions {
    gap: var(--space-4);
  }

  .compare-bar__actions .compare-bar__clear--text {
    display: inline-flex;
    min-height: 2.75rem;
    color: var(--color-text-secondary);
  }

  .compare-bar__actions .compare-bar__clear--icon {
    display: none;
  }
}
</style>
