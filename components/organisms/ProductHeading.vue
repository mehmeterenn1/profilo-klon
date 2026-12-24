<script setup lang="ts">
/**
 * ProductHeading — ürün detayının başlık bloğu (Profilo: sağ sütunun üstü; 1200px altında galerinin üstünde).
 *
 * İçerik: 1200px altında üst kategoriye "‹ geri" bağlantısı, ≥1200px'te Breadcrumb (Profilo); yıldızlar + değerlendirme sayısı (→ #yorumlar),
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

/** 1200px altı "‹ Üst kategori" bağlantısı: yolun bağlantılı son öğesi (ana sayfa hariç) */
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
      <BaseIcon name="chevron-left" :size="16" :stroke-width="2" />
      <span class="product-heading__back-text">{{ backLink.label }}</span>
    </NuxtLink>
    <Breadcrumb class="product-heading__breadcrumb" :items="breadcrumb" />

    <a class="product-heading__rating" href="#yorumlar" :aria-label="ratingLinkLabel" @click="goToReviews">
      <BaseRating :value="shown.score" size="md" aria-hidden="true" />
      <span class="product-heading__rating-text" aria-hidden="true">{{ ratingText }} ({{ shown.count }})</span>
    </a>

    <h1 class="product-heading__title">{{ product.name }}</h1>
    <p class="product-heading__code"><span class="visually-hidden">Ürün kodu: </span>{{ product.id }}</p>
  </div>
</template>

<style scoped>
/*
 * Profilo ölçüleri (375 / 768 / 1024 / 1440 aynı): geri bağlantısı (<1200) ya da breadcrumb (≥1200) → 24px → puan satırı
 * (24px yıldızlar) → 12px → başlık (24px / 32px) → 12px → kod (16px / 24px). 44px dokunma alanlı bağlantılar negatif
 * dikey boşlukla görünen satır yüksekliği kadar yer kaplar.
 */
.product-heading {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: var(--space-3);
  min-width: 0;
}

/* Üst kategoriye geri bağlantısı (Profilo 1200px altı): 16px şevron + 14px / 20px metin, %40 turuncu 0.5px alt çizgi */
.product-heading__back {
  display: inline-flex;
  align-items: center;
  gap: var(--space-2);
  min-height: 2.75rem;
  margin-block: -0.75rem 0;
  color: var(--color-text);
  font-size: var(--fs-sm);
  line-height: 1.25rem;
}

.product-heading__back-text {
  text-decoration: underline;
  text-decoration-color: var(--color-link-underline);
  text-decoration-thickness: 0.5px;
  text-underline-offset: 0.5rem;
}

@media (hover: hover) {
  .product-heading__back:hover .product-heading__back-text {
    text-decoration-color: var(--color-primary-strong);
  }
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
  margin-block: -0.625rem;
  color: var(--color-text);
  font-size: var(--fs-xs);
  line-height: 1rem;
  border-radius: var(--radius-sm);
}

/* Profilo: 24px turuncu çerçeveli yıldızlar, 8px aralık */
.product-heading__rating :deep(.base-rating) {
  --star-size: 1.5rem;
  --star-gap: var(--space-2);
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
  line-height: 2rem;
  overflow-wrap: anywhere;
}

/*
 * Ürün kodu: ikincil mavi METİN token'ı (Profilo'nun %80 opak marka mavisine yakın; beyazda 5.5:1).
 * Profilo her kırılımda 16px / 24px.
 */
.product-heading__code {
  color: var(--color-accent-text);
  font-size: var(--fs-md);
  line-height: var(--lh-normal);
  letter-spacing: 0.01em;
}

/*
 * ≥1200px: geri bağlantısı yerine breadcrumb (Profilo: 16px ev ikonu ve şevronlar, 12px aralıklar; bağlantılar 14px / 20px
 * koyu metin + %40 turuncu alt çizgi; son öğe normal ağırlıkta %80 opak). Satırlar 24px dokunma yüksekliğinde, 8px aralıkla
 * Profilo'daki 32px satır adımını verir; breadcrumb'dan puana 24px.
 */
@media (min-width: 1200px) {
  .product-heading__back {
    display: none;
  }

  .product-heading__breadcrumb {
    display: block;
    /* 24px satırda 20px metin: görünen aralık 2px + bu boşluk + 12px (gap) = 24px */
    margin-bottom: calc(var(--space-6) - var(--space-3) - 0.125rem);
  }

  .product-heading__breadcrumb :deep(.breadcrumb__list) {
    row-gap: var(--space-2);
  }

  .product-heading__breadcrumb :deep(.breadcrumb__separator) {
    width: 1rem;
    height: 1rem;
    margin-inline: var(--space-3);
    color: var(--color-text);
  }

  .product-heading__breadcrumb :deep(.breadcrumb__home) {
    min-width: 1.5rem;
    color: var(--color-text);
  }

  .product-heading__breadcrumb :deep(.breadcrumb__home svg) {
    width: 1rem;
    height: 1rem;
  }

  .product-heading__breadcrumb :deep(.breadcrumb__link),
  .product-heading__breadcrumb :deep(.breadcrumb__text),
  .product-heading__breadcrumb :deep(.breadcrumb__current) {
    min-height: 1.5rem;
    padding-inline: 0;
    font-size: var(--fs-sm);
    line-height: 1.25rem;
  }

  .product-heading__breadcrumb :deep(.breadcrumb__link) {
    color: var(--color-text);
    text-decoration: underline;
    text-decoration-color: var(--color-link-underline);
    text-decoration-thickness: 0.5px;
    text-underline-offset: 0.5rem;
  }

  .product-heading__breadcrumb :deep(.breadcrumb__current) {
    color: var(--color-text);
    font-weight: var(--fw-regular);
    opacity: 0.8;
  }
}

/*
 * ≥1600px (Profilo 2560 ölçüleri): breadcrumb ile başlık bloğu arası 2rem; başlık 28px / 36px.
 */
@media (min-width: 1600px) {
  .product-heading__breadcrumb {
    margin-bottom: calc(var(--space-8) - var(--space-3) - 0.125rem);
  }

  .product-heading__title {
    font-size: var(--fs-2xl);
    line-height: 2.25rem;
  }
}
</style>
