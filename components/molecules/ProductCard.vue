<script setup lang="ts">
/**
 * ProductCard — Profilo ürün kartı (kategori/arama/seri listeleri, ürün slider'ları).
 *
 * Profilo'daki gibi kartın tamamı ürün sayfasına gider: başlık bağlantısı kartı kaplayan görünmez bir katman çizer
 * (kalp, puan, ödül kutusu, renk seçenekleri, "AB Ürün Bilgi Formu", "Sepete Ekle" ve "Karşılaştırın" bu katmanın
 * üstünde kalır). Yukarıdan aşağı (bloklar arası 24px): 16:9 başlık alanı = rozet satırı (Home Connect yalnız wifi
 * ikonu) + sağda favori kalbi, 4px altında görsel (contain) → ince ayırıcı → ürün kodu | tek yıldız + "4.2 (9)"
 * (değerlendirmelere bağlantı) ve 8px altında mavi başlık (tam ad, en çok 2 satır) → (yalnız listeleme kartı) sıkma devri
 * etiketi satırı (20px gri çip; yalnız çamaşır makinelerinde, `specRow` ile etiketsiz kartta boş satır) → ödül satırı (40×40
 * kutuda Profilo'nun CE rozeti görseli; `ceMark` false ise yok) → renk satırı (32px yuvarlak renkler, her biri o rengin ürün
 * sayfasına; yalnız `colorOptions` doluysa) → sağda fiyat sütunu (eski/yeni fiyat, "KDV dahil", "Stokta mevcut ●"), solda
 * enerji etiketi → kartın dibinde sağa yaslı 32px "Sepete Ekle" + "Karşılaştırın" (`comparable` false ise yalnız buton).
 * Profilo'daki gibi ödül kutusuna tıklamak büyük görseli açar: kart `open-award` yayar, pencereyi (AwardLightbox) kartı
 * çizen organizma açar; tıklama ürün sayfasına gitmez.
 * Kartın üzerine gelince (ya da klavye odağı kartın içindeyken) görselin altında "Hızlı Bak" düğmesi belirir ve
 * `quick-view` yayar: üst bileşen önizleme penceresini (QuickViewModal) açar. Dokunmatik ekranda düğme çizilmez.
 *
 * `layout` Profilo'nun iki kart çeşidini çizer:
 * - 'grid' (ProductGrid): listeleme kartı — 24px rozet satırı, kod 10/12 (≥1200 12/16), başlık 14/20 (≥1200 20/28),
 *   kartın kendi rengi turuncu halkalı, "Sepete Ekle" mobilde tam genişlik, ≥720 kartın yarısı.
 * - 'slider' (varsayılan; ProductCarousel): ürün slider kartı — 20px promosyon rozeti satırı (Home Connect rozeti yok),
 *   32px (≥720 48px) kod | puan satırı, kod ≥720 14/20, başlık 16/24 (≥1200 20/28), renkler halkasız, fiyattan önce
 *   fazladan 24px (Profilo'nun boş ara öğesi), "Sepete Ekle" her genişlikte tam, fiyat + butonlar kartın dibinde.
 *
 * Yalnızca props/emits: favori, karşılaştırma ve sepete ekleme durumu üst bileşenden gelir; tüm olaylar ürünü taşır.
 * Fiyat bloğu atomlarla (BasePrice) çizilir — moleküller birbirini kullanmaz. İndirim kararı ProductPrice ile aynı
 * kaynaktan gelir (utils/price.ts → resolvePriceDisplay); kartta "%N" çipi yoktur (Profilo: üstte mor "İndirim" rozeti).
 *
 * Karşılaştırma listesi doluyken (`compareDisabled`) onay kutusu yerel olarak devre dışı bırakılmaz: aria-disabled +
 * Profilo'nun devre dışı kutu görünümü (lacivert kenar, %40 opak) + "En fazla 3 ürün" ipucu; tıklanınca yine
 * `toggle-compare` yayılır ve üst bileşen (useCompare) sınır uyarısını gösterir.
 * `priority`: ilk görünen kart(lar)ın görseli eager + fetchpriority="high" yüklenir (LCP).
 */
import { computed, nextTick, useId, useTemplateRef } from 'vue'
import type { BadgeVariant, ProductColorOption, ProductSummary } from '~/types'
import { MAX_COMPARE_ITEMS } from '~/utils/constants'
import { isIconName, type IconName } from '~/utils/icons'
import { resolvePriceDisplay } from '~/utils/price'
import { PRODUCT_SECTION_IDS } from '~/utils/product-detail'

const props = withDefaults(
  defineProps<{
    product: ProductSummary
    isFavorite?: boolean
    isCompared?: boolean
    compareDisabled?: boolean
    adding?: boolean
    headingLevel?: 2 | 3
    priority?: boolean
    /** Kart çeşidi: 'grid' listeleme ızgarası (ProductGrid verir), 'slider' ürün slider'ı (varsayılan) */
    layout?: 'grid' | 'slider'
    /** false → "Karşılaştırın" kutusu çizilmez (Profilo "Temizlik ve Bakım Ürünleri" slider kartları) */
    comparable?: boolean
    /**
     * true → sıkma devri etiketi satırı (20px) etiketsiz kartta da boş ayrılır. ProductGrid, listede etiketli (çamaşır
     * makinesi) bir kart varsa verir: Profilo karışık listelerde (ör. kampanya) satırları böyle hizalar. Yalnız 'grid'.
     */
    specRow?: boolean
  }>(),
  {
    isFavorite: false,
    isCompared: false,
    compareDisabled: false,
    adding: false,
    headingLevel: 3,
    priority: false,
    layout: 'slider',
    comparable: true,
    specRow: false,
  },
)

const emit = defineEmits<{
  'add-to-cart': [product: ProductSummary]
  'toggle-favorite': [product: ProductSummary]
  'toggle-compare': [product: ProductSummary]
  /** Ödül kutusuna (CE işareti) tıklandı: üst bileşen büyük görseli (AwardLightbox) açar */
  'open-award': [product: ProductSummary]
  /** "Hızlı Bak" tıklandı: üst bileşen ürün önizleme penceresini (QuickViewModal) açar */
  'quick-view': [product: ProductSummary]
}>()

interface CardBadge {
  key: string
  label: string
  variant: BadgeVariant
  icon: IconName | undefined
  /** Profilo listeleme kartında Home Connect rozeti yalnız wifi ikonudur */
  iconOnly: boolean
}

const titleId = useId()
const compareHintId = useId()
const compareRoot = useTemplateRef<HTMLElement>('compareRoot')

function productPath(id: string): string {
  return `/product/${encodeURIComponent(id)}`
}

const productUrl = computed(() => productPath(props.product.id))
/**
 * Kart kontrollerinin erişilebilir adındaki ürün: aynı adı taşıyan farklı modeller (ör. birden çok
 * "Çamaşır Makinesi, 10 kg, maks. 1200 dev./dak.") ayırt edilebilsin diye model kodu eklenir.
 */
const accessibleName = computed(() => `${props.product.name} (${props.product.id})`)
const reviewsUrl = computed(() => `${productUrl.value}#yorumlar`)
/** AB ürün bilgi formu, ürün sayfasının "Kılavuz ve Dokümanlar" bölümündedir */
const documentsUrl = computed(() => `${productUrl.value}#${PRODUCT_SECTION_IDS.documents}`)
const headingTag = computed(() => `h${props.headingLevel}`)

/** Profilo kart başlığı tam addır, tek blok: "Çamaşır Makinesi 11 kg maks. 1400 dev./dak." */
const displayName = computed(() => {
  const joined = props.product.nameParts
    .map((part) => part.trim())
    .filter(Boolean)
    .join(' ')
  return joined || props.product.name
})

const badges = computed<CardBadge[]>(() =>
  props.product.badges
    .map((badge, index) => {
      const icon = isIconName(badge.icon) ? badge.icon : undefined
      return {
        key: `${index}-${badge.label}`,
        label: badge.label,
        variant: badge.variant,
        icon,
        iconOnly: icon === 'wifi',
      }
    })
    // Profilo slider kartının promosyon satırında Home Connect (wifi) rozeti yer almaz
    .filter((badge) => props.layout === 'grid' || !badge.iconOnly),
)

/**
 * Sıkma devri etiketi ("En yüksek sıkma sayısı: 1400 rpm"): Profilo yalnız listeleme kartında ve yalnız çamaşır
 * makinelerinde (spinSpeed facet'i olan ürünler; `keySpec` o üründe sıkma devridir) gösterir; ürün slider kartında yoktur.
 * ProductGrid'in `specRow` kuralı aynı koşulu kullanır.
 */
const spinSpeedSpec = computed(() =>
  props.layout === 'grid' && props.product.facets.spinSpeed !== undefined ? props.product.keySpec : null,
)
const showSpecRow = computed(() => props.layout === 'grid' && (spinSpeedSpec.value !== null || props.specRow))

/** CE işareti: alan yoksa gösterilir; temizlik/bakım (sarf) ürünlerinde toSummary false verir */
const showCeMark = computed(() => props.product.ceMark !== false)
/** Profilo'nun CE rozeti görseli (200 × 143; kutuda 30 × 30 contain). AwardLightbox 800 × 572'lik sürümünü gösterir. */
const CE_MARK_IMAGE = '/images/badges/ce-isareti.webp'
/** Profilo'daki alt metinler: listeleme kartı "Ödülün görsel rozeti", ürün slider kartı "Ödül rozeti görseli" */
const awardAlt = computed(() => (props.layout === 'grid' ? 'Ödülün görsel rozeti' : 'Ödül rozeti görseli'))
/** Renk satırı (sırası varyant sırasıdır; kartın kendi ürünü de listededir) */
const colorOptions = computed(() => props.product.colorOptions ?? [])

/**
 * Kartın kendi rengi aria-current="true" taşır. Diğer renklerde öznitelik hiç verilmez: o renk açık olan sayfanın
 * ürünüyse NuxtLink kendisi aria-current="page" yazar (boş değer bağlamak bunu silerdi).
 */
function swatchCurrentAttrs(option: ProductColorOption): Record<string, string> {
  return option.productId === props.product.id ? { 'aria-current': 'true' } : {}
}

const isOutOfStock = computed(() => props.product.stockStatus === 'out_of_stock')
const cartLabel = computed(() => (isOutOfStock.value ? 'Stokta yok' : 'Sepete Ekle'))

/** Güncel fiyat ve (varsa) üstü çizili eski fiyat */
const price = computed(() =>
  resolvePriceDisplay(props.product.price, props.product.oldPrice, props.product.discountRate),
)

const reviewCount = computed(() =>
  Number.isFinite(props.product.reviewCount) ? Math.max(0, Math.floor(props.product.reviewCount)) : 0,
)
/** Değerlendirme yoksa puan 0 gösterilir (Profilo: soluk boş yıldız + "0.0 (0)") */
const ratingValue = computed(() => {
  if (reviewCount.value === 0 || !Number.isFinite(props.product.rating)) return 0
  return Math.min(Math.max(props.product.rating, 0), 5)
})
const ratingText = computed(() => `${ratingValue.value.toFixed(1)} (${reviewCount.value})`)
const ratingLabel = computed(
  () => `${ratingText.value}: 5 üzerinden ${ratingValue.value.toFixed(1)} puan, ${reviewCount.value} değerlendirme`,
)

/** Liste doluyken (bu ürün listede değilse) karşılaştırma eklenemez — kutu tıklanabilir kalır, uyarıyı üst bileşen verir */
const compareBlocked = computed(() => props.compareDisabled && !props.isCompared)
const compareHint = `En fazla ${MAX_COMPARE_ITEMS} ürün karşılaştırılabilir`

function onCompareChange(): void {
  emit('toggle-compare', props.product)
  // Üst bileşen değişikliği reddederse (ör. karşılaştırma listesi dolu) yerel onay kutusunu prop ile yeniden eşitle
  void nextTick(() => {
    const input = compareRoot.value?.querySelector<HTMLInputElement>('input[type="checkbox"]')
    if (input && input.checked !== props.isCompared) input.checked = props.isCompared
  })
}
</script>

<template>
  <article
    class="product-card"
    :class="[`product-card--${layout}`, { 'product-card--out-of-stock': isOutOfStock }]"
    :aria-labelledby="titleId"
  >
    <div class="product-card__header">
      <div class="product-card__top">
        <ul v-if="badges.length" class="product-card__badges" aria-label="Ürün etiketleri">
          <li
            v-for="badge in badges"
            :key="badge.key"
            class="product-card__badge"
            :class="{ 'product-card__badge--icon': badge.iconOnly }"
          >
            <BaseBadge :variant="badge.variant" :icon="badge.icon" :icon-only="badge.iconOnly">{{ badge.label }}</BaseBadge>
          </li>
        </ul>
        <BaseIconButton
          class="product-card__favorite"
          :icon="isFavorite ? 'heart-filled' : 'heart'"
          :label="`Favorilere ekle: ${accessibleName}`"
          :pressed="isFavorite"
          size="sm"
          @click="emit('toggle-favorite', product)"
        />
      </div>

      <!-- Görsel dekoratiftir: kartın adı başlık bağlantısından gelir, tıklama kart katmanına düşer -->
      <div class="product-card__media">
        <BaseImage
          class="product-card__image"
          :src="product.image"
          alt=""
          fit="contain"
          :loading="priority ? 'eager' : 'lazy'"
          :fetchpriority="priority ? 'high' : undefined"
        />
        <BaseButton
          class="product-card__quick-view"
          variant="outline"
          size="sm"
          icon-left="eye"
          aria-haspopup="dialog"
          :aria-label="`Hızlı Bak: ${accessibleName}`"
          @click="emit('quick-view', product)"
        >
          Hızlı Bak
        </BaseButton>
      </div>
    </div>

    <BaseDivider class="product-card__divider" spacing="none" />

    <div class="product-card__content">
      <!-- DOM'da önce başlık (ekran okuyucu sırası), görünümde kod | puan satırı üstte (Profilo) -->
      <div class="product-card__heading">
        <component :is="headingTag" :id="titleId" class="product-card__title">
          <NuxtLink :to="productUrl" class="product-card__title-link">{{ displayName }}</NuxtLink>
        </component>

        <div class="product-card__meta">
          <span class="product-card__code"><span class="visually-hidden">Ürün kodu: </span>{{ product.id }}</span>
          <span class="product-card__meta-sep" aria-hidden="true" />
          <NuxtLink
            :to="reviewsUrl"
            class="product-card__rating"
            :class="{ 'product-card__rating--empty': ratingValue === 0 }"
            :aria-label="ratingLabel"
          >
            <BaseIcon
              class="product-card__rating-star"
              :name="ratingValue > 0 ? 'star-filled' : 'star'"
              size="var(--product-card-star-size)"
              :stroke-width="1.5"
            />
            <span class="product-card__rating-text">{{ ratingText }}</span>
          </NuxtLink>
        </div>
      </div>

      <!--
        Sıkma devri etiketi (yalnız listeleme kartı, yalnız çamaşır makinelerinde). Listede etiketli bir kart varsa
        (`specRow`) diğer kartlar da aynı 20px satırı boş ayırır (Profilo karışık listeleri).
      -->
      <div v-if="showSpecRow" class="product-card__specs">
        <span v-if="spinSpeedSpec" class="product-card__spec">{{ spinSpeedSpec.label }}: {{ spinSpeedSpec.value }}</span>
      </div>

      <!--
        Ödül satırı: Profilo slider kartında ödülsüz üründe de kap boş durur (aralık korunur), listelemede hiç çizilmez.
        Ödül kutusu kart bağlantısının üstündedir: tıklanınca büyük görsel açılır (`open-award`), ürün sayfasına gidilmez.
      -->
      <div v-if="showCeMark || layout === 'slider'" class="product-card__awards">
        <button
          v-if="showCeMark"
          type="button"
          class="product-card__award"
          aria-haspopup="dialog"
          :aria-label="`CE işaretini büyüt: ${accessibleName}`"
          @click="emit('open-award', product)"
        >
          <BaseImage
            class="product-card__award-image"
            :src="CE_MARK_IMAGE"
            :alt="awardAlt"
            :width="200"
            :height="143"
            ratio="1/1"
            fit="contain"
          />
        </button>
      </div>

      <!-- Renk seçenekleri: her renk o rengin ürün sayfasına gider; kartın kendi rengi aria-current taşır -->
      <ul v-if="colorOptions.length" class="product-card__colors" :aria-label="`Renk seçenekleri: ${accessibleName}`">
        <li v-for="option in colorOptions" :key="option.productId" class="product-card__color">
          <NuxtLink
            :to="productPath(option.productId)"
            class="product-card__swatch"
            :style="{ backgroundColor: option.swatch }"
            :title="option.label"
            :aria-label="`${option.label} (${option.productId})`"
            v-bind="swatchCurrentAttrs(option)"
          />
        </li>
      </ul>

      <div class="product-card__bottom">
        <!-- DOM'da önce fiyat; görünümde fiyat sağda, enerji etiketi solda (Profilo: row-reverse) -->
        <div class="product-card__price-row">
          <div class="product-card__price">
            <BasePrice
              v-if="price.previous !== null"
              class="product-card__price-old"
              :amount="price.previous"
              variant="old"
            />
            <BasePrice
              class="product-card__price-amount"
              :amount="price.current"
              :variant="price.previous !== null ? 'discount' : 'default'"
            />
            <span class="product-card__vat">KDV dahil</span>
            <BaseStockStatus
              class="product-card__stock"
              :status="product.stockStatus"
              :quantity="product.stock"
              tone="muted"
              dot="end"
            />
          </div>
          <BaseEnergyLabel
            v-if="product.energyClass"
            class="product-card__energy"
            :energy-class="product.energyClass"
            :info-to="documentsUrl"
          />
        </div>

        <div class="product-card__footer">
          <BaseButton
            class="product-card__cart-button"
            variant="primary"
            size="sm"
            icon-left="cart"
            :aria-label="`${cartLabel}: ${accessibleName}`"
            :loading="adding && !isOutOfStock"
            :disabled="isOutOfStock"
            @click="emit('add-to-cart', product)"
          >
            {{ cartLabel }}
          </BaseButton>
          <div
            v-if="comparable"
            ref="compareRoot"
            class="product-card__compare"
            :title="compareBlocked ? compareHint : undefined"
          >
            <BaseCheckbox
              class="product-card__compare-box"
              :class="{ 'product-card__compare-box--blocked': compareBlocked }"
              tone="primary"
              :model-value="isCompared"
              :aria-label="`Karşılaştırın: ${accessibleName}`"
              :aria-disabled="compareBlocked ? 'true' : undefined"
              :aria-describedby="compareBlocked ? compareHintId : undefined"
              @update:model-value="onCompareChange"
            >
              Karşılaştırın
            </BaseCheckbox>
            <span v-if="compareBlocked" :id="compareHintId" class="visually-hidden">{{ compareHint }}</span>
          </div>
        </div>
      </div>
    </div>
  </article>
</template>

<style scoped>
/*
 * Profilo ölçüleri (listeleme ve slider kartı, 375 / 768 / 1024 / 1440 / 2560): beyaz kutu, 1px %70 açık mavi kenarlık,
 * 8px köşe; iç boşluk 16px (≥1200 24px); başlık alanı, ayırıcı ve içerik blokları arası 24px.
 * Üzerine gelince / klavye odağında zemin #f9f9f9, kenarlık koyulaşır ve 1px halkayla kalınlaşır, görsel %96 parlaklık;
 * basılıyken zemin #f3f3f3, çizgiler biraz daha koyu, kart %99.5 ölçek. Geçişler 600ms.
 */
.product-card {
  /* Kart çizgileri (kenarlık, ayırıcı, kod | puan ayracı); iskelet de aynı değerleri kullanır */
  --product-card-line: var(--color-border-soft);
  --product-card-line-hover: var(--color-card-line-hover);
  --product-card-line-active: var(--color-card-line-active);
  /* "Sepete Ekle": #de6805 dolgu, hover #c85d03, basılı #b05303, etiket ve ikon #f1f1f1 (Profilo) */
  --product-card-cta-hover: var(--color-cta-card-hover);
  --product-card-cta-active: var(--color-cta-card-pressed);
  --product-card-cta-fg: var(--color-cta-card-text);
  --product-card-ease: var(--transition-profilo);
  /* Rozet satırı: listeleme 24px, slider 20px */
  --product-card-top-height: 1.5rem;
  /* Kod | puan satırı ve yıldız: 16px, ≥1200 20px */
  --product-card-meta-height: 1rem;
  --product-card-star-size: 1rem;

  position: relative;
  display: flex;
  flex-direction: column;
  gap: var(--space-6);
  height: 100%;
  min-width: 0;
  padding: var(--space-4);
  border: 1px solid var(--product-card-line);
  border-radius: var(--radius-md);
  background: var(--color-surface);
  box-shadow: 0 0 0 0 var(--product-card-line);
  color: var(--color-text);
  transition:
    background-color var(--product-card-ease),
    border-color var(--product-card-ease),
    box-shadow var(--product-card-ease),
    transform var(--product-card-ease);
}

.product-card--slider {
  --product-card-top-height: 1.25rem;
  --product-card-meta-height: 2rem;
}

@media (hover: hover) {
  .product-card:hover {
    border-color: var(--product-card-line-hover);
    background: var(--color-surface-muted);
    box-shadow: 0 0 0 1px var(--product-card-line-hover);
  }

  .product-card:hover .product-card__image {
    filter: brightness(0.96);
  }

  .product-card:hover .product-card__divider {
    border-top-color: var(--product-card-line-hover);
  }
}

/* Klavye odağı kart bağlantısındayken kart Profilo'nun odak görünümünü + sitenin odak halkasını alır */
.product-card:has(.product-card__title-link:focus-visible) {
  border-color: var(--product-card-line-hover);
  background: var(--color-surface-muted);
  box-shadow:
    0 0 0 1px var(--product-card-line-hover),
    var(--focus-ring);
}

.product-card:has(.product-card__title-link:active) {
  border-color: var(--product-card-line-active);
  background: var(--color-surface-footer);
  box-shadow: 0 0 0 1px var(--product-card-line-active);
  transform: scale(0.995);
}

.product-card:has(.product-card__title-link:active) .product-card__image {
  filter: brightness(0.94);
}

.product-card:has(.product-card__title-link:active) .product-card__divider {
  border-top-color: var(--product-card-line-active);
}

/* ---- Başlık alanı (16:9): rozet satırı + favori, 4px altında görsel ---- */
.product-card__header {
  display: flex;
  flex-direction: column;
  gap: var(--space-1);
  min-width: 0;
  aspect-ratio: 1.778 / 1;
}

.product-card__top {
  display: flex;
  flex-shrink: 0;
  align-items: center;
  gap: var(--space-3);
  height: var(--product-card-top-height);
}

/* Sığmayan rozet kesik görünmesin: alt satıra geçer ve kırpılır; satırdan geniş tek rozet üç noktayla kısalır */
.product-card__badges {
  display: flex;
  flex: 1 1 auto;
  flex-wrap: wrap;
  gap: var(--space-3);
  min-width: 0;
  height: 100%;
  overflow: hidden;
}

.product-card__badge {
  display: flex;
  min-width: 0;
}

.product-card__badge--icon {
  flex-shrink: 0;
}

/* Profilo kart rozetleri: 4px köşe, 12/16 normal ağırlık; slider'da 20px yükseklik */
.product-card .product-card__badge :deep(.base-badge) {
  height: var(--product-card-top-height);
  border-radius: var(--radius-sm);
  font-weight: var(--fw-regular);
  line-height: 1rem;
}

/*
 * Favori kalbi (Profilo kartında yok; ders gereksinimi): rozet satırının sağ ucunda, satır yüksekliğinde sade ikon
 * (listeleme 24px kutu / 20px ikon, slider 20px / 18px), metin renginde; eklenmişse turuncu. Dokunma alanı 44px.
 */
.product-card .product-card__favorite {
  --ib-size: 1.5rem;
  --ib-icon: 1.25rem;

  z-index: 1;
  margin-left: auto;
}

.product-card--slider .product-card__favorite {
  --ib-size: 1.25rem;
  --ib-icon: 1.125rem;
}

.product-card .product-card__favorite::after {
  inset: -0.625rem;
}

@media (hover: hover) {
  .product-card .product-card__favorite:not(:disabled):hover {
    background: transparent;
    color: var(--color-primary-dark);
  }
}

.product-card__media {
  position: relative;
  flex: 1 1 0;
  min-height: 0;
}

/* Görsel kalan alanı doldurur, ortalanır (contain) */
.product-card .product-card__image {
  position: absolute;
  inset: 0;
  transition:
    filter var(--product-card-ease),
    opacity var(--transition-fast);
}

.product-card__image :deep(.base-image__img),
.product-card__image :deep(.base-image__placeholder) {
  width: 100%;
  height: 100%;
}

.product-card--out-of-stock .product-card__image {
  opacity: 0.6;
}

/*
 * "Hızlı Bak" (Profilo kartında yok; ders gereksinimi): görselin alt kenarında ortalı, beyaz zeminli çerçeveli düğme.
 * Kartın olağan görünümü değişmesin diye yalnız fareyle üzerine gelince ya da klavye odağı kartın içindeyken görünür;
 * dokunmatik ekranda yer almaz (dokunma doğrudan ürün sayfasını açar).
 */
.product-card .product-card__quick-view {
  --btn-bg: var(--color-surface);

  position: absolute;
  inset: auto 0 0;
  z-index: 1;
  width: fit-content;
  margin-inline: auto;
  opacity: 0;
  transition: opacity var(--transition);
}

.product-card:has(:focus-visible) .product-card__quick-view {
  opacity: 1;
}

@media (hover: hover) {
  .product-card:hover .product-card__quick-view {
    opacity: 1;
  }
}

@media (hover: none) {
  .product-card .product-card__quick-view {
    display: none;
  }
}

.product-card .product-card__divider {
  flex-shrink: 0;
  border-top-color: var(--product-card-line);
  transition: border-color var(--product-card-ease);
}

/* ---- İçerik: kod | puan + başlık → fiyat → butonlar ---- */
.product-card__content {
  display: flex;
  flex: 1 1 auto;
  flex-direction: column;
  gap: var(--space-6);
  min-width: 0;
}

.product-card__heading {
  display: flex;
  flex-direction: column-reverse;
  gap: var(--space-2);
}

.product-card__meta {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  min-height: var(--product-card-meta-height);
}

/* Profilo: kod koyu metin rengi, %65 opaklıkta; 10/12 (listeleme ≥1200 12/16, slider ≥720 14/20) */
.product-card__code {
  min-width: 0;
  color: color-mix(in srgb, var(--color-text) 65%, transparent);
  font-size: 0.625rem;
  line-height: 0.75rem;
  overflow-wrap: anywhere;
}

/* Kod | puan arasında ince açık mavi çizgi: 6px (≥1200 8px) */
.product-card__meta-sep {
  flex-shrink: 0;
  width: 1px;
  height: 0.375rem;
  border-radius: var(--radius-pill);
  background: var(--product-card-line);
}

.product-card__rating {
  position: relative;
  z-index: 1;
  display: inline-flex;
  align-items: center;
  gap: 0.125rem;
  border-radius: calc(var(--radius-sm) / 2);
  color: var(--color-text);
  white-space: nowrap;
}

/* Satır içi bağlantı: dokunma alanı görünümü bozmadan ~36px'e genişler */
.product-card__rating::after {
  position: absolute;
  inset: -0.625rem -0.25rem;
  content: '';
}

.product-card__rating-star {
  color: var(--color-star);
}

/* Değerlendirme yoksa boş yıldız soluk (Profilo: %40) */
.product-card__rating--empty .product-card__rating-star {
  opacity: 0.4;
}

.product-card__rating-text {
  font-size: var(--fs-xs);
  line-height: 1rem;
  text-decoration: underline;
  text-decoration-color: var(--color-link-underline);
  text-decoration-thickness: 0.03125rem;
  text-underline-offset: 0.35em;
  transition:
    color var(--transition-fast),
    opacity var(--transition-fast);
}

@media (hover: hover) {
  .product-card__rating:hover .product-card__rating-text {
    color: var(--color-primary-dark);
    text-decoration-color: currentColor;
    opacity: 0.8;
  }
}

.product-card__rating:active .product-card__rating-text {
  color: var(--color-primary-pressed);
  opacity: 0.65;
}

/* Başlık: 600 Profilo mavisi, en çok 2 satır; listeleme 14/20 (en az 2 satır yeri), slider 16/24 */
.product-card__title {
  min-height: 2.5rem;
  color: var(--color-brand);
  font-size: var(--fs-sm);
  font-weight: var(--fw-semibold);
  line-height: 1.25rem;
}

.product-card--slider .product-card__title {
  min-height: 0;
  font-size: var(--fs-md);
  line-height: 1.5rem;
}

.product-card__title-link {
  display: -webkit-box;
  overflow: hidden;
  color: inherit;
  overflow-wrap: break-word;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
  line-clamp: 2;
}

/* Kartın tamamı ürün bağlantısıdır (Profilo): görünmez katman kartı kaplar, kontroller z-index ile üstte kalır */
.product-card__title-link::after {
  position: absolute;
  inset: 0;
  content: '';
}

/* Odak halkası tek başlık yerine kartın çevresine çizilir (yukarıdaki :has kuralı) */
.product-card__title-link:focus-visible {
  box-shadow: none;
}

/*
 * ---- Sıkma devri etiketi: 20px satır (etiketler arası 8px); #eff3f9 zeminli 4px köşeli çip, 8px yan boşluk,
 * ortalı 12/16 koyu metin. Etiketsiz kartta satır boş durur (yalnız `specRow` ile çizilir). ----
 */
.product-card__specs {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-2);
  min-height: 1.25rem;
}

.product-card__spec {
  display: flex;
  align-items: center;
  min-height: 1.25rem;
  padding: 0 var(--space-2);
  border-radius: var(--radius-sm);
  background: var(--color-surface-alt);
  color: var(--color-text);
  font-size: var(--fs-xs);
  line-height: 1rem;
}

/*
 * ---- Ödül satırı: 40×40 beyaz kutu (1px açık mavi kenarlık, 8px köşe, 4px iç boşluk), içinde 30×30 CE görseli ----
 * Kutu kart bağlantı katmanının üstündedir (Profilo: tıklanınca büyük görsel açılır). Üzerine gelince kenarlık
 * koyulaşır ve 1px halkayla kalınlaşır, zemin beyaz kalır; basılıyken bir ton daha koyu. Geçişler 600ms.
 */
.product-card__awards {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-1);
}

.product-card__award {
  position: relative;
  z-index: 1;
  display: inline-flex;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
  width: 2.5rem;
  height: 2.5rem;
  padding: var(--space-1);
  border: 1px solid var(--product-card-line);
  border-radius: var(--radius-md);
  background: var(--color-surface);
  box-shadow: 0 0 0 0 var(--product-card-line);
  color: var(--color-text);
  cursor: pointer;
  transition:
    border-color var(--product-card-ease),
    box-shadow var(--product-card-ease);
}

@media (hover: hover) {
  .product-card .product-card__award:hover {
    border-color: var(--product-card-line-hover);
    box-shadow: 0 0 0 1px var(--product-card-line-hover);
  }
}

.product-card .product-card__award:active {
  border-color: var(--product-card-line-active);
  box-shadow: 0 0 0 1px var(--product-card-line-active);
}

/* Klavye odağı: hover görünümü + sitenin odak halkası; genel kural köşeyi 4px yapar, kutu 8px köşesini korur */
.product-card .product-card__award:focus-visible {
  border-color: var(--product-card-line-hover);
  border-radius: var(--radius-md);
  box-shadow:
    0 0 0 1px var(--product-card-line-hover),
    var(--focus-ring);
}

/* 30 × 30 kare alan, 200 × 143 görsel içinde ortalanır (contain → ~30 × 21px) */
.product-card .product-card__award-image {
  width: 100%;
}

/* ---- Renk satırı: 32px yuvarlak renk bağlantıları, aralarında 8px ---- */
.product-card__colors {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-2);
}

.product-card__color {
  display: flex;
}

/*
 * Profilo renk düğmesi: 2px açık mavi kenarlık, renk içerik kutusunda; üzerine gelince %80, basılıyken %65 opak.
 * Kart bağlantı katmanının üstündedir; dokunma alanı komşusuna taşmadan 40px. Geçişler 600ms.
 */
.product-card__swatch {
  position: relative;
  z-index: 1;
  flex: 0 0 auto;
  width: 2rem;
  height: 2rem;
  padding: 0;
  border: 0.125rem solid var(--color-border-blue);
  border-radius: var(--radius-pill);
  background-clip: content-box;
  transition:
    border-color var(--product-card-ease),
    opacity var(--product-card-ease),
    padding var(--product-card-ease);
}

.product-card__swatch::after {
  position: absolute;
  inset: -0.375rem;
  border-radius: var(--radius-pill);
  content: '';
}

/* Genel :focus-visible kuralı köşeyi 4px yapar; renk yuvarlak kalır */
.product-card__swatch:focus-visible {
  border-radius: var(--radius-pill);
}

@media (hover: hover) {
  .product-card__swatch:hover {
    opacity: 0.8;
  }
}

.product-card__swatch:active {
  opacity: 0.65;
}

/* Listeleme kartı kendi rengini turuncu kenarlık + 4px boşluk halkasıyla işaretler (Profilo slider'ı işaretlemez) */
.product-card--grid .product-card__swatch[aria-current='true'] {
  padding: var(--space-1);
  border-color: var(--color-primary);
}

@media (hover: hover) {
  .product-card--grid .product-card__swatch[aria-current='true']:hover {
    border-color: var(--color-primary-dark);
  }
}

.product-card--grid .product-card__swatch[aria-current='true']:active {
  border-color: var(--color-primary-pressed);
}

/* ---- Fiyat (sağ) + enerji etiketi (sol) ---- */
.product-card__bottom {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
  margin-top: auto;
}

/* Listeleme: fiyat başlığın 24px altında kalır, yalnız butonlar kartın dibine iner */
.product-card--grid .product-card__bottom {
  display: contents;
}

/* Slider: Profilo'da bilgi blokları ile fiyat arasında boş bir esnek ara öğe vardır → 24 + 24px */
.product-card--slider .product-card__bottom {
  padding-top: var(--space-6);
}

.product-card__price-row {
  display: flex;
  flex-direction: row-reverse;
  align-items: flex-start;
  justify-content: space-between;
  gap: var(--space-4);
}

/* Fiyat 16/24 → 4px → "KDV dahil" 12/16 → 12px → "Stokta mevcut ●" 12/16 */
.product-card__price {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  min-width: 0;
  text-align: right;
}

.product-card .product-card__price-amount {
  font-size: var(--fs-md);
  line-height: 1.5rem;
}

/*
 * Üstü çizili eski fiyat (Profilo): 16/24 normal kalınlık, koyu metin %80 opak (beyazda ≈6.6:1) — indirimli fiyat
 * bloğu 24 + 24 + 4 + 16 + 12 + 16 = 96px, indirimsiz 72px.
 */
.product-card .product-card__price-old {
  color: color-mix(in srgb, var(--color-text) 80%, transparent);
  font-size: var(--fs-md);
  line-height: 1.5rem;
}

/* Profilo: "KDV dahil" ve stok metni koyu metin rengi, %80 opaklıkta */
.product-card__vat {
  margin-top: var(--space-1);
  color: color-mix(in srgb, var(--color-text) 80%, transparent);
  font-size: var(--fs-xs);
  line-height: 1rem;
  white-space: nowrap;
}

.product-card .product-card__stock {
  margin-top: var(--space-3);
  color: color-mix(in srgb, var(--color-text) 80%, transparent);
  font-size: var(--fs-xs);
  line-height: 1rem;
}

/* Enerji oku 44×24 (28px satırın üstünde), 4px yanında ortalı "AB Ürün Bilgi Formu" 10/12 */
.product-card .product-card__energy {
  flex-shrink: 0;
  flex-wrap: nowrap;
  gap: var(--space-1);
}

.product-card__energy :deep(.base-energy-label__badge) {
  height: 1.75rem;
}

.product-card__energy :deep(.base-energy-label__info) {
  z-index: 1;
  min-block-size: 0.75rem;
  font-size: 0.625rem;
  line-height: 0.75rem;
  text-decoration-color: var(--color-link-underline);
  text-decoration-thickness: 0.03125rem;
}

@media (hover: hover) {
  .product-card__energy :deep(.base-energy-label__info:hover) {
    color: var(--color-primary-dark);
    text-decoration-color: currentColor;
    opacity: 0.8;
  }
}

/* ---- Sepete Ekle + Karşılaştırın (sağa yaslı, aralarında 16px) ---- */
.product-card__footer {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: var(--space-4);
}

.product-card--grid .product-card__footer {
  margin-top: auto;
}

/*
 * Ölçüler BaseButton size="sm"den gelir (Profilo S: tam 32px, dikey dolgu 0, 4px köşe, 16px yatay boşluk, 16px ikon +
 * 4px + 12/16 yarı kalın etiket, 1px çerçeve). Kart yalnız Profilo kart turuncusunu verir.
 */
.product-card .product-card__cart-button {
  --btn-bg: var(--color-cta-card);
  --btn-border: transparent;
  --btn-fg: var(--product-card-cta-fg);
  --btn-bg-hover: var(--product-card-cta-hover);
  --btn-border-hover: transparent;
  --btn-fg-hover: var(--product-card-cta-fg);
  --btn-bg-active: var(--product-card-cta-active);
  --btn-border-active: transparent;
  --btn-fg-active: var(--product-card-cta-fg);

  z-index: 1;
  width: 100%;
}

/* Stokta yok: sitenin pasif dolgulu düğme görünümü */
.product-card .product-card__cart-button.base-button--disabled {
  --btn-bg: var(--color-accent-light);
  --btn-fg: var(--color-text);
}

/* 32px buton, 44px dokunma alanı */
.product-card .product-card__cart-button::after {
  position: absolute;
  inset: -0.375rem 0;
  content: '';
}

.product-card__compare {
  position: relative;
  z-index: 1;
  display: flex;
  justify-content: flex-end;
}

/* Görünen satır 24px (24px turuncu kutu + 12px + 14/20 etiket); dokunma alanı 44px */
.product-card .product-card__compare-box {
  min-height: 1.5rem;
  padding-block: 0;
}

.product-card .product-card__compare-box::after {
  position: absolute;
  inset: -0.625rem -0.25rem;
  content: '';
}

/*
 * Profilo onay kutusu durumları: boşken saydam zemin (kartın hover zemini görünür), üzerine gelince açık mavi-gri zemin +
 * koyu turuncu kenar, basılıyken beyaz zemin + basılı turuncu kenar; işaretliyken turuncu dolgu → hover koyu, basılı daha
 * koyu; 16px beyaz tik; geçişler kartla aynı 600ms eğri.
 */
.product-card .product-card__compare-box :deep(.base-checkbox__box) {
  transition:
    background-color var(--product-card-ease),
    border-color var(--product-card-ease),
    box-shadow var(--product-card-ease);
}

.product-card .product-card__compare-box :deep(.base-checkbox__tick) {
  width: 1rem;
  height: 1rem;
}

.product-card .product-card__compare-box :deep(.base-checkbox__input:not(:checked) + .base-checkbox__box) {
  background: transparent;
}

@media (hover: hover) {
  .product-card
    .product-card__compare-box:not(.product-card__compare-box--blocked):hover
    :deep(.base-checkbox__input:not(:checked) + .base-checkbox__box) {
    background: var(--color-surface-alt);
  }

  .product-card .product-card__compare-box:hover :deep(.base-checkbox__input:checked + .base-checkbox__box) {
    border-color: var(--color-primary-dark);
    background: var(--color-primary-dark);
  }
}

.product-card
  .product-card__compare-box:not(.product-card__compare-box--blocked):active
  :deep(.base-checkbox__input:not(:checked) + .base-checkbox__box) {
  border-color: var(--color-primary-pressed);
  background: var(--color-surface);
}

.product-card .product-card__compare-box:active :deep(.base-checkbox__input:checked + .base-checkbox__box) {
  border-color: var(--color-primary-pressed);
  background: var(--color-primary-pressed);
}

/* Liste dolu: Profilo'nun devre dışı kutusu (lacivert kenar, açık zemin, %40 opak); etiket olduğu gibi kalır ve kutu
   tıklanabilir (sınır uyarısı gösterilir). Saydam zemin kuralıyla aynı özgüllükte, sonra geldiği için o kazanır. */
.product-card .product-card__compare-box--blocked {
  cursor: not-allowed;
}

.product-card
  .product-card__compare-box.product-card__compare-box--blocked
  :deep(.base-checkbox__input + .base-checkbox__box) {
  border-color: var(--color-brand);
  background: var(--color-surface-alt);
  opacity: 0.4;
}

@media (min-width: 720px) {
  /* Listeleme: buton kartın yarısı (Profilo: calc(50% - 0.5rem)), sağa yaslı */
  .product-card--grid .product-card__cart-button {
    width: calc(50% - var(--space-2));
  }

  /* Slider: 48px kod | puan satırı, kod 14/20; fiyat ile butonlar arası 24px */
  .product-card--slider {
    --product-card-meta-height: 3rem;
  }

  .product-card--slider .product-card__code {
    font-size: var(--fs-sm);
    line-height: 1.25rem;
  }

  .product-card--slider .product-card__bottom {
    gap: var(--space-6);
  }
}

@media (min-width: 1200px) {
  .product-card {
    --product-card-star-size: 1.25rem;

    padding: var(--space-6);
  }

  .product-card--grid {
    --product-card-meta-height: 1.25rem;
  }

  .product-card__meta {
    gap: var(--space-3);
  }

  .product-card--grid .product-card__code {
    font-size: var(--fs-xs);
    line-height: 1rem;
  }

  .product-card__meta-sep {
    height: 0.5rem;
  }

  .product-card__rating {
    gap: var(--space-1);
  }

  .product-card__title,
  .product-card--slider .product-card__title {
    font-size: var(--fs-lg);
    line-height: 1.75rem;
  }

  .product-card--grid .product-card__title {
    min-height: 3.5rem;
  }
}
</style>
