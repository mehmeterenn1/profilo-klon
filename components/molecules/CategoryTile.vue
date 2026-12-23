<script setup lang="ts">
/**
 * CategoryTile — Profilo "Hangi ürünü arıyorsunuz?" / alt kategori kutucuğu.
 * Üstte köşeleri yuvarlatılmış 16:9 kategori görseli (üzerine gelince hafifçe yakınlaşır), altında kategori adı + chevron;
 * `count` verilirse "N ürün" notu. Kutucuğun tamamı tek bir NuxtLink'tir (görsel dekoratif, ad bağlantı metnidir).
 * `fit="contain"`: beyaz zeminli dekupe ürün görselleri kırpılmadan sığdırılır (kategori sayfası "Kategoriler").
 */
import { computed } from 'vue'

const props = withDefaults(
  defineProps<{
    name: string
    image: string
    to: string
    count?: number
    fit?: 'cover' | 'contain'
  }>(),
  { count: undefined, fit: 'cover' },
)

const countText = computed(() => {
  if (props.count === undefined || !Number.isFinite(props.count)) return ''
  return `${Math.max(0, Math.floor(props.count)).toLocaleString('tr-TR')} ürün`
})
</script>

<template>
  <NuxtLink :to="to" class="category-tile">
    <span class="category-tile__media" :class="{ 'category-tile__media--contain': fit === 'contain' }">
      <BaseImage class="category-tile__image" :src="image" alt="" ratio="16/9" :fit="fit" />
    </span>
    <span class="category-tile__body">
      <span class="category-tile__text">
        <span class="category-tile__name">{{ name }}</span>
        <span v-if="countText" class="category-tile__count">
          <span class="visually-hidden">, </span>{{ countText }}
        </span>
      </span>
      <BaseIcon class="category-tile__chevron" name="chevron-right" :size="20" />
    </span>
  </NuxtLink>
</template>

<style scoped>
.category-tile {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
  height: 100%;
  min-width: 0;
  border-radius: var(--radius-md);
  color: var(--color-text);
  -webkit-tap-highlight-color: transparent;
}

.category-tile:focus-visible {
  border-radius: var(--radius-md);
}

.category-tile__media {
  display: block;
  overflow: hidden;
  border-radius: var(--radius-md);
  background: var(--color-surface-alt);
}

/* Dekupe ürün görseli: beyaz zemin (gri yer tutucu zemini görünmesin) */
.category-tile__media--contain {
  background: var(--color-surface);
}

.category-tile__image {
  transition: transform var(--transition);
}

.category-tile__body {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-2);
}

.category-tile__text {
  display: flex;
  flex-direction: column;
  min-width: 0;
}

.category-tile__name {
  font-size: var(--fs-sm);
  font-weight: var(--fw-semibold);
  line-height: var(--lh-tight);
  overflow-wrap: anywhere;
  transition: color var(--transition-fast);
}

.category-tile__count {
  margin-top: 0.125rem;
  color: var(--color-text-secondary);
  font-size: var(--fs-xs);
  line-height: var(--lh-tight);
}

.category-tile__chevron {
  color: var(--color-primary-strong);
  transition: transform var(--transition-fast);
}

@media (hover: hover) {
  .category-tile:hover .category-tile__image {
    transform: scale(1.05);
  }

  .category-tile:hover .category-tile__name {
    color: var(--color-brand);
  }

  .category-tile:hover .category-tile__chevron {
    transform: translateX(3px);
  }
}

@media (min-width: 720px) {
  .category-tile__name {
    font-size: var(--fs-md);
  }
}
</style>
