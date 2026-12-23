<script setup lang="ts">
/**
 * ReviewSection — ürün detayı "Değerlendirmeler" bölümü (id="yorumlar").
 *
 * - Yorumlar Firestore'dan (useReviews) yalnız istemcide yüklenir: SSR'da ve hidrasyonda iskelet çizilir,
 *   `onMounted` sonrası Firebase durumu netleşince liste gelir → hidrasyon uyuşmazlığı olmaz.
 * - Sol: RatingSummary (dağılım) + "Değerlendirme yaz" / "Değerlendirmenizi düzenleyin".
 *   Sağ: yıldız filtresi (çipler), sıralama (En yeni / En yüksek puan / En düşük puan), ReviewItem listesi (5'erli).
 * - Giriş yoksa "Değerlendirme yaz" → giriş modalı (`reason` ile); giriş yapılınca form kendiliğinden açılır.
 *   Kullanıcının yorumu varsa form düzenleme modunda açılır (ürün başına tek yorum).
 * - Kendi yorumunda Düzenle / Sil (ui.confirm onayı). Yararlı oyu yalnız yereldir (ReviewItem).
 * - Firebase yapılandırılmamışsa (auth.status 'unavailable') bilgi kutusu; yükleme hatasında (ör. Firestore'a ulaşılamıyor —
 *   servis sunucudan okur, boş önbellek "yorum yok" sayılmaz) ErrorState + tekrar dene.
 * - `summary-change` olayı: yorumlar yüklendikçe / eklenip silindikçe güncel Firestore özeti (ortalama + sayı + dağılım);
 *   yüklenmemiş, hatalı ya da Firebase'siz durumda `null`. Sayfa bunu ProductHeading'in üst puan özetine verir.
 */
import type { Product, RatingBreakdown, Review, ReviewInput, ReviewSort, SelectOption } from '~/types'
import { PRODUCT_SECTION_IDS, reviewStar, sortReviews } from '~/utils/product-detail'

const props = defineProps<{
  product: Pick<Product, 'id' | 'name' | 'image' | 'rating' | 'reviewCount'>
}>()

const emit = defineEmits<{
  'summary-change': [summary: RatingBreakdown | null]
}>()

const PAGE_SIZE = 5
const STAR_FILTERS = [5, 4, 3, 2, 1] as const

const auth = useAuthStore()
const ui = useUiStore()
const toast = useToast()
const uid = useId()

const productId = computed(() => props.product.id)
const { reviews, breakdown, myReview, loading, error, load, create, update, remove } = useReviews(productId)

/** onMounted sonrası true — öncesinde (SSR + hidrasyon) iskelet */
const started = ref(false)
const loadedOnce = ref(false)
const loadFailed = ref(false)

const sort = ref<ReviewSort>('newest')
const starFilter = ref<number | null>(null)
const visibleCount = ref(PAGE_SIZE)

const formOpen = ref(false)
const editingId = ref<string | null>(null)
const submitting = ref(false)
const deletingId = ref<string | null>(null)
let pendingWrite = false

const formCard = ref<HTMLElement | null>(null)
const writeButtonWrap = ref<HTMLElement | null>(null)

const SORT_OPTIONS: SelectOption[] = [
  { value: 'newest', label: 'En yeni' },
  { value: 'rating-desc', label: 'En yüksek puan' },
  { value: 'rating-asc', label: 'En düşük puan' },
]

const sortModel = computed<string>({
  get: () => sort.value,
  set: (value) => {
    if (value === 'newest' || value === 'rating-desc' || value === 'rating-asc') sort.value = value
  },
})

const unavailable = computed(() => started.value && auth.status === 'unavailable')
const showSkeleton = computed(() => !started.value || (!loadedOnce.value && !loadFailed.value && !unavailable.value))

/** Sayfaya bildirilen yorum özeti: yalnız başarılı yüklemeden sonra (aksi halde null → üstte katalog puanı kalır) */
const publishedSummary = computed<RatingBreakdown | null>(() =>
  loadedOnce.value && !loadFailed.value && !unavailable.value ? breakdown.value : null,
)

watch(publishedSummary, (summary) => {
  emit('summary-change', summary)
})

const starCounts = computed(() => {
  const counts = new Map<number, number>()
  for (const review of reviews.value) {
    const star = reviewStar(review.rating)
    counts.set(star, (counts.get(star) ?? 0) + 1)
  }
  return counts
})

const filtered = computed(() => {
  const list = starFilter.value === null
    ? reviews.value
    : reviews.value.filter((review) => reviewStar(review.rating) === starFilter.value)
  return sortReviews(list, sort.value)
})
const visibleReviews = computed(() => filtered.value.slice(0, visibleCount.value))
const remaining = computed(() => Math.max(0, filtered.value.length - visibleCount.value))

const editingInitial = computed<ReviewInput | undefined>(() => {
  if (!editingId.value) return undefined
  const review = reviews.value.find((entry) => entry.id === editingId.value)
  return review
    ? { rating: review.rating, title: review.title, comment: review.comment, recommend: review.recommend }
    : undefined
})

const writeLabel = computed(() => (auth.isLoggedIn && myReview.value ? 'Değerlendirmenizi düzenleyin' : 'Değerlendirme yaz'))

/** API puanı var ama sitede yazılmış değerlendirme yoksa kısa açıklama */
const catalogRatingNote = computed(() => {
  if (reviews.value.length > 0 || props.product.reviewCount <= 0) return ''
  return `Ürün puanı (${props.product.rating.toFixed(1)}, ${props.product.reviewCount} değerlendirme) katalog verisinden gelir; burada yalnız bu sitede yazılan değerlendirmeler listelenir.`
})

watch([sort, starFilter], () => {
  visibleCount.value = PAGE_SIZE
})

async function reload(): Promise<void> {
  loadFailed.value = false
  await load()
  loadFailed.value = Boolean(error.value)
  loadedOnce.value = true
}

// Ürün değişince (varyant geçişi) durum sıfırlanır; liste useReviews içindeki izleyiciyle yenilenir
watch(productId, () => {
  // Eski ürünün özeti yeni liste gelene kadar üstte görünmesin (gelince publishedSummary yeniden yayılır)
  emit('summary-change', null)
  formOpen.value = false
  editingId.value = null
  starFilter.value = null
  visibleCount.value = PAGE_SIZE
  pendingWrite = false
})

function prefersReducedMotion(): boolean {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

/** Formu görünür alana getirir ve odağı form başlığına taşır */
function revealForm(): void {
  const card = formCard.value
  if (!card) return
  card.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth', block: 'start' })
  card.querySelector<HTMLElement>('[data-form-heading]')?.focus({ preventScroll: true })
}

function openForm(): void {
  editingId.value = myReview.value?.id ?? null
  formOpen.value = true
  void nextTick(revealForm)
}

function closeForm(): void {
  formOpen.value = false
  editingId.value = null
  void nextTick(() => writeButtonWrap.value?.querySelector<HTMLElement>('button')?.focus())
}

function onWriteClick(): void {
  if (!auth.isLoggedIn) {
    pendingWrite = true
    ui.openModal('login', { reason: 'Değerlendirme yazmak için giriş yapın' })
    return
  }
  openForm()
}

// Giriş modalından dönünce bekleyen yazma isteği; çıkış yapılınca form kapanır
let stopModalWatch: (() => void) | null = null

watch(
  () => auth.isLoggedIn,
  (loggedIn) => {
    if (loggedIn && pendingWrite) {
      pendingWrite = false
      editingId.value = myReview.value?.id ?? null
      formOpen.value = true
      if (!ui.activeModal) {
        void nextTick(revealForm)
        return
      }
      // Giriş modalı kapanıp odağı geri verdikten sonra forma geçilir
      stopModalWatch?.()
      stopModalWatch = watch(
        () => ui.activeModal,
        (modal) => {
          if (modal) return
          stopModalWatch?.()
          stopModalWatch = null
          setTimeout(revealForm, 350)
        },
      )
    } else if (!loggedIn) {
      formOpen.value = false
      editingId.value = null
    }
  },
)

function onEdit(review: Review): void {
  editingId.value = review.id
  formOpen.value = true
  void nextTick(revealForm)
}

async function onSubmit(input: ReviewInput): Promise<void> {
  if (submitting.value) return
  submitting.value = true
  try {
    if (editingId.value) {
      await update(editingId.value, input)
      toast.success('Değerlendirmeniz güncellendi.')
    } else {
      await create(input, { id: props.product.id, name: props.product.name, image: props.product.image })
      starFilter.value = null
      sort.value = 'newest'
      toast.success('Değerlendirmeniz yayınlandı. Teşekkür ederiz!')
    }
    closeForm()
  } catch (cause) {
    toast.error(cause instanceof Error ? cause.message : 'Değerlendirmeniz kaydedilemedi.')
  } finally {
    submitting.value = false
  }
}

async function onDelete(review: Review): Promise<void> {
  if (deletingId.value) return
  const confirmed = await ui.confirm({
    title: 'Değerlendirmeyi sil',
    message: `"${review.title}" başlıklı değerlendirmeniz kalıcı olarak silinecek. Bu işlem geri alınamaz.`,
    confirmLabel: 'Sil',
  })
  if (!confirmed) return
  deletingId.value = review.id
  try {
    await remove(review.id)
    if (editingId.value === review.id) {
      formOpen.value = false
      editingId.value = null
    }
    toast.success('Değerlendirmeniz silindi.')
  } catch (cause) {
    toast.error(cause instanceof Error ? cause.message : 'Değerlendirmeniz silinemedi.')
  } finally {
    deletingId.value = null
  }
}

function toggleStar(star: number): void {
  starFilter.value = starFilter.value === star ? null : star
}

function canEdit(review: Review): boolean {
  return Boolean(auth.user && review.userId === auth.user.uid)
}

onBeforeUnmount(() => {
  stopModalWatch?.()
})

onMounted(async () => {
  started.value = true
  await auth.waitForInit()
  if (auth.status === 'unavailable') return
  await reload()
})
</script>

<template>
  <section :id="PRODUCT_SECTION_IDS.reviews" class="review-section" :aria-labelledby="`${uid}-title`">
    <div class="review-section__head">
      <h2 :id="`${uid}-title`" class="review-section__title" tabindex="-1" data-section-heading>Değerlendirmeler</h2>
    </div>

    <!-- SSR / hidrasyon / ilk yükleme: iskelet -->
    <div v-if="showSkeleton" class="review-section__layout" aria-busy="true">
      <p class="visually-hidden" role="status">Değerlendirmeler yükleniyor…</p>
      <div class="review-section__summary review-section__summary--skeleton">
        <BaseSkeleton variant="rect" width="7rem" height="3.5rem" />
        <BaseSkeleton :lines="5" />
        <BaseSkeleton variant="rect" width="100%" height="3rem" />
      </div>
      <div class="review-section__main">
        <div v-for="index in 2" :key="index" class="review-section__item-skeleton">
          <BaseSkeleton width="6rem" />
          <BaseSkeleton width="40%" height="1.25rem" />
          <BaseSkeleton :lines="3" />
        </div>
      </div>
    </div>

    <AlertBox v-else-if="unavailable" variant="info" title="Değerlendirmeler şu anda gösterilemiyor">
      Değerlendirme hizmeti (Firebase) bu ortamda yapılandırılmadığı için yorumlar listelenemiyor ve yeni değerlendirme
      yazılamıyor. Ürünü yine de sepete ekleyebilirsiniz.
    </AlertBox>

    <ErrorState
      v-else-if="loadFailed"
      title="Değerlendirmeler yüklenemedi"
      :message="error ?? undefined"
      @retry="reload"
    />

    <div v-else class="review-section__layout">
      <aside class="review-section__summary" aria-label="Puan özeti">
        <RatingSummary :breakdown="breakdown">
          <template #actions>
            <div ref="writeButtonWrap" class="review-section__write">
              <BaseButton
                block
                :variant="formOpen ? 'outline' : 'primary'"
                icon-left="edit"
                :aria-expanded="formOpen ? 'true' : 'false'"
                :aria-controls="`${uid}-form`"
                @click="formOpen ? closeForm() : onWriteClick()"
              >
                {{ formOpen ? 'Formu kapat' : writeLabel }}
              </BaseButton>
              <p v-if="!auth.isLoggedIn" class="review-section__write-hint">
                Değerlendirme yazmak için üye girişi gerekir.
              </p>
            </div>
          </template>
        </RatingSummary>
      </aside>

      <div class="review-section__main">
        <div v-show="formOpen" :id="`${uid}-form`" ref="formCard" class="review-section__form-card">
          <h3 class="review-section__form-title" tabindex="-1" data-form-heading>
            {{ editingId ? 'Değerlendirmenizi düzenleyin' : 'Değerlendirme yazın' }}
          </h3>
          <p class="review-section__form-product">{{ product.name }}</p>
          <ReviewForm
            v-if="formOpen"
            :initial="editingInitial"
            :submitting="submitting"
            @submit="onSubmit"
            @cancel="closeForm"
          />
        </div>

        <template v-if="reviews.length">
          <div class="review-section__toolbar">
            <div class="review-section__filters" role="group" aria-label="Puana göre filtrele">
              <BaseTag :active="starFilter === null" size="sm" @click="starFilter = null">
                Tümü ({{ reviews.length }})
              </BaseTag>
              <template v-for="star in STAR_FILTERS" :key="star">
                <BaseTag
                  v-if="starCounts.get(star)"
                  :active="starFilter === star"
                  size="sm"
                  @click="toggleStar(star)"
                >
                  <span aria-hidden="true">{{ star }} ★</span>
                  <span class="visually-hidden">{{ star }} yıldız</span>
                  ({{ starCounts.get(star) }})
                </BaseTag>
              </template>
            </div>
            <div class="review-section__sort">
              <label class="review-section__sort-label" :for="`${uid}-sort`">Sırala</label>
              <BaseSelect :id="`${uid}-sort`" v-model="sortModel" class="review-section__sort-select" :options="SORT_OPTIONS" />
            </div>
          </div>

          <p class="visually-hidden" role="status" aria-live="polite">
            {{ filtered.length }} değerlendirme gösteriliyor
          </p>

          <ul class="review-section__list">
            <li
              v-for="review in visibleReviews"
              :key="review.id"
              class="review-section__item"
              :class="{ 'review-section__item--busy': deletingId === review.id }"
            >
              <span v-if="canEdit(review)" class="review-section__mine">Sizin değerlendirmeniz</span>
              <ReviewItem
                :review="review"
                :can-edit="canEdit(review)"
                :show-helpful="!canEdit(review)"
                @edit="onEdit"
                @delete="onDelete"
              />
            </li>
          </ul>

          <BaseButton
            v-if="remaining > 0"
            class="review-section__more"
            variant="outline"
            icon-right="chevron-down"
            @click="visibleCount += PAGE_SIZE"
          >
            Daha fazla değerlendirme göster ({{ remaining }})
          </BaseButton>
        </template>

        <EmptyState
          v-else-if="!formOpen"
          icon="message"
          title="Henüz değerlendirme yok"
          description="Bu ürünü kullandıysanız deneyiminizi paylaşan ilk kişi siz olun."
        >
          <p v-if="catalogRatingNote" class="review-section__note">{{ catalogRatingNote }}</p>
        </EmptyState>

        <p v-if="loading && loadedOnce" class="review-section__refreshing" role="status">
          <BaseSpinner size="sm" label="Güncelleniyor" /> Güncelleniyor…
        </p>
      </div>
    </div>
  </section>
</template>

<style scoped>
.review-section {
  display: flex;
  flex-direction: column;
  gap: var(--space-6);
  padding-block: var(--space-10);
  scroll-margin-top: var(--product-bar-offset, 0px);
}

.review-section__title {
  color: var(--color-text);
  font-size: var(--fs-2xl);
  font-weight: var(--fw-semibold);
  line-height: var(--lh-tight);
  border-radius: var(--radius-sm);
}

.review-section__title:focus,
.review-section__form-title:focus {
  outline: none;
}

.review-section__title:focus-visible,
.review-section__form-title:focus-visible {
  box-shadow: var(--focus-ring);
}

.review-section__layout {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: var(--space-8);
  align-items: start;
}

.review-section__summary {
  padding: var(--space-6);
  border-radius: var(--radius-sm);
  background: var(--color-surface-alt);
}

.review-section__summary--skeleton {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
}

.review-section__write {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
  width: 100%;
}

.review-section__write-hint {
  color: var(--color-text-secondary);
  font-size: var(--fs-xs);
  text-align: center;
}

.review-section__main {
  display: flex;
  flex-direction: column;
  gap: var(--space-6);
  min-width: 0;
}

.review-section__item-skeleton {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
  padding-bottom: var(--space-6);
  border-bottom: 1px solid var(--color-border);
}

.review-section__form-card {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
  padding: var(--space-6);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-sm);
  background: var(--color-surface);
  box-shadow: var(--shadow-sm);
  scroll-margin-top: calc(var(--product-bar-offset, 0px) + var(--space-4));
}

.review-section__form-title {
  color: var(--color-text);
  font-size: var(--fs-lg);
  font-weight: var(--fw-semibold);
  line-height: var(--lh-tight);
  border-radius: var(--radius-sm);
}

.review-section__form-product {
  margin-bottom: var(--space-3);
  color: var(--color-text-secondary);
  font-size: var(--fs-sm);
}

.review-section__toolbar {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
}

.review-section__filters {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-2);
}

.review-section__sort {
  display: flex;
  align-items: center;
  gap: var(--space-3);
}

.review-section__sort-label {
  flex-shrink: 0;
  color: var(--color-text-secondary);
  font-size: var(--fs-sm);
}

.review-section__sort-select {
  min-width: 12rem;
}

.review-section__list {
  display: flex;
  flex-direction: column;
}

.review-section__item {
  position: relative;
  transition: opacity var(--transition-fast);
}

/* ReviewItem kendi alt çizgisini ve dikey boşluğunu çizer; ilk yorum üstte boşluksuz başlar */
.review-section__item:first-child .review-item {
  padding-top: 0;
}

.review-section__item:first-child .review-section__mine {
  margin-top: 0;
  margin-bottom: var(--space-3);
}

.review-section__mine + .review-item {
  padding-top: var(--space-3);
}

.review-section__item--busy {
  opacity: 0.5;
  pointer-events: none;
}

.review-section__mine {
  display: inline-block;
  margin-top: var(--space-5);
  padding: 0.125rem var(--space-2);
  border-radius: var(--radius-sm);
  background: var(--color-accent-soft);
  color: var(--color-brand);
  font-size: var(--fs-xs);
  font-weight: var(--fw-semibold);
}

.review-section__more {
  align-self: flex-start;
}

.review-section__note {
  max-width: 36rem;
  color: var(--color-text-muted);
  font-size: var(--fs-xs);
  line-height: var(--lh-normal);
}

.review-section__refreshing {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  color: var(--color-text-secondary);
  font-size: var(--fs-sm);
}

@media (min-width: 720px) {
  .review-section {
    padding-block: var(--space-12);
  }

  .review-section__title {
    font-size: var(--fs-3xl);
  }

  .review-section__toolbar {
    flex-direction: row;
    align-items: center;
    justify-content: space-between;
  }
}

@media (min-width: 1200px) {
  .review-section__layout {
    grid-template-columns: 22rem minmax(0, 1fr);
    gap: var(--space-12);
  }

  .review-section__summary {
    position: sticky;
    top: calc(var(--header-height-compact) + var(--product-bar-offset, 0px) + var(--space-4));
  }
}
</style>
