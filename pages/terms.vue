<script setup lang="ts">
/**
 * /terms — Kullanım koşulları + mesafeli satış ön bilgilendirme özeti (info layout; routeRules prerender → SSG).
 * Site eğitim amaçlı bir demodur: gerçek satış yapılmaz, metin hukuki bağlayıcılık taşımaz.
 * Satıcı bilgileri kurgusaldır (adres yok, telefon CUSTOMER_SERVICE_PHONE, e-posta destek@profiloklon.example).
 */
import { CUSTOMER_SERVICE_PHONE } from '~/utils/constants'

definePageMeta({ layout: 'info' })

interface TocItem {
  id: string
  label: string
}

const SUPPORT_EMAIL = 'destek@profiloklon.example'

const breadcrumb = [{ label: 'Ana Sayfa', to: '/' }, { label: 'Kullanım Koşulları' }]

const toc: readonly TocItem[] = [
  { id: 'kapsam', label: 'Taraflar ve kapsam' },
  { id: 'uyelik', label: 'Üyelik' },
  { id: 'site-kullanimi', label: 'Sitenin kullanımı' },
  { id: 'fikri-mulkiyet', label: 'Fikrî mülkiyet' },
  { id: 'fiyat-stok', label: 'Fiyat ve stok bilgileri' },
  { id: 'on-bilgilendirme', label: 'Ön bilgilendirme özeti' },
  { id: 'sorumluluk', label: 'Sorumluluğun sınırları' },
  { id: 'degisiklikler', label: 'Değişiklikler ve uygulanacak hukuk' },
]

const phoneHref = `tel:${CUSTOMER_SERVICE_PHONE.replace(/\s/g, '')}`

useSeo({
  title: 'Kullanım Koşulları',
  description:
    'Site kullanım koşulları, üyelik kuralları, fikrî mülkiyet ve mesafeli satış ön bilgilendirme özeti. Eğitim amaçlı demo: gerçek satış yapılmaz.',
  path: '/terms',
})
</script>

<template>
  <article class="info-page">
    <Breadcrumb :items="breadcrumb" class="info-page__breadcrumb" />

    <header class="info-page__header">
      <h1 class="info-page__title">Kullanım Koşulları</h1>
      <p class="info-page__lead">
        Siteyi kullanmadan önce lütfen bu koşulları okuyun. Siteyi ziyaret ederek ya da üye olarak aşağıdaki koşulları
        kabul etmiş sayılırsınız.
      </p>
      <p class="info-page__meta">Son güncelleme: Aralık 2026</p>
    </header>

    <AlertBox :live="false" variant="warning" title="Demo — gerçek satış yapılmaz">
      <p>
        Bu site, Web Programlama dersi kapsamında hazırlanmış eğitim amaçlı bir arayüz klonudur. Sitede gerçek satış
        yapılmaz; siparişler, ödemeler ve teslimatlar yalnızca simüle edilir ve hiçbir hukuki ya da mali sonuç doğurmaz.
        Bu metin örnek niteliğindedir ve hukuki bir belge yerine geçmez.
      </p>
    </AlertBox>

    <nav class="info-toc" aria-labelledby="terms-toc-title">
      <h2 id="terms-toc-title" class="info-toc__title">Bu sayfada</h2>
      <ol class="info-toc__list">
        <li v-for="item in toc" :key="item.id">
          <a :href="`#${item.id}`" class="info-toc__link">{{ item.label }}</a>
        </li>
      </ol>
    </nav>

    <section id="kapsam" class="info-page__section" aria-labelledby="kapsam-title">
      <h2 id="kapsam-title">1. Taraflar ve kapsam</h2>
      <p>
        Bu koşullar, <strong>Profilo Klon — eğitim projesi</strong> (kurgusal site işleteni) ile siteyi ziyaret eden ya da
        siteye üye olan kullanıcı arasındaki ilişkiyi düzenler. Siteden yapılacak siparişlere ayrıca sipariş sırasında
        onaylanan ön bilgilendirme formu ve mesafeli satış sözleşmesi uygulanır.
      </p>
    </section>

    <section id="uyelik" class="info-page__section" aria-labelledby="uyelik-title">
      <h2 id="uyelik-title">2. Üyelik</h2>
      <ul>
        <li>Üyelik formunda verdiğiniz bilgilerin doğru ve güncel olmasından siz sorumlusunuz.</li>
        <li>Şifrenizin gizliliğini korumak ve hesabınızda yapılan işlemleri takip etmek size aittir.</li>
        <li>Sipariş verebilmek için 18 yaşını doldurmuş olmanız gerekir.</li>
        <li>
          Koşullara aykırı kullanım tespit edilmesi hâlinde üyelik askıya alınabilir veya sonlandırılabilir. Üyeliğinizi
          dilediğiniz zaman iletişim formu üzerinden silinmesini talep ederek sonlandırabilirsiniz.
        </li>
      </ul>
    </section>

    <section id="site-kullanimi" class="info-page__section" aria-labelledby="site-kullanimi-title">
      <h2 id="site-kullanimi-title">3. Sitenin kullanımı</h2>
      <p>Siteyi kullanırken aşağıdaki davranışlardan kaçınmayı kabul edersiniz:</p>
      <ul>
        <li>Sitenin güvenliğini veya işleyişini bozmaya yönelik girişimlerde bulunmak</li>
        <li>Otomatik araçlarla izinsiz veri toplamak ya da siteye aşırı yük bindirmek</li>
        <li>Başkasının kimlik veya iletişim bilgilerini izinsiz kullanmak</li>
        <li>
          Ürün değerlendirmelerinde hakaret, kişisel veri, reklam veya yasa dışı içerik paylaşmak — bu tür içerikler
          yayından kaldırılabilir
        </li>
      </ul>
    </section>

    <section id="fikri-mulkiyet" class="info-page__section" aria-labelledby="fikri-mulkiyet-title">
      <h2 id="fikri-mulkiyet-title">4. Fikrî mülkiyet</h2>
      <p>
        Marka adları ve logolar ilgili hak sahiplerine aittir; bu eğitim projesinin Profilo veya BSH ile resmî bir
        bağlantısı yoktur. Ürün görselleri ders yürütücüsünün izniyle yalnızca eğitim amacıyla kullanılmıştır. Sitedeki
        metinler bu proje için özgün olarak yazılmıştır ve ticari amaçla çoğaltılamaz.
      </p>
    </section>

    <section id="fiyat-stok" class="info-page__section" aria-labelledby="fiyat-stok-title">
      <h2 id="fiyat-stok-title">5. Fiyat ve stok bilgileri</h2>
      <p>
        Sitede gösterilen fiyatlara KDV dahildir; teslimat ücreti varsa ödeme adımında ayrıca gösterilir. Fiyatlar ve
        kampanyalar önceden haber verilmeksizin değiştirilebilir; sepetinizdeki ürünlerin güncel fiyatı ödeme adımında
        yeniden kontrol edilir. Açık bir fiyat hatası hâlinde sipariş iptal edilerek ödeme iade edilir. Stok bilgileri
        örnek verilerden oluşur.
      </p>
    </section>

    <section id="on-bilgilendirme" class="info-page__section" aria-labelledby="on-bilgilendirme-title">
      <h2 id="on-bilgilendirme-title">6. Mesafeli satış ön bilgilendirme özeti</h2>
      <p>
        Mesafeli Sözleşmeler Yönetmeliği uyarınca sipariş öncesinde verilmesi gereken bilgilerin özeti aşağıdadır.
        Siparişe özel ön bilgilendirme formu ve mesafeli satış sözleşmesi ödeme adımında görüntülenir.
      </p>
      <dl class="terms-summary">
        <div class="terms-summary__row">
          <dt>Satıcı</dt>
          <dd>Profilo Klon — eğitim projesi (kurgusal); açık adres bilgisi bulunmamaktadır.</dd>
        </div>
        <div class="terms-summary__row">
          <dt>İletişim</dt>
          <dd>
            <a :href="phoneHref">{{ CUSTOMER_SERVICE_PHONE }}</a> ·
            <a :href="`mailto:${SUPPORT_EMAIL}`">{{ SUPPORT_EMAIL }}</a>
          </dd>
        </div>
        <div class="terms-summary__row">
          <dt>Ürünün temel nitelikleri</dt>
          <dd>Ürün sayfasında ve sipariş özetinde yer alır.</dd>
        </div>
        <div class="terms-summary__row">
          <dt>Toplam fiyat</dt>
          <dd>Tüm vergiler dahil satış fiyatı ve varsa teslimat ücreti ödeme adımında gösterilir.</dd>
        </div>
        <div class="terms-summary__row">
          <dt>Ödeme</dt>
          <dd>
            Kredi kartı veya banka kartı; ayrıntılar için <NuxtLink to="/payment-options">Ödeme Seçenekleri</NuxtLink>.
          </dd>
        </div>
        <div class="terms-summary__row">
          <dt>Teslimat</dt>
          <dd>
            Seçilen teslimat yöntemine göre ve en geç 30 gün içinde;
            ayrıntılar için <NuxtLink to="/shipping">Kargo ve Teslimat</NuxtLink>.
          </dd>
        </div>
        <div class="terms-summary__row">
          <dt>Cayma hakkı</dt>
          <dd>
            Teslimattan itibaren 14 gün; istisnalar ve süreç için <NuxtLink to="/returns">İade Koşulları</NuxtLink>.
          </dd>
        </div>
        <div class="terms-summary__row">
          <dt>Garanti</dt>
          <dd>En az 2 yıl; ayrıntılar için <NuxtLink to="/warranty">Garanti Koşulları</NuxtLink>.</dd>
        </div>
        <div class="terms-summary__row">
          <dt>Şikâyet ve itiraz</dt>
          <dd>
            Her yıl ilan edilen parasal sınırlar dahilinde tüketici hakem heyetlerine, bu sınırları aşan uyuşmazlıklarda
            tüketici mahkemelerine başvurulabilir.
          </dd>
        </div>
      </dl>
    </section>

    <section id="sorumluluk" class="info-page__section" aria-labelledby="sorumluluk-title">
      <h2 id="sorumluluk-title">7. Sorumluluğun sınırları</h2>
      <p>
        Site, eğitim amaçlı bir demo olarak “olduğu gibi” sunulur; kesintisiz veya hatasız çalışacağı garanti edilmez.
        Sitede yer alan ürün, fiyat ve kampanya bilgileri örnek verilerdir ve gerçek bir teklif niteliği taşımaz.
        Siteden başka sitelere verilen bağlantıların içeriğinden ilgili site sahipleri sorumludur.
      </p>
    </section>

    <section id="degisiklikler" class="info-page__section" aria-labelledby="degisiklikler-title">
      <h2 id="degisiklikler-title">8. Değişiklikler ve uygulanacak hukuk</h2>
      <p>
        Bu koşullar gerektiğinde güncellenebilir; güncel metin her zaman bu sayfada yayımlanır. Koşulların yorumlanmasında
        Türkiye Cumhuriyeti hukuku uygulanır. Kişisel verilerinizin nasıl işlendiğini
        <NuxtLink to="/privacy">Gizlilik ve KVKK</NuxtLink> sayfasında bulabilirsiniz; sorularınız için
        <NuxtLink to="/contact">bize ulaşın</NuxtLink>.
      </p>
    </section>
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

/* ---- Ön bilgilendirme özeti ---- */
.terms-summary {
  margin: var(--space-5) 0 0;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-sm);
}

.terms-summary__row {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: var(--space-1);
  padding: var(--space-3) var(--space-4);
  border-bottom: 1px solid var(--color-border);
  font-size: var(--fs-sm);
  line-height: var(--lh-normal);
}

.terms-summary__row:last-child {
  border-bottom: 0;
}

.terms-summary dt {
  font-weight: var(--fw-semibold);
}

.terms-summary dd {
  margin: 0;
  color: var(--color-text-secondary);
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

  .info-toc {
    padding: var(--space-6);
  }

  .info-toc__list {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .terms-summary__row {
    grid-template-columns: 12rem minmax(0, 1fr);
    gap: var(--space-4);
  }
}

@media (min-width: 1200px) {
  /* Profilo bilgi sayfası başlığı: 1440'ta 64px; uzun başlıklar iki satıra iner */
  .info-page__title {
    max-width: 52rem;
    font-size: clamp(var(--fs-5xl), 4.5vw, 4rem);
    line-height: 1.1;
  }
}
</style>
