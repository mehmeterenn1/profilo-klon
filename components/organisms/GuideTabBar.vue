<script setup lang="ts">
/**
 * GuideTabBar — yeni şablonlu satın alma rehberinin yapışkan bölüm çubuğu (sekmeler TabNav `segment`; her sekme bölümün
 * `#çapa` bağlantısıdır).
 *
 * - Kompakt header'ın altına yapışır ve kapsayıcısının (rehber gövdesi) sonuna kadar kalır.
 * - Okunan bölümün sekmesi vurgulanır; ilk bölüme gelinene kadar (ve ilk render'da) ilk sekme etkindir. Hesap yalnız
 *   istemcide, kaydırma ve pencere boyutu değişince yapılır.
 * - Kaydırma çizgisini (main.css `--scroll-line`) çubuğun altına alır: çapayla gidilen bölüm de klavyeyle odaklanan öğe
 *   de çubuğun arkasında kalmaz (StickyProductBar'daki gibi).
 */
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import type { TabNavItem } from '~/types'

const props = defineProps<{
  /** Sayfadaki sırasıyla bölümler; `id` bölümün kimliğidir */
  tabs: TabNavItem[]
}>()

/** Çizgiye tam oturan bölüm, alt piksel yuvarlamasında "henüz gelinmedi" sayılmasın (px) */
const LINE_TOLERANCE = 2

const readingId = ref('')
const activeTab = computed(() => readingId.value || (props.tabs[0]?.id ?? ''))

/**
 * Okunan bölüm: üst kenarı, sekmesine tıklanınca oturacağı çizgiyi (html `scroll-padding-top` + bölümün
 * `scroll-margin-top` değeri) geçmiş son bölüm. Böylece tıklanan sekme ile vurgulanan sekme her genişlikte aynıdır.
 */
function updateReadingSection(): void {
  const headerSpace = Number.parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0
  let current = ''
  for (const { id } of props.tabs) {
    const section = document.getElementById(id)
    if (!section) continue
    const line = headerSpace + (Number.parseFloat(getComputedStyle(section).scrollMarginTop) || 0)
    if (section.getBoundingClientRect().top > line + LINE_TOLERANCE) break
    current = id
  }
  readingId.value = current
}

/** Tıklanan sekmeye kayarken yol üstündeki bölümlerin sekmeleri işaretlenmez; kaydırma bitince yeniden bakılır */
const spy = useScrollSpyLock(updateReadingSection)

function onSelect(id: string): void {
  readingId.value = id
  spy.lock()
}

let frame = 0
/** Kaydırınca ve pencere boyutu değişince (metin yeniden akar, kaydırma olayı gelmez) */
function scheduleReadingUpdate(): void {
  if (frame !== 0) return
  frame = window.requestAnimationFrame(() => {
    frame = 0
    if (!spy.isLocked()) updateReadingSection()
  })
}

watch(
  () => props.tabs,
  () => {
    readingId.value = ''
    void nextTick(updateReadingSection)
  },
)

onMounted(() => {
  updateReadingSection()
  window.addEventListener('scroll', scheduleReadingUpdate, { passive: true })
  window.addEventListener('resize', scheduleReadingUpdate, { passive: true })
})

onBeforeUnmount(() => {
  window.removeEventListener('scroll', scheduleReadingUpdate)
  window.removeEventListener('resize', scheduleReadingUpdate)
  if (frame !== 0) window.cancelAnimationFrame(frame)
})
</script>

<template>
  <div class="guide-tab-bar">
    <TabNav :tabs="tabs" :active="activeTab" variant="segment" aria-label="Bu rehberde" @select="onSelect" />
  </div>
</template>

<style scoped>
.guide-tab-bar {
  position: sticky;
  top: var(--header-height-compact);
  z-index: var(--z-sticky);
  border-bottom: 1px solid var(--color-border-soft);
  background: var(--color-surface);
  box-shadow: var(--shadow-float-hover);
}

/* Yapışan çubuk kaydırma payının içindedir: sekmelerin kaydırma alanı payın altına taşınır, yoksa tarayıcı her Tab'da
   sayfayı yukarı kaydırırdı (AppHeader'daki gibi) */
.guide-tab-bar :deep(.tab-nav__tab) {
  --guide-tab-scroll-shift: calc(var(--scroll-line) - var(--header-height-compact));

  scroll-margin-block: calc(-1 * var(--guide-tab-scroll-shift)) var(--guide-tab-scroll-shift);
}

/* Kâğıtta yapışkan çubuk metnin üstüne basılmasın */
@media print {
  .guide-tab-bar {
    position: static;
  }
}

/* Kaydırma çizgisi çubuğun altında: Profilo'da bölümün üstü ekranın 8 / 11 / 11.25rem altında durur */
:global(html:has(.guide-tab-bar)) {
  --scroll-line: 8rem;
}

@media (min-width: 720px) {
  :global(html:has(.guide-tab-bar)) {
    --scroll-line: 11rem;
  }
}

@media (min-width: 1200px) {
  :global(html:has(.guide-tab-bar)) {
    --scroll-line: 11.25rem;
  }
}
</style>
