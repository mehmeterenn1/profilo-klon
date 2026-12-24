<script setup lang="ts">
/**
 * GuideToc — rehber içindekiler listesi (molekül: yalnız props; store/API kullanmaz).
 *
 * Profilo rehber sayfasındaki (eski şablon) bölüm bağlantıları: açık gri zeminli, köşesi 5px yuvarlatılmış düğme
 * görünümlü sayfa içi çapalar — kalın 16/24 mavi metin, solda aşağı ok. Profilo gibi <900 tek sütun (768'de 747px),
 * ≥900 iki sütun (1024'te 488 + 20 + 488, 1440'ta 515 + 20 + 515). Yalnız rehber detayında kullanılır; 600 / 900px
 * kırılımları Profilo eski şablonundan gelir (izinli ek kırılımlar).
 * - `layout="row"`: Profilo'nun yeni (spotlight) rehber şablonu — ≥720 ortalanmış düğme satırı (en az 204px genişlik,
 *   44px yükseklik, 24px ara; sığmayan bağlantılar alt satıra geçer), <720 tek sütun.
 * - Profilo'da listenin çoğu rehberde görünür başlığı yoktur: varsayılan olarak başlık çizilmez, `<nav>` erişilebilir
 *   adını `aria-label` ile `title` değerinden alır ("Bu rehberde"). `showTitle`: başlık görünür olur ve `<nav>` adını
 *   ondan alır (Profilo bulaşık makinesi / ocak rehberlerindeki liste başlığı: mavi yarı kalın, 20px alt boşluk;
 *   <600 16/20.8, ≥600 18/23.4 — Profilo'da 599 → 600px'te büyür).
 * - Yumuşak kaydırma ve yapışkan header payı global CSS'ten (html `scroll-padding-top`: header'ın o anki yüksekliği
 *   + 1rem) ve bölümün `scroll-margin-top` değerinden gelir. Tam boy header'la başlayan geçişte header yolda kompakt
 *   moda küçülse de bölüm başlığı kompakt header'ın altına oturur (main.css `html:has(...)` kuralı).
 * - `activeId`: ekranda okunan bölümün bağlantısı vurgulanır ve `aria-current="location"` taşır. Değeri sayfa istemcide
 *   (IntersectionObserver) hesaplar; ilk render'da boştur → SSG çıktısı deterministik kalır.
 */
import { useId } from 'vue'
import type { GuideTocItem } from '~/types'

withDefaults(
  defineProps<{
    items: GuideTocItem[]
    /** Görünür başlık (`showTitle`) ya da yalnız erişilebilir ad */
    title?: string
    /** Başlık görünür olsun (varsayılan: görünür başlık yok, ad `aria-label` ile verilir) */
    showTitle?: boolean
    activeId?: string
    /** 'columns' eski şablon (≥900 iki sütun), 'row' yeni şablon (≥720 ortalı düğme satırı) */
    layout?: 'columns' | 'row'
  }>(),
  { title: 'Bu rehberde', showTitle: false, activeId: '', layout: 'columns' },
)

const titleId = useId()
</script>

<template>
  <nav
    v-if="items.length > 0"
    class="guide-toc"
    :class="{ 'guide-toc--row': layout === 'row' }"
    :aria-labelledby="showTitle ? titleId : undefined"
    :aria-label="showTitle ? undefined : title"
  >
    <h2 v-if="showTitle" :id="titleId" class="guide-toc__title">{{ title }}</h2>
    <ul class="guide-toc__list">
      <li v-for="item in items" :key="item.id" class="guide-toc__item">
        <a
          :href="`#${item.id}`"
          class="guide-toc__link"
          :class="{ 'guide-toc__link--active': item.id === activeId }"
          :aria-current="item.id === activeId ? 'location' : undefined"
        >
          <BaseIcon name="arrow-down" :size="18" :stroke-width="2" class="guide-toc__icon" />
          <span>{{ item.title }}</span>
        </a>
      </li>
    </ul>
  </nav>
</template>

<style scoped>
/* Görünür başlık (Profilo h3.a-heading): mavi yarı kalın, 20px alt boşluk, alt çizgisiz */
.guide-toc .guide-toc__title {
  margin: 0 0 1.25rem;
  color: var(--color-brand);
  font-size: var(--fs-md);
  font-weight: var(--fw-semibold);
  line-height: 1.3;
}

.guide-toc__list {
  margin: 0;
  padding: 0;
  list-style: none;
  column-gap: var(--space-5);
}

.guide-toc .guide-toc__item {
  margin: 0 0 0.3125rem;
  break-inside: avoid;
}

/* Profilo: 44px yükseklik, iç boşluk 10 10 10 35px, #e9ecee benzeri açık gri zemin, 5px köşe */
.guide-toc__link {
  position: relative;
  display: block;
  min-height: 2.75rem;
  padding: 0.625rem 0.625rem 0.625rem 2.1875rem;
  border-radius: 0.3125rem;
  background: color-mix(in srgb, var(--color-border) 70%, var(--color-surface));
  color: var(--color-brand);
  font-size: var(--fs-md);
  font-weight: var(--fw-bold);
  line-height: 1.5rem;
  text-decoration: none;
  transition:
    background-color var(--transition-fast),
    color var(--transition-fast);
}

.guide-toc__icon {
  position: absolute;
  top: 0.75rem;
  left: 0.5rem;
}

@media (hover: hover) {
  .guide-toc__link:hover {
    background: var(--color-border);
    color: var(--color-brand-dark);
  }
}

.guide-toc__link:focus-visible {
  outline: none;
  box-shadow: var(--focus-ring);
}

/* Profilo eski şablon: başlık 600px'ten itibaren 18/23.4 */
@media (min-width: 600px) {
  .guide-toc .guide-toc__title {
    font-size: 1.125rem;
  }
}

/* Profilo eski şablon: ≥900 iki sütun (sütun arası 20px) */
@media (min-width: 900px) {
  .guide-toc__list {
    columns: 2;
  }
}

/* Profilo yeni (spotlight) şablon: ortalı düğme satırı (204×44, ara 24px) */
@media (min-width: 720px) {
  .guide-toc--row .guide-toc__list {
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    gap: var(--space-3) var(--space-6);
  }

  .guide-toc--row .guide-toc__item {
    margin: 0;
  }

  .guide-toc--row .guide-toc__link {
    min-width: 12.75rem;
  }
}

/* Okunan bölüm (yalnız istemci): koyu mavi metin + biraz daha koyu zemin */
.guide-toc .guide-toc__link--active {
  background: var(--color-border);
  color: var(--color-brand-dark);
}
</style>
