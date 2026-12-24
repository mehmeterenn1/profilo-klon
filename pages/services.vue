<script setup lang="ts">
/**
 * /services — Servis Hizmetlerimiz (info layout + `infoHero`; routeRules prerender → SSG, dev'de SSR).
 *
 * Profilo spotlight "Servis Hizmetlerimiz" düzeni:
 * - Kahraman alanı: InfoHero (≥1200 2.333 oranı, altında dikey 0.8 oranı; Profilo "Yetkili Servis" banner'ı, ortalı
 *   `cover`), başlık kutusu sağ altta.
 * - Beyaz bölüm (üst boşluk 48 / 64 / 80px, bloklar arası 32 / 64 / 80px):
 *   1) Başlık + turuncu noktalı 5 madde + turuncu "Size en yakın yetkili servis" düğmesi (/stores; `sm-md`: S → ≥1200 M).
 *   2) 11 servis ayrıcalığı kartı: SliderTrack (mobil 1 / tablet 2 / masaüstü 3 kart, altta Profilo kaydırma çubuğu),
 *      oklar kartların sağ üstünde (CarouselControls: saydam Profilo eylem düğmesi, 32px / ≥1200 48px). Kart:
 *      4:3 görsel alanı (Profilo ikon çizimi, ortalı `cover` — yanlardan kırpılır) + başlık / metin; üç kartta çerçeveli
 *      CTA (`sm-md-wide`: S → ≥1600 M; kartın tamamı bağlantı). "7/24 Çağrı Merkezi" kartının Profilo görseli CDN'de
 *      yer tutucu olduğundan "Bize Ulaşın" telefon çizimi kullanılır. Bölümün adı görünmez h2 (SLIDER_LABEL), içteki
 *      kaydırıcı bölgesinin adı "SLIDER_LABEL kaydırıcısı" (ProductCarousel gibi; iç içe aynı adlı iki bölge oluşmaz).
 * - Klonun işlevsel eki: servis talebi formu (#servis-talebi, ServiceRequestForm → POST /api/service-requests;
 *   SİMÜLASYON). `?type=installation|repair|maintenance` formdaki talep türünü önceden seçer.
 * Sayfa sonu bilgi kartlarını info layout'u çizer. Gerçek telefon yoktur: CUSTOMER_SERVICE_PHONE (kurgusal).
 * Çağrı merkezi Profilo'daki gibi 7/24 açıktır (/contact ile aynı); e-posta ve form da 7/24 alınır.
 * Metinler Profilo sayfasından yeniden yazılmıştır.
 */
import { computed, useTemplateRef } from 'vue'
import type SliderTrack from '~/components/molecules/SliderTrack.vue'
import { CUSTOMER_SERVICE_PHONE } from '~/utils/constants'

definePageMeta({ layout: 'info', infoHero: true, fluidRoot: true })

/** Kart görseli: dosya yolu + gerçek boyut (width/height öznitelikleri) */
interface ServiceImage {
  src: string
  width: number
  height: number
  /** Görselin kenarında 1px gri çerçeve var (müşteri hizmetleri karosu çizimi): 4:3 kırpmada üst/alt çizgi görünmesin */
  framed?: boolean
}

interface ServiceHighlight {
  id: string
  image: ServiceImage
  title: string
  text: string
  cta?: { label: string; to: string }
}

/** Profilo "Yetkili Servis" banner'ı (teknisyen, 2800×1085) */
const HERO_IMAGE = '/images/banners/hero-servis-hizmetleri.webp'
const SLIDER_LABEL = 'Servis ayrıcalıklarımız'

/** Servis ayrıcalığı çizimi: /images/services/<ad>.webp (Profilo kart görselleri 500×282 ya da 600×338, açık gri zemin) */
function serviceImage(name: string, width: 500 | 600): ServiceImage {
  return { src: `/images/services/${name}.webp`, width, height: width === 500 ? 282 : 338 }
}

/** Telefon numarası satır sonunda bölünmesin (bölünmez boşluk) */
const PHONE_TEXT = CUSTOMER_SERVICE_PHONE.replace(/ /g, '\u00A0')

const introItems: readonly string[] = [
  'Türkiye’nin dört bir yanında 8 fabrika merkez servisi ve 400’e yakın yetkili servis noktasıyla hizmetinizdeyiz.',
  'Uzman ve eğitimli teknisyenlerimiz her yıl yaklaşık 500 bin montaj ve bilgilendirme ziyareti gerçekleştiriyor; bağımsız araştırmalara göre müşterilerimizin memnuniyeti %98 düzeyinde, hedefimiz ise her ziyarette %100 memnuniyet sağlamak.',
  'Montaj, ilk kullanım bilgilendirmesi, bakım ve onarımın yanı sıra geçici ürün desteği, küçük ev aletlerini evinizden alıp onarımdan sonra geri getirme, aksesuarlar ile temizlik ve bakım ürünlerini adresinize teslim etme gibi ek hizmetler de sunuyoruz.',
  'Yetkili servislerimizi tanımak ve size en yakın servis noktasını bulmak için aşağıdaki düğmeyi kullanabilirsiniz.',
  `Çağrı merkezimize ${PHONE_TEXT} numarasından haftanın 7 günü, günün 24 saati ulaşabilirsiniz.`,
]

const highlights: readonly ServiceHighlight[] = [
  {
    id: 'servis-agi',
    image: serviceImage('yaygin-servis-agi', 500),
    title: 'Yaygın Servis Ağı',
    text: 'Türkiye genelindeki 8 fabrika merkez servisi ve 400’e yakın yetkili servis noktasıyla size her yerde kaliteli hizmet sunuyoruz. En yakın servisi bulmak için bağlantıyı kullanın.',
    cta: { label: 'Profilo Yetkili Servis', to: '/stores' },
  },
  {
    id: 'randevu',
    image: serviceImage('iki-saat-randevu', 500),
    title: '2 Saat Aralığında Randevu',
    text: 'Bütün gün evde beklemenize gerek yok. Randevunuz iki saatlik bir zaman dilimi için verilir ve teknisyenimiz bu aralıkta kapınızda olur.',
  },
  {
    id: 'cagri-merkezi',
    image: { src: '/images/customer-service/bize-ulasin.webp', width: 400, height: 237, framed: true },
    title: '7/24 Profilo Çağrı Merkezi',
    text: `${PHONE_TEXT} numaralı çağrı merkezimizi haftanın 7 günü, günün 24 saati arayabilir; e-posta ve iletişim formuyla da dilediğiniz an bize yazabilirsiniz.`,
  },
  {
    id: 'nobetci-servis',
    image: serviceImage('acil-nobetci-servis', 500),
    title: 'Acil Nöbetçi Servis',
    text: 'Nöbetçi servislerimiz pazar günleri 10.00–22.00, diğer günler 20.00–22.00 arasında çalışır; bayramlarda ve resmî tatillerde de hizmet verir.',
  },
  {
    id: 'uzman-teknisyen',
    image: serviceImage('egitimli-uzman-teknisyen', 500),
    title: 'Eğitimli Uzman Teknisyen',
    text: 'Kendi alanında uzmanlaşmış, düzenli eğitim alan teknisyenlerimizle güvenli ve kaliteli hizmet veriyoruz.',
  },
  {
    id: 'temiz-hizmet',
    image: serviceImage('temiz-hizmet', 600),
    title: 'Temiz Hizmet',
    text: 'Teknisyenlerimiz evinizde temizlik kurallarına özen gösterir; her ziyarette ayakkabı koruyucu (galoş) kullanır.',
  },
  {
    id: 'yedek-parca',
    image: serviceImage('orijinal-yedek-parca', 600),
    title: 'Orijinal Yedek Parça',
    text: 'Servislerimiz 120.000 çeşit orijinal yedek parçayla destek verir. Değiştirilen parçalar Türkiye genelinde geçerli 1 yıl malzeme ve işçilik garantisi kapsamındadır.',
  },
  {
    id: 'gecici-urun',
    image: serviceImage('gecici-urun-temini', 600),
    title: 'Geçici Ürün Temini',
    text: 'Buzdolabı ya da ocak gibi her gün kullandığınız bir ürünün atölyede onarılması gerekirse, onarım bitene kadar kullanmanız için benzer bir ürün sağlanır.',
  },
  {
    id: 'kapiya-teslim',
    image: serviceImage('kapiya-teslim', 600),
    title: 'Küçük Ev Aletlerinde Kapıya Teslim',
    text: 'Küçük ev aletinizi servise taşımanız gerekmez. Bizi aramanız yeterli: yetkili servis ürünü evinizden alır, onarır ve yeniden kapınıza getirir.',
  },
  {
    id: 'garanti',
    image: serviceImage('garanti-uygulamalari', 600),
    title: 'Garanti Uygulamaları',
    text: 'Uzatılmış garanti seçenekleriyle ürününüzü güvenceye alın. Talebinizi yetkili servislerimiz ya da çağrı merkezimiz üzerinden iletebilirsiniz; ayrıntılar bağlantıda.',
    cta: { label: 'Garanti Uygulamaları', to: '/warranty' },
  },
  {
    id: 'eve-teslim',
    image: serviceImage('aksesuar-eve-teslim', 600),
    title: 'Aksesuar ve Temizlik & Bakım Ürünlerinde Eve Teslim',
    text: 'Orijinal aksesuarları ve temizlik-bakım ürünlerini çağrı merkezimizi arayarak kolayca sipariş edebilirsiniz; siparişinizi kapıda ödeme seçeneğiyle adresinize teslim ediyor, ürünlerin kullanımı konusunda da yardımcı oluyoruz.',
    cta: { label: 'Temizlik ve Bakım Ürünleri', to: '/category/temizlik-bakim' },
  },
]

const slider = useTemplateRef<InstanceType<typeof SliderTrack>>('slider')
const canPrev = computed(() => slider.value?.canPrev ?? false)
const canNext = computed(() => slider.value?.canNext ?? true)
const controlsIdle = computed(() => (slider.value ? !slider.value.scrollable : false))

useSeo({
  title: 'Servis Hizmetlerimiz',
  description:
    'Yaygın yetkili servis ağı, 2 saatlik randevu aralığı, 7/24 çağrı merkezi ve orijinal yedek parça; kurulum, bakım ve onarım için servis talebi oluşturun.',
  path: '/services',
  image: HERO_IMAGE,
})
</script>

<template>
  <article class="services-page">
    <InfoHero
      title="Servis Hizmetlerimiz"
      box-position="end"
      :image="HERO_IMAGE"
      image-alt="Yetkili Servis"
      :image-width="2800"
      :image-height="1085"
    />

    <div class="services-page__body">
      <section class="services-intro" aria-labelledby="services-intro-title">
        <div class="services-intro__text">
          <h2 id="services-intro-title" class="services-intro__title">
            Kurulumdan düzenli bakıma ve onarıma, haftanın 7 günü çağrı merkezinden yerinde servise kadar ürününüzle
            ilgili her konuda servis hizmetlerimizle yanınızdayız!
          </h2>
          <ul class="services-intro__list">
            <li v-for="item in introItems" :key="item" class="services-intro__item">{{ item }}</li>
          </ul>
        </div>
        <BaseButton to="/stores" size="sm-md" class="services-intro__button">Size en yakın yetkili servis</BaseButton>
      </section>

      <section class="services-highlights" aria-labelledby="services-highlights-title">
        <div class="services-highlights__head">
          <h2 id="services-highlights-title" class="visually-hidden">{{ SLIDER_LABEL }}</h2>
          <CarouselControls
            class="services-highlights__controls"
            :class="{ 'services-highlights__controls--idle': controlsIdle }"
            :can-prev="canPrev"
            :can-next="canNext"
            :label="`${SLIDER_LABEL} kaydırma kontrolleri`"
            @prev="slider?.prev()"
            @next="slider?.next()"
          />
        </div>

        <SliderTrack
          ref="slider"
          :ariaLabel="`${SLIDER_LABEL} kaydırıcısı`"
          :per-view="{ mobile: 1, tablet: 2, desktop: 3 }"
          gap="var(--services-card-gap)"
          :show-controls="false"
          progress-variant="thumb"
        >
          <article
            v-for="item in highlights"
            :key="item.id"
            class="service-card"
            :class="{ 'service-card--link': item.cta }"
            :aria-labelledby="`service-card-${item.id}`"
          >
            <BaseImage
              :src="item.image.src"
              alt=""
              :width="item.image.width"
              :height="item.image.height"
              ratio="4/3"
              fit="cover"
              class="service-card__media"
              :class="{ 'service-card__media--framed': item.image.framed }"
            />
            <div class="service-card__body">
              <div class="service-card__text">
                <h3 :id="`service-card-${item.id}`" class="service-card__title">{{ item.title }}</h3>
                <p class="service-card__desc">{{ item.text }}</p>
              </div>
              <BaseButton
                v-if="item.cta"
                :to="item.cta.to"
                variant="outline"
                size="sm-md-wide"
                class="service-card__cta"
                :aria-label="`${item.cta.label}: ${item.title}`"
              >
                {{ item.cta.label }}
              </BaseButton>
            </div>
          </article>
        </SliderTrack>
      </section>

      <section id="servis-talebi" class="services-request" aria-labelledby="services-request-title">
        <div class="services-request__head">
          <h2 id="services-request-title" class="services-request__title">Servis talebi oluşturun</h2>
          <p class="services-request__intro">
            Kurulum, bakım ya da onarım için randevu talebinizi iletin; size verilen kayıt numarasıyla
            <NuxtLink to="/repair" class="services-request__link">onarım takibi</NuxtLink> sayfasından talebinizin
            durumunu izleyebilirsiniz. Bu form bir demodur, gerçek bir servis kaydı oluşturmaz.
          </p>
        </div>
        <ServiceRequestForm class="services-request__form" />
      </section>
    </div>
  </article>
</template>

<style scoped>
/* Profilo bölüm ritmi: beyaz bölüm üstte 48 / 64 / 80px; metin bloğu → slider → form arası 32 / 64 / 80px.
   Sayfa sonu bilgi kartlarıyla arayı (2 × bölüm boşluğu) info layout'u verir. */
.services-page__body {
  --services-section-gap: var(--space-8);
  --services-card-gap: var(--space-4);

  display: flex;
  flex-direction: column;
  gap: var(--services-section-gap);
  padding-top: var(--space-12);
}

/* ---- 1) Metin bloğu: başlık + turuncu noktalı maddeler + düğme ---- */
.services-intro {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: var(--space-6);
  min-width: 0;
}

.services-intro__text {
  min-width: 0;
}

.services-page .services-intro__title {
  margin: 0;
  color: var(--color-text);
  font-size: var(--fs-xl);
  font-weight: var(--fw-semibold);
  line-height: 2rem;
  hyphens: auto;
}

.services-page .services-intro__list {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
  margin: var(--space-2) 0 0;
  padding: 0 0 0 var(--space-5);
  list-style: none;
}

/* Madde imi: 8px turuncu nokta, satırın 8px altından başlar (Profilo arka plan imi) */
.services-page .services-intro__item {
  position: relative;
  margin: 0;
  padding-left: var(--space-4);
  color: var(--color-text);
  font-size: var(--fs-sm);
  line-height: 1.25rem;
}

.services-intro__item::before {
  content: '';
  position: absolute;
  top: var(--space-2);
  left: 0;
  width: 0.5rem;
  height: 0.5rem;
  border-radius: 50%;
  background: var(--color-primary);
}

/* ---- 2) Servis ayrıcalıkları slider'ı ---- */
.services-highlights {
  display: flex;
  flex-direction: column;
  gap: var(--space-6);
  min-width: 0;
}

.services-highlights__head {
  display: flex;
  justify-content: flex-end;
}

.services-highlights__controls--idle {
  visibility: hidden;
}

/* Kartlarla kaydırma çubuğu arası (Profilo): 16px, ≥720 20px, ≥1200 24px, ≥1600 32px */
.services-highlights :deep(.slider-track__footer) {
  margin-top: var(--space-4);
}

.service-card {
  position: relative;
  display: flex;
  flex-direction: column;
  height: 100%;
  min-width: 0;
  overflow: hidden;
  border: 1px solid var(--color-border-soft);
  border-radius: var(--radius-sm);
  background: var(--color-surface);
}

/* Görsel alanı (Profilo): 4:3 kutu, 16:9 ikon çizimi ortalı `cover` ile yanlardan kırpılır (BaseImage ratio="4/3") */
.service-card__media {
  flex-shrink: 0;
}

/* Kenarında 1px gri çerçeve olan çizim: üst/alt çizgi kutunun dışına taşsın diye hafif büyütülür (%3) */
.service-card__media--framed :deep(.base-image__img) {
  transform: scale(1.03);
}

.service-card__body {
  --service-text-gap: var(--space-2);

  display: flex;
  flex: 1 1 auto;
  flex-direction: column;
  align-items: flex-start;
  gap: var(--space-6);
  padding: var(--space-6) var(--space-4);
  transition: background-color var(--transition-fast);
}

.service-card__text {
  display: flex;
  flex-direction: column;
  gap: var(--service-text-gap);
  min-width: 0;
}

.services-page .service-card__title {
  margin: 0;
  color: var(--color-text);
  font-size: var(--fs-xl);
  font-weight: var(--fw-semibold);
  line-height: 2rem;
  text-wrap: balance;
  hyphens: auto;
}

.services-page .service-card__desc {
  margin: 0;
  color: var(--color-text);
  font-size: var(--fs-md);
  line-height: 1.5rem;
}

/* Profilo CTA: çerçeveli düğme (size="sm-md-wide": S, ≥1600 M), kartın altında; kartın tamamı bağlantı (::after örtüsü) */
.services-page .service-card__cta {
  position: static;
  margin-top: auto;
}

.services-page .service-card__cta::after {
  content: '';
  position: absolute;
  inset: 0;
}

@media (hover: hover) {
  .service-card--link:hover .service-card__body {
    background: var(--color-surface-muted);
  }

  .services-page .service-card--link:hover .service-card__cta {
    border-color: var(--btn-border-hover);
    background: var(--btn-bg-hover);
    color: var(--btn-fg-hover);
  }
}

/* ---- 3) Servis talebi formu (klonun işlevsel eki) ---- */
.services-request {
  display: flex;
  flex-direction: column;
  gap: var(--space-6);
  min-width: 0;
  scroll-margin-top: calc(var(--header-height-compact) + var(--space-4));
}

.services-request__head {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
  max-width: 50rem;
}

.services-page .services-request__title {
  margin: 0;
  color: var(--color-text);
  font-size: var(--fs-xl);
  font-weight: var(--fw-semibold);
  line-height: 2rem;
}

.services-page .services-request__intro {
  margin: 0;
  color: var(--color-text);
  font-size: var(--fs-sm);
  line-height: 1.25rem;
}

.services-page .services-request__link {
  color: var(--color-primary);
  text-decoration: underline;
  text-underline-offset: 0.15em;
}

.services-page .services-request__link:hover {
  color: var(--color-primary-dark);
}

.services-request__form {
  max-width: 60rem;
}

@media (min-width: 720px) {
  .services-page__body {
    --services-section-gap: var(--space-16);

    padding-top: var(--space-16);
  }

  .services-highlights {
    gap: var(--space-8);
  }

  .services-highlights :deep(.slider-track__footer) {
    margin-top: var(--space-5);
  }

  .services-request {
    gap: var(--space-8);
  }

  .services-page .services-request__title {
    font-size: var(--fs-2xl);
    line-height: 2.25rem;
  }
}

@media (min-width: 1200px) {
  .services-page__body {
    --services-section-gap: var(--space-20);
    --services-card-gap: var(--space-6);

    padding-top: var(--space-20);
  }

  .services-intro {
    gap: var(--space-8);
  }

  .services-page .services-intro__title {
    font-size: var(--fs-3xl);
    line-height: 2.5rem;
  }

  .services-page .services-intro__list {
    margin-top: var(--space-4);
    padding-left: var(--space-6);
  }

  .services-page .services-intro__item {
    padding-left: var(--space-5);
  }

  .services-highlights {
    gap: var(--space-12);
  }

  .services-highlights :deep(.slider-track__footer) {
    margin-top: var(--space-6);
  }

  .services-page .service-card__title {
    font-size: var(--fs-2xl);
    line-height: 2.25rem;
  }

  .services-request {
    gap: var(--space-12);
  }

  .services-page .services-request__title {
    font-size: var(--fs-3xl);
    line-height: 2.5rem;
  }

  .services-page .services-request__intro {
    font-size: var(--fs-md);
    line-height: 1.5rem;
  }
}

/* ≥1600 (Profilo geniş ekran): madde metni 16/24; kart metin alanı 32/24, metin grubu aralığı 12px, başlık 32/40
   (CTA BaseButton `sm-md-wide` ile 48px M); kartlarla kaydırma çubuğu arası 32px */
@media (min-width: 1600px) {
  .services-page .services-intro__item {
    font-size: var(--fs-md);
    line-height: 1.5rem;
  }

  .services-highlights :deep(.slider-track__footer) {
    margin-top: var(--space-8);
  }

  .service-card__body {
    --service-text-gap: var(--space-3);

    padding: var(--space-8) var(--space-6);
  }

  .services-page .service-card__title {
    font-size: var(--fs-3xl);
    line-height: 2.5rem;
  }
}
</style>
