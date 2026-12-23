<script lang="ts">
/** Sekme tipi merkezi `types/ui.ts`'tedir; eski içe aktarmalar için yeniden dışa aktarılır */
import type { TabNavItem } from '~/types'

export type { TabNavItem }
</script>

<script setup lang="ts">
/**
 * TabNav — yatay sekme şeridi (ürün detayındaki bölüm sekmeleri, hesap sayfası filtreleri ...).
 *
 * - Bilerek `role="tablist"` DEĞİLDİR: sayfa içi bölümlere bağlantı olarak da kullanılır →
 *   `<nav>` + düğmeler; etkin sekme `aria-current="true"`. Seçim `select(id)` ile bildirilir
 *   (kaydırma / içerik değişimi üst bileşenin işidir).
 * - `underline`: alt çizgili şerit, etkin sekmenin altında mavi (--color-accent) çizgi;
 *   `pill`: yuvarlak hap düğmeler, etkin olan mavi dolgulu.
 * - Mobilde şerit yatay kaydırılır; etkin sekme değişince görünür alana (yalnız yatayda) kaydırılır.
 */
import { nextTick, onMounted, ref, watch } from 'vue'

const props = withDefaults(
  defineProps<{
    tabs: TabNavItem[]
    active: string
    variant?: 'underline' | 'pill'
    /** <nav> öğesinin erişilebilir adı */
    ariaLabel?: string
  }>(),
  { variant: 'underline', ariaLabel: 'Sayfa bölümleri' },
)

const emit = defineEmits<{ select: [id: string] }>()

const list = ref<HTMLUListElement | null>(null)

function prefersReducedMotion(): boolean {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

/** Etkin sekmeyi şeridin ortasına getirir (sayfayı dikeyde kaydırmadan) */
function revealActive(smooth: boolean): void {
  const container = list.value
  if (!container || container.scrollWidth <= container.clientWidth) return
  const index = props.tabs.findIndex((tab) => tab.id === props.active)
  const item = container.children[index]
  if (!(item instanceof HTMLElement)) return
  const left = item.offsetLeft - (container.clientWidth - item.offsetWidth) / 2
  container.scrollTo({ left: Math.max(0, left), behavior: smooth && !prefersReducedMotion() ? 'smooth' : 'auto' })
}

onMounted(() => revealActive(false))

watch(
  () => props.active,
  () => {
    void nextTick(() => revealActive(true))
  },
)
</script>

<template>
  <nav class="tab-nav" :class="`tab-nav--${variant}`" :aria-label="ariaLabel">
    <ul ref="list" class="tab-nav__list">
      <li v-for="tab in tabs" :key="tab.id" class="tab-nav__item">
        <button
          type="button"
          class="tab-nav__tab"
          :class="{ 'tab-nav__tab--active': tab.id === active }"
          :aria-current="tab.id === active ? 'true' : undefined"
          @click="emit('select', tab.id)"
        >
          {{ tab.label }}
        </button>
      </li>
    </ul>
  </nav>
</template>

<style scoped>
.tab-nav {
  min-width: 0;
}

.tab-nav__list {
  position: relative;
  display: flex;
  overflow-x: auto;
  scrollbar-width: none;
  -webkit-overflow-scrolling: touch;
  overscroll-behavior-x: contain;
}

.tab-nav__list::-webkit-scrollbar {
  display: none;
}

.tab-nav__item {
  display: flex;
  flex-shrink: 0;
}

.tab-nav__tab {
  position: relative;
  display: inline-flex;
  align-items: center;
  white-space: nowrap;
  font-weight: var(--fw-semibold);
  line-height: var(--lh-tight);
  transition:
    color var(--transition-fast),
    background-color var(--transition-fast),
    border-color var(--transition-fast);
}

/* Kaydırma alanı kırpmasın diye içe doğru odak halkası. Saydam çerçeve forced-colors modunda (box-shadow çizilmez)
   main.css kuralıyla sistem rengine boyanır; -2px ile o modda da içeride kalır. */
.tab-nav__tab:focus-visible {
  outline: 2px solid transparent;
  outline-offset: -2px;
  box-shadow: inset 0 0 0 2px var(--color-accent);
}

/* ---- underline ---- */
.tab-nav--underline .tab-nav__list {
  gap: var(--space-5);
  box-shadow: inset 0 -1px 0 var(--color-border);
}

.tab-nav--underline .tab-nav__tab {
  min-height: 3rem;
  padding: var(--space-3) 0.125rem;
  color: var(--color-text-secondary);
  font-size: var(--fs-sm);
}

.tab-nav--underline .tab-nav__tab::after {
  content: '';
  position: absolute;
  right: 0;
  bottom: 0;
  left: 0;
  height: 3px;
  border-radius: 3px 3px 0 0;
  background: var(--color-accent);
  transform: scaleX(0);
  transition: transform var(--transition);
}

.tab-nav--underline .tab-nav__tab--active {
  color: var(--color-text);
}

.tab-nav--underline .tab-nav__tab--active::after {
  transform: scaleX(1);
}

/* ---- pill ---- */
.tab-nav--pill .tab-nav__list {
  gap: var(--space-2);
}

.tab-nav--pill .tab-nav__tab {
  min-height: 2.75rem;
  padding: 0 var(--space-4);
  border: 1px solid var(--color-border-strong);
  border-radius: var(--radius-pill);
  background: var(--color-surface);
  color: var(--color-text);
  font-size: var(--fs-sm);
}

.tab-nav--pill .tab-nav__tab--active {
  border-color: var(--color-brand);
  background: var(--color-brand);
  color: var(--color-text-inverse);
}

.tab-nav--pill .tab-nav__tab--active:focus-visible {
  box-shadow: var(--focus-ring);
}

@media (hover: hover) {
  .tab-nav--underline .tab-nav__tab:not(.tab-nav__tab--active):hover {
    color: var(--color-brand);
  }

  .tab-nav--pill .tab-nav__tab:not(.tab-nav__tab--active):hover {
    border-color: var(--color-brand);
    color: var(--color-brand);
  }
}

@media (min-width: 720px) {
  .tab-nav--underline .tab-nav__list {
    gap: var(--space-8);
  }

  .tab-nav--underline .tab-nav__tab {
    min-height: 3.5rem;
    font-size: var(--fs-md);
  }
}

@media (min-width: 1200px) {
  .tab-nav--underline .tab-nav__list {
    gap: var(--space-10);
  }
}
</style>
