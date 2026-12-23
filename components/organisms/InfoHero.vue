<script setup lang="ts">
/**
 * InfoHero — bilgi sayfalarının tam genişlik kahraman alanı (Profilo "Profilo Dünyası" / "Bize Ulaşın" deseni;
 * docs/ARCHITECTURE.md §13.3).
 *
 * - Header'ın hemen altında viewport genişliğinde sahne (mobil 35rem, tablet 36rem, masaüstü 42rem yükseklik):
 *   `image` verilirse kapak görseli (BaseImage `eager` + `fetchpriority="high"` → sayfanın LCP öğesi, `object-fit: cover`),
 *   verilmezse varsayılan slottaki dekoratif çizim (aria-hidden; içerik kenarına hizalı kutuda çizilir).
 * - Sol altta, sayfa içerik kenarına hizalı beyaz kutuda sayfa başlığı (h1). Kutu akıştadır; yalnız sahne
 *   `left: calc(50% - 50vw)` ile kapsayıcıdan taşar (kaydırma çubuğu genişliği başlık hizasını bozmaz).
 * - info layout'unda kullanılır: sayfa `definePageMeta({ layout: 'info', infoHero: true })` ile layout'un üst boşluğunu
 *   ve "Bu bölümde" listesini kapatır; layout `<main>`'i `overflow-x: clip` olduğundan 100vw sahne yatay taşma üretmez.
 * Statik görünüm bileşenidir; store/API kullanmaz.
 */
const props = withDefaults(
  defineProps<{
    title: string
    image?: string
    imageAlt?: string
    /** CSS object-position (ör. '58% 50%'): dar ekranlarda görselin hangi bölümünün görüneceği */
    imagePosition?: string
    imageWidth?: number
    imageHeight?: number
  }>(),
  { image: undefined, imageAlt: '', imagePosition: 'center', imageWidth: 1600, imageHeight: 686 },
)

defineSlots<{
  /** Görsel yoksa çizilen dekoratif sahne (ekran okuyuculardan gizlenir) */
  default?: () => unknown
}>()
</script>

<template>
  <header class="info-hero" :style="{ '--info-hero-position': props.imagePosition }">
    <div class="info-hero__stage">
      <BaseImage
        v-if="image"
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
      <h1 class="info-hero__title">{{ title }}</h1>
    </div>
  </header>
</template>

<style scoped>
.info-hero {
  position: relative;
  display: flex;
  align-items: flex-end;
  height: 35rem;
  padding-bottom: var(--space-4);
}

/* Tam genişlik sahne (içerik kapsayıcısının dışına taşar) */
.info-hero__stage {
  position: absolute;
  top: 0;
  bottom: 0;
  left: calc(50% - 50vw);
  width: 100vw;
  overflow: hidden;
  background: color-mix(in srgb, var(--color-text) 9%, var(--color-surface));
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
  padding: var(--space-6);
  background: var(--color-surface);
}

.info-hero .info-hero__title {
  margin: 0;
  color: var(--color-text);
  font-size: var(--fs-2xl);
  font-weight: var(--fw-semibold);
  line-height: var(--lh-tight);
  overflow-wrap: anywhere;
}

@media (min-width: 720px) {
  .info-hero {
    height: 36rem;
    padding-bottom: var(--space-8);
  }

  .info-hero__box {
    width: auto;
    max-width: 100%;
    padding: var(--space-6) var(--space-8);
  }

  .info-hero .info-hero__title {
    font-size: var(--fs-4xl);
  }
}

@media (min-width: 1200px) {
  .info-hero {
    height: 42rem;
    padding-bottom: var(--space-12);
  }

  .info-hero__box {
    padding: var(--space-8) var(--space-6);
  }

  .info-hero .info-hero__title {
    font-size: 2.5rem;
  }
}
</style>
