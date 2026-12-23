<script setup lang="ts">
/**
 * /product-security — Ürün Güvenlik Açığı Bildirimi (info layout; routeRules prerender → SSG, dev'de SSR). Statik içerik.
 * Bağlantılı ürünler (Home Connect) ve dijital hizmetler için sorumlu açıklama politikası: kapsam / kapsam dışı, bildirim
 * kanalları, bildirim içeriği, süreç ve hedef süreler (tablo), iyi niyetli araştırmacılara güvence, yapılmaması gerekenler.
 * Numaralı bölümler + "Bu sayfada" çapa listesi (privacy/terms deseni).
 * E-posta adresi açıkça kurgusaldır (`@profiloklon.example`); telefon CUSTOMER_SERVICE_PHONE.
 */
import type { IconName } from '~/utils/icons'
import { CUSTOMER_SERVICE_PHONE } from '~/utils/constants'

definePageMeta({ layout: 'info' })

interface TocItem {
  id: string
  label: string
}

interface Highlight {
  icon: IconName
  title: string
  text: string
}

interface ProcessRow {
  stage: string
  target: string
}

/** Kurgusal güvenlik bildirimi adresi — eğitim projesi, ileti kabul etmez */
const SECURITY_EMAIL = 'guvenlik@profiloklon.example'
const securityMailHref = `mailto:${SECURITY_EMAIL}?subject=${encodeURIComponent('Güvenlik açığı bildirimi')}`
const phoneHref = `tel:${CUSTOMER_SERVICE_PHONE.replace(/\s/g, '')}`

const breadcrumb = [{ label: 'Ana Sayfa', to: '/' }, { label: 'Ürün Güvenlik Açığı Bildirimi' }]

const highlights: readonly Highlight[] = [
  {
    icon: 'shield',
    title: 'Sorumlu açıklama',
    text: 'Açık giderilene kadar sizinle eşgüdüm içinde çalışır, ayrıntıları birlikte belirlediğimiz tarihte paylaşırız.',
  },
  {
    icon: 'clock',
    title: '3 iş günü içinde yanıt',
    text: 'Bildiriminizin bize ulaştığını en geç 3 iş günü içinde teyit ederiz.',
  },
  {
    icon: 'award',
    title: 'İyi niyete güvence',
    text: 'Bu politikaya uyan araştırmacılar hakkında hukuki işlem başlatmayız.',
  },
]

const toc: readonly TocItem[] = [
  { id: 'kapsam', label: 'Kapsam' },
  { id: 'kapsam-disi', label: 'Kapsam dışı konular' },
  { id: 'nasil-bildirilir', label: 'Nasıl bildirilir?' },
  { id: 'bildirim-icerigi', label: 'Bildirimde yer alması gerekenler' },
  { id: 'surec', label: 'Süreç ve hedef süreler' },
  { id: 'guvence', label: 'İyi niyetli araştırmacılar için güvence' },
  { id: 'yapilmamasi-gerekenler', label: 'Yapılmaması gerekenler' },
]

const processRows: readonly ProcessRow[] = [
  { stage: 'Bildirimin alındığının teyidi', target: 'En geç 3 iş günü içinde' },
  { stage: 'İlk değerlendirme (doğrulama ve önem derecesi)', target: 'En geç 10 iş günü içinde' },
  { stage: 'Durum güncellemesi', target: 'Düzeltme tamamlanana kadar en az 30 günde bir' },
  {
    stage: 'Düzeltmenin yayımlanması',
    target:
      'Önem derecesine göre; kritik açıklar önceliklidir. Bağlantılı ürünlerde düzeltme, donanım yazılımı güncellemesiyle uzaktan dağıtılır.',
  },
  {
    stage: 'Koordineli kamuya açıklama',
    target: 'Düzeltme yayımlandıktan sonra, sizinle birlikte belirlenen tarihte (genellikle bildirimden itibaren 90 gün içinde)',
  },
]

useSeo({
  title: 'Ürün Güvenlik Açığı Bildirimi',
  description:
    'Bağlantılı ürünlerde ve dijital hizmetlerde bulduğunuz güvenlik açıklarını sorumlu açıklama ilkeleriyle nasıl bildireceğinizi, süreci ve hedef süreleri öğrenin.',
  path: '/product-security',
})
</script>

<template>
  <article class="info-page">
    <Breadcrumb :items="breadcrumb" class="info-page__breadcrumb" />

    <header class="info-page__header">
      <h1 class="info-page__title">Ürün Güvenlik Açığı Bildirimi</h1>
      <p class="info-page__lead">
        Bağlantılı ev aletlerimizin ve dijital hizmetlerimizin güvenliğini birlikte koruyalım. Bir güvenlik açığı
        bulduğunuzu düşünüyorsanız, aşağıdaki sorumlu açıklama ilkeleri çerçevesinde bize bildirmenizi rica ederiz.
      </p>
      <p class="info-page__meta">Son güncelleme: Aralık 2026</p>
    </header>

    <ul class="info-highlights">
      <li v-for="item in highlights" :key="item.title" class="info-highlights__item">
        <BaseIcon :name="item.icon" :size="28" :stroke-width="1.5" class="info-highlights__icon" />
        <div>
          <p class="info-highlights__title">{{ item.title }}</p>
          <p class="info-highlights__text">{{ item.text }}</p>
        </div>
      </li>
    </ul>

    <nav class="info-toc" aria-labelledby="security-toc-title">
      <h2 id="security-toc-title" class="info-toc__title">Bu sayfada</h2>
      <ol class="info-toc__list">
        <li v-for="item in toc" :key="item.id">
          <a :href="`#${item.id}`" class="info-toc__link">{{ item.label }}</a>
        </li>
      </ol>
    </nav>

    <section id="kapsam" class="info-page__section" aria-labelledby="kapsam-title">
      <h2 id="kapsam-title">1. Kapsam</h2>
      <p>Bu politika, Profilo markasıyla sunulan aşağıdaki ürün ve hizmetlerde bulunan güvenlik açıklarını kapsar:</p>
      <ul>
        <li>
          <NuxtLink to="/brand/home-connect">Home Connect</NuxtLink> uyumlu, Wi-Fi bağlantılı ev aletleri ve bu ürünlerin
          donanım yazılımları
        </li>
        <li>Bağlantılı ürünlerin uzaktan kontrol ve takibini sağlayan mobil uygulama ile bulut hizmetleri</li>
        <li>
          Bu web sitesi, BenimProfilom üyelik hesabı ve sitede sunulan çevrim içi işlemler (sipariş, adres, değerlendirme,
          servis talebi)
        </li>
      </ul>
      <p>
        Bir bulgunun kapsamda olup olmadığından emin değilseniz yine de bildirin; değerlendirip size dönüş yaparız.
        Üyelik hesabınızda tutulan verilerin nasıl korunduğunu <NuxtLink to="/privacy">Gizlilik ve KVKK</NuxtLink>
        sayfasında bulabilirsiniz.
      </p>
    </section>

    <section id="kapsam-disi" class="info-page__section" aria-labelledby="kapsam-disi-title">
      <h2 id="kapsam-disi-title">2. Kapsam dışı konular</h2>
      <ul>
        <li>Hizmet dışı bırakma (DoS/DDoS) saldırıları, yük ve stres testleri</li>
        <li>
          Sosyal mühendislik, oltalama (phishing) ve çalışanlarımıza, yetkili satıcı ya da servislerimize yönelik fiziksel
          girişimler
        </li>
        <li>
          Kontrolümüzde olmayan üçüncü taraf ürün ve hizmetlerdeki açıklar (ör. ev modeminiz ya da telefonunuzun işletim
          sistemi) — bunları ilgili üreticiye bildirin
        </li>
        <li>
          Somut bir güvenlik etkisi gösterilemeyen bulgular (ör. yalnızca otomatik tarama aracı çıktıları ya da sürüm
          bilgisinin görünmesi)
        </li>
      </ul>
      <AlertBox :live="false" variant="warning" title="Fiziksel bir tehlike mi var?" class="security-page__alert">
        <p>
          Ürününüzde duman, yanık kokusu, kıvılcım ya da gaz kokusu fark ederseniz ürünü kullanmayı hemen bırakın, mümkünse
          fişini çekin veya gaz vanasını kapatın ve <a :href="phoneHref">{{ CUSTOMER_SERVICE_PHONE }}</a> numaralı çağrı
          merkezimizi arayın. Bu tür durumlar bu politika kapsamında değil, öncelikli servis talebi olarak ele alınır.
        </p>
      </AlertBox>
    </section>

    <section id="nasil-bildirilir" class="info-page__section" aria-labelledby="nasil-bildirilir-title">
      <h2 id="nasil-bildirilir-title">3. Nasıl bildirilir?</h2>
      <p>Güvenlik bildirimlerinizi aşağıdaki kanallardan iletebilirsiniz:</p>
      <ul>
        <li>
          E-posta: <a :href="securityMailHref">{{ SECURITY_EMAIL }}</a>
          <span class="security-page__hint"> (eğitim projesi için kurgusal adres)</span>
        </li>
        <li>
          <NuxtLink to="/contact?subject=other#iletisim-formu">İletişim formu</NuxtLink>: “Diğer” konusunu seçip mesajınızın
          başına “Güvenlik bildirimi” yazın
        </li>
      </ul>
      <p>
        Bildiriminizi Türkçe ya da İngilizce yazabilirsiniz. Teknik ayrıntıları şifreli iletmek isterseniz ilk mesajınızda
        belirtin; size güvenli bir iletişim yöntemi önerelim. Lütfen bulgunuzu sosyal medya ya da ürün değerlendirmeleri
        gibi herkese açık alanlarda paylaşmayın.
      </p>
      <div class="info-page__actions">
        <BaseButton :href="securityMailHref" icon-left="mail">Güvenlik bildirimi gönderin</BaseButton>
        <BaseButton variant="outline" to="/contact?subject=other#iletisim-formu" icon-left="message">
          İletişim formunu kullanın
        </BaseButton>
      </div>
    </section>

    <section id="bildirim-icerigi" class="info-page__section" aria-labelledby="bildirim-icerigi-title">
      <h2 id="bildirim-icerigi-title">4. Bildirimde yer alması gerekenler</h2>
      <p>Açığı hızla doğrulayabilmemiz için bildiriminize mümkün olduğunca şu bilgileri ekleyin:</p>
      <ul>
        <li>Etkilenen ürün ya da hizmet: model kodu, donanım yazılımı veya uygulama sürümü, ilgili sayfa adresi</li>
        <li>Açığın türü ve olası etkisi (ör. yetkisiz erişim, veri sızıntısı, cihazın uzaktan kontrolü)</li>
        <li>Açığı yeniden üretmemizi sağlayacak adım adım açıklama ve kullandığınız araçlar</li>
        <li>Varsa zararsız bir kavram kanıtı (proof of concept), ekran görüntüsü ya da kısa video</li>
        <li>Açığı ne zaman fark ettiğiniz ve başka biriyle paylaşıp paylaşmadığınız</li>
        <li>Size ulaşabileceğimiz iletişim bilgisi ve teşekkür listesinde adınızın yer almasını isteyip istemediğiniz</li>
      </ul>
    </section>

    <section id="surec" class="info-page__section" aria-labelledby="surec-title">
      <h2 id="surec-title">5. Süreç ve hedef süreler</h2>
      <div class="info-table-wrap">
        <table class="info-table info-table--stack">
          <caption class="visually-hidden">Güvenlik bildirimi süreci ve hedef süreler</caption>
          <thead>
            <tr>
              <th scope="col">Aşama</th>
              <th scope="col">Hedef süre</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="row in processRows" :key="row.stage">
              <th scope="row">{{ row.stage }}</th>
              <td data-label="Hedef süre">{{ row.target }}</td>
            </tr>
          </tbody>
        </table>
      </div>
      <p class="info-page__muted">
        Önem derecesini belirlerken açığın ne kadar kolay kötüye kullanılabileceğini, etkilediği kullanıcı sayısını ve
        kişisel veriler ya da fiziksel güvenlik üzerindeki olası etkisini birlikte değerlendiririz.
      </p>
    </section>

    <section id="guvence" class="info-page__section" aria-labelledby="guvence-title">
      <h2 id="guvence-title">6. İyi niyetli araştırmacılar için güvence</h2>
      <ul>
        <li>
          Bu politikaya uygun davrandığınız sürece araştırmanızı iyi niyetli kabul eder, hakkınızda hukuki işlem
          başlatmaz ya da şikâyette bulunmayız.
        </li>
        <li>
          Politikaya uygun yürüttüğünüz bir araştırma nedeniyle üçüncü bir taraf size karşı işlem başlatırsa,
          araştırmanızın bu politikaya uygun olduğunu açıkça beyan ederiz.
        </li>
        <li>Kimliğinizi ve iletişim bilgilerinizi izniniz olmadan kimseyle paylaşmayız.</li>
        <li>Dilerseniz düzeltme yayımlandıktan sonra teşekkür listemizde adınıza yer veririz.</li>
      </ul>
      <p>Bu program kapsamında maddi ödül verilmez.</p>
    </section>

    <section id="yapilmamasi-gerekenler" class="info-page__section" aria-labelledby="yapilmamasi-gerekenler-title">
      <h2 id="yapilmamasi-gerekenler-title">7. Yapılmaması gerekenler</h2>
      <ul>
        <li>
          Başka kullanıcılara ait verilere erişmek, bunları indirmek, değiştirmek ya da silmek; yanlışlıkla eriştiyseniz
          incelemeyi durdurup bize bildirin ve veriyi saklamayın
        </li>
        <li>Size ait olmayan cihaz ve hesaplarda test yapmak — testlerinizi yalnızca kendi ürün ve hesaplarınızda yürütün</li>
        <li>
          Ürünlerin çalışmasını bozacak, hizmeti kesintiye uğratacak ya da fiziksel tehlike yaratabilecek denemeler yapmak
          (ör. fırını veya ocağı gözetimsiz şekilde uzaktan çalıştırmak)
        </li>
        <li>Açığı, düzeltme yayımlanmadan kamuya açıklamak ya da üçüncü kişilerle paylaşmak</li>
        <li>Sistemlerde kalıcı değişiklik yapmak, arka kapı ya da zararlı yazılım bırakmak</li>
        <li>Bildirimi bir ödeme ya da karşılık talebine bağlamak</li>
      </ul>
      <p>
        Ürünlerinizin kullanımıyla ilgili diğer sorularınız için <NuxtLink to="/customer-service">Müşteri Hizmetleri</NuxtLink>
        sayfasına, sitenin kullanım kurallarına <NuxtLink to="/terms">Kullanım Koşulları</NuxtLink> sayfasından
        ulaşabilirsiniz.
      </p>
    </section>

    <AlertBox :live="false" variant="info" title="Eğitim amaçlı örnek metin" class="info-page__note">
      <p>
        Bu politika, Web Programlama dersi için hazırlanmış eğitim amaçlı bir arayüz klonunun parçasıdır ve hukuki
        bağlayıcılığı olmayan örnek bir metindir. {{ SECURITY_EMAIL }} adresi kurgusaldır ve ileti kabul etmez. Gerçek bir
        Profilo ürününde güvenlik açığı bulduğunuzu düşünüyorsanız üreticinin resmî kanallarını kullanın.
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
  scroll-margin-top: calc(var(--header-height-compact) + var(--space-4));
}

.info-page__section > h2:first-child {
  margin-top: 0;
}

.info-page__actions {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-3);
  margin-top: var(--space-6);
}

.info-page__muted {
  margin-top: var(--space-3);
  color: var(--color-text-secondary);
  font-size: var(--fs-sm);
}

.info-page__note {
  margin-top: var(--space-12);
}

.security-page__alert {
  margin-top: var(--space-6);
}

.security-page__hint {
  color: var(--color-text-secondary);
  font-size: var(--fs-sm);
}

/* ---- Öne çıkanlar ---- */
.info-highlights {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: var(--space-3);
  margin: 0;
  padding: 0;
  list-style: none;
}

.info-highlights__item {
  display: flex;
  align-items: flex-start;
  gap: var(--space-3);
  margin: 0;
  padding: var(--space-4) var(--space-5);
  border-radius: var(--radius-sm);
  background: var(--color-surface-alt);
}

.info-highlights__icon {
  flex-shrink: 0;
  color: var(--color-primary);
}

.info-highlights__title {
  margin: 0;
  font-weight: var(--fw-semibold);
  line-height: var(--lh-tight);
}

.info-highlights__item .info-highlights__text {
  margin: var(--space-1) 0 0;
  color: var(--color-text-secondary);
  font-size: var(--fs-sm);
  line-height: var(--lh-normal);
}

/* ---- İçindekiler ---- */
.info-toc {
  margin-top: var(--space-8);
  padding: var(--space-5);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-sm);
}

.info-toc .info-toc__title {
  margin: 0;
  font-size: var(--fs-md);
  font-weight: var(--fw-semibold);
}

.info-toc__list {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  column-gap: var(--space-8);
  margin: var(--space-2) 0 0;
  padding-left: var(--space-5);
}

.info-toc__list > li {
  margin: 0;
  color: var(--color-text-secondary);
}

.info-toc__link {
  display: inline-flex;
  align-items: center;
  min-height: 2.75rem;
  text-underline-offset: 0.2em;
}

/* ---- Tablo (mobilde satırlar alt alta; 720px+ klasik tablo) ---- */
.info-table-wrap {
  margin-top: var(--space-4);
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

  .info-highlights {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }

  .info-highlights__item {
    flex-direction: column;
  }

  .info-toc {
    padding: var(--space-6);
  }

  .info-toc__list {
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

  /* Aşama sütunu sabit, hedef süre metni kalan genişliği kullanır */
  .info-table--stack tbody th {
    width: 22rem;
  }
}
</style>
