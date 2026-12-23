<script setup lang="ts">
/**
 * CategoryHeader — kategori (ve "Tüm Ürünler") sayfasının üst alanı.
 *
 * - Breadcrumb (`category.breadcrumb`) → tek H1 (kategori adı) → açıklama.
 * - Açıklama ~3 satırda kırpılır (CSS line-clamp + alt kenarda solma); metin SSR çıktısında daima TAM olarak bulunur.
 *   "Daha fazla göster / Daha az göster" düğmesi: metin 3 satırı aşabilecek uzunluktaysa (sunucuda, karakter sayısıyla)
 *   yeri baştan ayrılır; istemcide ölçülünce metin gerçekten taşmıyorsa düğme yalnız gizlenir (visibility) → düğmenin
 *   sonradan belirmesinden doğan düzen kayması (CLS) olmaz. İlk çizim sunucuyla aynıdır (hidrasyon uyumsuzluğu yok).
 * - "Kategoriler": alt kategori kutucukları (Profilo: beyaz kart, dekupe ürün görseli `tileImage ?? image` sığdırılmış,
 *   altta ortalı 14px ad; ürün sayısı/chevron yok). Mobil/tablette yatay kaydırıcı (SliderTrack, yalnız ilerleme
 *   çubuğu), masaüstünde (≥1200px) 5 sütunlu sabit ızgara. Alt kategori yoksa isteğe bağlı `related`
 *   (ör. kardeş kategoriler) "İlgili kategoriler" başlığıyla gösterilir.
 * - "Toplam N Ürün" (h2) — `total` verilirse.
 */
import { computed, nextTick, onBeforeUnmount, onMounted, ref, useId, watch } from 'vue'
import type { Category, CategoryDetail } from '~/types'

const props = withDefaults(
  defineProps<{
    category: CategoryDetail
    total?: number
    /** Alt kategori yoksa gösterilecek ilgili kategoriler (kardeşler) */
    related?: Category[]
  }>(),
  { total: undefined, related: () => [] },
)

/**
 * Bu uzunluğun üstündeki açıklama dar ekranlarda 3 satırı aşar (390px'te satır ~45 karakter) → düğmenin yeri SSR'da
 * ayrılır. Gerçek taşma istemcide ölçülür; tahmin yalnız yer ayırmayı belirler.
 */
const MORE_BUTTON_MIN_LENGTH = 130

const descriptionId = useId()
const description = ref<HTMLElement | null>(null)
const expanded = ref(false)
/** Düğmenin yeri baştan ayrılsın mı (deterministik: sunucu ve istemcide aynı) */
const reserveMore = computed(() => props.category.description.trim().length > MORE_BUTTON_MIN_LENGTH)
/** Metin kırpma sınırını aşıyor mu (ilk değer tahmindir; istemcide ölçülerek güncellenir) */
const overflowing = ref(reserveMore.value)

const tiles = computed<Category[]>(() => (props.category.children.length > 0 ? props.category.children : props.related))
const tilesTitle = computed(() => (props.category.children.length > 0 ? 'Kategoriler' : 'İlgili kategoriler'))

const totalText = computed(() => {
  if (props.total === undefined || !Number.isFinite(props.total)) return ''
  return `Toplam ${Math.max(0, Math.floor(props.total)).toLocaleString('tr-TR')} Ürün`
})

function measure(): void {
  const element = description.value
  if (!element || expanded.value) return
  overflowing.value = element.scrollHeight > element.clientHeight + 1
}

let observer: ResizeObserver | null = null

onMounted(() => {
  measure()
  if (typeof ResizeObserver !== 'undefined' && description.value) {
    observer = new ResizeObserver(() => measure())
    observer.observe(description.value)
  }
})

onBeforeUnmount(() => {
  observer?.disconnect()
  observer = null
})

watch(
  () => props.category.slug,
  () => {
    expanded.value = false
    void nextTick(measure)
  },
)

function toggleDescription(): void {
  expanded.value = !expanded.value
  if (!expanded.value) void nextTick(measure)
}
</script>

<template>
  <header class="category-header">
    <Breadcrumb class="category-header__breadcrumb" :items="category.breadcrumb" />

    <div class="category-header__intro">
      <BaseHeading :level="1" size="3xl" class="category-header__title">{{ category.name }}</BaseHeading>

      <div v-if="category.description" class="category-header__description-wrap">
        <p
          :id="descriptionId"
          ref="description"
          class="category-header__description"
          :class="{
            'category-header__description--clamped': !expanded,
            'category-header__description--fade': !expanded && overflowing,
          }"
        >
          {{ category.description }}
        </p>
        <button
          v-if="reserveMore || overflowing || expanded"
          type="button"
          class="category-header__more"
          :class="{ 'category-header__more--idle': !overflowing && !expanded }"
          :aria-expanded="expanded ? 'true' : 'false'"
          :aria-controls="descriptionId"
          @click="toggleDescription"
        >
          <span class="category-header__more-text">{{ expanded ? 'Daha az göster' : 'Daha fazla göster' }}</span>
          <BaseIcon :name="expanded ? 'chevron-up' : 'chevron-down'" :size="18" :stroke-width="2" />
        </button>
      </div>
    </div>

    <section v-if="tiles.length > 0" class="category-header__tiles" :aria-labelledby="`${descriptionId}-tiles`">
      <BaseHeading :id="`${descriptionId}-tiles`" :level="2" size="2xl" class="category-header__tiles-title">
        {{ tilesTitle }}
      </BaseHeading>
      <SliderTrack
        class="category-header__slider"
        :ariaLabel="tilesTitle"
        :per-view="{ mobile: 2.3, tablet: 3.6, desktop: 5 }"
        gap="var(--space-6)"
        :show-controls="false"
      >
        <div v-for="tile in tiles" :key="tile.slug" class="category-header__tile">
          <CategoryTile
            :name="tile.name"
            :image="tile.tileImage ?? tile.image"
            :to="`/category/${tile.slug}`"
            fit="contain"
          />
        </div>
      </SliderTrack>
    </section>

    <BaseHeading v-if="totalText" :level="2" size="xl" class="category-header__total">{{ totalText }}</BaseHeading>
  </header>
</template>

<style scoped>
.category-header {
  display: flex;
  flex-direction: column;
  min-width: 0;
}

.category-header__breadcrumb {
  margin-bottom: var(--space-4);
}

.category-header__intro {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
  max-width: 59rem;
}

/* ---- Açıklama (3 satır + solma) ---- */
.category-header__description-wrap {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: var(--space-3);
}

.category-header__description {
  color: var(--color-text-secondary);
  font-size: var(--fs-md);
  line-height: 1.6;
}

.category-header__description--clamped {
  display: -webkit-box;
  overflow: hidden;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 3;
  line-clamp: 3;
}

.category-header__description--fade {
  mask-image: linear-gradient(to bottom, var(--color-text) 45%, transparent 100%);
}

.category-header__more {
  display: inline-flex;
  align-items: center;
  gap: var(--space-2);
  min-height: 2.75rem;
  color: var(--color-primary-strong);
  font-size: var(--fs-sm);
}

/* Metin taşmıyor: düğme gizli ama yeri korunur (sonradan belirince içerik kaymasın) */
.category-header__more--idle {
  visibility: hidden;
}

.category-header__more-text {
  padding-bottom: 0.125rem;
  border-bottom: 1px solid currentcolor;
}

@media (hover: hover) {
  .category-header__more:hover {
    color: var(--color-primary-dark);
  }
}

/* ---- Alt kategori kutucukları ---- */
.category-header__tiles {
  display: flex;
  flex-direction: column;
  gap: var(--space-5);
  margin-top: var(--space-10);
  min-width: 0;
}

/* Profilo kutucuğu: beyaz kart, dekupe ürün görseli, altta ortalı 14px normal ağırlıkta ad */
.category-header__tile {
  display: flex;
  height: 100%;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-sm);
  background: var(--color-surface);
  transition:
    border-color var(--transition-fast),
    box-shadow var(--transition);
}

.category-header__tile > * {
  flex: 1 1 auto;
  min-width: 0;
}

.category-header .category-header__tile :deep(.category-tile) {
  gap: 0;
  padding: var(--space-2) var(--space-3) var(--space-4);
  border-radius: var(--radius-sm);
}

.category-header .category-header__tile :deep(.category-tile__media) {
  border-radius: 0;
}

/* İki satırlık ad için yer baştan ayrılır (tek satırlık ad dikeyde ortalanır): web yazı tipi gelince uzun bir ad
   satır atlasa da kutucuk ve alttaki içerik kaymaz */
.category-header .category-header__tile :deep(.category-tile__body) {
  flex: 1;
  justify-content: center;
  min-height: calc(var(--space-3) + 2 * 1.45 * var(--fs-sm));
  padding-top: var(--space-3);
  text-align: center;
}

.category-header .category-header__tile :deep(.category-tile__text) {
  align-items: center;
}

.category-header .category-header__tile :deep(.category-tile__name) {
  font-size: var(--fs-sm);
  font-weight: var(--fw-regular);
  line-height: 1.45;
}

.category-header .category-header__tile :deep(.category-tile__chevron) {
  display: none;
}

@media (hover: hover) {
  .category-header__tile:hover {
    border-color: var(--color-border-blue);
    box-shadow: var(--shadow-md);
  }
}

/* Kök sınıf öneki: BaseHeading'in `margin: 0` kuralıyla eşit özgüllükte kalıp stil sırasına bağlı olmasın
   (geliştirmede hidrasyon sırasında stil yeniden eklenince 48px'lik kayma oluşuyordu) */
.category-header .category-header__total {
  margin-top: var(--space-10);
}

@media (min-width: 720px) {
  .category-header__breadcrumb {
    margin-bottom: var(--space-6);
  }

  .category-header__intro {
    gap: var(--space-4);
  }

  .category-header__description {
    font-size: var(--fs-lg);
    line-height: 1.45;
  }

  .category-header__tiles {
    gap: var(--space-6);
    margin-top: var(--space-12);
  }

  .category-header .category-header__total {
    margin-top: var(--space-12);
  }
}

@media (min-width: 1200px) {
  .category-header__tiles,
  .category-header .category-header__total {
    margin-top: var(--space-16);
  }

  /* Masaüstü: kaydırıcı yerine 5 sütunlu sabit ızgara (fazlası alt satıra, sola yaslı); ilerleme çubuğu yok */
  .category-header .category-header__slider :deep(.slider-track__viewport) {
    display: grid;
    grid-template-columns: repeat(5, minmax(0, 1fr));
    gap: var(--space-8);
    overflow: visible;
    scroll-snap-type: none;
  }

  .category-header .category-header__slider :deep(.slider-track__footer) {
    display: none;
  }
}
</style>
