<script setup lang="ts">
/**
 * /account/reviews — Değerlendirmelerim (CSR). useReviews().loadMine() → ürün başlıklı ReviewItem listesi.
 * - Düzenle → satır içinde ReviewForm (ürün-detay organizması; initial + submitting, submit/cancel) → update + toast.
 * - Sil → ui.confirm → remove + toast.
 * - Durumlar: yükleniyor (iskelet), hata (ErrorState + yeniden dene), boş (EmptyState → /products).
 * Kendi yorumunda "Bu yorum faydalı mıydı?" oylaması anlamsız olduğundan bu sayfada gizlenir.
 */
import type { Review, ReviewInput } from '~/types'

const ui = useUiStore()
const toast = useToast()
const { reviews, loading, error, loadMine, update, remove } = useReviews()

const loaded = ref(false)
/** Silme sonrası odak (silinen yorumun düğmesi DOM'dan kalkar) sayfa başlığına taşınır */
const headingRef = ref<HTMLHeadingElement | null>(null)
const editingId = ref<string | null>(null)
const savingId = ref<string | null>(null)
const deletingId = ref<string | null>(null)

const showSkeleton = computed(() => !loaded.value || (loading.value && reviews.value.length === 0))

async function fetchReviews(): Promise<void> {
  await loadMine()
  loaded.value = true
}

onMounted(fetchReviews)

function productLink(review: Review): string {
  return `/product/${encodeURIComponent(review.productId)}`
}

function toInput(review: Review): ReviewInput {
  return { rating: review.rating, title: review.title, comment: review.comment, recommend: review.recommend }
}

function onEdit(review: Review): void {
  editingId.value = review.id
}

function onCancelEdit(): void {
  editingId.value = null
}

async function onSubmitEdit(review: Review, input: ReviewInput): Promise<void> {
  if (savingId.value) return
  savingId.value = review.id
  try {
    await update(review.id, input)
    editingId.value = null
    toast.success('Değerlendirmeniz güncellendi.')
  } catch (cause) {
    toast.error(cause instanceof Error ? cause.message : 'Değerlendirmeniz güncellenemedi. Lütfen tekrar deneyin.')
  } finally {
    savingId.value = null
  }
}

async function onDelete(review: Review): Promise<void> {
  if (deletingId.value) return
  const confirmed = await ui.confirm({
    title: 'Değerlendirmeyi sil',
    message: `"${review.productName}" için yazdığınız değerlendirme silinecek. Bu işlem geri alınamaz.`,
    confirmLabel: 'Sil',
  })
  if (!confirmed) return
  deletingId.value = review.id
  try {
    await remove(review.id)
    if (editingId.value === review.id) editingId.value = null
    toast.success('Değerlendirmeniz silindi.')
    await nextTick()
    headingRef.value?.focus()
  } catch (cause) {
    toast.error(cause instanceof Error ? cause.message : 'Değerlendirmeniz silinemedi. Lütfen tekrar deneyin.')
  } finally {
    deletingId.value = null
  }
}

useSeo({
  title: 'Değerlendirmelerim',
  description: 'Profilo ürünleri için yazdığınız değerlendirmeleri görüntüleyin, düzenleyin veya silin.',
  noindex: true,
})
</script>

<template>
  <div class="account-reviews">
    <header class="account-reviews__header">
      <h1 ref="headingRef" class="account-reviews__title" tabindex="-1">Değerlendirmelerim</h1>
      <p class="account-reviews__lead">
        Ürünler hakkında yazdığınız yorumları buradan düzenleyebilir veya silebilirsiniz.
      </p>
    </header>

    <div v-if="showSkeleton" class="account-reviews__list" aria-busy="true">
      <span class="visually-hidden" role="status">Değerlendirmeleriniz yükleniyor</span>
      <div v-for="n in 2" :key="n" class="review-skeleton" aria-hidden="true">
        <div class="review-skeleton__product">
          <BaseSkeleton variant="rect" width="4rem" height="4rem" />
          <BaseSkeleton width="50%" height="1rem" />
        </div>
        <BaseSkeleton width="6rem" height="1rem" />
        <BaseSkeleton :lines="3" height="0.875rem" />
      </div>
    </div>

    <div v-else-if="error && reviews.length === 0" class="account-reviews__panel">
      <ErrorState title="Değerlendirmeleriniz yüklenemedi" :message="error" @retry="fetchReviews" />
    </div>

    <div v-else-if="reviews.length === 0" class="account-reviews__panel">
      <EmptyState
        icon="star"
        title="Henüz değerlendirme yazmadınız"
        description="Kullandığınız ürünleri puanlayıp yorumlayarak diğer kullanıcılara yol gösterebilirsiniz."
        action-label="Ürünleri keşfet"
        action-to="/products"
      />
    </div>

    <template v-else>
      <!-- Başlık hiyerarşisi: h1 → (görünmez) h2 → ReviewItem / düzenleme formu h3 -->
      <h2 class="visually-hidden">Değerlendirmeleriniz</h2>
      <ul class="account-reviews__list">
        <li
          v-for="review in reviews"
          :key="review.id"
          class="account-review"
          :class="{ 'account-review--busy': deletingId === review.id }"
          :aria-busy="deletingId === review.id || savingId === review.id ? 'true' : undefined"
        >
          <NuxtLink :to="productLink(review)" class="account-review__product">
            <BaseImage
              :src="review.productImage"
              :alt="review.productName"
              ratio="1/1"
              fit="contain"
              class="account-review__image"
            />
            <span class="account-review__product-text">
              <span class="account-review__product-name">{{ review.productName }}</span>
              <span class="account-review__product-code">Ürün kodu: {{ review.productId }}</span>
            </span>
            <BaseIcon name="chevron-right" :size="18" class="account-review__chevron" />
          </NuxtLink>

          <div v-if="editingId === review.id" class="account-review__editor">
            <h3 class="visually-hidden">Değerlendirmeyi düzenle: {{ review.productName }}</h3>
            <ReviewForm
              :initial="toInput(review)"
              :submitting="savingId === review.id"
              @submit="(input: ReviewInput) => onSubmitEdit(review, input)"
              @cancel="onCancelEdit"
            />
          </div>

          <ReviewItem v-else :review="review" can-edit :show-helpful="false" class="account-review__item" @edit="onEdit" @delete="onDelete" />
        </li>
      </ul>
    </template>
  </div>
</template>

<style scoped>
.account-reviews {
  display: flex;
  flex-direction: column;
  gap: var(--space-5);
  min-width: 0;
}

.account-reviews__header {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
}

.account-reviews__title {
  outline: none;
  font-size: var(--fs-2xl);
  font-weight: var(--fw-semibold);
  line-height: var(--lh-tight);
}

.account-reviews__lead {
  color: var(--color-text-secondary);
  font-size: var(--fs-md);
}

.account-reviews__list {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
}

.account-reviews__panel {
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  background: var(--color-surface);
}

.account-review {
  display: flex;
  flex-direction: column;
  min-width: 0;
  padding: var(--space-4) var(--space-5) var(--space-1);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  background: var(--color-surface);
  transition: opacity var(--transition-fast);
}

.account-review--busy {
  opacity: 0.55;
  pointer-events: none;
}

.account-review__product {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  min-width: 0;
  padding-bottom: var(--space-4);
  border-bottom: 1px solid var(--color-border);
}

.account-review__image {
  flex-shrink: 0;
  width: 4rem;
  overflow: hidden;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-sm);
  background: var(--color-surface);
}

.account-review__product-text {
  display: flex;
  flex: 1 1 auto;
  flex-direction: column;
  gap: var(--space-1);
  min-width: 0;
}

.account-review__product-name {
  color: var(--color-brand);
  font-size: var(--fs-md);
  font-weight: var(--fw-semibold);
  line-height: var(--lh-tight);
  overflow-wrap: anywhere;
}

.account-review__product-code {
  color: var(--color-text-secondary);
  font-size: var(--fs-xs);
}

.account-review__chevron {
  flex-shrink: 0;
  color: var(--color-text-muted);
}

@media (hover: hover) {
  .account-review__product:hover .account-review__product-name {
    text-decoration: underline;
    text-underline-offset: 0.2em;
  }
}

/* Liste içindeki son yorumun alt çizgisi kartın kenarıyla çakışmasın */
.account-review__item {
  border-bottom: 0;
}

.account-review__item :deep(.review-item__footer) {
  justify-content: flex-start;
}

/* Düzenle / Sil bağlantı düğmeleri: en az 44px dokunma hedefi */
.account-review__item :deep(.review-item__owner-actions .base-button) {
  min-height: 2.75rem;
}

.account-review__editor {
  padding-block: var(--space-5) var(--space-4);
}

.review-skeleton {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
  padding: var(--space-5);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  background: var(--color-surface);
}

.review-skeleton__product {
  display: flex;
  align-items: center;
  gap: var(--space-3);
}

@media (min-width: 720px) {
  .account-reviews {
    gap: var(--space-6);
  }

  .account-reviews__title {
    font-size: var(--fs-3xl);
    line-height: 2.5rem;
  }

  .account-review {
    padding: var(--space-5) var(--space-6) var(--space-2);
  }
}
</style>
