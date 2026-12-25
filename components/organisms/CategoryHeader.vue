<script setup lang="ts">
/**
 * CategoryHeader — kategori (ve "Tüm Ürünler") sayfasının üst alanı.
 *
 * - Tek H1 (kategori adı) → açıklama. Profilo'da sayfanın üstünde breadcrumb yoktur: yol footer'ın içinde çizilir
 *   (sayfa `useFooterBreadcrumb` çağırır; JSON-LD sayfada kalır). Yazı ölçüleri (Profilo): H1 mobil 28/36, ≥720
 *   32/40, ≥1600 36/44; açıklama 14/20 · 16/24 · ≥1200 20/28; "Toplam N Ürün" 16/24 · 20/28 · ≥1200 24/32.
 * - Açıklama ~3 satırda kırpılır (CSS line-clamp + alt kenarda solma); metin SSR çıktısında daima TAM olarak bulunur.
 *   "Daha fazla göster / Daha az göster" düğmesi: metin 3 satırı aşabilecek uzunluktaysa (sunucuda, karakter sayısıyla)
 *   yeri baştan ayrılır; istemcide ölçülünce metin gerçekten taşmıyorsa düğme yalnız gizlenir (visibility) → düğmenin
 *   sonradan belirmesinden doğan düzen kayması (CLS) olmaz. İlk çizim sunucuyla aynıdır (hidrasyon uyumsuzluğu yok).
 *   Tablet / ≥1200 / ≥1600'da o genişlikte 3 satıra sığan (karakter sayısıyla) açıklamanın altında düğme yer de
 *   kaplamaz (Profilo'daki gibi). Profilo düğmesi metnin hemen altında tam genişlikte blok: 43px · 44px · ≥1200 48px,
 *   12/16 · 14/20 · 16/24 ince alt çizgili turuncu metin + 14 · 16 · 20px chevron.
 * - "Kategoriler" kutucukları (Profilo: 8px köşeli beyaz kart, üstte kenara dayalı 16:9 görsel, altta ortalı ad; ürün
 *   sayısı/chevron yok): önce sayfanın kendi bağlantıları (`category.links`: "… Hakkında Bilgi", satın alma rehberi, SSS,
 *   hazır filtre, komşu kategori; fotoğraf alanı doldurur), ardından alt kategoriler (`tileImage ?? image`, sığdırılmış);
 *   ikisi de yoksa `related` (kardeş kategoriler). Hiçbiri yoksa bölüm çizilmez. Her genişlikte yatay kaydırıcı
 *   (SliderTrack, Profilo Swiper ayarı: 2.2 / 4.2 / 5 kutucuk `sizing="swiper"`, aralık 16 / 24px (bağlantı
 *   kutucuklarında tablette 16px) → yuva 375'te 147.17px, alt kategorili sayfada 768'de 149.33px, 1024'te 210.28px, 1440'ta 241.6px; ok adımı
 *   `step="page"` — tablette / masaüstünde bir tıklama bir sayfa (kutucuk sayısı azsa doğrudan sona)) + altta Profilo
 *   kaydırma çubuğu (beyaz iz, açık mavi tutamaç; bütün kutucuklar sığıyorsa SliderTrack çizmez, yer de ayırmaz);
 *   ≥720 başlık satırının sağında saydam kare oklar (CarouselControls; Profilo'daki gibi kaydırılacak yoksa da
 *   görünür, ikisi de pasif).
 *   Yer işaretleri (ProductCarousel gibi): `<section>` adını h2 başlığı verir, içteki SliderTrack kaydırıcı bölgesinin
 *   adı "Kategoriler kaydırıcısı" (iç içe aynı adlı iki bölge oluşmaz).
 * - "Toplam N Ürün" (h2) — `total` verilirse.
 */
import { computed, nextTick, onBeforeUnmount, onMounted, ref, useId, useTemplateRef, watch } from 'vue'
import type { Category, CategoryDetail, SliderPerView } from '~/types'
import type SliderTrack from '~/components/molecules/SliderTrack.vue'

const props = withDefaults(
  defineProps<{
    category: CategoryDetail
    total?: number
    /** Ne alt kategorisi ne kendi bağlantısı olan sayfada gösterilecek kategoriler (kardeşler) */
    related?: Category[]
  }>(),
  { total: undefined, related: () => [] },
)

/**
 * Bu uzunluğun üstündeki açıklama dar ekranlarda 3 satırı aşar (390px'te satır ~45 karakter) → düğmenin yeri SSR'da
 * ayrılır. Gerçek taşma istemcide ölçülür; tahmin yalnız yer ayırmayı belirler.
 */
const MORE_BUTTON_MIN_LENGTH = 130
/**
 * Bu uzunluğa kadarki açıklama ≥1200'de (960px satır, 20px yazı → 3 satır ≈ 340 karakter; Profilo 1440: 251 karakterlik
 * buzdolabı metni 3 satır) ve ≥1600'de (1304px satır → 3 satır ≈ 450 karakter) taşmaz → bu genişliklerde düğmenin yeri
 * de ayrılmaz (Profilo'da kısa açıklamanın altında boşluk yoktur). Deterministik (karakter sayısı) → SSR ile aynı,
 * kayma yok; istemcideki ölçüm yine de taşma bulursa (uzun sözcükler vb.) sınıf kalkar ve düğme görünür.
 */
const FITS_DESKTOP_MAX_LENGTH = 330
const FITS_WIDE_MAX_LENGTH = 420
/**
 * 720–1199 aralığında (16px yazı) en dar satır 720px'teki 656px'tir → 3 satır ≈ 260 karakter. Bu uzunluğa kadarki
 * açıklama tablette de taşmaz → düğmenin yeri ayrılmaz (Profilo 768/1024: 251 karakterlik buzdolabı metninin altında
 * düğme yok). Daha uzun metinde yer ayrılır; 1024 gibi geniş tablette sığarsa düğme yalnız gizlenir (kayma yok).
 */
const FITS_TABLET_MAX_LENGTH = 260

const descriptionId = useId()
const description = ref<HTMLElement | null>(null)
const expanded = ref(false)
const descriptionLength = computed(() => props.category.description.trim().length)
/** Düğmenin yeri baştan ayrılsın mı (deterministik: sunucu ve istemcide aynı) */
const reserveMore = computed(() => descriptionLength.value > MORE_BUTTON_MIN_LENGTH)
const fitsTablet = computed(() => descriptionLength.value <= FITS_TABLET_MAX_LENGTH)
const fitsDesktop = computed(() => descriptionLength.value <= FITS_DESKTOP_MAX_LENGTH)
const fitsWide = computed(() => descriptionLength.value <= FITS_WIDE_MAX_LENGTH)
/** Metin kırpma sınırını aşıyor mu (ilk değer tahmindir; istemcide ölçülerek güncellenir) */
const overflowing = ref(reserveMore.value)
/** İstemcide ölçüldü mü: SSR'da ve hidrasyonda yalnız karakter tahmini (fits sınıfları) geçerlidir → kayma yok */
const measured = ref(false)
/** Ölçüm taşma bulduysa tahmin geçersizdir: düğme her genişlikte görünür */
const measuredOverflow = computed(() => measured.value && overflowing.value)
/** Tablet / geniş ekranda düğme hiç yer kaplamasın mı (tahmin sığıyor diyor ve ölçüm aksini bulmadı) */
const hideMoreTablet = computed(() => fitsTablet.value && !expanded.value && !measuredOverflow.value)
const hideMoreDesktop = computed(() => fitsDesktop.value && !expanded.value && !measuredOverflow.value)
const hideMoreWide = computed(() => fitsWide.value && !expanded.value && !measuredOverflow.value)

const slider = useTemplateRef<InstanceType<typeof SliderTrack>>('slider')

/**
 * Kutucukları alt kategorileri olan sayfa (Beyaz Eşya, Ankastre, "Tüm Ürünler" …): Profilo'da 720–1199 aralığında
 * kutucuklar arası 24px; bağlantı kutucuklu sayfalarda (klima dahil) 16px (≥1200 ikisinde de 24px).
 */
const hasChildren = computed(() => props.category.children.length > 0)
/**
 * Görünür kutucuk sayısı — Profilo Swiper `slidesPerView` değerleri doğrudan (SliderTrack `sizing="swiper"`):
 * yuva (alan − (n − 1) × aralık) / n; kutucuk yuvanın 4px içindedir (375'te 139px, 768'de 147px, alt kategorili sayfada 141px).
 * Bütün kutucuklar sığıyorsa (mobil ≤2, tablet ≤4, masaüstü ≤5) kaydırma çubuğu çizilmez (Profilo 1440: 5 kutucukta
 * çubuk yok, oklar pasif) — SliderTrack slayt sayısından karar verir (SSR ile aynı).
 */
const TILES_PER_VIEW: SliderPerView = { mobile: 2.2, tablet: 4.2, desktop: 5 }

interface HeaderTile {
  label: string
  to: string
  image: string
  /** Dekupe ürün görseli sığdırılır, fotoğraf alanı doldurur */
  fit: 'contain' | 'cover'
}

function categoryTile(category: Category): HeaderTile {
  return {
    label: category.name,
    to: `/category/${category.slug}`,
    image: category.tileImage ?? category.image,
    fit: 'contain',
  }
}

const tiles = computed<HeaderTile[]>(() => {
  const { children, links } = props.category
  const own: HeaderTile[] = [...links.map((link): HeaderTile => ({ ...link, fit: 'cover' })), ...children.map(categoryTile)]
  return own.length > 0 ? own : props.related.map(categoryTile)
})

const totalText = computed(() => {
  if (props.total === undefined || !Number.isFinite(props.total)) return ''
  return `Toplam ${Math.max(0, Math.floor(props.total)).toLocaleString('tr-TR')} Ürün`
})

function measure(): void {
  const element = description.value
  if (!element || expanded.value) return
  overflowing.value = element.scrollHeight > element.clientHeight + 1
  measured.value = true
}

let observer: ResizeObserver | null = null

onMounted(() => {
  measure()
  if (typeof ResizeObserver !== 'undefined' && description.value) {
    observer = new ResizeObserver(() => measure())
    observer.observe(description.value)
  }
})

onBeforeUnmount(() => {
  observer?.disconnect()
  observer = null
})

watch(
  () => props.category.slug,
  () => {
    expanded.value = false
    void nextTick(measure)
  },
)

function toggleDescription(): void {
  expanded.value = !expanded.value
  if (!expanded.value) void nextTick(measure)
}
</script>

<template>
  <header class="category-header" :class="{ 'category-header--parent': hasChildren }">
    <div class="category-header__intro">
      <BaseHeading :level="1" size="3xl" class="category-header__title">{{ category.name }}</BaseHeading>

      <div v-if="category.description" class="category-header__description-wrap">
        <p
          :id="descriptionId"
          ref="description"
          class="category-header__description"
          :class="{
            'category-header__description--clamped': !expanded,
            'category-header__description--fade': !expanded && overflowing,
          }"
        >
          {{ category.description }}
        </p>
        <button
          v-if="reserveMore || overflowing || expanded"
          type="button"
          class="category-header__more"
          :class="{
            'category-header__more--idle': !overflowing && !expanded,
            'category-header__more--fits-tablet': hideMoreTablet,
            'category-header__more--fits-desktop': hideMoreDesktop,
            'category-header__more--fits-wide': hideMoreWide,
          }"
          :aria-expanded="expanded ? 'true' : 'false'"
          :aria-controls="descriptionId"
          @click="toggleDescription"
        >
          <span class="category-header__more-text">{{ expanded ? 'Daha az göster' : 'Daha fazla göster' }}</span>
          <BaseIcon
            :name="expanded ? 'chevron-up' : 'chevron-down'"
            size="var(--category-header-more-icon)"
            :stroke-width="2"
          />
        </button>
      </div>
    </div>

    <section v-if="tiles.length > 0" class="category-header__tiles" :aria-labelledby="`${descriptionId}-tiles`">
      <div class="category-header__tiles-head">
        <BaseHeading :id="`${descriptionId}-tiles`" :level="2" size="2xl" class="category-header__tiles-title">
          Kategoriler
        </BaseHeading>
        <CarouselControls
          class="category-header__tiles-controls"
          :can-prev="slider?.canPrev ?? false"
          :can-next="slider?.canNext ?? true"
          label="Kategoriler kaydırma kontrolleri"
          @prev="slider?.prev()"
          @next="slider?.next()"
        />
      </div>
      <SliderTrack
        ref="slider"
        class="category-header__slider"
        ariaLabel="Kategoriler kaydırıcısı"
        :per-view="TILES_PER_VIEW"
        sizing="swiper"
        step="page"
        gap="var(--category-header-tiles-gap)"
        :show-controls="false"
        progress-variant="thumb"
      >
        <div v-for="tile in tiles" :key="tile.to" class="category-header__tile">
          <CategoryTile :name="tile.label" :image="tile.image" :to="tile.to" :fit="tile.fit" />
        </div>
      </SliderTrack>
    </section>

    <BaseHeading v-if="totalText" :level="2" size="xl" class="category-header__total">{{ totalText }}</BaseHeading>
  </header>
</template>

<style scoped>
.category-header {
  /* "Daha fazla göster" chevron'u (BaseIcon `size` değişkeni okur): Profilo 14px, ≥720 16px, ≥1200 20px */
  --category-header-more-icon: 0.875rem;
  /* Kutucuklar arası boşluk (SliderTrack `gap`): Profilo 16px; alt kategorili sayfada ≥720, diğerlerinde ≥1200 24px */
  --category-header-tiles-gap: var(--space-4);

  display: flex;
  flex-direction: column;
  min-width: 0;
}

/* Profilo: H1 → açıklama mobil 8px, ≥720 12px, ≥1600 16px; 1200 altında satır kabın tam genişliğidir */
.category-header__intro {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
}

/* ---- Açıklama (3 satır + solma) ---- */
/* "Daha fazla göster" metnin hemen altındadır (aralık yok) */
.category-header__description-wrap {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
}

/* Kök sınıf öneki: BaseHeading'in boyut kuralını sıra bağımsız ezer — Profilo mobil 28/36 */
.category-header .category-header__title {
  font-size: var(--fs-2xl);
  line-height: 2.25rem;
}

/* Profilo: koyu metin rengi, %80 opaklıkta; mobil 14/20 */
.category-header__description {
  color: color-mix(in srgb, var(--color-text) 80%, transparent);
  font-size: var(--fs-sm);
  line-height: 1.25rem;
}

.category-header__description--clamped {
  display: -webkit-box;
  overflow: hidden;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 3;
  line-clamp: 3;
}

.category-header__description--fade {
  mask-image: linear-gradient(to bottom, var(--color-text) 45%, transparent 100%);
}

/* Profilo: tam genişlikte blok düğme (12px dikey dolgu) → mobil 43px, 12/16 turuncu metin + 14px chevron;
   metin ince ve aşağıda (6px, ≥720 8px) alt çizgili */
.category-header__more {
  display: flex;
  align-self: stretch;
  align-items: center;
  gap: var(--space-2);
  min-height: 2.6875rem;
  color: var(--color-primary-strong);
  font-size: var(--fs-xs);
  line-height: 1rem;
}

/* Metin taşmıyor: düğme gizli ama yeri korunur (sonradan belirince içerik kaymasın) */
.category-header__more--idle {
  visibility: hidden;
}

/* Profilo: 0.5px kalınlıkta alt çizgi */
.category-header__more-text {
  text-decoration: underline;
  text-decoration-thickness: 0.03125rem;
  text-underline-offset: 0.375rem;
}

@media (hover: hover) {
  .category-header__more:hover {
    color: var(--color-primary-dark);
  }
}

/* ---- "Kategoriler" kutucukları ---- */
/* Profilo: açıklamadan mobil 48px, ≥720 64px, ≥1200 80px sonra; başlık satırından kaydırıcıya mobil 24px, ≥720 32px */
.category-header__tiles {
  display: flex;
  flex-direction: column;
  gap: var(--space-6);
  margin-top: var(--space-12);
  min-width: 0;
}

/* Başlık satırı: solda başlık, sağda (≥720) kare oklar */
.category-header__tiles-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-6);
  min-width: 0;
}

/* Oklar ≥720 (Profilo 768/1024'te 32px, ≥1200 48px); mobilde kaydırıcı dokunma ve kaydırma çubuğuyla kullanılır */
.category-header .category-header__tiles-controls {
  display: none;
}

/* Profilo kaydırma çubuğu: beyaz iz, açık mavi tutamaç; mobilde (4px) kutucuklardan 24px sonra */
.category-header__slider {
  --slider-scrollbar-track: var(--color-surface);
  --slider-scrollbar-thumb: var(--color-accent-light);
}

.category-header .category-header__slider :deep(.slider-track__footer) {
  margin-top: var(--space-6);
}

/* Profilo: kart, yuvasının 4px içindedir */
.category-header__tile {
  display: flex;
  height: 100%;
  padding: var(--space-1);
}

.category-header__tile > * {
  flex: 1 1 auto;
  min-width: 0;
}

/* Profilo kutucuğu: 8px köşeli beyaz kart (%70 açık mavi kenarlık), üstte kenara dayalı 16:9 görsel, altta ortalı ad */
.category-header .category-header__tile :deep(.category-tile) {
  gap: var(--space-4);
  padding: 0 0 var(--space-4);
  overflow: hidden;
  border: 1px solid var(--color-border-soft);
  border-radius: var(--radius-md);
  background: var(--color-surface);
  transition:
    background-color var(--transition-fast),
    box-shadow var(--transition-fast);
}

.category-header .category-header__tile :deep(.category-tile__media) {
  border-radius: 0;
}

/* Mobilde iki satırlık ad için yer baştan ayrılır (tek satırlık ad dikeyde ortalanır): web yazı tipi gelince
   uzun bir ad satır atlasa da kutucuk ve alttaki içerik kaymaz. Profilo: 16px yan dolgu, 12/16 ad → 375'te 139×143 */
.category-header .category-header__tile :deep(.category-tile__body) {
  flex: 1;
  justify-content: center;
  min-height: 2rem;
  padding-inline: var(--space-4);
  text-align: center;
}

.category-header .category-header__tile :deep(.category-tile__text) {
  align-items: center;
}

.category-header .category-header__tile :deep(.category-tile__name) {
  font-size: var(--fs-xs);
  font-weight: var(--fw-regular);
  line-height: 1rem;
}

.category-header .category-header__tile :deep(.category-tile__chevron) {
  display: none;
}

/* Profilo: üzerine gelince açık gri zemin + 1px halka, ad hafifçe solar (görsel büyümez, ad maviye dönmez) */
@media (hover: hover) {
  .category-header .category-header__tile :deep(.category-tile:hover) {
    background: var(--color-surface-muted);
  }

  /* Klavye odak halkası (box-shadow) üzerine gelinince ezilmesin */
  .category-header .category-header__tile :deep(.category-tile:hover:not(:focus-visible)) {
    box-shadow: 0 0 0 1px color-mix(in srgb, var(--color-border-blue-strong) 70%, transparent);
  }

  .category-header .category-header__tile :deep(.category-tile:hover .category-tile__image) {
    transform: none;
  }

  .category-header .category-header__tile :deep(.category-tile:hover .category-tile__name) {
    color: var(--color-text);
    opacity: 0.8;
  }
}

.category-header .category-header__tiles-title {
  font-size: var(--fs-xl);
  line-height: 2rem;
}

/* Kök sınıf öneki: BaseHeading'in `margin: 0` kuralıyla eşit özgüllükte kalıp stil sırasına bağlı olmasın
   (geliştirmede hidrasyon sırasında stil yeniden eklenince 48px'lik kayma oluşuyordu). Profilo mobil 16/24 */
/* "Toplam N Ürün": kaydırma çubuğundan (çubuk yoksa kutucuklardan) mobil ve tablette 48px, ≥1200 80px sonra */
.category-header .category-header__total {
  margin-top: var(--space-12);
  font-size: var(--fs-md);
  line-height: 1.5rem;
}

/*
 * 720–1199 Profilo ölçüleri (768 ve 1024): H1 32/40, 12px altında açıklama 16/24; düğme 44px (14/20 + 16px chevron);
 * kategoriler bölümü 64px sonra: 28/36 başlık + sağda 32px oklar, 32px altında kaydırıcı, 48px altında 8px'lik
 * kaydırma çubuğu alanı (4px iz üstte); "Toplam N Ürün" (20/28) 48px sonra.
 */
@media (min-width: 720px) {
  .category-header {
    --category-header-more-icon: 1rem;
  }

  .category-header--parent {
    --category-header-tiles-gap: var(--space-6);
  }

  .category-header__intro {
    gap: var(--space-3);
  }

  /* Profilo 1024: tek satırlık adla 208×166 kutucuk (iki satır yeri ayrılmaz) */
  .category-header .category-header__tile :deep(.category-tile__body) {
    min-height: 1rem;
  }

  .category-header .category-header__title {
    font-size: var(--fs-3xl);
    line-height: 2.5rem;
  }

  .category-header__description {
    font-size: var(--fs-md);
    line-height: 1.5rem;
  }

  .category-header__more {
    min-height: 2.75rem;
    font-size: var(--fs-sm);
    line-height: 1.25rem;
  }

  .category-header__more-text {
    text-underline-offset: 0.5rem;
  }

  /* Kısa açıklama bu genişlikte 3 satırı aşamaz: düğme de yeri de yok */
  .category-header__more--fits-tablet {
    display: none;
  }

  .category-header .category-header__tiles-title {
    font-size: var(--fs-2xl);
    line-height: 2.25rem;
  }

  .category-header__tiles {
    gap: var(--space-8);
    margin-top: var(--space-16);
  }

  .category-header .category-header__tiles-controls {
    display: inline-flex;
  }

  .category-header .category-header__slider :deep(.slider-track__footer) {
    margin-top: var(--space-12);
    padding-bottom: var(--space-1);
  }

  .category-header .category-header__total {
    font-size: var(--fs-lg);
    line-height: 1.75rem;
  }
}

/*
 * ≥1200 Profilo ölçüleri (1440 ve 2560'ta aynı): H1 bandın 80px altında (sayfa verir);
 * H1 32/40, açıklama 20/28 (en fazla 60rem); kategoriler bölümü açıklamadan 80px sonra: 48px başlık satırı
 * (28/36 başlık + sağda 48px oklar), 32px altında 5'li kaydırıcı (aralık 24px), 48px altında 8px'lik kaydırma
 * çubuğu alanı; "Toplam N Ürün" (24/32) bölümden 80px sonra.
 */
@media (min-width: 1200px) {
  .category-header {
    --category-header-more-icon: 1.25rem;
    --category-header-tiles-gap: var(--space-6);
  }

  .category-header__intro {
    max-width: 60rem;
  }

  .category-header__description {
    font-size: var(--fs-lg);
    line-height: 1.75rem;
  }

  /* Düğme 48px, 16/24 metin + 20px chevron */
  .category-header__more {
    min-height: 3rem;
    font-size: var(--fs-md);
    line-height: 1.5rem;
  }

  .category-header__more--fits-desktop {
    display: none;
  }

  .category-header__tiles {
    margin-top: var(--space-20);
  }

  .category-header__tiles-head {
    min-height: 3rem;
  }

  .category-header .category-header__tile :deep(.category-tile__body) {
    min-height: 0;
  }

  .category-header .category-header__tile :deep(.category-tile__name) {
    font-size: var(--fs-sm);
    line-height: 1.25rem;
  }

  .category-header .category-header__total {
    margin-top: var(--space-20);
    font-size: var(--fs-xl);
    line-height: 2rem;
  }
}

/* ≥1600 Profilo: H1 36/44, başlık-açıklama arası 16px ve genişlik sınırı yok; "Kategoriler" 32/40, altında 48px */
@media (min-width: 1600px) {
  .category-header__intro {
    gap: var(--space-4);
    max-width: none;
  }

  .category-header .category-header__title {
    font-size: var(--fs-4xl);
    line-height: 2.75rem;
  }

  .category-header__more--fits-wide {
    display: none;
  }

  .category-header__tiles {
    gap: var(--space-12);
  }

  .category-header .category-header__tiles-title {
    font-size: var(--fs-3xl);
    line-height: 2.5rem;
  }
}
</style>
