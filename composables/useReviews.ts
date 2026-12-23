import type { MaybeRefOrGetter } from 'vue'
import type { ProductSummary, RatingBreakdown, RatingStar, Review, ReviewInput } from '~/types'
import { loadReviewService, mapFirestoreError } from '~/services/firebase-shared'

const STARS: readonly RatingStar[] = [1, 2, 3, 4, 5]
const LOGIN_REQUIRED_MESSAGE = 'Değerlendirme yazmak için giriş yapmalısınız.'

function toStar(rating: number): RatingStar {
  return STARS.find((star) => star === Math.round(rating)) ?? (rating > 5 ? 5 : 1)
}

/** Yorumlardan puan özeti (yorum yoksa ortalama 0) */
function buildBreakdown(reviews: readonly Review[]): RatingBreakdown {
  const distribution: Record<RatingStar, number> = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 }
  let total = 0
  for (const review of reviews) {
    const star = toStar(review.rating)
    distribution[star] += 1
    total += star
  }
  const count = reviews.length
  return {
    average: count === 0 ? 0 : Math.round((total / count) * 10) / 10,
    count,
    distribution,
  }
}

/** Herkese açık yorumda gösterilecek ad: "Ayşe Yılmaz" → "Ayşe Y." (gizlilik) */
function publicName(firstName: string, lastName: string, fallback: string): string {
  const first = firstName.trim()
  const lastInitial = lastName.trim().charAt(0).toLocaleUpperCase('tr-TR')
  if (first) return lastInitial ? `${first} ${lastInitial}.` : first
  return fallback.trim().split(/\s+/)[0] || 'Profilo Kullanıcısı'
}

/**
 * Ürün yorumları (Firestore reviews). `productId` verilirse `load()` o ürünün yorumlarını,
 * `loadMine()` giriş yapan kullanıcının yorumlarını getirir. Okumalar hata fırlatmaz (`error` dolar);
 * `create/update/remove` hata durumunda Türkçe mesajlı Error fırlatır.
 */
export function useReviews(productId?: MaybeRefOrGetter<string>) {
  const auth = useAuthStore()
  const reviews = ref<Review[]>([])
  const loading = ref(false)
  const error = ref<string | null>(null)
  let loadedProductId: string | null = null

  const breakdown = computed(() => buildBreakdown(reviews.value))
  /** Giriş yapan kullanıcının bu listedeki yorumu (ürün başına tek yorum) */
  const myReview = computed<Review | null>(() => {
    const uid = auth.user?.uid
    return uid ? (reviews.value.find((review) => review.userId === uid) ?? null) : null
  })

  async function load(): Promise<void> {
    const id = productId === undefined ? '' : toValue(productId).trim()
    if (!id) {
      reviews.value = []
      return
    }
    loadedProductId = id
    loading.value = true
    error.value = null
    try {
      const { listProductReviews } = await loadReviewService()
      const list = await listProductReviews(id)
      if (loadedProductId === id) reviews.value = list
    } catch (cause) {
      if (loadedProductId === id) error.value = mapFirestoreError(cause, 'Değerlendirmeler yüklenemedi.')
    } finally {
      if (loadedProductId === id) loading.value = false
    }
  }

  async function loadMine(): Promise<void> {
    loading.value = true
    error.value = null
    try {
      await auth.waitForInit()
      const uid = auth.user?.uid
      if (!uid) {
        reviews.value = []
        error.value = 'Değerlendirmelerinizi görmek için giriş yapmalısınız.'
        return
      }
      const { listUserReviews } = await loadReviewService()
      reviews.value = await listUserReviews(uid)
    } catch (cause) {
      error.value = mapFirestoreError(cause, 'Değerlendirmeleriniz yüklenemedi.')
    } finally {
      loading.value = false
    }
  }

  function fail(cause: unknown, fallback: string): Error {
    const message = cause instanceof Error && cause.message === LOGIN_REQUIRED_MESSAGE
      ? LOGIN_REQUIRED_MESSAGE
      : mapFirestoreError(cause, fallback)
    error.value = message
    return new Error(message)
  }

  async function create(input: ReviewInput, product: Pick<ProductSummary, 'id' | 'name' | 'image'>): Promise<Review> {
    error.value = null
    try {
      const user = auth.user
      if (!user) throw new Error(LOGIN_REQUIRED_MESSAGE)
      const { createReview } = await loadReviewService()
      const review = await createReview({
        ...input,
        productId: product.id,
        productName: product.name,
        productImage: product.image,
        userId: user.uid,
        userName: publicName(user.firstName, user.lastName, auth.displayName),
      })
      reviews.value = [review, ...reviews.value]
      return review
    } catch (cause) {
      throw fail(cause, 'Değerlendirmeniz gönderilemedi. Lütfen tekrar deneyin.')
    }
  }

  async function update(id: string, input: ReviewInput): Promise<void> {
    error.value = null
    try {
      if (!auth.user) throw new Error(LOGIN_REQUIRED_MESSAGE)
      const { updateReview } = await loadReviewService()
      await updateReview(id, input)
      reviews.value = reviews.value.map((review) =>
        review.id === id
          ? {
              ...review,
              rating: Math.min(5, Math.max(1, Math.round(input.rating))),
              title: input.title.trim(),
              comment: input.comment.trim(),
              recommend: input.recommend,
            }
          : review,
      )
    } catch (cause) {
      throw fail(cause, 'Değerlendirmeniz güncellenemedi. Lütfen tekrar deneyin.')
    }
  }

  async function remove(id: string): Promise<void> {
    error.value = null
    try {
      if (!auth.user) throw new Error(LOGIN_REQUIRED_MESSAGE)
      const { deleteReview } = await loadReviewService()
      await deleteReview(id)
      reviews.value = reviews.value.filter((review) => review.id !== id)
    } catch (cause) {
      throw fail(cause, 'Değerlendirmeniz silinemedi. Lütfen tekrar deneyin.')
    }
  }

  // Ürün değişirse (aynı sayfa bileşeninde başka ürüne geçiş) yüklü liste yenilenir.
  if (productId !== undefined && getCurrentScope()) {
    watch(
      () => toValue(productId),
      (next, previous) => {
        if (loadedProductId !== null && next !== previous) void load()
      },
    )
  }

  return { reviews, breakdown, myReview, loading, error, load, loadMine, create, update, remove }
}
