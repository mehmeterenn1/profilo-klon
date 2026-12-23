<script setup lang="ts">
/**
 * ReviewItem — tek bir ürün yorumu.
 * Yıldızlar + yarı kalın başlık, kısaltılmış kullanıcı adı ("Ahmet Yılmaz" → "Ahmet Y.") + tarih, yorum metni,
 * tavsiye ediyorsa yeşil tik ile "Evet, bu ürünü öneririm", "Bu yorum faydalı mıydı? Evet / Hayır" (`vote`) ve
 * `canEdit` ise "Düzenle" / "Sil". Oy verildikten sonra düğmeler kilitlenir ve teşekkür notu duyurulur (yerel durum).
 * `showHelpful=false` → oylama bölümü çizilmez (ör. kullanıcının kendi yorumu, Değerlendirmelerim sayfası).
 */
import { computed, ref, useId } from 'vue'
import type { Review } from '~/types'
import { formatDate } from '~/utils/format'

const props = withDefaults(
  defineProps<{
    review: Review
    canEdit?: boolean
    /** "Bu yorum faydalı mıydı?" oylamasını göster (vars. true) */
    showHelpful?: boolean
  }>(),
  { canEdit: false, showHelpful: true },
)

const emit = defineEmits<{
  edit: [review: Review]
  delete: [review: Review]
  vote: [helpful: boolean]
}>()

const titleId = useId()
const vote = ref<boolean | null>(null)

/** "Ahmet Yılmaz" → "Ahmet Y.", "Ali Rıza Kaya" → "Ali Rıza K.", "Ayşe Y." → "Ayşe Y." */
const displayName = computed(() => {
  const parts = props.review.userName.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return 'Profilo müşterisi'
  if (parts.length === 1) return parts[0]
  const lastName = parts[parts.length - 1]
  const initial = lastName.charAt(0).toLocaleUpperCase('tr-TR')
  return `${parts.slice(0, -1).join(' ')} ${initial}.`
})

const dateText = computed(() => formatDate(props.review.createdAt))
const rating = computed(() => (Number.isFinite(props.review.rating) ? Math.min(Math.max(props.review.rating, 0), 5) : 0))
const title = computed(() => props.review.title.trim() || 'Değerlendirme')

function onVote(helpful: boolean): void {
  if (vote.value !== null) return
  vote.value = helpful
  emit('vote', helpful)
}
</script>

<template>
  <article class="review-item" :aria-labelledby="titleId">
    <header class="review-item__header">
      <BaseRating :value="rating" size="sm" />
      <h3 :id="titleId" class="review-item__title">{{ title }}</h3>
      <p class="review-item__meta">
        <span class="review-item__author">{{ displayName }}</span>
        <template v-if="dateText">
          <span class="review-item__separator" aria-hidden="true">·</span>
          <time :datetime="review.createdAt">{{ dateText }}</time>
        </template>
      </p>
    </header>

    <p class="review-item__comment">{{ review.comment }}</p>

    <p v-if="review.recommend" class="review-item__recommend">
      <BaseIcon class="review-item__recommend-icon" name="check-circle" :size="18" />
      Evet, bu ürünü öneririm
    </p>

    <footer v-if="showHelpful || canEdit" class="review-item__footer">
      <div v-if="showHelpful" class="review-item__helpful" role="group" :aria-labelledby="`${titleId}-helpful`">
        <span :id="`${titleId}-helpful`" class="review-item__helpful-label">Bu yorum faydalı mıydı?</span>
        <div class="review-item__votes">
          <!-- Oy verildikten sonra `disabled` yerine aria-disabled: odak düğmede kalır (klavye kullanıcısı kaybolmaz) -->
          <button
            type="button"
            class="review-item__vote"
            :class="{ 'review-item__vote--active': vote === true }"
            :aria-pressed="vote === true ? 'true' : 'false'"
            :aria-disabled="vote !== null ? 'true' : undefined"
            @click="onVote(true)"
          >
            <BaseIcon name="thumbs-up" :size="16" />
            Evet
          </button>
          <button
            type="button"
            class="review-item__vote"
            :class="{ 'review-item__vote--active': vote === false }"
            :aria-pressed="vote === false ? 'true' : 'false'"
            :aria-disabled="vote !== null ? 'true' : undefined"
            @click="onVote(false)"
          >
            <BaseIcon name="thumbs-down" :size="16" />
            Hayır
          </button>
        </div>
        <p class="review-item__thanks" role="status">
          <template v-if="vote !== null">Geri bildiriminiz için teşekkürler.</template>
        </p>
      </div>

      <div v-if="canEdit" class="review-item__owner-actions">
        <BaseButton variant="link" size="sm" icon-left="edit" @click="emit('edit', review)">
          Düzenle<span class="visually-hidden">: {{ title }}</span>
        </BaseButton>
        <BaseButton class="review-item__delete" variant="link" size="sm" icon-left="trash" @click="emit('delete', review)">
          Sil<span class="visually-hidden">: {{ title }}</span>
        </BaseButton>
      </div>
    </footer>
  </article>
</template>

<style scoped>
.review-item {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
  min-width: 0;
  padding-block: var(--space-5);
  border-bottom: 1px solid var(--color-border);
  color: var(--color-text);
}

.review-item__header {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: var(--space-2);
}

.review-item__title {
  font-size: var(--fs-md);
  font-weight: var(--fw-semibold);
  line-height: var(--lh-tight);
  overflow-wrap: anywhere;
}

.review-item__meta {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-2);
  color: var(--color-text-secondary);
  font-size: var(--fs-xs);
  line-height: var(--lh-tight);
}

.review-item__author {
  color: var(--color-text);
  font-weight: var(--fw-semibold);
}

.review-item__comment {
  font-size: var(--fs-sm);
  line-height: 1.6;
  white-space: pre-line;
  overflow-wrap: anywhere;
}

.review-item__recommend {
  display: inline-flex;
  align-items: center;
  gap: var(--space-2);
  color: var(--color-success-text);
  font-size: var(--fs-sm);
  font-weight: var(--fw-semibold);
  line-height: var(--lh-tight);
}

.review-item__footer {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-3) var(--space-6);
}

.review-item__helpful {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-2) var(--space-3);
}

.review-item__helpful-label {
  color: var(--color-text-secondary);
  font-size: var(--fs-xs);
}

.review-item__votes {
  display: flex;
  gap: var(--space-2);
}

.review-item__vote {
  display: inline-flex;
  align-items: center;
  gap: var(--space-1);
  min-height: 2.75rem;
  padding: 0 var(--space-3);
  border: 1px solid var(--color-border-strong);
  border-radius: var(--radius-sm);
  background: var(--color-surface);
  color: var(--color-text);
  font-size: var(--fs-sm);
  line-height: var(--lh-tight);
  transition:
    border-color var(--transition-fast),
    color var(--transition-fast),
    background-color var(--transition-fast);
}

@media (hover: hover) {
  .review-item__vote:not([aria-disabled='true']):hover {
    border-color: var(--color-brand);
    color: var(--color-brand);
  }
}

.review-item__vote[aria-disabled='true'] {
  cursor: default;
}

.review-item__vote[aria-disabled='true']:not(.review-item__vote--active) {
  opacity: 0.5;
}

.review-item__vote--active {
  border-color: var(--color-brand);
  background: var(--color-surface-alt);
  color: var(--color-brand);
  font-weight: var(--fw-semibold);
}

/* Canlı bölge her zaman DOM'da kalır (boşken yer kaplamaz) → teşekkür notu ekran okuyucuya duyurulur */
.review-item__thanks {
  color: var(--color-success-text);
  font-size: var(--fs-xs);
}

.review-item__owner-actions {
  display: flex;
  align-items: center;
  gap: var(--space-4);
}

.review-item .review-item__delete {
  --btn-fg: var(--color-danger);
  --btn-fg-hover: var(--color-danger);
}

@media (min-width: 720px) {
  .review-item__header {
    display: grid;
    grid-template-columns: auto minmax(0, 1fr);
    align-items: center;
    column-gap: var(--space-3);
  }

  .review-item__meta {
    grid-column: 1 / -1;
  }

  .review-item__comment {
    font-size: var(--fs-md);
  }
}
</style>
