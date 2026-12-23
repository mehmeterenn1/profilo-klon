<script setup lang="ts">
/**
 * /customer-satisfaction — Müşteri Memnuniyeti Politikası (info layout; routeRules prerender → SSG, dev'de SSR). Statik içerik.
 * İlkeler (6 kart), talep/şikâyet süreci (numaralı adımlar), hizmet taahhütleri tablosu ve iletişim kanalları.
 * Taahhüt süreleri diğer bilgi sayfalarıyla tutarlıdır: yazılı başvuruya ilk yanıt 2 iş günü (/contact), garanti içi
 * onarım en fazla 20 iş günü (/warranty), ücret iadesi kontrolden sonra 3 iş günü (/returns), KVKK başvurusu 30 gün (/privacy).
 * Metin özgündür; telefon CUSTOMER_SERVICE_PHONE (kurgusal).
 */
import type { IconName } from '~/utils/icons'
import { CUSTOMER_SERVICE_PHONE } from '~/utils/constants'

definePageMeta({ layout: 'info' })

interface Principle {
  icon: IconName
  title: string
  text: string
}

interface ProcessStep {
  title: string
  text: string
}

interface CommitmentRow {
  topic: string
  target: string
}

interface Channel {
  icon: IconName
  title: string
  text: string
  linkLabel: string
  to?: string
  href?: string
}

const breadcrumb = [{ label: 'Ana Sayfa', to: '/' }, { label: 'Müşteri Memnuniyeti Politikası' }]

const phoneHref = `tel:${CUSTOMER_SERVICE_PHONE.replace(/\s/g, '')}`

const principles: readonly Principle[] = [
  {
    icon: 'headset',
    title: 'Erişilebilirlik',
    text: 'Bize telefonla, yazılı olarak ya da çevrim içi formlarla ulaşabilirsiniz. Kanallarımızı herkesin rahatça kullanabileceği sadelikte tutar, desteğe ihtiyaç duyan müşterilerimize öncelik veririz.',
  },
  {
    icon: 'eye',
    title: 'Şeffaflık',
    text: 'Talebinizin hangi aşamada olduğunu, olası ücretleri ve tahmini süreleri işlemden önce açıkça paylaşır; verdiğimiz bilgileri yazılı olarak da teyit ederiz.',
  },
  {
    icon: 'clock',
    title: 'Hızlı çözüm',
    text: 'Taleplerinizi mümkün olduğunca ilk temasta sonuçlandırır, sonuçlandıramadıklarımızı sorumlu ekibe vakit kaybetmeden aktarırız.',
  },
  {
    icon: 'lock',
    title: 'Gizlilik',
    text: 'Paylaştığınız kişisel bilgileri yalnızca talebinizi çözmek için kullanır, KVKK’ya uygun şekilde korur ve gereğinden uzun saklamayız.',
  },
  {
    icon: 'check-circle',
    title: 'Adil ve saygılı yaklaşım',
    text: 'Her başvuruyu aynı özenle, tarafsız ve nazik bir dille değerlendirir; verdiğimiz kararların gerekçesini açıklarız.',
  },
  {
    icon: 'refresh',
    title: 'Sürekli iyileştirme',
    text: 'Şikâyet ve önerilerinizi düzenli olarak inceler; ürünlerimizi, süreçlerimizi ve ekiplerimizin eğitimini bu geri bildirimlerle geliştiririz.',
  },
]

const steps: readonly ProcessStep[] = [
  {
    title: 'Başvurunuzu kaydediyoruz',
    text: 'Hangi kanaldan ulaşırsanız ulaşın başvurunuz kayda alınır ve size bir talep numarası verilir. Sonraki görüşmelerde bilgilerinizi yeniden anlatmanız gerekmez.',
  },
  {
    title: 'Ön değerlendirme yapıyoruz',
    text: 'Başvurunuz konusuna göre ilgili ekibe yönlendirilir. Gaz kokusu, su kaçağı ya da kıvılcım gibi güvenlik riski taşıyan durumlar her zaman öncelikle ele alınır.',
  },
  {
    title: 'İnceliyor ve çözüyoruz',
    text: 'Gerekirse yetkili servis, lojistik ya da ödeme ekipleriyle birlikte çalışırız; servis ziyareti gerekiyorsa sizin için uygun bir randevu planlarız.',
  },
  {
    title: 'Sonucu bildiriyoruz',
    text: 'Ulaştığımız sonucu ve gerekçesini size açıkça iletir, varsa yapmanız gereken işlemleri adım adım anlatırız.',
  },
  {
    title: 'Görüşünüzü alıyoruz',
    text: 'Talebiniz kapandıktan sonra kısa bir memnuniyet anketiyle deneyiminizi değerlendirmenizi rica eder, sonuçları iyileştirme çalışmalarımızda kullanırız.',
  },
]

const commitments: readonly CommitmentRow[] = [
  { topic: 'Çağrı merkezine ulaşma', target: 'Hafta içi 08.00–22.00, hafta sonu 09.00’dan itibaren canlı destek' },
  { topic: 'Yazılı başvurulara (e-posta, iletişim formu) ilk yanıt', target: 'En geç 2 iş günü içinde' },
  { topic: 'Garanti kapsamındaki onarımın tamamlanması', target: 'Servise bildirimden itibaren en fazla 20 iş günü' },
  { topic: 'İade edilen ürünün ücret iadesinin başlatılması', target: 'Ürün kontrolünden sonra 3 iş günü içinde' },
  { topic: 'Kişisel verilere ilişkin (KVKK) başvurular', target: 'En geç 30 gün içinde, ücretsiz' },
]

const channels: readonly Channel[] = [
  {
    icon: 'headset',
    title: 'Çağrı merkezi',
    text: 'Hafta içi 08.00–22.00, hafta sonu 09.00’dan itibaren sorularınızı yanıtlıyoruz.',
    linkLabel: CUSTOMER_SERVICE_PHONE,
    href: phoneHref,
  },
  {
    icon: 'mail',
    title: 'Öneri ve şikâyet formu',
    text: 'Görüşlerinizi yazılı olarak iletin; en geç 2 iş günü içinde size dönüş yapıyoruz.',
    linkLabel: 'Formu açın',
    to: '/contact?subject=feedback#iletisim-formu',
  },
  {
    icon: 'wrench',
    title: 'Servis talebi',
    text: 'Kurulum, bakım veya arıza için yetkili servis randevusu isteyin.',
    linkLabel: 'Servis Hizmetlerimiz',
    to: '/services',
  },
  {
    icon: 'clock',
    title: 'Onarım takibi',
    text: 'Servis kayıt numaranızla onarımınızın hangi aşamada olduğunu görün.',
    linkLabel: 'Onarım Takibi',
    to: '/repair',
  },
  {
    icon: 'help-circle',
    title: 'Sıkça sorulan sorular',
    text: 'Sipariş, teslimat, iade ve garantiyle ilgili hazır yanıtlara hemen ulaşın.',
    linkLabel: 'Soruları inceleyin',
    to: '/faq',
  },
  {
    icon: 'store',
    title: 'Yetkili satıcılar',
    text: 'Ürünleri yakından görmek ve yüz yüze destek almak için size en yakın satıcıyı bulun.',
    linkLabel: 'Satıcı bulun',
    to: '/stores',
  },
]

useSeo({
  title: 'Müşteri Memnuniyeti Politikası',
  description:
    'Erişilebilirlik, şeffaflık ve hızlı çözüm ilkelerimiz; talep ve şikâyet süreci, hizmet taahhüt süreleri ve bize ulaşabileceğiniz iletişim kanalları.',
  path: '/customer-satisfaction',
})
</script>

<template>
  <article class="info-page">
    <Breadcrumb :items="breadcrumb" class="info-page__breadcrumb" />

    <header class="info-page__header">
      <h1 class="info-page__title">Müşteri Memnuniyeti Politikası</h1>
      <p class="info-page__lead">
        Bir Profilo ürününü seçtiğiniz andan yıllar sonraki bakımına kadar her adımda yanınızda olmayı hedefliyoruz. Bu
        politika, size nasıl hizmet verdiğimizi ve talep ile şikâyetlerinizi nasıl ele aldığımızı anlatır.
      </p>
      <p class="info-page__meta">Son güncelleme: Aralık 2026</p>
    </header>

    <section class="info-page__section info-page__section--first" aria-labelledby="satisfaction-principles-title">
      <h2 id="satisfaction-principles-title">İlkelerimiz</h2>
      <ul class="satisfaction-principles">
        <li v-for="item in principles" :key="item.title" class="satisfaction-principles__item">
          <BaseIcon :name="item.icon" :size="32" :stroke-width="1.5" class="satisfaction-principles__icon" />
          <h3 class="satisfaction-principles__title">{{ item.title }}</h3>
          <p class="satisfaction-principles__text">{{ item.text }}</p>
        </li>
      </ul>
    </section>

    <section class="info-page__section" aria-labelledby="satisfaction-process-title">
      <h2 id="satisfaction-process-title">Talep ve şikâyetlerinizi nasıl ele alıyoruz?</h2>
      <ol class="info-steps">
        <li v-for="step in steps" :key="step.title" class="info-steps__item">
          <h3 class="info-steps__title">{{ step.title }}</h3>
          <p class="info-steps__text">{{ step.text }}</p>
        </li>
      </ol>
      <p class="satisfaction-page__followup">
        Yanıtımızı yeterli bulmazsanız talep numaranızla yeniden başvurarak başvurunuzun bir üst ekip tarafından
        değerlendirilmesini isteyebilirsiniz. Tüketici hakem heyeti ve tüketici mahkemesi gibi yasal başvuru yolları
        <NuxtLink to="/after-sales-terms#uyusmazlik">Satış Sonrası Hizmetler Hüküm ve Koşulları</NuxtLink> sayfasının
        “Uyuşmazlıkların çözümü” bölümünde açıklanmıştır.
      </p>
    </section>

    <section class="info-page__section" aria-labelledby="satisfaction-commitments-title">
      <h2 id="satisfaction-commitments-title">Hizmet taahhütlerimiz</h2>
      <p>Aşağıdaki süreleri her başvuruda karşılamayı hedefliyor ve düzenli olarak ölçüyoruz:</p>
      <div class="info-table-wrap">
        <table class="info-table info-table--stack">
          <caption class="visually-hidden">Konulara göre hizmet taahhüt süreleri</caption>
          <thead>
            <tr>
              <th scope="col">Konu</th>
              <th scope="col">Taahhüdümüz</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="row in commitments" :key="row.topic">
              <th scope="row">{{ row.topic }}</th>
              <td data-label="Taahhüdümüz">{{ row.target }}</td>
            </tr>
          </tbody>
        </table>
      </div>
      <p>Bunlara ek olarak size şu sözleri veriyoruz:</p>
      <ul>
        <li>Süre uzayacaksa nedenini ve yeni tahmini tarihi siz sormadan bildirmek</li>
        <li>Talep numaranızla tüm geçmişinize ulaşarak aynı bilgileri tekrar tekrar istememek</li>
        <li>Telefonda verdiğimiz bilgileri ve kararları yazılı olarak da iletmek</li>
        <li>
          Garanti, iade ve servis süreçlerinde <NuxtLink to="/warranty">Garanti Koşulları</NuxtLink>,
          <NuxtLink to="/returns">İade Koşulları</NuxtLink> ve
          <NuxtLink to="/after-sales-terms">Satış Sonrası Hizmetler Hüküm ve Koşulları</NuxtLink> sayfalarında
          yayımladığımız kurallara uymak
        </li>
      </ul>
    </section>

    <section class="info-page__section" aria-labelledby="satisfaction-channels-title">
      <h2 id="satisfaction-channels-title">Bize ulaşabileceğiniz kanallar</h2>
      <ul class="satisfaction-channels">
        <li v-for="channel in channels" :key="channel.title" class="satisfaction-channels__item">
          <BaseIcon :name="channel.icon" :size="28" :stroke-width="1.5" class="satisfaction-channels__icon" />
          <div class="satisfaction-channels__body">
            <h3 class="satisfaction-channels__title">{{ channel.title }}</h3>
            <p class="satisfaction-channels__text">{{ channel.text }}</p>
            <a v-if="channel.href" :href="channel.href" class="satisfaction-channels__link">
              <BaseIcon name="phone" :size="18" />
              {{ channel.linkLabel }}
            </a>
            <NuxtLink v-else :to="channel.to ?? '/contact'" class="satisfaction-channels__link">
              {{ channel.linkLabel }}
              <BaseIcon name="chevron-right" :size="18" />
            </NuxtLink>
          </div>
        </li>
      </ul>
      <p class="info-page__muted">
        Kişisel verilerinizin nasıl işlendiğini <NuxtLink to="/privacy">Gizlilik ve KVKK</NuxtLink> sayfasında,
        üyelikle kullanabileceğiniz hizmetleri <NuxtLink to="/member-benefits">Üyelik Avantajları</NuxtLink> sayfasında
        bulabilirsiniz.
      </p>
    </section>

    <AlertBox :live="false" variant="info" title="Eğitim amaçlı örnek metin" class="info-page__note">
      <p>
        Bu politika, Web Programlama dersi için hazırlanmış eğitim amaçlı bir arayüz klonunun parçasıdır ve örnek bir
        metindir. Belirtilen süreler gösterim amaçlıdır; gerçek bir müşteri hizmetleri kaydı oluşturulmaz.
      </p>
    </AlertBox>
  </article>
</template>

<style scoped>
/* ---- Ortak bilgi sayfası parçaları (info layout .prose alanı içinde) ---- */
.info-page {
  min-width: 0;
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

.info-page__header {
  margin: var(--space-3) 0 var(--space-8);
}

.info-page__title {
  font-size: var(--fs-3xl);
  font-weight: var(--fw-semibold);
  line-height: 1.15;
}

.info-page__lead {
  max-width: 46rem;
  margin-top: var(--space-4);
  color: var(--color-text-secondary);
  font-size: var(--fs-md);
  line-height: var(--lh-normal);
}

.info-page__meta {
  margin-top: var(--space-3);
  color: var(--color-text-muted);
  font-size: var(--fs-sm);
}

.info-page__section {
  margin-top: var(--space-12);
}

.info-page__section--first {
  margin-top: 0;
}

.info-page__section > h2:first-child {
  margin-top: 0;
}

.info-page__muted {
  margin-top: var(--space-5);
  color: var(--color-text-secondary);
  font-size: var(--fs-sm);
}

.info-page__note {
  margin-top: var(--space-12);
}

/* ---- İlkeler ---- */
.satisfaction-principles {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: var(--space-4);
  margin: var(--space-5) 0 0;
  padding: 0;
  list-style: none;
}

.satisfaction-principles__item {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
  min-width: 0;
  margin: 0;
  padding: var(--space-6) var(--space-5);
  border-radius: var(--radius-sm);
  background: var(--color-surface-alt);
}

.satisfaction-principles__icon {
  margin-bottom: var(--space-2);
  color: var(--color-primary);
}

.satisfaction-principles .satisfaction-principles__title {
  margin: 0;
  font-size: var(--fs-lg);
  font-weight: var(--fw-semibold);
  line-height: var(--lh-tight);
}

.satisfaction-principles__text {
  margin: 0;
  color: var(--color-text-secondary);
  font-size: var(--fs-sm);
  line-height: var(--lh-normal);
}

/* ---- Süreç adımları (returns.vue ile aynı görünüm) ---- */
.info-steps {
  margin: var(--space-6) 0 0;
  padding: 0;
  list-style: none;
  counter-reset: info-step;
}

.info-steps__item {
  position: relative;
  min-height: 2.5rem;
  margin: 0;
  padding-left: 3.5rem;
  counter-increment: info-step;
}

.info-steps__item + .info-steps__item {
  margin-top: var(--space-6);
}

.info-steps__item::before {
  content: counter(info-step);
  position: absolute;
  top: 0;
  left: 0;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 2.5rem;
  height: 2.5rem;
  border-radius: 50%;
  background: var(--color-primary-fill);
  color: var(--color-text-inverse);
  font-weight: var(--fw-bold);
}

.info-steps .info-steps__title {
  margin: 0;
  padding-top: var(--space-2);
  font-size: var(--fs-lg);
  font-weight: var(--fw-semibold);
  line-height: var(--lh-tight);
}

.info-steps__text {
  max-width: 46rem;
  margin: var(--space-2) 0 0;
  color: var(--color-text-secondary);
}

.satisfaction-page__followup {
  max-width: 46rem;
  margin-top: var(--space-8);
}

/* ---- Tablo (mobilde satırlar alt alta; 720px+ klasik tablo) ---- */
.info-table-wrap {
  margin: var(--space-4) 0 var(--space-6);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-sm);
}

.info-table {
  width: 100%;
  border-collapse: collapse;
  font-size: var(--fs-sm);
  line-height: var(--lh-normal);
}

.info-table th,
.info-table td {
  padding: var(--space-3);
  border-bottom: 1px solid var(--color-border);
  text-align: left;
  vertical-align: top;
}

.info-table thead th {
  background: var(--color-surface-alt);
  font-weight: var(--fw-semibold);
}

.info-table tbody th {
  font-weight: var(--fw-semibold);
}

.info-table tbody tr:last-child > * {
  border-bottom: 0;
}

.info-table--stack thead {
  display: none;
}

.info-table--stack,
.info-table--stack tbody,
.info-table--stack tr,
.info-table--stack th,
.info-table--stack td {
  display: block;
}

.info-table--stack tr {
  padding: var(--space-3) var(--space-4);
  border-bottom: 1px solid var(--color-border);
}

.info-table--stack tbody tr:last-child {
  border-bottom: 0;
}

.info-table--stack th,
.info-table--stack td {
  padding: 0;
  border-bottom: 0;
}

.info-table--stack td {
  margin-top: var(--space-1);
  color: var(--color-text-secondary);
}

.info-table--stack td::before {
  content: attr(data-label) ': ';
  color: var(--color-text);
  font-weight: var(--fw-semibold);
}

/* ---- İletişim kanalları ---- */
.satisfaction-channels {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: var(--space-4);
  margin: var(--space-5) 0 0;
  padding: 0;
  list-style: none;
}

.satisfaction-channels__item {
  display: flex;
  align-items: flex-start;
  gap: var(--space-4);
  min-width: 0;
  margin: 0;
  padding: var(--space-5);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-sm);
}

.satisfaction-channels__icon {
  flex-shrink: 0;
  color: var(--color-primary);
}

.satisfaction-channels__body {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: var(--space-1);
  min-width: 0;
}

.satisfaction-channels .satisfaction-channels__title {
  margin: 0;
  font-size: var(--fs-md);
  font-weight: var(--fw-semibold);
  line-height: var(--lh-tight);
}

.satisfaction-channels__text {
  margin: 0;
  color: var(--color-text-secondary);
  font-size: var(--fs-sm);
  line-height: var(--lh-normal);
}

.satisfaction-channels .satisfaction-channels__link {
  display: inline-flex;
  align-items: center;
  gap: var(--space-1);
  min-height: 2.75rem;
  color: var(--color-brand);
  font-weight: var(--fw-semibold);
  line-height: var(--lh-tight);
  text-decoration: none;
  overflow-wrap: anywhere;
}

@media (hover: hover) {
  .satisfaction-channels .satisfaction-channels__link:hover {
    color: var(--color-brand-dark);
    text-decoration: underline;
    text-underline-offset: 0.2em;
  }
}

@media (min-width: 720px) {
  .info-page__title {
    font-size: var(--fs-4xl);
  }

  .info-page__lead {
    font-size: var(--fs-lg);
  }

  .info-page__section {
    margin-top: var(--space-16);
  }

  .info-page__section--first {
    margin-top: 0;
  }

  .satisfaction-principles,
  .satisfaction-channels {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .info-table--stack {
    display: table;
  }

  .info-table--stack thead {
    display: table-header-group;
  }

  .info-table--stack tbody {
    display: table-row-group;
  }

  .info-table--stack tr {
    display: table-row;
    padding: 0;
    border-bottom: 0;
  }

  .info-table--stack th,
  .info-table--stack td {
    display: table-cell;
    margin-top: 0;
    padding: var(--space-3) var(--space-4);
    border-bottom: 1px solid var(--color-border);
  }

  .info-table--stack td {
    color: var(--color-text);
  }

  .info-table--stack td::before {
    content: none;
  }

  .info-table--stack tbody tr:last-child > * {
    border-bottom: 0;
  }
}

@media (min-width: 1200px) {
  /* Profilo bilgi sayfası başlığı: 1440'ta 64px; uzun başlıklar iki satıra iner */
  .info-page__title {
    max-width: 52rem;
    font-size: clamp(var(--fs-5xl), 4.5vw, 4rem);
    line-height: 1.1;
  }

  .satisfaction-principles,
  .satisfaction-channels {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }

  .satisfaction-principles {
    gap: var(--space-6);
  }
}
</style>
