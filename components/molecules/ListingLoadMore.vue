<script setup lang="ts">
/**
 * ListingLoadMore — listeleme sayfalarının altındaki "N / M ürün görüntülüyorsunuz." + ilerleme çubuğu +
 * "Daha fazla görüntüle" düğmesi (Profilo'da numaralı sayfalama yoktur).
 *
 * - Profilo ölçüsü: 175px'lik ortalı sütun — 12/16 metin, 12px altında 4px çubuk (açık mavi iz, turuncu dolgu,
 *   gösterilen / toplam oranında), 24px altında 48px turuncu çerçeveli düğme (14/20 yarı kalın etiket).
 * - Düğme yalnız gösterilecek ürün kaldıysa çizilir; tıklanınca `load-more` yayar. Yüklenirken düğme `loading`
 *   (dönen gösterge, odak korunur, tıklama engellenir).
 * - Metin `aria-live="polite"`: yeni ürünler eklenince sayı ekran okuyucuya duyurulur.
 */
import { computed } from 'vue'

const props = withDefaults(
  defineProps<{
    /** Gösterilen ürün sayısı */
    shown: number
    /** Toplam ürün sayısı */
    total: number
    loading?: boolean
  }>(),
  { loading: false },
)

const emit = defineEmits<{ 'load-more': [] }>()

function safeCount(value: number): number {
  return Number.isFinite(value) ? Math.max(0, Math.floor(value)) : 0
}

const safeTotal = computed(() => safeCount(props.total))
const safeShown = computed(() => Math.min(safeCount(props.shown), safeTotal.value))
const hasMore = computed(() => safeShown.value < safeTotal.value)
/** Toplam 0 iken de çubuk geçerli kalsın (boş iz) */
const progressMax = computed(() => Math.max(1, safeTotal.value))

const text = computed(
  () => `${safeShown.value.toLocaleString('tr-TR')} / ${safeTotal.value.toLocaleString('tr-TR')} ürün görüntülüyorsunuz.`,
)
</script>

<template>
  <div class="listing-load-more">
    <p class="listing-load-more__text" aria-live="polite">{{ text }}</p>
    <BaseProgressBar
      class="listing-load-more__progress"
      :value="safeShown"
      :max="progressMax"
      variant="orange"
      size="sm"
      :label="text"
    />
    <BaseButton
      v-if="hasMore"
      variant="outline"
      size="md"
      class="listing-load-more__button"
      :loading="loading"
      data-testid="load-more"
      @click="emit('load-more')"
    >
      Daha fazla görüntüle
    </BaseButton>
  </div>
</template>

<style scoped>
.listing-load-more {
  display: flex;
  flex-direction: column;
  align-items: center;
  align-self: center;
  width: min(100%, 10.9375rem);
  text-align: center;
}

/* Profilo: 12/16, koyu metnin %80'i */
.listing-load-more__text {
  color: color-mix(in srgb, var(--color-text) 80%, transparent);
  font-size: var(--fs-xs);
  line-height: 1rem;
  white-space: nowrap;
}

/* 4px çubuk: %70 açık mavi iz, 4px köşe (kök sınıf öneki atomun kendi zeminini ezsin diye) */
.listing-load-more .listing-load-more__progress {
  width: 100%;
  margin-top: var(--space-3);
  border-radius: var(--radius-sm);
  background: var(--color-border-soft);
}

/* Profilo: 175×48, saydam zemin, 0 24px iç boşluk, 14/20 yarı kalın turuncu etiket = BaseButton M; yalnız çerçeve
   farklı: Profilo bu düğmede M'nin 1.5px'i yerine 1px çerçeve kullanır */
.listing-load-more .listing-load-more__button {
  --btn-border-width: 0.0625rem;

  margin-top: var(--space-6);
  white-space: nowrap;
}
</style>
