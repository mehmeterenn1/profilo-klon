<script setup lang="ts">
/**
 * /customer-service — Müşteri Hizmetleri merkezi (Profilo /tr/tr/services düzeni; default layout; routeRules prerender →
 * SSG, dev'de SSR). Profilo'da bu sayfada kahraman görseli, kırıntı ve sayfa sonu bilgi kartları yoktur.
 *
 * - Bölüm 1 (üst / alt 48 / 64 / 80px): H1 + "Kategoriler" başlığı + 16:9 görselli kategori karoları (mobil 2, tablet 3,
 *   masaüstü 4 sütun). İlk 8 karo görünür; "Daha fazla göster" kalan 4 karoyu ekler ("Daha az göster" ile geri alınır,
 *   `aria-expanded` + `aria-controls`). Karo görseli Profilo çizimidir (400×237, açık gri zemin): 16:9 kutuya `contain`
 *   ile ortalanır (Profilo gibi yanlarda ince beyaz pay kalır); etiket bağlantının adıdır, görsel dekoratif (alt="").
 * - Bölüm 2: 3 yatay tanıtım satırı (görsel yarısı + metin yarısı; 1. ve 3. satırda görsel sağda, mobilde hep üstte).
 *   Görsel: Profilo daire çizimi (saydam zemin, ortalı `cover`); mobilde 4:3, ≥720 satır yüksekliğine uzar (metin
 *   yarısı en az 26rem / ≥1200 28rem; ≥1200'de 4:3 görsel daha yüksekse satırı o belirler).
 *   Satırın tamamı bağlantıdır ("Ayrıntılı Bilgi" CTA'sının görünmez katmanı satırı kaplar; `sm-md`: S → ≥1200 M).
 * Statik içerik: veri çekmez. Metinler Profilo sayfasından yeniden yazılmıştır; telefon CUSTOMER_SERVICE_PHONE (kurgusal).
 */
import { computed, ref } from 'vue'
import { CUSTOMER_SERVICE_PHONE } from '~/utils/constants'

definePageMeta({ layout: 'default', fluidRoot: true })

/** Görsel dosyası + gerçek boyutu (width/height öznitelikleri) */
interface HubImage {
  src: string
  width: number
  height: number
}

interface HubTile {
  image: HubImage
  label: string
  to: string
}

interface HubTeaser {
  image: HubImage
  title: string
  text: string
  to: string
}

/** "Daha fazla göster"e kadar görünen karo sayısı (Profilo: 8) */
const VISIBLE_TILE_COUNT = 8
/** İlk iki satırdaki karolar her genişlikte ilk ekranda: görselleri hemen yüklenir, kalanlar `lazy` */
const EAGER_TILE_COUNT = 4
const CATEGORY_LIST_ID = 'musteri-hizmetleri-kategoriler'

/** Müşteri hizmetleri karo çizimi: /images/customer-service/<ad>.webp (çoğu 400×237) */
function tileImage(name: string, width = 400, height = 237): HubImage {
  return { src: `/images/customer-service/${name}.webp`, width, height }
}

/** Tanıtım satırı çizimi (1302×896, saydam zemin) */
function teaserImage(name: string): HubImage {
  return { src: `/images/customer-service/${name}.webp`, width: 1302, height: 896 }
}

/** Telefon numarası satır sonunda bölünmesin (bölünmez boşluk) */
const PHONE_TEXT = CUSTOMER_SERVICE_PHONE.replace(/ /g, '\u00A0')

const tiles: readonly HubTile[] = [
  { image: tileImage('bize-ulasin'), label: 'Bize Ulaşın', to: '/contact' },
  { image: tileImage('servis-hizmetlerimiz'), label: 'Servis Hizmetlerimiz', to: '/services' },
  { image: tileImage('aksesuarlar'), label: 'Aksesuarlar', to: '/category/temizlik-bakim' },
  { image: tileImage('kullanim-kilavuzlari'), label: 'Kullanım Kılavuzları', to: '/manuals' },
  { image: tileImage('ek-garanti'), label: 'Ek Garanti', to: '/spotlight/ek-garanti' },
  { image: tileImage('sss'), label: 'Sık Sorulan Sorular', to: '/faq' },
  { image: tileImage('temizlik-bakim-urunleri'), label: 'Temizlik ve Bakım Ürünleri', to: '/category/temizlik-bakim' },
  { image: tileImage('urun-etiketi-sorgulama'), label: 'Ürün Etiketi Sorgulama', to: '/product-label' },
  { image: tileImage('online-servis-kaydi'), label: 'Online Servis Kaydı', to: '/services#servis-talebi' },
  {
    // Profilo bu karoda yetkili satıcı başvurusu çizimini kullanır (600×338)
    image: { src: '/images/info/yetkili-satici-basvuru.webp', width: 600, height: 338 },
    label: 'Yetkili Servis Başvuru Formu',
    to: '/applications/service-center',
  },
  { image: tileImage('yedek-parcalar', 387, 227), label: 'Yedek Parçalar', to: '/spotlight/yedek-parcalar' },
  { image: tileImage('guvenlik-uyarisi'), label: 'Güvenlik Uyarısı', to: '/spotlight/guvenlik-bildirimleri' },
]

const teasers: readonly HubTeaser[] = [
  {
    image: teaserImage('satir-musteri-hizmetleri'),
    title: 'Müşteri Hizmetleri',
    text: `Her türlü sorunuz ya da yetkili servis ihtiyacınız için çağrı merkezimize ${PHONE_TEXT} numarasından ulaşın.`,
    to: '/contact',
  },
  {
    image: teaserImage('satir-tum-urunler'),
    title: 'Tüm Ürünler',
    text: 'Gündelik hayatınızı kolaylaştıran Profilo ürünlerinin ayrıntılarını inceleyin.',
    to: '/products',
  },
  {
    image: teaserImage('satir-kampanyalar'),
    title: 'Kampanyalar',
    text: 'Fırsat ürünlerini ve güncel kampanyaları keşfedin.',
    to: '/campaigns',
  },
]

const expanded = ref(false)
const visibleTiles = computed(() => (expanded.value ? tiles : tiles.slice(0, VISIBLE_TILE_COUNT)))

useSeo({
  title: 'Müşteri Hizmetleri',
  description:
    'Bize ulaşın, servis hizmetleri, kullanım kılavuzları, ek garanti, sık sorulan sorular ve online servis kaydı: Profilo müşteri hizmetleri kategorileri tek sayfada.',
  path: '/customer-service',
})
</script>

<template>
  <div class="cs-hub">
    <section class="container-wide cs-hub__section cs-hub__intro" aria-labelledby="cs-hub-title">
      <h1 id="cs-hub-title" class="cs-hub__title">Müşteri Hizmetleri</h1>

      <div class="cs-hub__block">
        <h2 class="cs-hub__heading">Kategoriler</h2>
        <ul :id="CATEGORY_LIST_ID" class="cs-hub__grid">
          <li v-for="(tile, index) in visibleTiles" :key="tile.label" class="cs-hub__cell">
            <NuxtLink :to="tile.to" class="cs-tile">
              <BaseImage
                :src="tile.image.src"
                alt=""
                :width="tile.image.width"
                :height="tile.image.height"
                ratio="16/9"
                fit="contain"
                :loading="index < EAGER_TILE_COUNT ? 'eager' : 'lazy'"
                class="cs-tile__media"
              />
              <span class="cs-tile__label">{{ tile.label }}</span>
            </NuxtLink>
          </li>
        </ul>
        <div class="cs-hub__more">
          <BaseButton
            variant="outline"
            :aria-expanded="expanded ? 'true' : 'false'"
            :aria-controls="CATEGORY_LIST_ID"
            @click="expanded = !expanded"
          >
            {{ expanded ? 'Daha az göster' : 'Daha fazla göster' }}
          </BaseButton>
        </div>
      </div>
    </section>

    <section class="container-wide cs-hub__section cs-hub__teasers" aria-label="Öne çıkan bağlantılar">
      <article
        v-for="(teaser, index) in teasers"
        :key="teaser.title"
        class="cs-teaser"
        :class="{ 'cs-teaser--reverse': index % 2 === 0 }"
      >
        <div class="cs-teaser__media">
          <BaseImage
            :src="teaser.image.src"
            alt=""
            :width="teaser.image.width"
            :height="teaser.image.height"
            fit="cover"
            class="cs-teaser__image"
          />
        </div>
        <div class="cs-teaser__content">
          <div class="cs-teaser__text">
            <h2 class="cs-teaser__title">{{ teaser.title }}</h2>
            <p class="cs-teaser__desc">{{ teaser.text }}</p>
          </div>
          <BaseButton
            :to="teaser.to"
            variant="outline"
            size="sm-md"
            class="cs-teaser__cta"
            :aria-label="`Ayrıntılı Bilgi: ${teaser.title}`"
          >
            Ayrıntılı Bilgi
          </BaseButton>
        </div>
      </article>
    </section>
  </div>
</template>

<style scoped>
/* Profilo bölüm ritmi: her bölüm üstte ve altta 48 / 64 / 80px */
.cs-hub__section {
  padding-block: var(--space-12);
}

/* ---- Bölüm 1: başlık + kategori karoları ---- */
.cs-hub__intro {
  display: flex;
  flex-direction: column;
  gap: var(--space-8);
}

.cs-hub .cs-hub__title {
  margin: 0;
  color: var(--color-text);
  font-size: var(--fs-2xl);
  font-weight: var(--fw-semibold);
  line-height: 2.25rem;
}

/* Başlık → karolar → düğme arası 24 / 32 / 48px */
.cs-hub__block {
  display: flex;
  flex-direction: column;
  gap: var(--space-6);
}

.cs-hub .cs-hub__heading {
  margin: 0;
  color: var(--color-text);
  font-size: var(--fs-xl);
  font-weight: var(--fw-semibold);
  line-height: 2rem;
}

.cs-hub__grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: var(--space-4);
  margin: 0;
  padding: 0;
  list-style: none;
}

.cs-hub__cell {
  display: flex;
  min-width: 0;
}

/* Profilo kategori karosu: 16:9 görsel + ortalı etiket; üzerine gelince açık gri zemin, basılıyken %99.5 ölçek */
.cs-tile {
  display: flex;
  flex: 1 1 auto;
  flex-direction: column;
  gap: var(--space-4);
  min-width: 0;
  padding-bottom: var(--space-4);
  border-radius: var(--radius-md);
  overflow: hidden;
  color: var(--color-text);
  text-decoration: none;
  transition:
    background-color var(--transition-fast),
    transform var(--transition-fast);
}

.cs-tile:focus-visible {
  outline: none;
  box-shadow: var(--focus-ring);
}

.cs-tile:active {
  background: var(--color-surface-footer);
  transform: scale(0.995);
}

/* Görsel alanı (Profilo): 16:9 kutu, çizim `contain` ile ortalı (BaseImage ratio="16/9"); kutunun kendi zemini yok */
.cs-tile__media {
  flex-shrink: 0;
}

.cs-tile__label {
  display: -webkit-box;
  overflow: hidden;
  padding-inline: var(--space-4);
  font-size: var(--fs-xs);
  font-weight: var(--fw-regular);
  line-height: 1rem;
  text-align: center;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
  line-clamp: 2;
  transition: opacity var(--transition-fast);
}

@media (hover: hover) {
  .cs-tile:hover {
    background: var(--color-surface-muted);
  }

  .cs-tile:hover .cs-tile__label {
    opacity: 0.8;
  }
}

.cs-hub__more {
  display: flex;
  justify-content: center;
}

/* ---- Bölüm 2: tanıtım satırları ---- */
.cs-hub__teasers {
  display: flex;
  flex-direction: column;
  gap: var(--space-12);
}

.cs-teaser {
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
.cs-teaser__media {
  position: relative;
  aspect-ratio: 4 / 3;
}

.cs-teaser__image {
  position: absolute;
  inset: 0;
}

.cs-teaser__image :deep(.base-image__img) {
  width: 100%;
  height: 100%;
}

.cs-teaser__content {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  justify-content: space-between;
  gap: var(--space-6);
  padding: var(--space-6) var(--space-4);
  background: var(--color-surface);
}

.cs-teaser__text {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
  min-width: 0;
}

.cs-hub .cs-teaser__title {
  margin: 0;
  color: var(--color-text);
  font-size: var(--fs-xl);
  font-weight: var(--fw-semibold);
  line-height: 2rem;
}

.cs-hub .cs-teaser__desc {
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
.cs-hub .cs-teaser__cta {
  --btn-press: none;

  position: static;
}

.cs-hub .cs-teaser__cta::after {
  content: '';
  position: absolute;
  inset: 0;
}

@media (hover: hover) {
  .cs-hub .cs-teaser:hover .cs-teaser__cta {
    border-color: var(--btn-border-hover);
    background: var(--btn-bg-hover);
    color: var(--btn-fg-hover);
  }
}

.cs-hub .cs-teaser:active .cs-teaser__cta {
  border-color: var(--btn-border-active);
  background: var(--btn-bg-active);
  color: var(--btn-fg-active);
}

@media (min-width: 720px) {
  .cs-hub__section {
    padding-block: var(--space-16);
  }

  .cs-hub .cs-hub__title {
    font-size: var(--fs-4xl);
    line-height: 2.75rem;
  }

  .cs-hub__block {
    gap: var(--space-8);
  }

  .cs-hub .cs-hub__heading {
    font-size: var(--fs-2xl);
    line-height: 2.25rem;
  }

  .cs-hub__grid {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }

  .cs-hub__teasers {
    gap: var(--space-16);
  }

  .cs-teaser {
    flex-direction: row;
  }

  .cs-teaser--reverse {
    flex-direction: row-reverse;
  }

  .cs-teaser__media,
  .cs-teaser__content {
    flex: 1 1 50%;
    min-width: 0;
  }

  .cs-teaser__content {
    justify-content: center;
    min-height: 26rem;
    padding: var(--space-12);
  }

  .cs-teaser__text {
    gap: var(--space-3);
  }

  .cs-hub .cs-teaser__title {
    font-size: var(--fs-3xl);
    line-height: 2.5rem;
  }
}

@media (min-width: 1200px) {
  .cs-hub__section {
    padding-block: var(--space-20);
  }

  .cs-hub__intro {
    gap: var(--space-12);
  }

  .cs-hub .cs-hub__title {
    font-size: 2.625rem;
    line-height: 3.5rem;
  }

  .cs-hub__block {
    gap: var(--space-12);
  }

  .cs-hub .cs-hub__heading {
    font-size: var(--fs-3xl);
    line-height: 2.5rem;
  }

  .cs-hub__grid {
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: var(--space-6);
  }

  .cs-tile__label {
    font-size: var(--fs-sm);
    line-height: 1.25rem;
  }

  .cs-hub__teasers {
    gap: var(--space-20);
  }

  .cs-teaser__content {
    min-height: 28rem;
    padding: var(--space-12) var(--space-16);
  }

  .cs-teaser__text {
    gap: var(--space-4);
  }

  .cs-hub .cs-teaser__title {
    font-size: var(--fs-4xl);
    line-height: 2.75rem;
  }
}
</style>
