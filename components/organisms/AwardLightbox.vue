<script setup lang="ts">
/**
 * AwardLightbox — ürün kartındaki ödül kutusuna (CE işareti) tıklanınca açılan büyük görsel penceresi.
 *
 * - Profilo: başlıksız, köşesiz beyaz pencere; sağ üstte 48px "Kapat" (ilk odak), altında ortalanmış (contain) ödül
 *   görseli. ≥1200: 960px pencere, 80px kapatma şeridi, 16:9 görsel alanı 48px yan / alt boşlukla 864 × 486;
 *   720–1199: 672px pencere, 72px şerit, 32px boşluk (608 × 342); <720 tam ekran, görsel alanı kalan yüksekliği
 *   doldurur (375 × 812'de 311 × 692).
 * - Kabuk ModalShell'in `media` varyantıdır (başlık yalnız ekran okuyucuya görünür): Teleport, odak tuzağı, Esc /
 *   karartma / × ile kapanış, sayfa kaydırma kilidi; kapanınca odak, pencereyi açan ödül düğmesine döner.
 * - `product` doluyken açıktır; hangi kartın ödülünün açık olduğunu kartı çizen organizma (ProductGrid /
 *   ProductCarousel) tutar — kart `open-award` yayar.
 */
import { computed } from 'vue'
import type { ProductSummary } from '~/types'

const props = defineProps<{
  /** Ödülü gösterilen ürün; null → pencere kapalı */
  product: ProductSummary | null
}>()

const emit = defineEmits<{ close: [] }>()

/**
 * ProductCard'daki rozetle aynı görsel (Profilo'nun CE işareti, 200 × 143). Profilo bu pencerede 800 × 572'lik büyük
 * sürümü gösterir; o dosya depoda yok → küçük görsel `contain` ile büyütülür.
 */
const CE_MARK_IMAGE = '/images/badges/ce-isareti.webp'

const open = computed(() => props.product !== null)
const title = computed(() =>
  props.product ? `Ödül rozeti: ${props.product.name} (${props.product.id})` : 'Ödül rozeti',
)
</script>

<template>
  <ModalShell :open="open" :title="title" variant="media" hide-title @close="emit('close')">
    <div class="award-lightbox">
      <div class="award-lightbox__frame">
        <BaseImage
          class="award-lightbox__image"
          :src="CE_MARK_IMAGE"
          alt="Ödülün görsel rozeti"
          :width="200"
          :height="143"
          fit="contain"
          loading="eager"
        />
      </div>
    </div>
  </ModalShell>
</template>

<style scoped>
/*
 * Boşlukları ModalShell `media` gövdesi verir (mobil ve 720–1199 16/32/32px, ≥1200 24/48/48px).
 * Mobil: pencere tam ekrandır; görsel alanı gövdenin kalan yüksekliğini doldurur, görsel içinde ortalanır.
 */
.award-lightbox {
  display: flex;
  flex: 1 1 auto;
  flex-direction: column;
  min-height: 0;
}

.award-lightbox__frame {
  position: relative;
  flex: 1 1 auto;
  min-height: 0;
}

.award-lightbox .award-lightbox__image {
  position: absolute;
  inset: 0;
}

.award-lightbox__image :deep(.base-image__img),
.award-lightbox__image :deep(.base-image__placeholder) {
  width: 100%;
  height: 100%;
}

@media (min-width: 720px) {
  .award-lightbox {
    flex: none;
  }

  /* Profilo: 16:9 sabit oranlı görsel alanı */
  .award-lightbox__frame {
    flex: none;
    aspect-ratio: 16 / 9;
  }
}
</style>
