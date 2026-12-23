<script setup lang="ts">
/**
 * CategoryShowcase — ana sayfa "Hangi ürünü arıyorsunuz?" kategori kutucukları.
 *
 * - Izgara: mobil 2, tablet 3, masaüstü 4 sütun (4×3). Kutucuklar `CategoryTile` (görsel + ad → /category/<slug>).
 * - Sonda sabit "Kampanyalar" kutucuğu (→ /campaigns, `/images/categories/kampanyalar.webp`); `showCampaignsTile=false` ile kapatılır.
 * - Profilo görünümü: kutucuk ince kenarlıklı kart, görsel kenardan kenara, ad ortalanmış normal ağırlıkta (chevron yok).
 * - `categories` boşsa hiçbir şey çizilmez.
 */
import { computed } from 'vue'
import type { Category } from '~/types'

const props = withDefaults(
  defineProps<{
    categories: Category[]
    title?: string
    /** Sona sabit "Kampanyalar" kutucuğu eklensin mi */
    showCampaignsTile?: boolean
  }>(),
  { title: 'Hangi ürünü arıyorsunuz?', showCampaignsTile: true },
)

interface ShowcaseTile {
  key: string
  name: string
  image: string
  to: string
}

const CAMPAIGNS_TILE: ShowcaseTile = {
  key: 'kampanyalar',
  name: 'Kampanyalar',
  image: '/images/categories/kampanyalar.webp',
  to: '/campaigns',
}

const tiles = computed<ShowcaseTile[]>(() => {
  const items: ShowcaseTile[] = props.categories.map((category) => ({
    key: category.slug,
    name: category.name,
    image: category.image,
    to: `/category/${encodeURIComponent(category.slug)}`,
  }))
  if (items.length > 0 && props.showCampaignsTile) items.push(CAMPAIGNS_TILE)
  return items
})
</script>

<template>
  <section v-if="tiles.length > 0" class="category-showcase" :aria-label="title">
    <SectionHeader :title="title" />
    <ul class="category-showcase__grid">
      <li v-for="tile in tiles" :key="tile.key" class="category-showcase__item">
        <CategoryTile class="category-showcase__tile" :name="tile.name" :image="tile.image" :to="tile.to" />
      </li>
    </ul>
  </section>
</template>

<style scoped>
.category-showcase {
  min-width: 0;
}

.category-showcase__grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: var(--space-4);
}

.category-showcase__item {
  display: flex;
  min-width: 0;
}

/* Profilo kutucuğu: kenarlıklı kart, görsel üstte kenardan kenara, ad altta ortalı */
.category-showcase .category-showcase__tile {
  flex: 1;
  gap: 0;
  overflow: hidden;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  background: var(--color-surface);
  transition:
    border-color var(--transition-fast),
    box-shadow var(--transition);
}

.category-showcase .category-showcase__tile :deep(.category-tile__media) {
  border-radius: 0;
}

.category-showcase .category-showcase__tile :deep(.category-tile__body) {
  flex: 1;
  justify-content: center;
  min-height: 3.25rem;
  padding: var(--space-3);
  text-align: center;
}

.category-showcase .category-showcase__tile :deep(.category-tile__text) {
  align-items: center;
}

.category-showcase .category-showcase__tile :deep(.category-tile__name) {
  font-size: var(--fs-sm);
  font-weight: var(--fw-regular);
}

.category-showcase .category-showcase__tile :deep(.category-tile__chevron) {
  display: none;
}

@media (hover: hover) {
  .category-showcase .category-showcase__tile:hover {
    border-color: var(--color-border-blue);
    box-shadow: var(--shadow-md);
  }
}

@media (min-width: 720px) {
  .category-showcase__grid {
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: var(--space-5);
  }

  .category-showcase .category-showcase__tile :deep(.category-tile__name) {
    font-size: var(--fs-sm);
  }
}

@media (min-width: 1200px) {
  .category-showcase__grid {
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: var(--space-6);
  }

  .category-showcase .category-showcase__tile :deep(.category-tile__body) {
    min-height: 3.25rem;
    padding: var(--space-4);
  }
}
</style>
