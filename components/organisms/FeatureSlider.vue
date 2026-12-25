<script setup lang="ts">
/**
 * FeatureSlider — özellik kartları slider'ı: ana sayfada özellik bannerları (XXL buzdolabı, kendini temizleyen filtre ...),
 * yeni şablonlu satın alma rehberlerinin sonunda yönlendirme kartları (aksesuarlar, bakım ürünleri, SSS; "Keşfedin").
 *
 * - Kartlar `FeatureCard` (4:3 görsel + başlık + metin + banner bağlantısı); `SliderTrack` ile Profilo'daki gibi mobil 1,
 *   tablet 2, masaüstü 3 kart görünür, altta Profilo kaydırma çubuğu (`progress-variant="thumb"`). Oklar başlık satırının
 *   sağında (`CarouselControls`).
 * - Bölüm tam genişliktedir: başlık / ok satırı Profilo içerik kabı hizasındadır (en fazla 87.5rem, yan boşluk
 *   1 / 2 / 3rem), kaydırma alanı `bleed` ile sayfa kenarına uzanır (CampaignSlider ile aynı yerleşim).
 * - Profilo'da bu kartların çoğu düğmesiz bilgi kartıdır; düğme yalnız özel bir eyleme götüren kartta görünür.
 *   Veri dosyasındaki genel "Keşfet" etiketi bu yüzden düğme olarak çizilmez: kartın bağlantısı başlıkta korunur
 *   (görünmez katmanı metin alanını kaplar; klavye ve ekran okuyucu için kart başına tek bağlantı).
 * - Bütün kartların sığdığı kırılımda (mobil 1, tablet 2, masaüstü 3 kart) oklar ve kaydırma çubuğu çizilmez; başlık
 *   satırının kartlarla arası kalır (Profilo). Karar kart sayısından CSS ile verilir → SSR çıktısıyla aynı.
 * - `title` verilmezse Profilo'daki gibi görünür başlık çizilmez; bölüm yine de `label` metniyle görünmez bir h2 alır
 *   (başlık hiyerarşisi ve ekran okuyucu gezinmesi için).
 * - Yer işaretleri (ProductCarousel gibi): dış `<section>` adı `title` (yoksa `label`), içteki SliderTrack kaydırıcı
 *   bölgesinin adı "<ad> kaydırıcısı" (iç içe aynı adlı iki bölge oluşmaz).
 * - `banners` boşsa hiçbir şey çizilmez.
 */
import { computed, useTemplateRef } from 'vue'
import type { FeatureSlide } from '~/types'
import type SliderTrack from '~/components/molecules/SliderTrack.vue'

const props = withDefaults(
  defineProps<{
    banners: FeatureSlide[]
    title?: string
    /** Görünür başlık yokken bölümün adı (görünmez h2) */
    label?: string
  }>(),
  { title: undefined, label: 'Öne çıkan özellikler' },
)

/** Kırılım başına görünen kart sayısı */
const PER_VIEW = { mobile: 1, tablet: 2, desktop: 3 } as const
/** Düğme olarak gösterilmeyen genel eylem etiketi (küçük harfle karşılaştırılır) */
const GENERIC_CTA_LABEL = 'keşfet'

const slider = useTemplateRef<InstanceType<typeof SliderTrack>>('slider')

const sectionName = computed(() => props.title?.trim() || props.label)
const canPrev = computed(() => slider.value?.canPrev ?? false)
const canNext = computed(() => slider.value?.canNext ?? true)
/** Kartların hepsinin sığdığı kırılımlar: oralarda oklar çizilmez */
const fitClasses = computed(() => ({
  'feature-slider--fits-mobile': props.banners.length <= PER_VIEW.mobile,
  'feature-slider--fits-tablet': props.banners.length <= PER_VIEW.tablet,
  'feature-slider--fits-desktop': props.banners.length <= PER_VIEW.desktop,
}))

/** Kartta görünür düğme etiketi: yalnız özel eylem etiketleri (boş ya da genel "Keşfet" → düğmesiz kart) */
function ctaLabelFor(banner: FeatureSlide): string | undefined {
  const ctaLabel = banner.ctaLabel?.trim()
  if (!ctaLabel || ctaLabel.toLocaleLowerCase('tr-TR') === GENERIC_CTA_LABEL) return undefined
  return ctaLabel
}
</script>

<template>
  <section v-if="banners.length > 0" class="feature-slider" :class="fitClasses" :aria-label="sectionName">
    <div class="feature-slider__header" :class="{ 'feature-slider__header--plain': !title }">
      <SectionHeader v-if="title" :title="title">
        <template #actions>
          <CarouselControls
            class="feature-slider__controls"
            :can-prev="canPrev"
            :can-next="canNext"
            :label="`${sectionName} kaydırma kontrolleri`"
            @prev="slider?.prev()"
            @next="slider?.next()"
          />
        </template>
      </SectionHeader>
      <template v-else>
        <h2 class="visually-hidden">{{ sectionName }}</h2>
        <CarouselControls
          class="feature-slider__controls"
          :can-prev="canPrev"
          :can-next="canNext"
          :label="`${sectionName} kaydırma kontrolleri`"
          @prev="slider?.prev()"
          @next="slider?.next()"
        />
      </template>
    </div>

    <SliderTrack
      ref="slider"
      :ariaLabel="`${sectionName} kaydırıcısı`"
      :per-view="PER_VIEW"
      gap="var(--feature-slider-gap)"
      :show-controls="false"
      progress-variant="thumb"
      bleed
    >
      <FeatureCard
        v-for="banner in banners"
        :key="banner.id"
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

/* Bütün kartlar sığıyorsa oklar çizilmez ve yer kaplamaz (≥720 ve ≥1200 kuralları aşağıda) */
.feature-slider--fits-mobile .feature-slider__controls {
  display: none;
}

@media (min-width: 720px) {
  .feature-slider {
    --feature-slider-pad: var(--space-8);
  }

  .feature-slider--fits-tablet .feature-slider__controls {
    display: none;
  }

  .feature-slider__header--plain {
    margin-bottom: var(--space-8);
  }

  .feature-slider :deep(.slider-track__footer) {
    margin-top: var(--space-5);
  }
}

/* Profilo ≥1200: kart aralığı 24px */
@media (min-width: 1200px) {
  .feature-slider {
    --feature-slider-gap: var(--space-6);
    --feature-slider-pad: var(--space-12);
  }

  .feature-slider--fits-desktop .feature-slider__controls {
    display: none;
  }

  .feature-slider__header--plain {
    margin-bottom: var(--space-12);
  }

  .feature-slider :deep(.slider-track__footer) {
    margin-top: var(--space-6);
  }
}

@media (min-width: 1600px) {
  .feature-slider :deep(.slider-track__footer) {
    margin-top: var(--space-8);
  }
}
</style>
