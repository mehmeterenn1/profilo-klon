<script setup lang="ts">
/**
 * ServiceTileGrid — müşteri hizmetleri kategori karoları: bölüm başlığı + 16:9 çizimli, ortalı etiketli karolar +
 * kalanları açan "Daha fazla göster" düğmesi (Profilo /tr/tr/services).
 *
 * - Izgara: mobil 2, ≥720 3, ≥1200 4 sütun. İlk `visibleCount` karo görünür; düğme kalanları ekler, "Daha az göster"
 *   ile geri alınır (`aria-expanded` + `aria-controls`).
 * - Karo görseli Profilo çizimidir (400×237, açık gri zemin): 16:9 kutuya `contain` ile ortalanır (Profilo gibi yanlarda
 *   ince beyaz pay kalır). Etiket bağlantının adıdır, görsel dekoratiftir (alt="").
 * - CategoryTile kullanılmaz: onda ad solda kalın yazıdır, yanında ok vardır ve üzerine gelince görsel yakınlaşır; bu
 *   karoda etiket ortalı ve ince, ok yok, üzerine gelince karonun zemini değişir.
 */
import { computed, ref } from 'vue'

interface ServiceTile {
  label: string
  to: string
  /** Dosya + gerçek boyutu (width/height öznitelikleri) */
  image: { src: string; width: number; height: number }
}

const props = withDefaults(
  defineProps<{
    title: string
    tiles: readonly ServiceTile[]
    /** Listenin sayfada benzersiz kimliği (düğmenin `aria-controls` hedefi) */
    listId: string
    /** "Daha fazla göster"e kadar görünen karo sayısı (Profilo: 8) */
    visibleCount?: number
  }>(),
  { visibleCount: 8 },
)

/** İlk iki satırdaki karolar her genişlikte ilk ekranda: görselleri hemen yüklenir, kalanlar `lazy` */
const EAGER_COUNT = 4

const expanded = ref(false)
const visibleTiles = computed(() => (expanded.value ? props.tiles : props.tiles.slice(0, props.visibleCount)))
</script>

<template>
  <div class="service-tiles">
    <h2 class="service-tiles__title">{{ title }}</h2>
    <ul :id="listId" class="service-tiles__grid">
      <li v-for="(tile, index) in visibleTiles" :key="tile.label" class="service-tiles__item">
        <NuxtLink :to="tile.to" class="service-tiles__link">
          <BaseImage
            :src="tile.image.src"
            alt=""
            :width="tile.image.width"
            :height="tile.image.height"
            ratio="16/9"
            fit="contain"
            :loading="index < EAGER_COUNT ? 'eager' : 'lazy'"
            class="service-tiles__image"
          />
          <span class="service-tiles__label">{{ tile.label }}</span>
        </NuxtLink>
      </li>
    </ul>
    <div v-if="tiles.length > visibleCount" class="service-tiles__more">
      <BaseButton
        variant="outline"
        :aria-expanded="expanded ? 'true' : 'false'"
        :aria-controls="listId"
        @click="expanded = !expanded"
      >
        {{ expanded ? 'Daha az göster' : 'Daha fazla göster' }}
      </BaseButton>
    </div>
  </div>
</template>

<style scoped>
/* Başlık → karolar → düğme arası 24 / 32 / 48px */
.service-tiles {
  display: flex;
  flex-direction: column;
  gap: var(--space-6);
}

.service-tiles__title {
  margin: 0;
  color: var(--color-text);
  font-size: var(--fs-xl);
  font-weight: var(--fw-semibold);
  line-height: 2rem;
}

.service-tiles__grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: var(--space-4);
  margin: 0;
  padding: 0;
  list-style: none;
}

.service-tiles__item {
  display: flex;
  min-width: 0;
}

/* Profilo kategori karosu: 16:9 görsel + ortalı etiket; üzerine gelince açık gri zemin, basılıyken %99.5 ölçek */
.service-tiles__link {
  display: flex;
  flex: 1 1 auto;
  flex-direction: column;
  gap: var(--space-4);
  min-width: 0;
  padding-bottom: var(--space-4);
  border-radius: var(--radius-md);
  overflow: hidden;
  color: var(--color-text);
  text-decoration: none;
  transition:
    background-color var(--transition-fast),
    transform var(--transition-fast);
}

.service-tiles__link:focus-visible {
  outline: none;
  box-shadow: var(--focus-ring);
}

.service-tiles__link:active {
  background: var(--color-surface-footer);
  transform: scale(0.995);
}

.service-tiles__image {
  flex-shrink: 0;
}

.service-tiles__label {
  display: -webkit-box;
  overflow: hidden;
  padding-inline: var(--space-4);
  font-size: var(--fs-xs);
  font-weight: var(--fw-regular);
  line-height: 1rem;
  text-align: center;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
  line-clamp: 2;
  transition: opacity var(--transition-fast);
}

@media (hover: hover) {
  .service-tiles__link:hover {
    background: var(--color-surface-muted);
  }

  .service-tiles__link:hover .service-tiles__label {
    opacity: 0.8;
  }
}

.service-tiles__more {
  display: flex;
  justify-content: center;
}

@media (min-width: 720px) {
  .service-tiles {
    gap: var(--space-8);
  }

  .service-tiles__title {
    font-size: var(--fs-2xl);
    line-height: 2.25rem;
  }

  .service-tiles__grid {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
}

@media (min-width: 1200px) {
  .service-tiles {
    gap: var(--space-12);
  }

  .service-tiles__title {
    font-size: var(--fs-3xl);
    line-height: 2.5rem;
  }

  .service-tiles__grid {
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: var(--space-6);
  }

  .service-tiles__label {
    font-size: var(--fs-sm);
    line-height: 1.25rem;
  }
}
</style>
