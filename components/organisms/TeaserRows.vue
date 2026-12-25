<script setup lang="ts">
/**
 * TeaserRows — alt alta tanıtım satırları (görsel yarısı + metin yarısı, "Ayrıntılı Bilgi" düğmesi); Profilo müşteri
 * hizmetleri sayfasının ikinci bölümü.
 *
 * - Mobilde görsel hep üstte (4:3); ≥720 yan yana, 1. ve 3. satırda görsel sağda. Görsel satır yüksekliğine uzar (metin
 *   yarısı en az 26rem / ≥1200 28rem; ≥1200'de 4:3 görsel daha yüksekse satırı o belirler).
 * - Görsel: Profilo daire çizimi (saydam zemin, ortalı `cover`), dekoratif (alt="").
 * - Satırın tamamı bağlantıdır: düğmenin görünmez katmanı (`::after`) satırı kaplar, üzerine gelince düğme vurgulanır.
 * - MediaTextRow kullanılmaz: onun bağlantısı düğme değil metindir, satırın tamamı tıklanmaz ve en az yüksekliği yoktur.
 */
interface TeaserRow {
  title: string
  text: string
  to: string
  /** Dosya + gerçek boyutu (width/height öznitelikleri) */
  image: { src: string; width: number; height: number }
}

defineProps<{
  rows: readonly TeaserRow[]
  /** Bölümün erişilebilir adı (görünür başlığı yoktur) */
  label: string
}>()
</script>

<template>
  <section class="teaser-rows" :aria-label="label">
    <article
      v-for="(row, index) in rows"
      :key="row.title"
      class="teaser-row"
      :class="{ 'teaser-row--reverse': index % 2 === 0 }"
    >
      <div class="teaser-row__media">
        <BaseImage
          :src="row.image.src"
          alt=""
          :width="row.image.width"
          :height="row.image.height"
          fit="cover"
          class="teaser-row__image"
        />
      </div>
      <div class="teaser-row__content">
        <div class="teaser-row__text">
          <h2 class="teaser-row__title">{{ row.title }}</h2>
          <p class="teaser-row__desc">{{ row.text }}</p>
        </div>
        <BaseButton
          :to="row.to"
          variant="outline"
          size="sm-md"
          class="teaser-row__cta"
          :aria-label="`Ayrıntılı Bilgi: ${row.title}`"
        >
          Ayrıntılı Bilgi
        </BaseButton>
      </div>
    </article>
  </section>
</template>

<style scoped>
.teaser-rows {
  display: flex;
  flex-direction: column;
  gap: var(--space-12);
}

.teaser-row {
  position: relative;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  border: 1px solid var(--color-border-soft);
  border-radius: var(--radius-sm);
  background: var(--color-surface);
}

/* Görsel yarısı (Profilo): mobilde 4:3; ≥720 satır yüksekliğine uzar. Çizim kutuyu ortalı `cover` ile doldurur
   (Profilo arka plan görseli gibi); zemin saydam → satırın beyazı görünür */
.teaser-row__media {
  position: relative;
  aspect-ratio: 4 / 3;
}

.teaser-row .teaser-row__image {
  position: absolute;
  inset: 0;
}

.teaser-row__image :deep(.base-image__img) {
  width: 100%;
  height: 100%;
}

.teaser-row__content {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  justify-content: space-between;
  gap: var(--space-6);
  padding: var(--space-6) var(--space-4);
  background: var(--color-surface);
}

.teaser-row__text {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
  min-width: 0;
}

.teaser-row__title {
  margin: 0;
  color: var(--color-text);
  font-size: var(--fs-xl);
  font-weight: var(--fw-semibold);
  line-height: 2rem;
}

.teaser-row__desc {
  display: -webkit-box;
  overflow: hidden;
  margin: 0;
  color: color-mix(in srgb, var(--color-text) 80%, transparent);
  font-size: var(--fs-md);
  line-height: 1.5rem;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 5;
  line-clamp: 5;
}

/* Profilo CTA: çerçeveli düğme (size="sm-md": S, ≥1200 M); satırın tamamı bağlantı (::after örtüsü) */
.teaser-rows .teaser-row__cta {
  --btn-press: none;

  position: static;
}

.teaser-rows .teaser-row__cta::after {
  content: '';
  position: absolute;
  inset: 0;
}

@media (hover: hover) {
  .teaser-rows .teaser-row:hover .teaser-row__cta {
    border-color: var(--btn-border-hover);
    background: var(--btn-bg-hover);
    color: var(--btn-fg-hover);
  }
}

.teaser-rows .teaser-row:active .teaser-row__cta {
  border-color: var(--btn-border-active);
  background: var(--btn-bg-active);
  color: var(--btn-fg-active);
}

@media (min-width: 720px) {
  .teaser-rows {
    gap: var(--space-16);
  }

  .teaser-row {
    flex-direction: row;
  }

  .teaser-row--reverse {
    flex-direction: row-reverse;
  }

  .teaser-row__media,
  .teaser-row__content {
    flex: 1 1 50%;
    min-width: 0;
  }

  .teaser-row__content {
    justify-content: center;
    min-height: 26rem;
    padding: var(--space-12);
  }

  .teaser-row__text {
    gap: var(--space-3);
  }

  .teaser-row__title {
    font-size: var(--fs-3xl);
    line-height: 2.5rem;
  }
}

@media (min-width: 1200px) {
  .teaser-rows {
    gap: var(--space-20);
  }

  .teaser-row__content {
    min-height: 28rem;
    padding: var(--space-12) var(--space-16);
  }

  .teaser-row__text {
    gap: var(--space-4);
  }

  .teaser-row__title {
    font-size: var(--fs-4xl);
    line-height: 2.75rem;
  }
}
</style>
