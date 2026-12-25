<script setup lang="ts">
/**
 * MediaTextRow — yatay görsel + metin satırı: Profilo'nun tanıtım bölümleri.
 *
 * - <720px: tek sütun — görsel üstte, altında başlık, metin ve bağlantı. ≥720px: iki eşit sütun. `mediaPosition`: 'end'
 *   görseli sağa, 'start' sola koyar (liste içinde sırayla değiştirilerek dönüşümlü düzen elde edilir). DOM sırası her
 *   zaman görsel → metindir; masaüstündeki yer değişimi yalnız CSS `order` iledir (görsel etkileşimsiz, okuma sırası
 *   bozulmaz).
 * - `variant`: 'plain' seri sayfası (/brand/home-connect) — çerçevesiz, 16:9 görsel, sütun arası 24px, metin görselin üst
 *   kenarına hizalı. 'card' kategori sayfası — çerçeveli beyaz kart: görsel kartın kenarına dayanır (4:3; metin uzunsa
 *   kart boyunca uzar), metin dikeyde ortalı, başlık 24/32 → ≥720 32/40 → ≥1200 36/44.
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
    /** 'plain' çerçevesiz satır (vars.), 'card' çerçeveli kart */
    variant?: 'plain' | 'card'
    headingLevel?: 2 | 3
  }>(),
  { imageAlt: '', linkLabel: undefined, link: undefined, mediaPosition: 'end', variant: 'plain', headingLevel: 2 },
)
</script>

<template>
  <div class="media-text-row" :class="[`media-text-row--${variant}`, `media-text-row--media-${mediaPosition}`]">
    <div class="media-text-row__media">
      <BaseImage
        class="media-text-row__image"
        :src="image"
        :alt="imageAlt"
        :ratio="variant === 'card' ? '4/3' : '16/9'"
        sizes="(min-width: 720px) 50vw, 100vw"
      />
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
  overflow-wrap: anywhere;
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

/* ---- card (Profilo kategori sayfası): kurallar yukarıdakilerden sonra gelir ve onları geçersiz kılar ---- */
.media-text-row--card {
  gap: 0;
  overflow: hidden;
  border: 1px solid var(--color-border-soft);
  border-radius: var(--radius-sm);
  background: var(--color-surface);
}

.media-text-row--card .media-text-row__body {
  gap: var(--space-2);
  padding: var(--space-6) var(--space-4);
}

.media-text-row--card .media-text-row__title {
  font-size: var(--fs-xl);
  line-height: 2rem;
}

.media-text-row--card .media-text-row__text {
  color: color-mix(in srgb, var(--color-text) 80%, transparent);
  font-size: var(--fs-md);
  line-height: 1.5rem;
}

@media (min-width: 720px) {
  .media-text-row--card {
    align-items: stretch;
  }

  .media-text-row--card .media-text-row__image {
    height: 100%;
  }

  .media-text-row--card .media-text-row__body {
    justify-content: center;
    gap: var(--space-3);
    padding: var(--space-12);
  }

  .media-text-row--card .media-text-row__title {
    font-size: var(--fs-3xl);
    line-height: 2.5rem;
  }
}

@media (min-width: 1200px) {
  .media-text-row--card .media-text-row__body {
    gap: var(--space-4);
    padding-inline: var(--space-16);
  }

  .media-text-row--card .media-text-row__title {
    font-size: var(--fs-4xl);
    line-height: 2.75rem;
  }
}
</style>
