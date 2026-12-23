<script setup lang="ts">
/**
 * GuideToc — "Bu rehberde" içindekiler kutusu (molekül: yalnız props; store/API kullanmaz).
 *
 * - Sayfa içi çapalar (`<a href="#bolum">`, terms/privacy sayfalarındaki .info-toc görünümü): yumuşak kaydırma ve
 *   yapışkan header payı global CSS'ten (html `scroll-padding-top`) ve bölümün `scroll-margin-top` değerinden gelir.
 * - `activeId`: ekranda okunan bölümün bağlantısı vurgulanır ve `aria-current="location"` taşır. Değeri sayfa istemcide
 *   (IntersectionObserver) hesaplar; ilk render'da boştur → SSG çıktısı deterministik kalır.
 * - `placement="aside"`: 1200px ve üzerinde dar yan sütuna sığan tek sütunlu liste (yapışkan konumu sayfa verir);
 *   daha dar ekranlarda satır içi kutu (720px ve üzerinde iki sütun).
 */
import { useId } from 'vue'
import type { GuideTocItem } from '~/types'

withDefaults(
  defineProps<{
    items: GuideTocItem[]
    title?: string
    activeId?: string
    placement?: 'inline' | 'aside'
  }>(),
  { title: 'Bu rehberde', activeId: '', placement: 'inline' },
)

const titleId = useId()
</script>

<template>
  <nav v-if="items.length > 0" class="guide-toc" :class="`guide-toc--${placement}`" :aria-labelledby="titleId">
    <h2 :id="titleId" class="guide-toc__title">{{ title }}</h2>
    <ol class="guide-toc__list">
      <li v-for="item in items" :key="item.id" class="guide-toc__item">
        <a
          :href="`#${item.id}`"
          class="guide-toc__link"
          :class="{ 'guide-toc__link--active': item.id === activeId }"
          :aria-current="item.id === activeId ? 'location' : undefined"
        >
          {{ item.title }}
        </a>
      </li>
    </ol>
  </nav>
</template>

<style scoped>
.guide-toc {
  padding: var(--space-5);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-sm);
  background: var(--color-surface);
}

.guide-toc .guide-toc__title {
  margin: 0;
  color: var(--color-text);
  font-size: var(--fs-md);
  font-weight: var(--fw-semibold);
  line-height: var(--lh-tight);
}

.guide-toc__list {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  column-gap: var(--space-8);
  margin: var(--space-2) 0 0;
  padding-left: var(--space-5);
  list-style: decimal;
}

.guide-toc__item {
  margin: 0;
  color: var(--color-text-secondary);
  line-height: var(--lh-normal);
}

.guide-toc__link {
  display: inline-flex;
  align-items: center;
  min-height: 2.75rem;
  color: var(--color-brand);
  text-decoration: underline;
  text-decoration-thickness: 1px;
  text-underline-offset: 0.2em;
}

@media (hover: hover) {
  .guide-toc__link:hover {
    color: var(--color-brand-dark);
  }
}

.guide-toc .guide-toc__link--active {
  color: var(--color-text);
  font-weight: var(--fw-semibold);
  text-decoration: none;
}

@media (min-width: 720px) {
  .guide-toc {
    padding: var(--space-6);
  }

  .guide-toc__list {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (min-width: 1200px) {
  .guide-toc--aside .guide-toc__list {
    grid-template-columns: minmax(0, 1fr);
  }

  .guide-toc--aside .guide-toc__link {
    min-height: 2.5rem;
    font-size: var(--fs-sm);
  }
}
</style>
