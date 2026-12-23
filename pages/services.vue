<script setup lang="ts">
/**
 * /services — Servis Hizmetlerimiz (info layout + `infoHero`; routeRules prerender → SSG, dev'de SSR).
 *
 * Statik içerik + istemcide çalışan servis talebi formu (ServiceRequestForm → POST /api/service-requests; SİMÜLASYON).
 * Bölümler: kahraman alanı (token renkleriyle çizilmiş dekoratif sahne: mavi kapsül + servis karoları), giriş ve
 * hızlı eylemler, 6 hizmet kartı (InfoCard), "Nasıl işler?" 4 adım, talep formu + takip/destek paneli, sık sorulanlar.
 * Kurulum / onarım / bakım kartları `?type=` ile formdaki talep türünü önceden seçer. Sayfa sonu bilgi kartlarını info
 * layout'u çizer. Gerçek telefon/adres yoktur: telefon CUSTOMER_SERVICE_PHONE (kurgusal).
 */
import type { IconName } from '~/utils/icons'
import { CUSTOMER_SERVICE_PHONE } from '~/utils/constants'

definePageMeta({ layout: 'info', infoHero: true })

interface ServiceCard {
  icon: IconName
  title: string
  text: string
  to: string
  linkLabel: string
}

interface HowStep {
  icon: IconName
  title: string
  text: string
}

interface FaqEntry {
  id: string
  question: string
  answer: string
}

const breadcrumb = [
  { label: 'Ana Sayfa', to: '/' },
  { label: 'Müşteri Hizmetleri', to: '/customer-service' },
  { label: 'Servis Hizmetlerimiz' },
]

const phoneHref = `tel:${CUSTOMER_SERVICE_PHONE.replace(/\s/g, '')}`

const cards: readonly ServiceCard[] = [
  {
    icon: 'settings',
    title: 'Kurulum',
    text: 'Yeni ürününüz yerine yerleştirilir; su, gaz ve elektrik bağlantıları kontrol edilerek ilk çalıştırması yapılır.',
    to: '/services?type=installation#servis-talebi',
    linkLabel: 'Kurulum talebi oluşturun',
  },
  {
    icon: 'wrench',
    title: 'Arıza ve onarım',
    text: 'Teknisyenlerimiz arızayı yerinde tespit eder; mümkünse onarımı aynı ziyarette tamamlar, gerekirse parçayı sipariş eder.',
    to: '/services?type=repair#servis-talebi',
    linkLabel: 'Onarım talebi oluşturun',
  },
  {
    icon: 'calendar',
    title: 'Periyodik bakım',
    text: 'Filtre temizliği, conta ve hortum kontrolü gibi düzenli bakımlar verimi korur, beklenmedik arızaların önüne geçer.',
    to: '/services?type=maintenance#servis-talebi',
    linkLabel: 'Bakım randevusu alın',
  },
  {
    icon: 'package',
    title: 'Orijinal yedek parça',
    text: 'Onarımlarda yalnızca üretici onaylı yedek parçalar kullanılır; aksesuar ve sarf malzemeleri için de bize yazabilirsiniz.',
    to: '/contact?subject=product#iletisim-formu',
    linkLabel: 'Yedek parça için bize yazın',
  },
  {
    icon: 'shield',
    title: 'Uzatılmış garanti',
    text: 'Yasal garanti süresi bittikten sonra da ürününüzü güvence altında tutan ek garanti seçeneklerini inceleyin.',
    to: '/warranty',
    linkLabel: 'Garanti koşulları',
  },
  {
    icon: 'wifi',
    title: 'Home Connect uzaktan destek',
    text: 'Bağlantılı ürünlerde uzaktan tanılama, bazı arızaların teknisyen gelmeden önce belirlenmesine ve ziyaretin kısalmasına yardımcı olur.',
    to: '/brand/home-connect',
    linkLabel: 'Home Connect’i keşfedin',
  },
]

const steps: readonly HowStep[] = [
  {
    icon: 'file-text',
    title: 'Talebinizi oluşturun',
    text: 'Formu doldurun ya da çağrı merkezimizi arayın; kayıt numaranız hemen oluşturulur.',
  },
  {
    icon: 'phone',
    title: 'Randevunuzu teyit edelim',
    text: 'Ekibimiz 1 iş günü içinde sizi arayarak tercih ettiğiniz gün ve saat aralığını teyit eder.',
  },
  {
    icon: 'wrench',
    title: 'Teknisyen adresinizde',
    text: 'Yetkili teknisyen randevu aralığında gelir, işleme başlamadan önce yapılacakları ve varsa ücreti açıklar.',
  },
  {
    icon: 'check-circle',
    title: 'Süreci takip edin',
    text: 'Kayıt numaranız ve telefonunuzun son 4 hanesiyle Onarım Takibi sayfasından her adımı izleyin.',
  },
]

const faqs: readonly FaqEntry[] = [
  {
    id: 'servis-ucret',
    question: 'Servis ziyareti ücretli mi?',
    answer:
      'Garanti süresi içindeki onarımlarda işçilik ve parça için ücret alınmaz. Garanti dışındaki işlemlerde teknisyen, işleme başlamadan önce tahmini bedeli bildirir; onayınız olmadan işlem yapılmaz.',
  },
  {
    id: 'servis-randevu-degisikligi',
    question: 'Randevumu değiştirebilir miyim?',
    answer:
      'Evet. Randevu teyidi için sizi aradığımızda ya da kayıt numaranızla çağrı merkezimizi arayarak yeni bir gün ve saat aralığı belirleyebilirsiniz.',
  },
  {
    id: 'servis-kayit-numarasi',
    question: 'Kayıt numaramı bulamıyorum, ne yapmalıyım?',
    answer:
      'Çağrı merkezimiz, talepte kullandığınız telefon numarasıyla kaydınızı bulabilir. Numaranızı not almayı unuttuysanız bizi aramanız yeterli.',
  },
  {
    id: 'servis-kurulum-hazirlik',
    question: 'Kurulum öncesinde nelere dikkat etmeliyim?',
    answer:
      'Ürünün yerleşeceği alanı boşaltın; su, gaz ve elektrik bağlantı noktalarının erişilebilir olduğundan emin olun. Ambalajı teknisyen gelmeden açmanız gerekmez.',
  },
]

useSeo({
  title: 'Servis Hizmetlerimiz',
  description:
    'Kurulum, arıza ve onarım, periyodik bakım ve yedek parça için online servis talebi oluşturun; kayıt numaranızla onarım durumunu takip edin.',
  path: '/services',
})
</script>

<template>
  <article class="info-page services-page">
    <InfoHero title="Servis Hizmetlerimiz">
      <div class="services-hero-art">
        <span class="services-hero-art__pill" />
        <span class="services-hero-art__ring" />
        <span class="services-hero-art__tiles">
          <span class="services-hero-art__tile">
            <BaseIcon name="wrench" size="5em" :stroke-width="1.5" />
          </span>
          <span class="services-hero-art__tile services-hero-art__tile--light">
            <BaseIcon name="calendar" size="4.75em" :stroke-width="1.5" />
          </span>
          <span class="services-hero-art__tile services-hero-art__tile--brand">
            <BaseIcon name="shield" size="5em" :stroke-width="1.5" />
          </span>
          <span class="services-hero-art__tile">
            <BaseIcon name="settings" size="5em" :stroke-width="1.5" />
          </span>
        </span>
      </div>
    </InfoHero>

    <Breadcrumb :items="breadcrumb" class="info-page__breadcrumb" />

    <section class="services-intro" aria-labelledby="services-intro-title">
      <h2 id="services-intro-title" class="services-page__title">Ürününüz ilk günkü gibi çalışsın</h2>
      <p class="services-intro__lead">
        Kurulumdan periyodik bakıma, arıza onarımından orijinal yedek parçaya kadar tüm servis ihtiyaçlarınız için
        yetkili servis ekiplerimiz yanınızda. Talebinizi birkaç dakikada oluşturun, randevunuzu biz teyit edelim.
      </p>
      <div class="services-intro__actions">
        <BaseButton to="/services#servis-talebi" icon-left="calendar" aria-current="false">Servis talebi oluşturun</BaseButton>
        <BaseButton to="/repair" variant="outline" icon-left="search">Onarım durumunu sorgulayın</BaseButton>
      </div>
    </section>

    <section class="services-page__section" aria-labelledby="services-cards-title">
      <h2 id="services-cards-title" class="services-page__title">Hizmetlerimiz</h2>
      <ul class="services-cards">
        <li v-for="card in cards" :key="card.title" class="services-cards__item">
          <InfoCard
            :icon="card.icon"
            :title="card.title"
            :text="card.text"
            :to="card.to"
            :link-label="card.linkLabel"
            :same-page="card.to.startsWith('/services')"
            class="services-cards__card"
          />
        </li>
      </ul>
    </section>

    <section class="services-page__section" aria-labelledby="services-how-title">
      <h2 id="services-how-title" class="services-page__title">Nasıl işler?</h2>
      <ol class="services-steps">
        <li v-for="(step, index) in steps" :key="step.title" class="services-steps__item">
          <span class="services-steps__marker" aria-hidden="true">
            <BaseIcon :name="step.icon" :size="22" :stroke-width="1.75" />
          </span>
          <span class="services-steps__number" aria-hidden="true">{{ index + 1 }}. adım</span>
          <h3 class="services-steps__title">{{ step.title }}</h3>
          <p class="services-steps__text">{{ step.text }}</p>
        </li>
      </ol>
    </section>

    <div class="services-page__request">
      <section id="servis-talebi" class="services-page__form" aria-labelledby="services-form-title">
        <h2 id="services-form-title" class="services-page__title">Servis talebi oluşturun</h2>
        <p class="services-page__form-intro">
          Talep türünü ve ürün grubunu seçin, size uygun gün ve saat aralığını belirtin. Kaydınız oluşturulduğunda
          verilen numarayla talebinizi Onarım Takibi sayfasından izleyebilirsiniz.
        </p>
        <ServiceRequestForm class="services-page__form-body" />
      </section>

      <section class="services-help" aria-labelledby="services-help-title">
        <h2 id="services-help-title" class="services-help__title">Takip ve destek</h2>

        <div class="services-help__block">
          <h3 class="services-help__heading">
            <BaseIcon name="search" :size="20" class="services-help__icon" />
            Onarım durumunu sorgulayın
          </h3>
          <p class="services-help__text">
            Mevcut talebinizin hangi aşamada olduğunu kayıt numaranız ve telefonunuzun son 4 hanesiyle görün.
          </p>
          <BaseButton to="/repair" variant="outline" icon-right="arrow-right" class="services-help__cta">
            Onarım Takibi
          </BaseButton>
        </div>

        <div class="services-help__block">
          <h3 class="services-help__heading">
            <BaseIcon name="headset" :size="20" class="services-help__icon" />
            Telefonla servis kaydı
          </h3>
          <p class="services-help__text">
            <a :href="phoneHref" class="services-help__phone">{{ CUSTOMER_SERVICE_PHONE }}</a>
          </p>
          <p class="services-help__text services-help__text--muted">
            Servis randevuları pazartesiden cumartesiye verilir; pazar günleri randevu yapılmaz. Tercihiniz resmî tatile
            denk gelirse ekibimiz teyit aramasında size yeni bir gün önerir.
          </p>
        </div>

        <div class="services-help__block">
          <h3 class="services-help__heading">
            <BaseIcon name="shield" :size="20" class="services-help__icon" />
            Garanti kapsamı
          </h3>
          <p class="services-help__text">
            Garanti süresindeki onarımlarda işçilik ve parça için ücret alınmaz. Ayrıntılar için
            <NuxtLink to="/warranty">Garanti Koşulları</NuxtLink> sayfasına göz atın.
          </p>
        </div>
      </section>
    </div>

    <section class="services-page__section" aria-labelledby="services-faq-title">
      <h2 id="services-faq-title" class="services-page__title">Sık sorulanlar</h2>
      <div class="services-faq">
        <AccordionItem v-for="faq in faqs" :id="faq.id" :key="faq.id" :title="faq.question" :heading-level="3">
          <p>{{ faq.answer }}</p>
        </AccordionItem>
      </div>
      <p class="info-page__muted">
        Aradığınız yanıtı bulamadıysanız <NuxtLink to="/faq">Sıkça Sorulan Sorular</NuxtLink> sayfasına bakın ya da
        <NuxtLink to="/contact#iletisim-formu">bize yazın</NuxtLink>.
      </p>
    </section>

    <AlertBox :live="false" variant="info" title="Demo bilgilendirmesi" class="services-page__note">
      Bu sayfa eğitim amaçlı bir klon projenin parçasıdır: servis talepleri yalnızca simüle edilir, gerçek bir teknisyen
      yönlendirilmez, e-posta veya SMS gönderilmez. Kayıtlar demo API'sinin belleğinde tutulur ve sunucu yeniden
      başladığında silinir.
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

.info-page__muted {
  margin-top: var(--space-5);
  color: var(--color-text-secondary);
  font-size: var(--fs-sm);
}

.services-page .services-page__title {
  margin: 0;
  font-size: var(--fs-xl);
  font-weight: var(--fw-semibold);
  line-height: var(--lh-tight);
}

.services-page__section {
  margin-top: var(--space-12);
}

.services-page__note {
  margin-top: var(--space-12);
}

/* ---- Kahraman alanı çizimi (InfoHero varsayılan slotu; ölçüler em → genişliğe göre ölçeklenir) ---- */
.services-hero-art {
  position: absolute;
  inset: 0;
  font-size: clamp(0.5rem, 1.12vw, 1rem);
}

/* Sağ üstten sola alçalan mavi kapsül (karoların arkasında) */
.services-hero-art__pill {
  position: absolute;
  top: 9em;
  right: -16em;
  width: 64em;
  height: 19em;
  border-radius: var(--radius-pill);
  background: var(--color-brand);
  transform: rotate(-24deg);
  transform-origin: 100% 50%;
}

/* Kapsülün ucunda ince turuncu halka */
.services-hero-art__ring {
  position: absolute;
  top: 4.5em;
  right: 33em;
  width: 7em;
  height: 7em;
  border: 1.25em solid var(--color-primary);
  border-radius: 50%;
}

.services-hero-art__tiles {
  position: absolute;
  top: 7em;
  right: 9em;
  display: grid;
  grid-template-columns: repeat(2, 10.5em);
  gap: 1em;
}

.services-hero-art__tile {
  display: grid;
  place-items: center;
  width: 10.5em;
  height: 10.5em;
  border-radius: 0.5em;
  background: var(--color-primary);
  color: var(--color-brand);
  box-shadow:
    inset -0.9em -0.6em 0 color-mix(in srgb, var(--color-primary) 82%, var(--color-text)),
    0.6em 0.8em 1.6em color-mix(in srgb, var(--color-text) 22%, transparent);
}

.services-hero-art__tile--light {
  background: var(--color-surface);
  color: var(--color-primary);
  box-shadow:
    inset -0.9em -0.6em 0 color-mix(in srgb, var(--color-surface) 88%, var(--color-text)),
    0.6em 0.8em 1.6em color-mix(in srgb, var(--color-text) 22%, transparent);
  transform: translateY(1.5em);
}

.services-hero-art__tile--brand {
  background: var(--color-brand-dark);
  color: var(--color-text-inverse);
  box-shadow:
    inset -0.9em -0.6em 0 color-mix(in srgb, var(--color-brand-dark) 80%, var(--color-text)),
    0.6em 0.8em 1.6em color-mix(in srgb, var(--color-text) 22%, transparent);
}

.services-hero-art__tiles > :nth-child(4) {
  transform: translateY(1.5em);
}

/* ---- Giriş ---- */
.services-intro {
  margin-top: var(--space-8);
}

.services-page .services-intro__lead {
  max-width: 48rem;
  margin: var(--space-4) 0 0;
  color: var(--color-text-secondary);
  font-size: var(--fs-md);
  line-height: var(--lh-normal);
}

.services-intro__actions {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-3);
  margin-top: var(--space-6);
}

/* ---- Hizmet kartları ---- */
.services-page .services-cards {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: var(--space-4);
  margin: var(--space-5) 0 0;
  padding: 0;
  list-style: none;
}

.services-page .services-cards__item {
  display: flex;
  min-width: 0;
  margin: 0;
}

.services-cards .services-cards__card {
  flex: 1;
  background: var(--color-surface-alt);
}

.services-cards :deep(.info-card__title),
.services-cards :deep(.info-card__text) {
  margin: 0;
}

.services-cards :deep(.info-card:not(:hover) .info-card__link) {
  text-decoration: none;
}

/* ---- Nasıl işler? ---- */
.services-page .services-steps {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: var(--space-6);
  margin: var(--space-6) 0 0;
  padding: 0;
  list-style: none;
}

.services-page .services-steps__item {
  position: relative;
  display: grid;
  grid-template-columns: 3rem minmax(0, 1fr);
  grid-template-rows: auto auto auto;
  column-gap: var(--space-4);
  margin: 0;
}

/* Adımları birleştiren çizgi (mobil: dikey) */
.services-steps__item:not(:last-child)::after {
  content: '';
  position: absolute;
  top: 3.5rem;
  bottom: calc(-1 * var(--space-6) + 0.5rem);
  left: calc(1.5rem - 1px);
  width: 2px;
  border-radius: 2px;
  background: var(--color-border-blue);
}

.services-steps__marker {
  display: inline-flex;
  grid-row: 1 / span 3;
  align-items: center;
  justify-content: center;
  width: 3rem;
  height: 3rem;
  border-radius: 50%;
  background: var(--color-brand);
  color: var(--color-text-inverse);
}

.services-steps__number {
  color: var(--color-primary-strong);
  font-size: var(--fs-xs);
  font-weight: var(--fw-bold);
  letter-spacing: 0.04em;
  text-transform: uppercase;
}

.services-page .services-steps__title {
  margin: var(--space-1) 0 0;
  font-size: var(--fs-lg);
  font-weight: var(--fw-semibold);
  line-height: var(--lh-tight);
}

.services-page .services-steps__text {
  margin: var(--space-2) 0 0;
  color: var(--color-text-secondary);
  font-size: var(--fs-sm);
  line-height: var(--lh-normal);
}

/* ---- Form + destek paneli ---- */
.services-page__request {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: var(--space-10);
  align-items: start;
  margin-top: var(--space-12);
}

.services-page__form {
  min-width: 0;
  scroll-margin-top: calc(var(--header-height-compact) + var(--space-4));
}

.services-page .services-page__form-intro {
  max-width: 48rem;
  margin: var(--space-4) 0 0;
}

.services-page__form-body {
  margin-top: var(--space-6);
}

.services-help {
  display: flex;
  flex-direction: column;
  gap: var(--space-5);
  padding: var(--space-5);
  border-radius: var(--radius-sm);
  background: var(--color-surface-alt);
}

.services-page .services-help__title {
  margin: 0;
  font-size: var(--fs-lg);
  font-weight: var(--fw-semibold);
  line-height: var(--lh-tight);
}

.services-help__block {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: var(--space-2);
  padding-top: var(--space-5);
  border-top: 1px solid var(--color-border-blue);
}

.services-page .services-help__heading {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  margin: 0;
  font-size: var(--fs-md);
  font-weight: var(--fw-semibold);
  line-height: var(--lh-tight);
}

.services-help__icon {
  flex-shrink: 0;
  color: var(--color-primary-strong);
}

.services-page .services-help__text {
  margin: 0;
  font-size: var(--fs-sm);
  line-height: var(--lh-normal);
}

.services-page .services-help__text--muted {
  color: var(--color-text-secondary);
}

.services-page .services-help__phone {
  color: var(--color-brand);
  font-size: var(--fs-lg);
  font-weight: var(--fw-semibold);
  white-space: nowrap;
}

.services-help__cta {
  margin-top: var(--space-2);
}

/* ---- SSS ---- */
.services-faq {
  margin-top: var(--space-4);
  border-top: 1px solid var(--color-border);
}

.services-faq :deep(.accordion-item__heading) {
  margin: 0;
}

.services-faq :deep(.accordion-item__content p) {
  margin: 0;
}

@media (min-width: 720px) {
  .services-page .services-page__title {
    font-size: var(--fs-2xl);
  }

  .services-page__section,
  .services-page__request {
    margin-top: var(--space-16);
  }

  .services-intro {
    margin-top: var(--space-10);
  }

  .services-page .services-intro__lead {
    font-size: var(--fs-lg);
  }

  .services-page .services-cards {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: var(--space-5);
  }

  .services-page .services-steps {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: var(--space-8) var(--space-6);
  }

  .services-steps__item:not(:last-child)::after {
    content: none;
  }

  .services-help {
    padding: var(--space-6);
  }
}

@media (min-width: 1200px) {
  .services-page .services-page__title {
    font-size: var(--fs-3xl);
  }

  .services-page__section,
  .services-page__request {
    margin-top: var(--space-20);
  }

  .services-page .services-cards {
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: var(--space-6);
  }

  /* 4 adım yan yana: numaralı daire üstte, aralarında yatay çizgi */
  .services-page .services-steps {
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: var(--space-8);
  }

  .services-page .services-steps__item {
    grid-template-columns: minmax(0, 1fr);
    grid-template-rows: none;
    align-content: start;
  }

  .services-steps__marker {
    grid-row: auto;
    margin-bottom: var(--space-4);
  }

  .services-steps__item:not(:last-child)::after {
    content: '';
    top: calc(1.5rem - 1px);
    right: calc(-1 * var(--space-8) + var(--space-2));
    bottom: auto;
    left: calc(3rem + var(--space-2));
    width: auto;
    height: 2px;
  }

  /* Form solda geniş sütun, destek paneli sağda (yapışkan) */
  .services-page__request {
    grid-template-columns: minmax(0, 3fr) minmax(0, 2fr);
    gap: var(--space-12);
  }

  .services-help {
    position: sticky;
    top: calc(var(--header-height-compact) + var(--space-6));
  }
}
</style>
