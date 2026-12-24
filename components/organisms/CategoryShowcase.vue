<script setup lang="ts">
/**
 * CategoryShowcase — ana sayfa "Hangi ürünü arıyorsunuz?" kategori kutucukları.
 *
 * - Izgara: mobil 2, tablet 3, masaüstü 4 sütun (4×3); aralık 16px, ≥1200 24px. Kutucuklar `CategoryTile`
 *   (görsel + ad → /category/<slug>). Ad görselin 16px altında, altta 16px boşluk: 12 / 16px, ≥1200 14 / 20px (Profilo).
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

/* Profilo kutucuğu: %70 opak mavi-gri ince çerçeveli (#cddaeb) beyaz kart, görsel üstte kenardan kenara, ad altta ortalı */
.category-showcase .category-showcase__tile {
  flex: 1;
  gap: 0;
  overflow: hidden;
  border: 1px solid color-mix(in srgb, var(--color-border-blue) 70%, transparent);
  border-radius: var(--radius-md);
  background: var(--color-surface);
  transition:
    background-color var(--transition-fast),
    border-color var(--transition-fast),
    box-shadow var(--transition-fast),
    transform var(--transition-fast);
}

.category-showcase .category-showcase__tile :deep(.category-tile__media) {
  border-radius: 0;
}

.category-showcase .category-showcase__tile :deep(.category-tile__body) {
  flex: 1;
  justify-content: center;
  min-height: 0;
  padding: var(--space-4);
  text-align: center;
}

.category-showcase .category-showcase__tile :deep(.category-tile__text) {
  align-items: center;
}

/* Profilo: 1200px altında 12 / 16px, normal ağırlık */
.category-showcase .category-showcase__tile :deep(.category-tile__name) {
  font-size: var(--fs-xs);
  font-weight: var(--fw-regular);
  line-height: 1rem;
}

.category-showcase .category-showcase__tile :deep(.category-tile__chevron) {
  display: none;
}

/* Profilo üzerine gelme: görsel yakınlaşmaz, ad renk değiştirmez; zemin açık gri, çerçeve koyulaşır ve 1px halka ile
   kalınlaşır, ad %80 opaklığa iner. Basılıyken daha koyu gri zemin ve çok hafif küçülme. */
@media (hover: hover) {
  .category-showcase .category-showcase__tile:hover {
    border-color: color-mix(in srgb, var(--color-border-blue-strong) 70%, transparent);
    background: var(--color-surface-muted);
    box-shadow: 0 0 0 1px color-mix(in srgb, var(--color-border-blue-strong) 70%, transparent);
  }

  .category-showcase .category-showcase__tile:hover :deep(.category-tile__image) {
    transform: none;
  }

  .category-showcase .category-showcase__tile:hover :deep(.category-tile__name) {
    color: inherit;
    opacity: 0.8;
  }
}

.category-showcase .category-showcase__tile:active {
  background: var(--color-surface-footer);
  transform: scale(0.995);
}

@media (min-width: 720px) {
  .category-showcase__grid {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
}

@media (min-width: 1200px) {
  .category-showcase__grid {
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: var(--space-6);
  }

  /* Profilo ≥1200: ad 14 / 20px (görselin altında 16px boşluk + 20px satır + 16px alt boşluk) */
  .category-showcase .category-showcase__tile :deep(.category-tile__name) {
    font-size: var(--fs-sm);
    line-height: 1.25rem;
  }
}
</style>
