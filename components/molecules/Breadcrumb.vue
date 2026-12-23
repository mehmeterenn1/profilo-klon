<script setup lang="ts">
/**
 * Breadcrumb — sayfa yolu: ev ikonu › Kategori › Alt kategori › Ürün.
 *
 * - İlk öğe her zaman ana sayfaya giden ev ikonudur (görünmez "Ana sayfa" metniyle). `items` dizisi
 *   ana sayfa öğesiyle (`to: '/'`) başlıyorsa o öğe ev ikonuyla birleştirilir, iki kez çizilmez.
 * - Son öğe bağlantı değildir ve `aria-current="page"` taşır; `to`'su olmayan ara öğeler düz metindir.
 * - Mobilde uzun yollar tek satırda yatay kaydırılır (yüklenince son öğe görünür olacak şekilde kaydırılır);
 *   tablet ve masaüstünde satır kırılır.
 * - JSON-LD (BreadcrumbList) sayfa tarafında eklenir.
 */
import { computed, nextTick, onMounted, ref, watch } from 'vue'
import type { BreadcrumbItem } from '~/types'

const props = defineProps<{
  items: BreadcrumbItem[]
}>()

const list = ref<HTMLOListElement | null>(null)

/** Ev ikonundan sonra çizilecek öğeler (boş etiketler ve baştaki "/" öğesi ayıklanır) */
const trail = computed<BreadcrumbItem[]>(() => {
  const items = props.items.filter((item) => item.label.trim() !== '')
  const [first] = items
  return first?.to === '/' ? items.slice(1) : items
})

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
  <nav class="breadcrumb" aria-label="Breadcrumb">
    <ol ref="list" class="breadcrumb__list">
      <li class="breadcrumb__item breadcrumb__item--home">
        <NuxtLink
          to="/"
          class="breadcrumb__link breadcrumb__home"
          :aria-current="trail.length === 0 ? 'page' : undefined"
        >
          <BaseIcon name="home" :size="18" />
          <span class="visually-hidden">Ana sayfa</span>
        </NuxtLink>
      </li>
      <li v-for="(item, index) in trail" :key="`${index}-${item.label}`" class="breadcrumb__item">
        <BaseIcon name="chevron-right" :size="14" :stroke-width="2" class="breadcrumb__separator" />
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
</style>
