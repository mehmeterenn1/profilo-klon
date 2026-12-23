<script setup lang="ts">
/**
 * MediaTextRow — yatay görsel + metin satırı (Profilo seri sayfası "spotlight" bölümleri; ör. /brand/home-connect).
 *
 * - <720px: tek sütun — görsel üstte (16:9), altında başlık, metin ve bağlantı.
 * - ≥720px: iki eşit sütun (24px aralık), metin görselin üst kenarına hizalı. `mediaPosition`: 'end' görseli sağa,
 *   'start' sola koyar (liste içinde sırayla değiştirilerek dönüşümlü düzen elde edilir). DOM sırası her zaman
 *   görsel → metindir; masaüstündeki yer değişimi yalnız CSS `order` iledir (görsel etkileşimsiz, okuma sırası bozulmaz).
 * - Bağlantı (`link` + `linkLabel` birlikte verilirse): turuncu metin + açık turuncu alt çizgi (BaseEnergyLabel
 *   "AB Ürün Bilgi Formu" ile aynı dil).
 * - Görsel `lazy` yüklenir (ilk ekranda değildir); `imageAlt` verilmezse dekoratif sayılır.
 */
withDefaults(
  defineProps<{
    title: string
    text: string
    image: string
    imageAlt?: string
    linkLabel?: string
    link?: string
    /** Masaüstünde görselin konumu: 'end' sağda (vars.), 'start' solda */
    mediaPosition?: 'start' | 'end'
    headingLevel?: 2 | 3
  }>(),
  { imageAlt: '', linkLabel: undefined, link: undefined, mediaPosition: 'end', headingLevel: 2 },
)
</script>

<template>
  <div class="media-text-row" :class="`media-text-row--media-${mediaPosition}`">
    <div class="media-text-row__media">
      <BaseImage :src="image" :alt="imageAlt" ratio="16/9" sizes="(min-width: 720px) 50vw, 100vw" />
    </div>

    <div class="media-text-row__body">
      <BaseHeading :level="headingLevel" size="2xl" class="media-text-row__title">{{ title }}</BaseHeading>
      <p class="media-text-row__text">{{ text }}</p>
      <NuxtLink v-if="link && linkLabel" :to="link" class="media-text-row__link">{{ linkLabel }}</NuxtLink>
    </div>
  </div>
</template>

<style scoped>
.media-text-row {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: var(--space-4);
}

.media-text-row__media {
  min-width: 0;
}

.media-text-row__body {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: var(--space-4);
  min-width: 0;
}

/* Kök sınıf öneki: BaseHeading kurallarıyla eşit özgüllükte kalıp stil sırasına bağlı olmasın */
.media-text-row .media-text-row__title {
  line-height: 1.25;
}

.media-text-row__text {
  color: var(--color-text);
  font-size: var(--fs-sm);
  line-height: 1.45;
}

.media-text-row__link {
  position: relative;
  margin-top: var(--space-4);
  color: var(--color-primary-strong);
  font-size: var(--fs-md);
  line-height: 1.5;
  text-decoration: underline;
  text-decoration-color: var(--color-primary-underline);
  text-decoration-thickness: 1px;
  text-underline-offset: 0.35em;
  transition:
    color var(--transition-fast),
    text-decoration-color var(--transition-fast);
}

@media (hover: hover) {
  .media-text-row__link:hover {
    color: var(--color-primary-dark);
    text-decoration-color: currentColor;
  }
}

@media (min-width: 720px) {
  .media-text-row {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    align-items: start;
    gap: var(--space-6);
  }

  /* Görsel sağda: metin sütunu önce gelir */
  .media-text-row--media-end .media-text-row__media {
    order: 2;
  }

  /* Metin, görselden sütun aralığına ek 24px uzak durur (Profilo: 48px) */
  .media-text-row--media-end .media-text-row__body {
    padding-right: var(--space-6);
  }

  .media-text-row--media-start .media-text-row__body {
    padding-left: var(--space-6);
  }

  .media-text-row__body {
    gap: var(--space-5);
  }
}

@media (min-width: 1200px) {
  .media-text-row .media-text-row__title {
    font-size: var(--fs-3xl);
  }

  .media-text-row__link {
    margin-top: var(--space-6);
  }
}
</style>
