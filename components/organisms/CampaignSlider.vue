<script setup lang="ts">
/**
 * CampaignSlider — ana sayfa "Öne Çıkan Yenilikler" kampanya kartı slider'ı.
 *
 * - Bölüm tam genişliktedir (sayfa onu içerik kabına koymaz): başlık satırı (`SectionHeader` + sağda `CarouselControls`
 *   okları, SliderTrack'in dışa açtığı durumla) Profilo içerik kabı hizasındadır (en fazla 87.5rem, yan boşluk
 *   1 / 2 / 3rem); `SliderTrack` `bleed` ile sayfa kenarına uzanır — kartlar içerik hizasından başlar, 1200–1599px'te
 *   bir sonraki kart sağ kenar boşluğunda görünür, ≥1600'de alan içerik genişliğine kırpılır.
 * - `SliderTrack` (oklar başlıkta olduğu için `:show-controls="false"`, altta Profilo kaydırma çubuğu `progress-variant="thumb"`):
 *   Profilo'daki gibi mobil 1, tablet 2, masaüstü 3 kart görünür; kart aralığı 16px, ≥1200 24px; kartlarla kaydırma
 *   çubuğu arası 16 / 20 / 24 / 32px (mobil / ≥720 / ≥1200 / ≥1600). Kartlar `CampaignCard` (layout card).
 * - Profilo "editorial teaser" kartı: ince mavi-gri çerçeve, 4:3 görsel, altında beyaz metin alanı (başlık, açıklama,
 *   dipte turuncu çerçeveli CTA; `ctaLabel: null` kampanyalarda Profilo'daki gibi düğme yok, bağlantı başlıkta).
 *   Metin alanının tamamı tıklanır (CTA ya da başlık bağlantısı alanı kaplar) ve üzerine gelince açık gri zemin
 *   (+ varsa CTA vurgusu) alır. Kartlar en uzun kartın yüksekliğine uzar (Profilo: 3 satır başlık + 7 / 8 satır
 *   açıklamalı düğmesiz kart). Profilo kartında etiket çipi ve "Son gün" satırı yoktur → `:show-badges="false"`
 *   `:show-date="false"` ile çizilmez (veri ve kampanya detay sayfası korunur). Başlık en çok 3, açıklama en çok 8 satır
 *   (≥720px 7; Profilo satır sınırları; ikisi de satırlara dengeli bölünür). Ölçüler 1200 / 1600 kırılımlarında Profilo'daki gibi büyür.
 * - Kaydırılacak içerik yoksa (kartlar sığıyorsa) başlıktaki oklar gizlenir (yer tutmaya devam eder).
 * - Yer işaretleri (ProductCarousel gibi): dış `<section>` adı `title`, içteki SliderTrack kaydırıcı bölgesinin adı
 *   "`title` kaydırıcısı" (iç içe aynı adlı iki bölge oluşmaz).
 * - `campaigns` boşsa hiçbir şey çizilmez (bölümü sayfa yönetir).
 */
import { computed, useTemplateRef } from 'vue'
import type { Campaign } from '~/types'
import type SliderTrack from '~/components/molecules/SliderTrack.vue'

const props = withDefaults(
  defineProps<{
    campaigns: Campaign[]
    title?: string
  }>(),
  { title: 'Öne Çıkan Yenilikler' },
)

const slider = useTemplateRef<InstanceType<typeof SliderTrack>>('slider')

const canPrev = computed(() => slider.value?.canPrev ?? false)
const canNext = computed(() => slider.value?.canNext ?? true)
const controlsIdle = computed(() => slider.value ? !slider.value.scrollable : false)
const hasCampaigns = computed(() => props.campaigns.length > 0)
</script>

<template>
  <section v-if="hasCampaigns" class="campaign-slider" :aria-label="title">
    <SectionHeader :title="title" class="campaign-slider__header">
      <template #actions>
        <CarouselControls
          class="campaign-slider__controls"
          :class="{ 'campaign-slider__controls--idle': controlsIdle }"
          :can-prev="canPrev"
          :can-next="canNext"
          :label="`${title} kaydırma kontrolleri`"
          @prev="slider?.prev()"
          @next="slider?.next()"
        />
      </template>
    </SectionHeader>

    <SliderTrack
      ref="slider"
      class="campaign-slider__track"
      :ariaLabel="`${title} kaydırıcısı`"
      :per-view="{ mobile: 1, tablet: 2, desktop: 3 }"
      gap="var(--campaign-slider-gap)"
      :show-controls="false"
      progress-variant="thumb"
      bleed
    >
      <CampaignCard
        v-for="campaign in campaigns"
        :key="campaign.slug"
        class="campaign-slider__card"
        :campaign="campaign"
        layout="card"
        :show-badges="false"
        :show-date="false"
      />
    </SliderTrack>
  </section>
</template>

<style scoped>
.campaign-slider {
  --campaign-slider-gap: var(--space-4);
  --campaign-slider-pad: var(--space-4);

  min-width: 0;
}

/* Başlık satırı Profilo içerik kabı hizasında (sayfa bölümü tam genişliktedir) */
.campaign-slider .campaign-slider__header {
  width: 100%;
  max-width: var(--container-max);
  margin-inline: auto;
  padding-inline: var(--campaign-slider-pad);
}

/* Kartlarla kaydırma çubuğu arası (Profilo): 16px, ≥720 20px, ≥1200 24px, ≥1600 32px */
.campaign-slider :deep(.slider-track__footer) {
  margin-top: var(--space-4);
}

.campaign-slider__controls--idle {
  visibility: hidden;
}

/* Oklar dar ekranda da başlıkla aynı satırda kalsın (başlık gerekirse kendi içinde satır kırar) */
.campaign-slider .campaign-slider__header {
  flex-wrap: nowrap;
  align-items: center;
}

/* Profilo kartı: %70 opak mavi-gri ince çerçeve (#cddaeb), 4px köşe, görsel kenardan kenara, metin iç boşluklu */
.campaign-slider .campaign-slider__card {
  overflow: hidden;
  border: 1px solid color-mix(in srgb, var(--color-border-blue) 70%, transparent);
  border-radius: var(--radius-sm);
  background: var(--color-surface);
}

.campaign-slider .campaign-slider__card :deep(.campaign-card__media) {
  border-radius: 0;
}

/* Profilo görseli üzerine gelince yakınlaşmaz */
.campaign-slider .campaign-slider__card :deep(.campaign-card__image-link:hover .campaign-card__image) {
  transform: none;
}

/* Metin alanı (Profilo: her genişlikte 24 / 16px iç boşluk): CTA bağlantısının ::after'ı alanın tamamını kaplar
   (Profilo'da metin alanı tek bağlantıdır) */
.campaign-slider .campaign-slider__card :deep(.campaign-card__body) {
  --campaign-text-gap: var(--space-2);

  position: relative;
  gap: var(--campaign-text-gap);
  padding: var(--space-6) var(--space-4);
  transition: background-color var(--transition);
}

/* Profilo başlığı: 24 / 32px, en çok 3 satır, satırlara dengeli bölünür */
.campaign-slider .campaign-slider__card :deep(.campaign-card__title) {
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
.campaign-slider .campaign-slider__card :deep(.campaign-card__body .campaign-card__summary) {
  margin-bottom: 0;
  color: color-mix(in srgb, var(--color-text) 80%, transparent);
  font-size: var(--fs-md);
  line-height: 1.5rem;
  text-wrap: balance;
  -webkit-line-clamp: 8;
  line-clamp: 8;
}

/* Düğmeli kartta metin grubu ile dipteki CTA arası en az 24px; düğmesiz kartta (Profilo) açıklamanın altında yalnız
   metin alanının iç boşluğu kalır */
.campaign-slider .campaign-slider__card :deep(.campaign-card__body .campaign-card__summary:has(+ .campaign-card__cta)) {
  margin-bottom: calc(var(--space-6) - var(--campaign-text-gap));
}

/* Profilo CTA: BaseButton `sm-md-wide` (CampaignCard; S 32px, ≥1600 M 48px); ::after'ı metin alanının tamamını kaplar */
.campaign-slider .campaign-slider__card :deep(.campaign-card__body .campaign-card__cta) {
  position: static;
}

.campaign-slider .campaign-slider__card :deep(.campaign-card__body .campaign-card__cta::after) {
  inset: 0;
}

/* Profilo: metin alanının üzerine gelince açık gri zemin ve CTA'nın vurgulu hâli */
@media (hover: hover) {
  .campaign-slider .campaign-slider__card :deep(.campaign-card__body:hover) {
    background: var(--color-surface-muted);
  }

  .campaign-slider .campaign-slider__card :deep(.campaign-card__body:hover .campaign-card__cta) {
    border-color: var(--btn-border-hover);
    background: var(--btn-bg-hover);
    color: var(--btn-fg-hover);
  }
}

@media (min-width: 720px) {
  .campaign-slider {
    --campaign-slider-pad: var(--space-8);
  }

  .campaign-slider .campaign-slider__card :deep(.campaign-card__body .campaign-card__summary) {
    -webkit-line-clamp: 7;
    line-clamp: 7;
  }

  .campaign-slider :deep(.slider-track__footer) {
    margin-top: var(--space-5);
  }
}

/* Profilo ≥1200: kart aralığı 24px, başlık 28 / 36px */
@media (min-width: 1200px) {
  .campaign-slider {
    --campaign-slider-gap: var(--space-6);
    --campaign-slider-pad: var(--space-12);
  }

  .campaign-slider :deep(.slider-track__footer) {
    margin-top: var(--space-6);
  }

  .campaign-slider .campaign-slider__card :deep(.campaign-card__title) {
    font-size: var(--fs-2xl);
    line-height: 2.25rem;
  }
}

/* Profilo ≥1600: metin alanı 32 / 24px, metin grubu aralığı 12px, başlık 32 / 40px; kartlarla kaydırma çubuğu arası 32px.
   CTA bu kırılımda M boyutuna büyür (CampaignCard'daki BaseButton `sm-md-wide`: 48px, 14 / 20px) */
@media (min-width: 1600px) {
  .campaign-slider .campaign-slider__card :deep(.campaign-card__body) {
    --campaign-text-gap: var(--space-3);

    padding: var(--space-8) var(--space-6);
  }

  .campaign-slider .campaign-slider__card :deep(.campaign-card__title) {
    font-size: var(--fs-3xl);
    line-height: 2.5rem;
  }

  .campaign-slider :deep(.slider-track__footer) {
    margin-top: var(--space-8);
  }
}
</style>
