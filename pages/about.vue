<script setup lang="ts">
/**
 * /about — Profilo Dünyası (info layout + `infoHero`; routeRules prerender → SSG, dev'de SSR). Statik içerik, veri çekmez.
 * Profilo deseni: header'ın altında tam genişlik görsel + sol altta başlık kutusu (InfoHero), ardından görsel/metin
 * dönüşümlü satırlar (hikâye, sürdürülebilir üretim), kısa tarihçe zaman çizelgesi, değerler kartları ve eğitim amaçlı
 * klon notu. Sayfa sonu bilgi kartlarını (InfoCardsSection) info layout'u çizer.
 * Metinler özgündür; tarihçe genel bir özettir (temsilî), Profilo/BSH'nin resmî kurumsal metni değildir.
 */
import type { IconName } from '~/utils/icons'

definePageMeta({ layout: 'info', infoHero: true })

const HERO_IMAGE = '/images/banners/hero-camasir-2.webp'

interface TimelineEntry {
  era: string
  title: string
  text: string
}

interface ValueCard {
  icon: IconName
  title: string
  text: string
}

const breadcrumb = [{ label: 'Ana Sayfa', to: '/' }, { label: 'Profilo Dünyası' }]

const timeline: readonly TimelineEntry[] = [
  {
    era: 'İlk yıllar',
    title: 'Evlere giren ilk ürünler',
    text: 'Ev işlerini kolaylaştıran ilk ürünlerle Türkiye’deki evlere girildi. Sağlam ve uzun ömürlü olma iddiası, daha o günlerden markanın en bilinen özelliği oldu.',
  },
  {
    era: 'Büyüme dönemi',
    title: 'Ürün ailesi genişliyor',
    text: 'Çamaşır makinesi, buzdolabı ve fırın gibi temel ürünlerde geniş bir aile oluştu; satış noktaları ve servis ağı ülkenin dört bir yanına yayıldı.',
  },
  {
    era: '1995',
    title: 'BSH ailesine katılım',
    text: 'BSH Ev Aletleri grubunun bir parçası olunmasıyla Avrupa’nın köklü ev aletleri üreticilerinden birinin üretim, kalite ve Ar-Ge birikimi Profilo ürünlerine taşındı.',
  },
  {
    era: '2000’ler',
    title: 'Verimlilik ve ankastre çözümler',
    text: 'Enerji ve su tüketimini azaltan modeller ile sessiz çalışma öne çıktı; ankastre fırın, ocak ve davlumbazlarla mutfaklara bütünlüklü çözümler sunuldu.',
  },
  {
    era: '2010’lar',
    title: 'Akıllı ve geniş hacimli ürünler',
    text: 'İnverter motorlar, geniş hacimli buzdolapları ve uzaktan takip edilebilen bağlantılı cihazlar ürün yelpazesine eklendi.',
  },
  {
    era: 'Bugün',
    title: 'Evin her köşesinde',
    text: 'Beyaz eşyadan klimaya, ankastreden Türk kahvesi makinesine uzanan ürünler; yetkili satıcı ve servis ağıyla kurulumdan bakıma kadar her adımda destek.',
  },
]

const values: readonly ValueCard[] = [
  {
    icon: 'shield',
    title: 'Dayanıklılık',
    text: 'Ürünlerimizi yıllarca sorunsuz çalışacak şekilde tasarlıyor; uzun ömürlü parçalar ve titiz dayanıklılık testleriyle destekliyoruz.',
  },
  {
    icon: 'check-circle',
    title: 'Kolay kullanım',
    text: 'Anlaşılır kontrol panelleri, gerçekten işe yarayan programlar ve sade tasarımlarla ev işlerini herkes için kolaylaştırıyoruz.',
  },
  {
    icon: 'wrench',
    title: 'Satış sonrasında da yanınızda',
    text: 'Yetkili satıcı ve yetkili servis ağımızla teslimattan kuruluma, bakımdan onarıma kadar her adımda destek veriyoruz.',
  },
  {
    icon: 'leaf',
    title: 'Gelecek için sorumluluk',
    text: 'Enerji ve su tasarrufu sağlayan ürünler geliştirerek hem aile bütçesine hem de doğaya katkı sağlamayı hedefliyoruz.',
  },
]

useSeo({
  title: 'Profilo Dünyası',
  description:
    'Dayanıklı ev aletlerinin hikâyesi: kısa tarihçe, değerlerimiz, sürdürülebilir üretim yaklaşımımız ve yetkili satıcı ağımız.',
  path: '/about',
  image: HERO_IMAGE,
})
</script>

<template>
  <article class="info-page about-page">
    <InfoHero
      title="Profilo Dünyası"
      :image="HERO_IMAGE"
      image-alt="Çamaşır odasında üst üste yerleştirilmiş kurutma ve çamaşır makinesini kullanan genç bir çift"
      image-position="58% 50%"
    />

    <Breadcrumb :items="breadcrumb" class="info-page__breadcrumb" />

    <section class="about-row" aria-labelledby="about-story-title">
      <div class="about-row__text">
        <h2 id="about-story-title" class="about-row__title">Dayanıklı ev aletlerinin hikâyesi</h2>
        <p>
          Profilo, yıllardır “uzun yıllar kullanılacak bir ev aleti” fikrinin peşinde. Bir çamaşır makinesinin ya da
          buzdolabının ailenin bir parçası hâline geldiğini biliyor; bu yüzden ürünlerimizi yalnızca ilk gün değil,
          yıllar sonra da aynı güvenle çalışacak şekilde tasarlıyoruz.
        </p>
        <p>
          Bugün beyaz eşyadan ankastre ürünlere, klimalardan küçük ev aletlerine uzanan geniş bir yelpazede; mutfakta,
          çamaşır odasında ve yaşam alanlarında günlük işleri kolaylaştıran çözümler sunuyoruz.
        </p>
        <BaseButton to="/products" class="about-row__cta">Ürünleri keşfedin</BaseButton>
      </div>
      <BaseImage
        src="/images/lifestyle/buzdolabi-xxl.webp"
        alt="Geniş hacimli buzdolabına alışveriş poşetinden sebze ve meyve yerleştiren bir çift"
        ratio="16/9"
        :width="800"
        :height="450"
        class="about-row__media"
      />
    </section>

    <section class="about-row about-row--reverse" aria-labelledby="about-sustainability-title">
      <div class="about-row__text">
        <h2 id="about-sustainability-title" class="about-row__title">Sürdürülebilir üretim</h2>
        <p>
          Bir ev aletinin çevreye etkisi, fabrikadan çıktığı günden çok kullanıldığı yıllar boyunca ortaya çıkar. Bu
          nedenle tasarım masasındaki ilk sorumuz, ürünün ömrü boyunca ne kadar enerji ve su harcayacağıdır.
        </p>
        <ul class="about-page__checklist">
          <li>Yüksek enerji sınıfındaki modellerle daha düşük elektrik tüketimi</li>
          <li>Yük miktarını algılayıp su ve süreyi ayarlayan akıllı programlar</li>
          <li>Geri dönüştürülebilir ambalaj malzemeleri ve azaltılmış plastik kullanımı</li>
          <li>Uzun süre bulunabilen yedek parçalarla onarılabilir ürünler</li>
        </ul>
      </div>
      <BaseImage
        src="/images/lifestyle/camasir-2.webp"
        alt="Renkli katlanmış havlu yığını ve hasır sepetin yanında beyaz çamaşır makinesi"
        ratio="16/9"
        :width="800"
        :height="450"
        class="about-row__media"
      />
    </section>

    <section class="about-page__section" aria-labelledby="about-history-title">
      <h2 id="about-history-title" class="about-page__section-title">Kısa tarihçe</h2>
      <p class="about-page__section-intro">
        Türkiye’nin evlerinde nesiller boyu yer alan bir markanın yolculuğundan öne çıkan duraklar:
      </p>
      <ol class="about-timeline">
        <li v-for="entry in timeline" :key="entry.era" class="about-timeline__item">
          <span class="about-timeline__marker" aria-hidden="true" />
          <p class="about-timeline__era">{{ entry.era }}</p>
          <h3 class="about-timeline__title">{{ entry.title }}</h3>
          <p class="about-timeline__text">{{ entry.text }}</p>
        </li>
      </ol>
      <p class="about-page__footnote">
        Tarihçe genel bir özet olarak hazırlanmıştır; dönem adları ve ayrıntılar temsilîdir.
      </p>
    </section>

    <section class="about-page__section" aria-labelledby="about-values-title">
      <h2 id="about-values-title" class="about-page__section-title">Değerlerimiz</h2>
      <ul class="about-values">
        <li v-for="value in values" :key="value.title" class="about-values__item">
          <BaseIcon :name="value.icon" :size="32" :stroke-width="1.5" class="about-values__icon" />
          <h3 class="about-values__title">{{ value.title }}</h3>
          <p class="about-values__text">{{ value.text }}</p>
        </li>
      </ul>
    </section>

    <AlertBox :live="false" variant="info" title="Bu site eğitim amaçlı bir klondur" class="about-page__note">
      <p>
        Bu sayfa ve sitenin tamamı, Web Programlama dersi kapsamında hazırlanmış yayımlanmayan bir arayüz çalışmasıdır.
        Profilo veya BSH ile resmî bir bağlantısı yoktur; satış yapılmaz, siparişler ve ödemeler yalnızca simüle edilir.
        Metinler özgün olarak yazılmış, ürün görselleri ders yürütücüsünün izniyle kullanılmıştır.
      </p>
    </AlertBox>
  </article>
</template>

<style scoped>
/* ---- Ortak bilgi sayfası parçaları (info layout .prose alanı içinde) ---- */
.info-page {
  min-width: 0;
}

.info-page__breadcrumb {
  margin-top: var(--space-4);
}

.info-page__breadcrumb :deep(.breadcrumb__list) {
  margin: 0;
  padding-left: 0;
}

.info-page__breadcrumb :deep(.breadcrumb__item) {
  margin-top: 0;
}

.info-page__breadcrumb :deep(a) {
  text-decoration: none;
}

/* ---- Görsel + metin satırları (Profilo: 2 eşit sütun, 16/9 görsel; mobilde görsel üstte) ---- */
.about-row {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: var(--space-6);
  align-items: start;
  margin-top: var(--space-10);
}

.about-row__media {
  order: -1;
}

.about-row .about-row__title {
  margin: 0;
  font-size: var(--fs-xl);
  font-weight: var(--fw-semibold);
  line-height: var(--lh-tight);
}

.about-row__text > p {
  margin-top: var(--space-4);
}

.about-row__cta {
  margin-top: var(--space-6);
}

.about-page__checklist {
  margin: var(--space-4) 0 0;
  padding: 0;
  list-style: none;
}

.about-page__checklist > li {
  position: relative;
  margin: 0;
  padding-left: var(--space-8);
}

.about-page__checklist > li + li {
  margin-top: var(--space-2);
}

.about-page__checklist > li::before {
  content: '';
  position: absolute;
  top: 0.45em;
  left: var(--space-1);
  width: 0.875rem;
  height: 0.5rem;
  border-bottom: 2px solid var(--color-primary);
  border-left: 2px solid var(--color-primary);
  transform: rotate(-45deg);
}

/* ---- Bölümler ---- */
.about-page__section {
  margin-top: var(--space-12);
}

.about-page__section .about-page__section-title {
  margin: 0;
  font-size: var(--fs-xl);
}

.about-page__section-intro {
  margin-top: var(--space-3);
  color: var(--color-text-secondary);
}

.about-page__footnote {
  margin-top: var(--space-4);
  color: var(--color-text-muted);
  font-size: var(--fs-sm);
}

/* ---- Zaman çizelgesi ---- */
.about-timeline {
  position: relative;
  margin: var(--space-6) 0 0;
  padding: 0;
  list-style: none;
}

.about-timeline__item {
  position: relative;
  margin: 0;
  padding: 0 0 var(--space-6) var(--space-8);
}

/* Dikey çizgi: noktadan bir sonraki maddeye */
.about-timeline__item::before {
  content: '';
  position: absolute;
  top: 0.75rem;
  bottom: 0;
  left: 0.4375rem;
  width: 2px;
  background: var(--color-border-blue);
}

.about-timeline__item:last-child {
  padding-bottom: 0;
}

.about-timeline__item:last-child::before {
  display: none;
}

.about-timeline__marker {
  position: absolute;
  top: 0.3125rem;
  left: 0;
  width: 1rem;
  height: 1rem;
  border: 3px solid var(--color-primary);
  border-radius: 50%;
  background: var(--color-surface);
}

.about-timeline__era {
  margin: 0;
  color: var(--color-primary-strong);
  font-size: var(--fs-sm);
  font-weight: var(--fw-bold);
  letter-spacing: 0.02em;
  text-transform: uppercase;
}

.about-timeline .about-timeline__title {
  margin: var(--space-1) 0 0;
  font-size: var(--fs-lg);
  font-weight: var(--fw-semibold);
  line-height: var(--lh-tight);
}

.about-timeline__text {
  max-width: 42rem;
  margin: var(--space-2) 0 0;
  color: var(--color-text-secondary);
}

/* ---- Değer kartları ---- */
.about-values {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: var(--space-4);
  margin: var(--space-6) 0 0;
  padding: 0;
  list-style: none;
}

.about-values__item {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
  margin: 0;
  padding: var(--space-6) var(--space-5);
  border-radius: var(--radius-sm);
  background: var(--color-surface-alt);
}

.about-values__icon {
  color: var(--color-primary);
}

.about-values .about-values__title {
  margin: var(--space-2) 0 0;
  font-size: var(--fs-lg);
  font-weight: var(--fw-semibold);
  line-height: var(--lh-tight);
}

.about-values__text {
  margin: 0;
  color: var(--color-text-secondary);
  font-size: var(--fs-sm);
  line-height: var(--lh-normal);
}

/* ---- Not ---- */
.about-page__note {
  margin-top: var(--space-12);
}

@media (min-width: 720px) {
  .about-row {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    margin-top: var(--space-16);
  }

  /* Metin solda, görsel sağda; --reverse satırda görsel solda */
  .about-row__media {
    order: 0;
  }

  .about-row--reverse .about-row__media {
    order: -1;
  }

  .about-row__text {
    padding-inline-end: var(--space-6);
  }

  .about-row--reverse .about-row__text {
    padding-inline: var(--space-6) 0;
  }

  .about-row .about-row__title {
    font-size: var(--fs-2xl);
  }

  .about-page__section {
    margin-top: var(--space-16);
  }

  .about-page__section .about-page__section-title {
    font-size: var(--fs-2xl);
  }

  .about-values {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (min-width: 1200px) {
  .about-row,
  .about-page__section {
    margin-top: var(--space-20);
  }

  .about-row .about-row__title,
  .about-page__section .about-page__section-title {
    font-size: var(--fs-3xl);
  }

  .about-values {
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: var(--space-6);
  }
}
</style>
