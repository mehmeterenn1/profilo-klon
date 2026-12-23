<script setup lang="ts">
/**
 * ProductHeading — ürün detayının başlık bloğu (Profilo: sağ sütunun üstü; 1200px altında galerinin üstünde).
 *
 * İçerik: mobilde üst kategoriye "‹ geri" bağlantısı, ≥720px'te Breadcrumb; yıldızlar + değerlendirme sayısı (→ #yorumlar),
 * mavi ürün başlığı (**sayfanın tek H1'i**) ve ürün kodu.
 *
 * DOM sırası = görsel sıra: sayfa bu bloğu galeriden ÖNCE çizer (başlık → galeri → satın alma); ≥1200px'te sayfa ızgarası
 * onu sağ sütunun üstüne yerleştirir. Böylece odak ve ekran okuyucu sırası her kırılımda görünen sırayla aynıdır
 * (eski `display: contents` + CSS `order` düzeni kaldırıldı — WCAG 1.3.2 / 2.4.3).
 *
 * Puan özeti: `ratingSummary` (ReviewSection'ın yüklediği Firestore yorum özeti; sayfa `summary-change` olayından verir)
 * en az bir yorum içeriyorsa ortalama + sayı ondan gelir; yoksa (SSR, hidrasyon, yorum yok, yüklenemedi) katalog puanı
 * (`product.rating` / `reviewCount`) gösterilir. İlk çizim her zaman katalog verisidir → hidrasyon uyuşmazlığı olmaz.
 */
import type { BreadcrumbItem, Product, RatingBreakdown } from '~/types'

const props = withDefaults(
  defineProps<{
    product: Pick<Product, 'id' | 'name' | 'rating' | 'reviewCount'>
    breadcrumb: BreadcrumbItem[]
    /** Firestore yorum özeti (yalnız istemcide, yorumlar yüklenince); null → katalog puanı */
    ratingSummary?: RatingBreakdown | null
  }>(),
  { ratingSummary: null },
)

/** Mobil "‹ Üst kategori" bağlantısı: yolun bağlantılı son öğesi (ana sayfa hariç) */
const backLink = computed<BreadcrumbItem | null>(() => {
  const linked = props.breadcrumb.filter((item) => item.to && item.to !== '/')
  return linked[linked.length - 1] ?? null
})

function clampRating(value: number): number {
  return Number.isFinite(value) ? Math.min(Math.max(value, 0), 5) : 0
}

/** Gösterilen puan: en az bir yorumlu Firestore özeti, yoksa katalog verisi */
const shown = computed<{ score: number; count: number }>(() => {
  const summary = props.ratingSummary
  if (summary && Number.isFinite(summary.count) && summary.count > 0) {
    return { score: clampRating(summary.average), count: Math.floor(summary.count) }
  }
  const count = Number.isFinite(props.product.reviewCount) ? Math.max(0, Math.floor(props.product.reviewCount)) : 0
  return { score: count > 0 ? clampRating(props.product.rating) : 0, count }
})

const ratingText = computed(() => shown.value.score.toFixed(1))
/** Bağlantının erişilebilir adı tek parça: yıldız görseli ve görünen metin ekran okuyucuya ayrıca okunmaz */
const ratingLinkLabel = computed(() =>
  shown.value.count > 0
    ? `5 üzerinden ${ratingText.value.replace('.', ',')} puan, ${shown.value.count} değerlendirme. Değerlendirmelere git`
    : 'Henüz değerlendirme yok. Değerlendirmelere git',
)

function goToReviews(event: MouseEvent): void {
  const target = document.getElementById('yorumlar')
  if (!target) return
  event.preventDefault()
  const smooth = !window.matchMedia('(prefers-reduced-motion: reduce)').matches
  target.scrollIntoView({ behavior: smooth ? 'smooth' : 'auto', block: 'start' })
  const heading = target.querySelector<HTMLElement>('[data-section-heading]')
  heading?.focus({ preventScroll: true })
}
</script>

<template>
  <div class="product-heading">
    <NuxtLink v-if="backLink?.to" :to="backLink.to" class="product-heading__back">
      <BaseIcon name="chevron-left" :size="18" :stroke-width="2" />
      <span class="product-heading__back-text">{{ backLink.label }}</span>
    </NuxtLink>
    <Breadcrumb class="product-heading__breadcrumb" :items="breadcrumb" />

    <a class="product-heading__rating" href="#yorumlar" :aria-label="ratingLinkLabel" @click="goToReviews">
      <BaseRating :value="shown.score" size="md" aria-hidden="true" />
      <span class="product-heading__rating-text" aria-hidden="true">
        {{ ratingText }} ({{ shown.count }} Değerlendirme)
      </span>
    </a>

    <h1 class="product-heading__title">{{ product.name }}</h1>
    <p class="product-heading__code"><span class="visually-hidden">Ürün kodu: </span>{{ product.id }}</p>
  </div>
</template>

<style scoped>
.product-heading {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: var(--space-2);
  min-width: 0;
}

.product-heading__back {
  display: inline-flex;
  align-items: center;
  gap: var(--space-2);
  min-height: 2.75rem;
  color: var(--color-text);
  font-size: var(--fs-sm);
}

.product-heading__back-text {
  padding-bottom: 0.125rem;
  border-bottom: 1px solid var(--color-primary);
}

.product-heading__breadcrumb {
  display: none;
}

.product-heading__rating {
  display: inline-flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-2);
  min-height: 2.75rem;
  color: var(--color-text);
  font-size: var(--fs-xs);
  border-radius: var(--radius-sm);
}

.product-heading__rating-text {
  text-decoration: underline;
  text-underline-offset: 0.2em;
}

@media (hover: hover) {
  .product-heading__rating:hover .product-heading__rating-text {
    color: var(--color-brand);
  }
}

.product-heading__title {
  color: var(--color-brand);
  font-size: var(--fs-xl);
  font-weight: var(--fw-semibold);
  line-height: 1.3;
  overflow-wrap: anywhere;
}

/* Ürün kodu: ikincil mavi METİN token'ı (--color-accent beyazda 4.28:1 kalıyordu; bu 5.5:1) */
.product-heading__code {
  color: var(--color-accent-text);
  font-size: var(--fs-sm);
  line-height: var(--lh-tight);
  letter-spacing: 0.01em;
}

@media (min-width: 720px) {
  .product-heading__back {
    display: none;
  }

  .product-heading__breadcrumb {
    display: block;
    margin-bottom: var(--space-2);
  }

  .product-heading__title {
    font-size: var(--fs-2xl);
  }
}

@media (min-width: 1200px) {
  .product-heading__title {
    font-size: var(--fs-xl);
    line-height: 1.35;
  }
}
</style>
