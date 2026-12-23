<script setup lang="ts">
/**
 * RatingSummary — ürün yorumlarının özeti (Profilo "Yorumlar" bölümünün sol sütunu).
 * Büyük ortalama puan + yıldızlar + "N Değerlendirme"; altında 5→1 yıldız dağılım satırları
 * (yıldız etiketi + ilerleme çubuğu + adet). `actions` slot'u ("Yorum yaz", "Yardım için bize ulaşın" ...) en altta yer alır.
 * Puan "4.1" biçiminde gösterilir (Profilo); ekran okuyucu yıldız bileşeninin Türkçe etiketini ("5 üzerinden 4,1 puan") okur.
 */
import { computed } from 'vue'
import type { RatingBreakdown, RatingStar } from '~/types'

const props = defineProps<{
  breakdown: RatingBreakdown
}>()

const STARS: readonly RatingStar[] = [5, 4, 3, 2, 1]

function starCount(star: RatingStar): number {
  const value = props.breakdown.distribution[star]
  return Number.isFinite(value) ? Math.max(0, Math.floor(value)) : 0
}

const count = computed(() =>
  Number.isFinite(props.breakdown.count) ? Math.max(0, Math.floor(props.breakdown.count)) : 0,
)
const average = computed(() => {
  if (count.value === 0 || !Number.isFinite(props.breakdown.average)) return 0
  return Math.min(Math.max(props.breakdown.average, 0), 5)
})
const averageText = computed(() => average.value.toFixed(1))

/** Çubukların paydası: dağılım toplamı (en az 1 — boş listede çubuklar boş kalır) */
const barMax = computed(() => Math.max(1, count.value, STARS.reduce((sum, star) => sum + starCount(star), 0)))
</script>

<template>
  <div class="rating-summary">
    <div class="rating-summary__score">
      <p class="rating-summary__average" aria-hidden="true">{{ averageText }}</p>
      <div class="rating-summary__score-meta">
        <BaseRating :value="average" size="md" />
        <p class="rating-summary__count">{{ count.toLocaleString('tr-TR') }} Değerlendirme</p>
      </div>
    </div>

    <ul class="rating-summary__distribution" aria-label="Puan dağılımı">
      <li v-for="star in STARS" :key="star" class="rating-summary__row">
        <span class="rating-summary__star" aria-hidden="true">
          {{ star }}
          <BaseIcon class="rating-summary__star-icon" name="star-filled" :size="14" />
        </span>
        <BaseProgressBar
          class="rating-summary__bar"
          :value="starCount(star)"
          :max="barMax"
          :label="`${star} yıldız: ${starCount(star)} değerlendirme`"
          size="sm"
        />
        <span class="rating-summary__row-count" aria-hidden="true">{{ starCount(star) }}</span>
      </li>
    </ul>

    <div v-if="$slots.actions" class="rating-summary__actions">
      <slot name="actions" />
    </div>
  </div>
</template>

<style scoped>
.rating-summary {
  display: flex;
  flex-direction: column;
  gap: var(--space-5);
  min-width: 0;
}

.rating-summary__score {
  display: flex;
  align-items: center;
  gap: var(--space-4);
}

.rating-summary__average {
  color: var(--color-text);
  font-size: var(--fs-5xl);
  font-weight: var(--fw-semibold);
  line-height: 1;
  font-variant-numeric: tabular-nums;
}

.rating-summary__score-meta {
  display: flex;
  flex-direction: column;
  gap: var(--space-1);
}

.rating-summary__count {
  color: var(--color-text-secondary);
  font-size: var(--fs-sm);
  line-height: var(--lh-tight);
}

.rating-summary__distribution {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
}

.rating-summary__row {
  display: grid;
  grid-template-columns: 2.25rem minmax(0, 1fr) 2.5rem;
  align-items: center;
  gap: var(--space-3);
  font-size: var(--fs-sm);
  line-height: var(--lh-tight);
}

.rating-summary__star {
  display: inline-flex;
  align-items: center;
  gap: 0.1875rem;
  color: var(--color-text);
  font-weight: var(--fw-semibold);
  font-variant-numeric: tabular-nums;
}

.rating-summary__star-icon {
  color: var(--color-star);
}

.rating-summary__row-count {
  color: var(--color-text-secondary);
  text-align: right;
  font-variant-numeric: tabular-nums;
}

.rating-summary__actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-3);
}
</style>
