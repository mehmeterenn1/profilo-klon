<script setup lang="ts">
/**
 * StickyProductBar — ürün detayında satın alma kutusu görünümden çıkınca beliren çubuk.
 *
 * - ≥720px: kompakt header'ın hemen altında (top: --header-height-compact) sabit çubuk: küçük görsel + ad/kod + fiyat +
 *   "Sepete Ekle"; altında bölüm sekmeleri (TabNav). Sekmeye tıklamak bölüme yumuşak kaydırır (bölümlerin
 *   `scroll-margin-top` değeri çubuk yüksekliğini hesaba katar — sayfa `--product-bar-offset` verir) ve odağı bölüm başlığına taşır.
 *   Etkin sekme IntersectionObserver ile (ekranın üst bandındaki bölüm) güncellenir.
 * - < 720px: altta sabit fiyat + "Sepete Ekle" çubuğu (karşılaştırma çubuğu açıkken üst üste binmemek için gizlenir).
 * - Görünürlük: `triggerId` öğesi (vars. ProductBuyBox'ın "Sepete Ekle" alanı) ekranın üstünden çıkınca görünür olur.
 *   İlk çizimde gizlidir (SSR ile aynı) → hidrasyon uyuşmazlığı yok.
 */
import type { Product } from '~/types'
import { getMaxCartQuantity } from '~/utils/cart'
import { toProductSummary } from '~/utils/product-detail'

interface ProductSection {
  id: string
  label: string
}

const props = withDefaults(
  defineProps<{
    product: Product
    sections: ProductSection[]
    /** Görünürlüğü izlenen öğenin id'si (vars. satın alma kutusundaki "Sepete Ekle" alanı) */
    triggerId?: string
  }>(),
  { triggerId: 'product-buy-box-cta' },
)

const { add } = useCart()
const compare = useCompareStore()

const visible = ref(false)
const activeId = ref(props.sections[0]?.id ?? '')

const canBuy = computed(() => getMaxCartQuantity(props.product) > 0)
const showMobileBar = computed(() => visible.value && compare.count === 0)

function addToCart(): void {
  if (canBuy.value) add(toProductSummary(props.product), 1)
}

function prefersReducedMotion(): boolean {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

// ── Sekme tıklaması → bölüme kaydır ─────────────────────────────────────────
/** Programla kaydırma sürerken gözlemci etkin sekmeyi değiştirmez (sekme titremesi olmaz) */
let spyLocked = false
let lockTimer: ReturnType<typeof setTimeout> | undefined

function releaseSpyLock(): void {
  spyLocked = false
  clearTimeout(lockTimer)
  window.removeEventListener('scrollend', releaseSpyLock)
}

/** Kilit kaydırma bitince (scrollend) ya da en geç 1,5 sn sonra kalkar (scrollend desteklemeyen tarayıcılar) */
function lockSpy(): void {
  releaseSpyLock()
  spyLocked = true
  window.addEventListener('scrollend', releaseSpyLock, { once: true })
  lockTimer = setTimeout(releaseSpyLock, 1500)
}

function onSelect(id: string): void {
  const target = document.getElementById(id)
  if (!target) return
  activeId.value = id
  lockSpy()
  target.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth', block: 'start' })
  const heading = target.querySelector<HTMLElement>('[data-section-heading]')
  heading?.focus({ preventScroll: true })
}

// ── Gözlemciler ─────────────────────────────────────────────────────────────
let triggerObserver: IntersectionObserver | null = null
let sectionObserver: IntersectionObserver | null = null
const intersecting = new Set<string>()

function headerHeight(): number {
  const raw = getComputedStyle(document.documentElement).getPropertyValue('--header-height-compact').trim()
  const value = Number.parseFloat(raw)
  if (!Number.isFinite(value)) return 56
  const rootFont = Number.parseFloat(getComputedStyle(document.documentElement).fontSize) || 16
  return raw.endsWith('rem') ? value * rootFont : value
}

function observeTrigger(): void {
  triggerObserver?.disconnect()
  const target = document.getElementById(props.triggerId)
  if (!target) {
    visible.value = false
    return
  }
  const top = Math.round(headerHeight())
  triggerObserver = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        // Alan ekranın üst kenarının (header'ın) üstüne çıktıysa çubuk görünür; aşağıdaysa (henüz gelinmediyse) gizli
        visible.value = !entry.isIntersecting && entry.boundingClientRect.top < top
      }
    },
    { rootMargin: `-${top}px 0px 0px 0px`, threshold: 0 },
  )
  triggerObserver.observe(target)
}

function updateActiveFromIntersections(): void {
  if (spyLocked) return
  const first = props.sections.find((section) => intersecting.has(section.id))
  if (first) activeId.value = first.id
}

function observeSections(): void {
  sectionObserver?.disconnect()
  intersecting.clear()
  const wide = window.matchMedia('(min-width: 720px)').matches
  // Etkin bant: header + çubuk altından ekranın ~%45'ine kadar
  const top = Math.round(headerHeight() + (wide ? 136 : 16))
  sectionObserver = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        const id = entry.target.id
        if (entry.isIntersecting) intersecting.add(id)
        else intersecting.delete(id)
      }
      updateActiveFromIntersections()
    },
    { rootMargin: `-${top}px 0px -55% 0px`, threshold: 0 },
  )
  for (const section of props.sections) {
    const element = document.getElementById(section.id)
    if (element) sectionObserver.observe(element)
  }
}

const sectionKey = computed(() => props.sections.map((section) => section.id).join('|'))

watch(sectionKey, () => {
  if (!props.sections.some((section) => section.id === activeId.value)) activeId.value = props.sections[0]?.id ?? ''
  if (import.meta.client) void nextTick(observeSections)
})

watch(
  () => props.product.id,
  () => {
    if (import.meta.client) void nextTick(observeTrigger)
  },
)

onMounted(() => {
  if (typeof IntersectionObserver === 'undefined') return
  observeTrigger()
  observeSections()
})

onBeforeUnmount(() => {
  triggerObserver?.disconnect()
  sectionObserver?.disconnect()
  releaseSpyLock()
})
</script>

<template>
  <div class="sticky-product-bar-root">
    <!-- ≥720px: üst çubuk -->
    <Transition name="sticky-product-bar">
      <div v-show="visible" class="sticky-product-bar" role="region" aria-label="Ürün özeti ve bölüm sekmeleri">
        <div class="sticky-product-bar__main container-wide">
          <BaseImage
            class="sticky-product-bar__thumb"
            :src="product.image"
            alt=""
            ratio="1/1"
            fit="contain"
            width="48"
            height="48"
          />
          <div class="sticky-product-bar__info">
            <p class="sticky-product-bar__name">{{ product.name }}</p>
            <p class="sticky-product-bar__code">{{ product.id }}</p>
          </div>
          <ProductPrice
            class="sticky-product-bar__price"
            :price="product.price"
            :old-price="product.oldPrice"
            :discount-rate="product.discountRate"
            size="sm"
          />
          <BaseButton class="sticky-product-bar__add" icon-left="cart" :disabled="!canBuy" @click="addToCart">
            {{ canBuy ? 'Sepete Ekle' : 'Stokta yok' }}
          </BaseButton>
        </div>
        <div v-if="sections.length" class="sticky-product-bar__tabs">
          <div class="container-wide">
            <TabNav :tabs="sections" :active="activeId" aria-label="Ürün bilgisi bölümleri" @select="onSelect" />
          </div>
        </div>
      </div>
    </Transition>

    <!-- < 720px: alt çubuk -->
    <Transition name="sticky-product-bar-mobile">
      <div v-show="showMobileBar" class="sticky-product-bar-mobile" role="region" aria-label="Hızlı satın alma">
        <ProductPrice
          class="sticky-product-bar-mobile__price"
          :price="product.price"
          :old-price="product.oldPrice"
          :discount-rate="product.discountRate"
          size="sm"
          show-vat-note
        />
        <BaseButton class="sticky-product-bar-mobile__add" icon-left="cart" :disabled="!canBuy" @click="addToCart">
          {{ canBuy ? 'Sepete Ekle' : 'Stokta yok' }}
        </BaseButton>
      </div>
    </Transition>
  </div>
</template>

<style scoped>
.sticky-product-bar-root {
  display: contents;
}

/* ---- Üst çubuk (≥720px) ---- */
.sticky-product-bar {
  position: fixed;
  top: var(--header-height-compact);
  right: 0;
  left: 0;
  z-index: var(--z-sticky);
  display: none;
  padding-right: var(--scroll-lock-gap, 0px);
  border-bottom: 1px solid var(--color-border);
  background: var(--color-surface);
  box-shadow: var(--shadow-md);
}

.sticky-product-bar__main {
  display: flex;
  align-items: center;
  gap: var(--space-4);
  min-height: 4rem;
  padding-block: var(--space-2);
}

.sticky-product-bar__thumb {
  flex: 0 0 3rem;
  width: 3rem;
}

.sticky-product-bar__info {
  flex: 1 1 auto;
  min-width: 0;
}

.sticky-product-bar__name {
  overflow: hidden;
  color: var(--color-brand);
  font-size: var(--fs-md);
  font-weight: var(--fw-semibold);
  line-height: var(--lh-tight);
  text-overflow: ellipsis;
  white-space: nowrap;
}

.sticky-product-bar__code {
  color: var(--color-text-secondary);
  font-size: var(--fs-xs);
  line-height: var(--lh-tight);
}

.sticky-product-bar__price {
  flex-shrink: 0;
  align-items: flex-end;
  text-align: right;
}

.sticky-product-bar__add {
  flex-shrink: 0;
}

.sticky-product-bar__tabs {
  border-top: 1px solid var(--color-border);
}

.sticky-product-bar__tabs :deep(.tab-nav__list) {
  box-shadow: none;
}

.sticky-product-bar-enter-active,
.sticky-product-bar-leave-active {
  transition:
    transform var(--transition),
    opacity var(--transition);
}

.sticky-product-bar-enter-from,
.sticky-product-bar-leave-to {
  opacity: 0;
  transform: translateY(-1rem);
}

/* ---- Alt çubuk (< 720px) ---- */
.sticky-product-bar-mobile {
  position: fixed;
  right: 0;
  bottom: var(--cookie-banner-height, 0px);
  left: 0;
  z-index: var(--z-sticky);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-3);
  padding: var(--space-2) var(--gutter);
  /* BackToTop görünürken (--back-to-top-offset) düğme sağdaki yuvarlak düğmenin altında kalmasın */
  padding-right: calc(var(--gutter) + var(--back-to-top-offset, 0px));
  padding-bottom: max(var(--space-2), env(safe-area-inset-bottom));
  border-top: 1px solid var(--color-border);
  background: var(--color-surface);
  box-shadow: 0 -4px 16px color-mix(in srgb, var(--color-text) 10%, transparent);
}

.sticky-product-bar-mobile__price {
  min-width: 0;
}

.sticky-product-bar-mobile__add {
  flex-shrink: 0;
}

.sticky-product-bar-mobile-enter-active,
.sticky-product-bar-mobile-leave-active {
  transition: transform var(--transition);
}

.sticky-product-bar-mobile-enter-from,
.sticky-product-bar-mobile-leave-to {
  transform: translateY(100%);
}

@media (min-width: 720px) {
  .sticky-product-bar {
    display: block;
  }

  .sticky-product-bar-mobile {
    display: none;
  }
}
</style>
