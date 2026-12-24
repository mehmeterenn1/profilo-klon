<script setup lang="ts">
/**
 * FeatureSlider — ana sayfa özellik kartları slider'ı (XXL buzdolabı, kendini temizleyen filtre, 11 kg kapasite ...).
 *
 * - Kartlar `FeatureCard` (4:3 görsel + başlık + metin + banner bağlantısı); `SliderTrack` ile Profilo'daki gibi mobil 1,
 *   tablet 2, masaüstü 3 kart görünür, altta Profilo kaydırma çubuğu (`progress-variant="thumb"`). Oklar başlık satırının
 *   sağında (`CarouselControls`).
 * - Bölüm tam genişliktedir: başlık / ok satırı Profilo içerik kabı hizasındadır (en fazla 87.5rem, yan boşluk
 *   1 / 2 / 3rem), kaydırma alanı `bleed` ile sayfa kenarına uzanır (CampaignSlider ile aynı yerleşim).
 * - Profilo'da bu kartların çoğu düğmesiz bilgi kartıdır; düğme yalnız özel bir eyleme götüren kartta görünür.
 *   Veri dosyasındaki genel "Keşfet" etiketi bu yüzden düğme olarak çizilmez: kartın bağlantısı başlıkta korunur
 *   (görünmez katmanı metin alanını kaplar; klavye ve ekran okuyucu için kart başına tek bağlantı).
 * - Kart ölçüleri CampaignSlider'daki Profilo kartıyla aynıdır (ince mavi-gri çerçeve, başlık en çok 3 / metin en çok
 *   8 satır — ≥720px 7 —, 1200 / 1600 kırılımlarında büyüyen başlık ve iç boşluk).
 * - `title` verilmezse Profilo'daki gibi görünür başlık çizilmez; bölüm yine de görünmez bir h2 ile adlandırılır
 *   (başlık hiyerarşisi ve ekran okuyucu gezinmesi için).
 * - Yer işaretleri (ProductCarousel gibi): dış `<section>` adı `title` (yoksa "Öne çıkan özellikler"), içteki
 *   SliderTrack kaydırıcı bölgesinin adı "<ad> kaydırıcısı" (iç içe aynı adlı iki bölge oluşmaz).
 * - `banners` boşsa hiçbir şey çizilmez.
 */
import { computed, useTemplateRef } from 'vue'
import type { Banner } from '~/types'
import type SliderTrack from '~/components/molecules/SliderTrack.vue'

const props = withDefaults(
  defineProps<{
    banners: Banner[]
    title?: string
  }>(),
  { title: undefined },
)

const FALLBACK_LABEL = 'Öne çıkan özellikler'
/** Düğme olarak gösterilmeyen genel eylem etiketi (küçük harfle karşılaştırılır) */
const GENERIC_CTA_LABEL = 'keşfet'

const slider = useTemplateRef<InstanceType<typeof SliderTrack>>('slider')

const label = computed(() => props.title?.trim() || FALLBACK_LABEL)
const canPrev = computed(() => slider.value?.canPrev ?? false)
const canNext = computed(() => slider.value?.canNext ?? true)
const controlsIdle = computed(() => (slider.value ? !slider.value.scrollable : false))

/** Kartta görünür düğme etiketi: yalnız özel eylem etiketleri (boş ya da genel "Keşfet" → düğmesiz kart) */
function ctaLabelFor(banner: Banner): string | undefined {
  const ctaLabel = banner.ctaLabel?.trim()
  if (!ctaLabel || ctaLabel.toLocaleLowerCase('tr-TR') === GENERIC_CTA_LABEL) return undefined
  return ctaLabel
}
</script>

<template>
  <section v-if="banners.length > 0" class="feature-slider" :aria-label="label">
    <div class="feature-slider__header" :class="{ 'feature-slider__header--plain': !title }">
      <SectionHeader v-if="title" :title="title">
        <template #actions>
          <CarouselControls
            :class="{ 'feature-slider__controls--idle': controlsIdle }"
            :can-prev="canPrev"
            :can-next="canNext"
            :label="`${label} kaydırma kontrolleri`"
            @prev="slider?.prev()"
            @next="slider?.next()"
          />
        </template>
      </SectionHeader>
      <template v-else>
        <h2 class="visually-hidden">{{ label }}</h2>
        <CarouselControls
          :class="{ 'feature-slider__controls--idle': controlsIdle }"
          :can-prev="canPrev"
          :can-next="canNext"
          :label="`${label} kaydırma kontrolleri`"
          @prev="slider?.prev()"
          @next="slider?.next()"
        />
      </template>
    </div>

    <SliderTrack
      ref="slider"
      :ariaLabel="`${label} kaydırıcısı`"
      :per-view="{ mobile: 1, tablet: 2, desktop: 3 }"
      gap="var(--feature-slider-gap)"
      :show-controls="false"
      progress-variant="thumb"
      bleed
    >
      <FeatureCard
        v-for="banner in banners"
        :key="banner.id"
        class="feature-slider__card"
        :title="banner.title"
        :text="banner.text"
        :image="banner.image"
        :to="banner.link || undefined"
        :cta-label="ctaLabelFor(banner)"
      />
    </SliderTrack>
  </section>
</template>

<style scoped>
.feature-slider {
  --feature-slider-gap: var(--space-4);
  --feature-slider-pad: var(--space-4);

  min-width: 0;
}

/* Başlık / ok satırı Profilo içerik kabı hizasında (sayfa bölümü tam genişliktedir) */
.feature-slider__header {
  width: 100%;
  max-width: var(--container-max);
  margin-inline: auto;
  padding-inline: var(--feature-slider-pad);
}

/* Görünür başlık yokken oklar sağa yaslı tek satır; kartlarla arası 24 / 32 / 48px */
.feature-slider__header--plain {
  display: flex;
  justify-content: flex-end;
  margin-bottom: var(--space-6);
}

/* Kartlarla kaydırma çubuğu arası (Profilo): 16px, ≥720 20px, ≥1200 24px, ≥1600 32px */
.feature-slider :deep(.slider-track__footer) {
  margin-top: var(--space-4);
}

.feature-slider__controls--idle {
  visibility: hidden;
}

/* Profilo kartı: %70 opak mavi-gri ince çerçeve (#cddaeb), 4px köşe, görsel kenardan kenara, metin alanı 24 / 16px */
.feature-slider .feature-slider__card {
  overflow: hidden;
  border: 1px solid color-mix(in srgb, var(--color-border-blue) 70%, transparent);
  border-radius: var(--radius-sm);
  background: var(--color-surface);
}

.feature-slider .feature-slider__card :deep(.feature-card__media) {
  border-radius: 0;
}

.feature-slider .feature-slider__card :deep(.feature-card__body) {
  --feature-text-gap: var(--space-2);

  gap: var(--feature-text-gap);
  padding: var(--space-6) var(--space-4);
  transition: background-color var(--transition);
}

/* Profilo başlığı: 24 / 32px, en çok 3 satır, satırlara dengeli bölünür */
.feature-slider .feature-slider__card :deep(.feature-card__title) {
  display: -webkit-box;
  overflow: hidden;
  font-size: var(--fs-xl);
  line-height: 2rem;
  text-wrap: balance;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 3;
  line-clamp: 3;
}

/* Profilo açıklaması: 16 / 24px, metin renginin %80'i, en çok 8 satır (≥720px 7; dengeli) */
.feature-slider .feature-slider__card :deep(.feature-card__text) {
  display: -webkit-box;
  overflow: hidden;
  color: color-mix(in srgb, var(--color-text) 80%, transparent);
  font-size: var(--fs-md);
  line-height: 1.5rem;
  text-wrap: balance;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 8;
  line-clamp: 8;
}

.feature-slider .feature-slider__card :deep(.feature-card__body .feature-card__text:has(+ .feature-card__cta)) {
  margin-bottom: calc(var(--space-6) - var(--feature-text-gap));
}

/* Profilo: metin alanının üzerine gelince açık gri zemin (düğmesiz kartlarda da); düğmeli kartta CTA vurgulanır */
@media (hover: hover) {
  .feature-slider .feature-slider__card :deep(.feature-card__body:hover) {
    background: var(--color-surface-muted);
  }

  .feature-slider .feature-slider__card :deep(.feature-card__body:hover .feature-card__cta) {
    border-color: var(--btn-border-hover);
    background: var(--btn-bg-hover);
    color: var(--btn-fg-hover);
  }
}

@media (min-width: 720px) {
  .feature-slider {
    --feature-slider-pad: var(--space-8);
  }

  .feature-slider .feature-slider__card :deep(.feature-card__text) {
    -webkit-line-clamp: 7;
    line-clamp: 7;
  }

  .feature-slider__header--plain {
    margin-bottom: var(--space-8);
  }

  .feature-slider :deep(.slider-track__footer) {
    margin-top: var(--space-5);
  }
}

/* Profilo ≥1200: kart aralığı 24px, başlık 28 / 36px */
@media (min-width: 1200px) {
  .feature-slider {
    --feature-slider-gap: var(--space-6);
    --feature-slider-pad: var(--space-12);
  }

  .feature-slider__header--plain {
    margin-bottom: var(--space-12);
  }

  .feature-slider :deep(.slider-track__footer) {
    margin-top: var(--space-6);
  }

  .feature-slider .feature-slider__card :deep(.feature-card__title) {
    font-size: var(--fs-2xl);
    line-height: 2.25rem;
  }
}

/* Profilo ≥1600: metin alanı 32 / 24px, metin grubu aralığı 12px, başlık 32 / 40px; kartlarla kaydırma çubuğu arası 32px.
   CTA bu kırılımda M boyutuna büyür (FeatureCard'daki BaseButton `sm-md-wide`: 48px, 14 / 20px) */
@media (min-width: 1600px) {
  .feature-slider .feature-slider__card :deep(.feature-card__body) {
    --feature-text-gap: var(--space-3);

    padding: var(--space-8) var(--space-6);
  }

  .feature-slider .feature-slider__card :deep(.feature-card__title) {
    font-size: var(--fs-3xl);
    line-height: 2.5rem;
  }

  .feature-slider :deep(.slider-track__footer) {
    margin-top: var(--space-8);
  }
}
</style>
