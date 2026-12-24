<script setup lang="ts">
/**
 * /terms — Kullanım koşulları + mesafeli satış ön bilgilendirme özeti (info layout; routeRules prerender → SSG).
 * Site eğitim amaçlı bir demodur: gerçek satış yapılmaz, metin hukuki bağlayıcılık taşımaz.
 * Satıcı bilgileri kurgusaldır (adres yok, telefon CUSTOMER_SERVICE_PHONE, e-posta destek@profiloklon.example).
 * Profilo "Kullanım Koşulları ve İletişim" sayfası gibi: H1 + tek metin akışı, ara başlıklar kalın paragraf görünümünde
 * (info-page--plain); kırıntı, giriş paragrafı, uyarı kutusu ve içindekiler listesi Profilo'da olmadığı için yok.
 */
import { CUSTOMER_SERVICE_PHONE } from '~/utils/constants'

definePageMeta({ layout: 'info', fluidRoot: true })

const SUPPORT_EMAIL = 'destek@profiloklon.example'

const phoneHref = `tel:${CUSTOMER_SERVICE_PHONE.replace(/\s/g, '')}`

useSeo({
  title: 'Kullanım Koşulları',
  description:
    'Site kullanım koşulları, üyelik kuralları, fikrî mülkiyet ve mesafeli satış ön bilgilendirme özeti. Eğitim amaçlı demo: gerçek satış yapılmaz.',
  path: '/terms',
})
</script>

<template>
  <article class="info-page info-page--plain">
    <header class="info-page__header">
      <h1 class="info-page__title">Kullanım Koşulları ve İletişim</h1>
    </header>

    <section id="kapsam" class="info-page__section" aria-labelledby="kapsam-title">
      <h2 id="kapsam-title">Taraflar ve kapsam</h2>
      <p>
        Bu koşullar, <strong>Profilo Klon — eğitim projesi</strong> (kurgusal site işleteni) ile siteyi ziyaret eden ya da
        siteye üye olan kullanıcı arasındaki ilişkiyi düzenler. Siteden yapılacak siparişlere ayrıca sipariş sırasında
        onaylanan ön bilgilendirme formu ve mesafeli satış sözleşmesi uygulanır.
      </p>
    </section>

    <section id="uyelik" class="info-page__section" aria-labelledby="uyelik-title">
      <h2 id="uyelik-title">Üyelik</h2>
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
      <h2 id="site-kullanimi-title">Sitenin kullanımı</h2>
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
      <h2 id="fikri-mulkiyet-title">Fikrî mülkiyet</h2>
      <p>
        Marka adları ve logolar ilgili hak sahiplerine aittir; bu eğitim projesinin Profilo veya BSH ile resmî bir
        bağlantısı yoktur. Ürün görselleri ders yürütücüsünün izniyle yalnızca eğitim amacıyla kullanılmıştır. Sitedeki
        metinler bu proje için özgün olarak yazılmıştır ve ticari amaçla çoğaltılamaz.
      </p>
    </section>

    <section id="fiyat-stok" class="info-page__section" aria-labelledby="fiyat-stok-title">
      <h2 id="fiyat-stok-title">Fiyat ve stok bilgileri</h2>
      <p>
        Sitede gösterilen fiyatlara KDV dahildir; teslimat ücreti varsa ödeme adımında ayrıca gösterilir. Fiyatlar ve
        kampanyalar önceden haber verilmeksizin değiştirilebilir; sepetinizdeki ürünlerin güncel fiyatı ödeme adımında
        yeniden kontrol edilir. Açık bir fiyat hatası hâlinde sipariş iptal edilerek ödeme iade edilir. Stok bilgileri
        örnek verilerden oluşur.
      </p>
    </section>

    <section id="on-bilgilendirme" class="info-page__section" aria-labelledby="on-bilgilendirme-title">
      <h2 id="on-bilgilendirme-title">Mesafeli satış ön bilgilendirme özeti</h2>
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
      <h2 id="sorumluluk-title">Sorumluluğun sınırları</h2>
      <p>
        Site, eğitim amaçlı bir demo olarak “olduğu gibi” sunulur; kesintisiz veya hatasız çalışacağı garanti edilmez.
        Sitede yer alan ürün, fiyat ve kampanya bilgileri örnek verilerdir ve gerçek bir teklif niteliği taşımaz.
        Siteden başka sitelere verilen bağlantıların içeriğinden ilgili site sahipleri sorumludur.
      </p>
    </section>

    <section id="degisiklikler" class="info-page__section" aria-labelledby="degisiklikler-title">
      <h2 id="degisiklikler-title">Değişiklikler ve uygulanacak hukuk</h2>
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
/* Başlık, bölüm ve metin stilleri info layout'tan gelir (zengin metin, `info-page--plain`) */
.info-page {
  min-width: 0;
}

/* Ön bilgilendirme özeti: Profilo yasal metni gibi düz satırlar — kalın etiket + açıklama */
.terms-summary {
  margin: 0;
}

.terms-summary__row + .terms-summary__row {
  margin-top: var(--space-3);
}

.terms-summary dt {
  font-weight: var(--fw-bold);
}

.terms-summary dd {
  margin: 0;
}

@media (min-width: 1200px) {
  .terms-summary__row + .terms-summary__row {
    margin-top: var(--space-4);
  }
}
</style>
