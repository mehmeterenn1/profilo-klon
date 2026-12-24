<script setup lang="ts">
/**
 * InfoHero — bilgi sayfalarının tam genişlik kahraman alanı (Profilo spotlight "stage" deseni; /contact, /about,
 * /buying-guides, /services, /member-benefits ve `spotlight` şablonlu rehber detayları — docs/ARCHITECTURE.md §13.3).
 *
 * - Header'ın hemen altında viewport genişliğinde sahne; yükseklik Profilo banner'ı gibi genişliğe bağlıdır:
 *   <1200 dikey 0.8 oranı (en az 35rem, ≥720 en az 50rem), ≥1200 2.333 oranı (en az 42rem)
 *   → 375: 560, 768: 960, 1024: 1280, 1440: 672, 2560: 1097px.
 *   `capped`: Profilo üyelik ("mybenefits") bannerı gibi oranla büyür ama görünür yüksekliğin %73'ünü aşmaz; en az
 *   değerleri (35 / 50 / 42rem) her zaman kazanır → 375×812: 560, 768×1024: 800, 1024×768: 800, 1440×900: 672,
 *   2000×1100: 803, 2560×1417: 1034px.
 * - `image` verilirse kapak görseli (BaseImage `eager` + `fetchpriority="high"` → sayfanın LCP öğesi, `object-fit: cover`),
 *   verilmezse varsayılan slottaki dekoratif çizim (aria-hidden). Sahne bir boyut kapsayıcısıdır (`container-type: size`):
 *   çizim `cqw` / `cqh` birimleriyle sahneye göre ölçeklenebilir.
 * - `mobileImage` (isteğe bağlı, kendi `mobileImageWidth` / `mobileImageHeight` / `mobileImagePosition` değerleriyle):
 *   <720'de tarayıcı bu dosyayı indirir (`<picture>` + `<source media="(max-width: 719.98px)">`), ≥720'de `image`.
 *   Görsel yüklenemezse masaüstü görseli BaseImage ile (o da yoksa BaseImage yer tutucusu) gösterilir.
 * - Sol altta, sayfa içerik kenarına hizalı beyaz kutuda sayfa başlığı (h1): sahnenin dikey iç boşluğu 48+16 / 32 / 48px,
 *   kutu 20 / 22-20-24 / 28-24-32px (≥1200 en çok 50rem), başlık 32/40 → 36/44 → 42/56 (≥1200 en çok 42rem, satırları
 *   dengeli bölünür). Kutu akıştadır; yalnız sahne
 *   `left: calc(50% - 50vw)` ile kapsayıcıdan taşar (kaydırma çubuğu genişliği başlık hizasını bozmaz).
 * - info layout'unda kullanılır: sayfa `definePageMeta({ layout: 'info', infoHero: true })` ile layout'un üst boşluğunu
 *   kapatır (rehber detayında şablon veriden geldiği için sayfa bu boşluğu kendi negatif kenarıyla geri alır);
 *   layout `<main>`'i `overflow-x: clip` olduğundan 100vw sahne yatay taşma üretmez.
 * - Seçenekler: `boxPosition="end"` (kutu sağda; mobilde tam genişlik kutuda başlık sağa yaslı), `boxAlign="center"`
 *   (kutu dikeyde ortada), `titleTag="h2"` (sayfadaki ikinci kahraman alanı), `#content` slotu (başlığın altında metin +
 *   düğme; kutu içeriğe göre genişler, en çok 45rem; başlık → içerik 13 / 15 / 19px, içerik öğeleri arası 24 / 32 / 48px
 *   — Profilo "Üye ol" kutusu).
 * Statik görünüm bileşenidir; store/API kullanmaz.
 */
import { computed, onMounted, ref, useSlots, useTemplateRef, watch } from 'vue'

const props = withDefaults(
  defineProps<{
    title: string
    image?: string
    imageAlt?: string
    /** CSS object-position (ör. '58% 50%'): dar ekranlarda görselin hangi bölümünün görüneceği */
    imagePosition?: string
    imageWidth?: number
    imageHeight?: number
    /** <720 için ayrı görsel (yalnız `image` ile birlikte kullanılır) */
    mobileImage?: string
    mobileImageWidth?: number
    mobileImageHeight?: number
    /** Mobil görselin CSS object-position değeri */
    mobileImagePosition?: string
    /** Oranlı yükseklik görünür yüksekliğin %73'ü ile sınırlanır (en az 35 / 50 / 42rem) */
    capped?: boolean
    /** Başlık kutusunun yatay konumu */
    boxPosition?: 'start' | 'end'
    /** Başlık kutusunun dikey hizası */
    boxAlign?: 'end' | 'center'
    titleTag?: 'h1' | 'h2'
  }>(),
  {
    image: undefined,
    imageAlt: '',
    imagePosition: 'center',
    imageWidth: 1600,
    imageHeight: 686,
    mobileImage: undefined,
    mobileImageWidth: undefined,
    mobileImageHeight: undefined,
    mobileImagePosition: 'center',
    capped: false,
    boxPosition: 'start',
    boxAlign: 'end',
    titleTag: 'h1',
  },
)

const slots = useSlots()

defineSlots<{
  /** Görsel yoksa çizilen dekoratif sahne (ekran okuyuculardan gizlenir) */
  default?: () => unknown
  /** Başlığın altında, kutunun içindeki ek içerik (metin, düğme) */
  content?: () => unknown
}>()

/** `<picture>` görseli yüklenemedi → masaüstü görseli BaseImage ile çizilir */
const pictureFailed = ref(false)
const pictureImg = useTemplateRef<HTMLImageElement>('pictureImg')

const usePicture = computed(() => Boolean(props.image && props.mobileImage) && !pictureFailed.value)

watch(
  () => [props.image, props.mobileImage],
  () => {
    pictureFailed.value = false
  },
)

function onPictureError(): void {
  pictureFailed.value = true
}

onMounted(() => {
  const element = pictureImg.value
  if (!element || !element.complete || element.naturalWidth > 0) return
  // Sunucuda çizilen görsel hidrasyondan önce hata vermiş olabilir: decode() ile doğrula (BaseImage ile aynı yöntem)
  element.decode().catch(() => {
    if (pictureImg.value === element && element.naturalWidth === 0) pictureFailed.value = true
  })
})

const heroClasses = computed(() => ({
  'info-hero--capped': props.capped,
  'info-hero--box-end': props.boxPosition === 'end',
  'info-hero--align-center': props.boxAlign === 'center',
  'info-hero--rich': Boolean(slots.content),
}))

const heroStyle = computed(() => ({
  '--info-hero-position': props.imagePosition,
  '--info-hero-mobile-position': props.mobileImagePosition,
}))
</script>

<template>
  <header class="info-hero" :class="heroClasses" :style="heroStyle">
    <div class="info-hero__stage">
      <picture v-if="usePicture" class="info-hero__image info-hero__picture">
        <source
          media="(max-width: 719.98px)"
          :srcset="mobileImage"
          :width="mobileImageWidth"
          :height="mobileImageHeight"
        >
        <img
          ref="pictureImg"
          class="info-hero__picture-img"
          :src="image"
          :alt="imageAlt"
          :width="imageWidth"
          :height="imageHeight"
          loading="eager"
          fetchpriority="high"
          @error="onPictureError"
        >
      </picture>
      <BaseImage
        v-else-if="image"
        :src="image"
        :alt="imageAlt"
        :width="imageWidth"
        :height="imageHeight"
        loading="eager"
        fetchpriority="high"
        class="info-hero__image"
      />
      <div v-else class="info-hero__art" aria-hidden="true">
        <slot />
      </div>
    </div>

    <div class="info-hero__box">
      <component :is="titleTag" class="info-hero__title">{{ title }}</component>
      <div v-if="$slots.content" class="info-hero__content">
        <slot name="content" />
      </div>
    </div>
  </header>
</template>

<style scoped>
/* Profilo spotlight sahnesi: yükseklik = genişlik / 0.8, en az 35rem */
.info-hero {
  position: relative;
  display: flex;
  align-items: flex-end;
  min-height: max(35rem, calc(100vw / 0.8));
  padding-block: var(--space-12) var(--space-4);
}

/* Profilo mybenefits: aspect-ratio + max-height: 73vh + min-height (en az değeri en çok değerine üstün gelir) */
.info-hero.info-hero--capped {
  min-height: max(35rem, min(calc(100vw / 0.8), 73vh));
}

/* Tam genişlik sahne (içerik kapsayıcısının dışına taşar); çizim slotu için boyut kapsayıcısı */
.info-hero__stage {
  position: absolute;
  top: 0;
  bottom: 0;
  left: calc(50% - 50vw);
  width: 100vw;
  overflow: hidden;
  background: color-mix(in srgb, var(--color-text) 9%, var(--color-surface));
  container-type: size;
}

.info-hero .info-hero__image {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
}

.info-hero .info-hero__image :deep(.base-image__img) {
  width: 100%;
  max-width: none;
  height: 100%;
  object-fit: cover;
  object-position: var(--info-hero-position, center);
}

/* Mobil görselli sahne: <720 mobil dosya (kendi konumuyla), ≥720 masaüstü dosyası */
.info-hero__picture {
  display: block;
}

.info-hero__picture-img {
  display: block;
  width: 100%;
  max-width: none;
  height: 100%;
  object-fit: cover;
  object-position: var(--info-hero-mobile-position, center);
}

/* Dekoratif çizim: içerik kapsayıcısıyla aynı genişlikte, ortalı kutu (parçalar kenarlardan taşabilir) */
.info-hero__art {
  position: absolute;
  inset: 0;
  width: 100%;
  max-width: calc(var(--container-wide) + 2 * var(--container-wide-pad));
  margin-inline: auto;
}

.info-hero__box {
  position: relative;
  width: 100%;
  padding: 1.25rem;
  background: var(--color-surface);
}

.info-hero .info-hero__title {
  margin: 0;
  color: var(--color-text);
  font-size: var(--fs-3xl);
  font-weight: var(--fw-semibold);
  line-height: 2.5rem;
  overflow-wrap: anywhere;
}

/* Kutu sağda: mobilde tam genişlik kutuda başlık sağa yaslanır, ≥720 kutu sağ kenara oturur */
.info-hero--box-end .info-hero__box {
  margin-left: auto;
  text-align: end;
}

.info-hero--align-center {
  align-items: center;
}

/* Ek içerikli kutu (Profilo "Üye ol"): başlık → içerik ve içerik öğeleri arası boşluklar */
.info-hero--rich .info-hero__box {
  display: flex;
  flex-direction: column;
  gap: 0.8125rem;
}

.info-hero__content {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: var(--space-6);
}

@media (min-width: 720px) {
  .info-hero {
    min-height: max(50rem, calc(100vw / 0.8));
    padding-block: var(--space-8);
  }

  .info-hero.info-hero--capped {
    min-height: max(50rem, min(calc(100vw / 0.8), 73vh));
  }

  .info-hero__picture-img {
    object-position: var(--info-hero-position, center);
  }

  .info-hero__box {
    width: auto;
    max-width: 100%;
    padding: 1.375rem 1.25rem 1.5rem;
  }

  .info-hero .info-hero__title {
    font-size: var(--fs-4xl);
    line-height: 2.75rem;
  }

  /* İçeriğe göre genişler (≥1200 kutu genişliği kuralından daha belirgin seçici) */
  .info-hero.info-hero--rich .info-hero__box {
    width: fit-content;
    max-width: min(100%, 45rem);
    gap: 0.9375rem;
  }

  .info-hero__content {
    gap: var(--space-8);
  }
}

/* ≥1200: yükseklik = genişlik / 2.333, en az 42rem (1440'ta 672, 2560'ta 1097px) */
@media (min-width: 1200px) {
  .info-hero {
    min-height: max(42rem, calc(100vw / 2.333));
    padding-block: var(--space-12);
  }

  .info-hero.info-hero--capped {
    min-height: max(42rem, min(calc(100vw / 2.333), 73vh));
  }

  .info-hero__box {
    max-width: 50rem;
    padding: 1.75rem var(--space-6) var(--space-8);
  }

  .info-hero .info-hero__title {
    max-width: 42rem;
    font-size: var(--fs-5xl);
    line-height: 3.5rem;
    text-wrap: balance;
  }

  .info-hero.info-hero--rich .info-hero__box {
    gap: 1.1875rem;
  }

  .info-hero__content {
    gap: var(--space-12);
  }
}
</style>
