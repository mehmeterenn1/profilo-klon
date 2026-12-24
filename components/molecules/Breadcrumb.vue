<script setup lang="ts">
/**
 * Breadcrumb — sayfa yolu: ev ikonu › Kategori › Alt kategori › Ürün.
 *
 * - İlk öğe her zaman ana sayfaya giden ev ikonudur (Profilo gibi görünmez "Ana sayfaya git" metniyle). `items` dizisi
 *   ana sayfa öğesiyle (`to: '/'`) başlıyorsa o öğe ev ikonuyla birleştirilir, iki kez çizilmez.
 * - Son öğe bağlantı değildir ve `aria-current="page"` taşır; `to`'su olmayan ara öğeler düz metindir.
 * - Mobilde uzun yollar tek satırda yatay kaydırılır (yüklenince son öğe görünür olacak şekilde kaydırılır);
 *   tablet ve masaüstünde satır kırılır.
 * - JSON-LD (BreadcrumbList) sayfa tarafında eklenir.
 * - `variant` (Profilo footer yolu, AppFooter kullanır):
 *   - `footer` (≥1200): tam yol tek satırda değil sarmalı, öğeler arası 12px; 16px ev ikonu (bağlantı 24×20: ikon + 8px
 *     sağ boşluk) ve 16px %80 opak ayraçlar, bağlantılar 14px/20px koyu metin + %40 turuncu ince alt çizgi (8px aşağıda),
 *     son öğe %80 opak düz metin. (Profilo ayraçları ayrı <li>'lerdir; burada ayraç, okunmayan bir süs olarak öğenin
 *     içindedir — liste ekran okuyucuda yalnız yol öğelerini sayar, görünüm aynıdır.)
 *   - `compact` (<1200): yalnız bir üst seviyeye dönüş bağlantısı — 16px sol ok + altı çizili üst öğe adı.
 *   - `default`: sayfa üstü yol (ürün sayfası vb.), yukarıdaki davranış.
 */
import { computed, nextTick, onMounted, ref, watch } from 'vue'
import type { BreadcrumbItem } from '~/types'

const props = withDefaults(
  defineProps<{
    items: BreadcrumbItem[]
    variant?: 'default' | 'footer' | 'compact'
  }>(),
  { variant: 'default' },
)

const list = ref<HTMLOListElement | null>(null)

/** Ev ikonundan sonra çizilecek öğeler (boş etiketler ve baştaki "/" öğesi ayıklanır) */
const trail = computed<BreadcrumbItem[]>(() => {
  const items = props.items.filter((item) => item.label.trim() !== '')
  const [first] = items
  return first?.to === '/' ? items.slice(1) : items
})

/** `compact`: son öğeden önceki en yakın bağlantılı öğe (yoksa ana sayfa) */
const parentLink = computed<{ label: string; to: string }>(() => {
  const linked = props.items.slice(0, -1).filter((item) => item.label.trim() !== '' && item.to)
  const parent = linked[linked.length - 1]
  return parent?.to ? { label: parent.label, to: parent.to } : { label: 'Ana sayfa', to: '/' }
})

const iconSizes = computed(() => (props.variant === 'footer' ? { home: 16, separator: 16 } : { home: 18, separator: 14 }))

/** Mobilde taşan yolun sonunu (aktif sayfayı) görünür yapar */
function revealCurrent(): void {
  const element = list.value
  if (element && element.scrollWidth > element.clientWidth) {
    element.scrollLeft = element.scrollWidth
  }
}

onMounted(revealCurrent)
watch(trail, () => {
  void nextTick(revealCurrent)
})
</script>

<template>
  <nav v-if="variant === 'compact'" class="breadcrumb breadcrumb--compact" aria-label="Breadcrumb">
    <ol class="breadcrumb__list">
      <li class="breadcrumb__item">
        <NuxtLink :to="parentLink.to" class="breadcrumb__back">
          <BaseIcon name="chevron-left" :size="16" class="breadcrumb__back-icon" />
          <span class="breadcrumb__back-label">{{ parentLink.label }}</span>
        </NuxtLink>
      </li>
    </ol>
  </nav>
  <nav v-else class="breadcrumb" :class="`breadcrumb--${variant}`" aria-label="Breadcrumb">
    <ol ref="list" class="breadcrumb__list">
      <li class="breadcrumb__item breadcrumb__item--home">
        <NuxtLink
          to="/"
          class="breadcrumb__link breadcrumb__home"
          :aria-current="trail.length === 0 ? 'page' : undefined"
        >
          <BaseIcon name="home" :size="iconSizes.home" class="breadcrumb__home-icon" />
          <span class="visually-hidden">Ana sayfaya git</span>
        </NuxtLink>
      </li>
      <li v-for="(item, index) in trail" :key="`${index}-${item.label}`" class="breadcrumb__item">
        <BaseIcon name="chevron-right" :size="iconSizes.separator" :stroke-width="2" class="breadcrumb__separator" />
        <span v-if="index === trail.length - 1" class="breadcrumb__current" aria-current="page">
          {{ item.label }}
        </span>
        <NuxtLink v-else-if="item.to" :to="item.to" class="breadcrumb__link">{{ item.label }}</NuxtLink>
        <span v-else class="breadcrumb__text">{{ item.label }}</span>
      </li>
    </ol>
  </nav>
</template>

<style scoped>
.breadcrumb {
  min-width: 0;
  font-size: var(--fs-sm);
  line-height: var(--lh-tight);
}

.breadcrumb__list {
  display: flex;
  align-items: center;
  overflow-x: auto;
  white-space: nowrap;
  scrollbar-width: none;
  -webkit-overflow-scrolling: touch;
  overscroll-behavior-x: contain;
}

.breadcrumb__list::-webkit-scrollbar {
  display: none;
}

.breadcrumb__item {
  display: inline-flex;
  flex-shrink: 0;
  align-items: center;
}

.breadcrumb__separator {
  margin-inline: var(--space-1);
  color: var(--color-text-muted);
}

/* Dokunmatik ekranlarda en az 44px dokunma alanı */
.breadcrumb__link,
.breadcrumb__text,
.breadcrumb__current {
  display: inline-flex;
  align-items: center;
  min-height: 2.75rem;
  padding-inline: 0.125rem;
}

.breadcrumb__link {
  color: var(--color-text-secondary);
  border-radius: var(--radius-sm);
  text-underline-offset: 0.2em;
  transition: color var(--transition-fast);
}

.breadcrumb__home {
  justify-content: center;
  min-width: 2rem;
  color: var(--color-brand);
}

.breadcrumb__text {
  color: var(--color-text-secondary);
}

.breadcrumb__current {
  color: var(--color-text);
  font-weight: var(--fw-semibold);
}

@media (hover: hover) {
  .breadcrumb__link:hover {
    color: var(--color-brand);
    text-decoration: underline;
  }

  .breadcrumb__home:hover {
    color: var(--color-brand-dark);
  }
}

@media (min-width: 720px) {
  .breadcrumb__list {
    flex-wrap: wrap;
    overflow: visible;
    white-space: normal;
  }
}

@media (min-width: 1200px) {
  .breadcrumb__separator {
    margin-inline: var(--space-2);
  }

  .breadcrumb__link,
  .breadcrumb__text,
  .breadcrumb__current {
    min-height: 2rem;
  }
}

/* ---- variant="footer" (Profilo footer yolu, ≥1200): sarmalı satır, 12px aralık ---- */
.breadcrumb--footer .breadcrumb__list {
  flex-wrap: wrap;
  gap: var(--space-3);
  overflow: visible;
  white-space: normal;
}

.breadcrumb--footer .breadcrumb__item {
  gap: var(--space-3);
  flex-shrink: 1;
}

.breadcrumb--footer .breadcrumb__separator {
  margin-inline: 0;
  color: var(--color-text);
  opacity: 0.8;
}

.breadcrumb--footer .breadcrumb__link,
.breadcrumb--footer .breadcrumb__text,
.breadcrumb--footer .breadcrumb__current {
  min-height: 0;
  padding-inline: 0;
  color: var(--color-text);
  font-size: var(--fs-sm);
  line-height: 1.25rem;
}

/* Profilo ev bağlantısı 24×20: 16px ikon + 8px sağ boşluk, satır yüksekliği 20px */
.breadcrumb--footer .breadcrumb__home {
  justify-content: flex-start;
  min-width: 0;
  height: 1.25rem;
}

.breadcrumb--footer .breadcrumb__home-icon {
  margin-right: var(--space-2);
}

.breadcrumb--footer .breadcrumb__current,
.breadcrumb--footer .breadcrumb__text {
  font-weight: var(--fw-regular);
  opacity: 0.8;
}

/* Footer ve compact bağlantıları: Profilo metin bağlantısı (koyu, %40 turuncu ince alt çizgi; hover #d36200 + %80,
   basılı #ba5700 + %65) */
.breadcrumb--footer .breadcrumb__link:not(.breadcrumb__home),
.breadcrumb__back-label {
  text-decoration: underline;
  text-decoration-color: var(--color-link-underline);
  text-decoration-thickness: 0.03125rem;
  text-underline-offset: 0.5rem;
}

.breadcrumb--footer .breadcrumb__link,
.breadcrumb__back {
  transition:
    color var(--transition-profilo),
    opacity var(--transition-profilo);
}

@media (hover: hover) {
  .breadcrumb--footer .breadcrumb__link:hover,
  .breadcrumb--footer .breadcrumb__home:hover,
  .breadcrumb__back:hover {
    color: var(--color-primary-dark);
    text-decoration-color: var(--color-primary-dark);
    opacity: 0.8;
  }

  .breadcrumb__back:hover .breadcrumb__back-label {
    text-decoration-color: var(--color-primary-dark);
  }
}

.breadcrumb--footer .breadcrumb__link:active,
.breadcrumb__back:active {
  color: var(--color-primary-pressed);
  opacity: 0.65;
}

/* ---- variant="compact" (Profilo footer yolu, <1200): yalnız üst seviyeye dönüş ---- */
.breadcrumb--compact .breadcrumb__list {
  overflow: visible;
}

.breadcrumb__back {
  display: inline-flex;
  align-items: center;
  color: var(--color-text);
  font-size: var(--fs-sm);
  line-height: 1.25rem;
}

.breadcrumb__back-icon {
  flex-shrink: 0;
  margin-right: var(--space-2);
}

.breadcrumb__back-label {
  min-width: 0;
  white-space: normal;
}
</style>
