<script setup lang="ts">
/**
 * StickyProductBar — ürün detayında satın alma kutusundaki "Sepete Ekle" alanı görünümden çıkınca beliren çubuk.
 *
 * Profilo'daki gibi her genişlikte ekranın en üstünde (top: 0) durur; çubuk belirince kompakt header yukarı kayıp gizlenir
 * (`ui.hideHeader('product-bar')`), çubuk kaybolunca ve sayfadan çıkınca header geri gelir (`ui.showHeader`).
 * - ≥720px: ürün satırı (solda 16px / 24px marka mavisi ürün adı, sağda 14px fiyat + "KDV dahil" ve sepet düğmesi) +
 *   altında ortalanmış kutu sekmeler (44px; etkin olan açık mavi-gri zeminli). İçerik tam genişlikte, kenar boşluğu sayfa
 *   kabıyla aynı (`--container-wide-pad`: 16 / 32 / 48px).
 *   Profilo: 720–1199px 134px (12px dikey boşluk, 48px kare turuncu sepet düğmesi), ≥1200 142px (16px dikey boşluk,
 *   48px kart turuncusu metinli "Sepete Ekle"), ≥1600 150px (sekme satırı 12px dikey boşluklu).
 * - < 720px (Profilo 375: 106px): ürün satırında yalnız fiyat (12px) ve 32px kare turuncu sepet düğmesi; altında yatay
 *   kaydırılan 32px sekmeler. Kare düğmelerde metin görünmez ama ekran okuyucuya "Sepete Ekle" olarak okunur.
 * - Sekmeye tıklamak bölüme yumuşak kaydırır (bölümlerin `scroll-margin-top` değeri çubuk yüksekliğini hesaba katar —
 *   sayfa `--product-bar-offset` verir) ve odağı bölüm başlığına taşır. Etkin sekme IntersectionObserver ile (ekranın üst
 *   bandındaki bölüm) güncellenir.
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

/** ui store'da header'ı gizleyen kaynak anahtarı */
const HEADER_HIDER_KEY = 'product-bar'
/** Çubuk yükseklikleri (px; Profilo, kırılım başına): sekme gözlemcisinin üst bandı bunların altından başlar */
const BAR_HEIGHTS: ReadonlyArray<readonly [query: string, height: number]> = [
  ['(min-width: 1600px)', 150],
  ['(min-width: 1200px)', 142],
  ['(min-width: 720px)', 134],
]
const BAR_HEIGHT_MOBILE = 106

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
const ui = useUiStore()

const visible = ref(false)
const activeId = ref(props.sections[0]?.id ?? '')

const canBuy = computed(() => getMaxCartQuantity(props.product) > 0)

function addToCart(): void {
  if (canBuy.value) add(toProductSummary(props.product), 1)
}

// Çubuk görünürken kompakt header gizlenir (AppHeader yukarı kaydırır); çubuk gizlenince geri gelir
watch(visible, (shown) => {
  if (shown) ui.hideHeader(HEADER_HIDER_KEY)
  else ui.showHeader(HEADER_HIDER_KEY)
})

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
    // Kök aşağı doğru çok uzatılır: alan ekranın altında kalsa da "kesişiyor" sayılır. Böylece sayfa alttan doğrudan başa
    // atlandığında (alan hiç görünür alana girmeden) da geri çağrı gelir ve çubuk gizlenir.
    { rootMargin: `-${top}px 0px 100000px 0px`, threshold: 0 },
  )
  triggerObserver.observe(target)
}

function updateActiveFromIntersections(): void {
  if (spyLocked) return
  const first = props.sections.find((section) => intersecting.has(section.id))
  if (first) activeId.value = first.id
}

function barHeight(): number {
  return BAR_HEIGHTS.find(([query]) => window.matchMedia(query).matches)?.[1] ?? BAR_HEIGHT_MOBILE
}

function observeSections(): void {
  sectionObserver?.disconnect()
  intersecting.clear()
  // Etkin bant: çubuğun altından ekranın ~%45'ine kadar
  const top = barHeight() + 16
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
  ui.showHeader(HEADER_HIDER_KEY)
})
</script>

<template>
  <Transition name="sticky-product-bar">
    <div v-show="visible" class="sticky-product-bar" role="region" aria-label="Ürün özeti ve bölüm sekmeleri">
      <div class="sticky-product-bar__main">
        <p class="sticky-product-bar__name">{{ product.name }}</p>
        <ProductPrice
          class="sticky-product-bar__price"
          :price="product.price"
          :old-price="product.oldPrice"
          :discount-rate="product.discountRate"
          size="sm"
          show-vat-note
        />
        <BaseButton class="sticky-product-bar__add" icon-left="cart" :disabled="!canBuy" @click="addToCart">
          <span class="sticky-product-bar__add-text">{{ canBuy ? 'Sepete Ekle' : 'Stokta yok' }}</span>
        </BaseButton>
      </div>
      <div v-if="sections.length" class="sticky-product-bar__tabs">
        <TabNav :tabs="sections" :active="activeId" aria-label="Ürün bilgisi bölümleri" @select="onSelect" />
      </div>
    </div>
  </Transition>
</template>

<style scoped>
/* ---- Çubuk: her genişlikte ekranın en üstünde (kompakt header bu sırada gizlidir) ---- */
.sticky-product-bar {
  position: fixed;
  top: 0;
  right: 0;
  left: 0;
  z-index: var(--z-sticky);
  padding-right: var(--scroll-lock-gap, 0px);
  background: var(--color-surface);
}

/* Ürün satırı (Profilo 375: 12px 16px boşluk + 32px düğme = 57px; 720–1199: 12px + 48px = 73px; ≥1200: 16px + 48px = 81px) */
.sticky-product-bar__main {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-6);
  padding: var(--space-3) var(--container-wide-pad);
  border-bottom: 1px solid var(--color-border-soft);
  box-shadow: var(--shadow-sm);
}

/* Mobilde ad yok (Profilo); ≥720'de solda tek satır */
.sticky-product-bar__name {
  display: none;
  flex: 1 1 auto;
  min-width: 0;
  overflow: hidden;
  color: var(--color-brand);
  font-size: var(--fs-md);
  font-weight: var(--fw-semibold);
  line-height: 1.5rem;
  text-overflow: ellipsis;
  white-space: nowrap;
}

/* Fiyat: mobil 12px / 16px + 10px / 12px "KDV dahil" (sola yaslı); ≥720 14px / 20px + 12px / 16px (sağa yaslı) */
.sticky-product-bar__price {
  min-width: 0;
}

.sticky-product-bar__price :deep(.product-price__current) {
  row-gap: var(--space-1);
}

.sticky-product-bar__price :deep(.product-price__vat) {
  flex-basis: 100%;
  font-size: 0.625rem;
  line-height: 0.75rem;
}

.sticky-product-bar__price.product-price--sm :deep(.product-price__amount) {
  font-size: var(--fs-xs);
  line-height: 1rem;
}

/*
 * Sepet düğmesi (Profilo): <720 32px (S) kare, 720–1199 48px (M) kare — birincil turuncu, yalnız ikon; ≥1200 metinli M düğme
 * (kart turuncusu). Boyut BaseButton md varsayılanıdır; mobil S değerleri yereldir, çünkü BaseButton'da 720'de S → M geçip
 * M'de kalan boyut yok (`responsive` ≥1200'de L'ye büyür, `sm-md` M'ye ancak 1200'de geçer; Profilo 720'den itibaren M).
 */
.sticky-product-bar__main .sticky-product-bar__add {
  --btn-height: 2rem;
  --btn-icon: 1rem;

  flex-shrink: 0;
  width: var(--btn-height);
  gap: 0;
  padding: 0;
}

.sticky-product-bar__add-text {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
}

/*
 * Bölüm sekmeleri (Profilo): 8px dikey boşluklu satırda kutu sekmeler — mobil 32px (8px 12px, 12px / 16px), ≥720 44px
 * (12px 16px, 14px / 20px) yarı kalın koyu metin, köşe 4px; etkin olan açık mavi-gri zeminli. TabNav'ın alt çizgili
 * görünümü burada kutu görünümüne çevrilir.
 */
.sticky-product-bar__tabs {
  padding-block: var(--space-2);
  border-bottom: 1px solid var(--color-border-soft);
  box-shadow: var(--shadow-sm);
}

.sticky-product-bar__tabs :deep(.tab-nav .tab-nav__list) {
  gap: 0.1875rem;
  padding-inline: var(--container-wide-pad);
  box-shadow: none;
}

/* Otomatik kenar boşlukları sekmeleri ortalar; sığmayınca sıfırlanır (kaydırmada baş kırpılmaz) */
.sticky-product-bar__tabs :deep(.tab-nav .tab-nav__item:first-child) {
  margin-inline-start: auto;
}

.sticky-product-bar__tabs :deep(.tab-nav .tab-nav__item:last-child) {
  margin-inline-end: auto;
}

.sticky-product-bar__tabs :deep(.tab-nav .tab-nav__tab) {
  min-height: 2rem;
  padding: var(--space-2) var(--space-3);
  border-radius: var(--radius-sm);
  color: var(--color-text);
  font-size: var(--fs-xs);
  line-height: 1rem;
}

.sticky-product-bar__tabs :deep(.tab-nav .tab-nav__tab::after) {
  content: none;
}

.sticky-product-bar__tabs :deep(.tab-nav .tab-nav__tab--active) {
  background: var(--color-surface-alt);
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

@media (min-width: 720px) {
  .sticky-product-bar__name {
    display: block;
  }

  .sticky-product-bar__price {
    flex-shrink: 0;
    align-items: flex-end;
    text-align: right;
  }

  .sticky-product-bar__price :deep(.product-price__current) {
    justify-content: flex-end;
  }

  .sticky-product-bar__price :deep(.product-price__vat) {
    font-size: var(--fs-xs);
    line-height: 1rem;
    text-align: end;
  }

  .sticky-product-bar__price.product-price--sm :deep(.product-price__amount) {
    font-size: var(--fs-sm);
    line-height: 1.25rem;
  }

  /* 48px kare: mobil S değerleri BaseButton md değerlerine (48px, 20px ikon) döner */
  .sticky-product-bar__main .sticky-product-bar__add {
    --btn-height: 3rem;
    --btn-icon: 1.25rem;
  }

  .sticky-product-bar__tabs :deep(.tab-nav .tab-nav__list) {
    gap: 0.375rem;
  }

  .sticky-product-bar__tabs :deep(.tab-nav .tab-nav__tab) {
    min-height: 2.75rem;
    padding: var(--space-3) var(--space-4);
    font-size: var(--fs-sm);
    line-height: 1.25rem;
  }
}

/*
 * ≥1200px (Profilo 1440 / 2560): ürün satırı 16px dikey boşluklu (kenar boşluğu sayfa kabıyla aynı: 3rem); sepet düğmesi
 * metinli (20px ikon + 6px + 14px / 20px metin, 24px yatay boşluk; BaseButton md), kart turuncusu
 */
@media (min-width: 1200px) {
  .sticky-product-bar__main {
    padding-block: var(--space-4);
  }

  .sticky-product-bar__main .sticky-product-bar__add {
    --btn-bg: var(--color-cta-card);
    --btn-border: var(--color-cta-card);
    --btn-bg-hover: var(--color-cta-card-hover);
    --btn-border-hover: var(--color-cta-card-hover);
    --btn-bg-active: var(--color-cta-card-pressed);
    --btn-border-active: var(--color-cta-card-pressed);

    width: auto;
    gap: var(--btn-gap);
    padding: var(--space-2) var(--btn-padding-x);
  }

  .sticky-product-bar__add-text {
    position: static;
    width: auto;
    height: auto;
    overflow: visible;
    clip-path: none;
  }
}

/* ≥1600px (Profilo 2560): sekme satırı 12px dikey boşluklu (çubuk 150px), sekmeler 24px yatay boşluklu */
@media (min-width: 1600px) {
  .sticky-product-bar__tabs {
    padding-block: var(--space-3);
  }

  .sticky-product-bar__tabs :deep(.tab-nav .tab-nav__tab) {
    padding-inline: var(--space-6);
  }
}
</style>
