<script setup lang="ts">
/**
 * /after-sales-terms — Satış Sonrası Hizmetler Hüküm ve Koşulları (info layout; routeRules prerender → SSG, dev'de SSR).
 * Statik, numaralı bölümler + "Bu sayfada" çapa listesi (privacy/terms deseni). Kurulum, bakım, onarım, yedek parça ve
 * randevu kurallarını özetler; garanti süreleri /warranty, servis talebi /services, onarım takibi /repair ile tutarlıdır
 * (garanti en az 2 yıl, azami onarım süresi 20 iş günü). Metin özgün ve kurgusaldır: hukuki bağlayıcılığı yoktur,
 * telefon CUSTOMER_SERVICE_PHONE, gerçek firma adresi yok.
 */
import { CUSTOMER_SERVICE_PHONE } from '~/utils/constants'

definePageMeta({ layout: 'info' })

interface TocItem {
  id: string
  label: string
}

interface Definition {
  term: string
  text: string
}

const breadcrumb = [
  { label: 'Ana Sayfa', to: '/' },
  { label: 'Müşteri Hizmetleri', to: '/customer-service' },
  { label: 'Satış Sonrası Hizmetler Hüküm ve Koşulları' },
]

const phoneHref = `tel:${CUSTOMER_SERVICE_PHONE.replace(/\s/g, '')}`

const toc: readonly TocItem[] = [
  { id: 'kapsam', label: 'Kapsam' },
  { id: 'tanimlar', label: 'Tanımlar' },
  { id: 'servis-talebi', label: 'Servis talebi ve randevu' },
  { id: 'garanti-kapsami', label: 'Garanti kapsamındaki işlemler' },
  { id: 'ucretlendirme', label: 'Garanti dışı işlemler ve ücretlendirme ilkeleri' },
  { id: 'yedek-parca', label: 'Yedek parça' },
  { id: 'kurulum', label: 'Kurulum' },
  { id: 'randevu-degisikligi', label: 'Randevu iptali ve değişikliği' },
  { id: 'sorumluluk', label: 'Sorumluluğun sınırları' },
  { id: 'kisisel-veriler', label: 'Kişisel veriler' },
  { id: 'uyusmazlik', label: 'Uyuşmazlıkların çözümü' },
  { id: 'yururluk', label: 'Yürürlük' },
]

const definitions: readonly Definition[] = [
  {
    term: 'Ürün',
    text: 'Profilo markasıyla satışa sunulan beyaz eşya, ankastre ürün, klima ve küçük ev aletleri.',
  },
  {
    term: 'Yetkili servis',
    text: 'Ürünlerin kurulum, bakım ve onarımını yapmak üzere yetkilendirilmiş; eğitimli teknik personel ve orijinal yedek parçayla çalışan servis noktası.',
  },
  {
    term: 'Servis talebi',
    text: 'Kurulum, bakım veya arıza için Servis Hizmetlerimiz sayfası, çağrı merkezi ya da iletişim formu üzerinden oluşturulan kayıt.',
  },
  {
    term: 'Kayıt numarası',
    text: 'Servis talebiniz oluşturulduğunda verilen ve işlemin hangi aşamada olduğunu Onarım Takibi sayfasından izlemenizi sağlayan numara.',
  },
  {
    term: 'Garanti süresi',
    text: 'Ürünün size teslim edildiği tarihte başlayan, en az 2 yıllık ücretsiz onarım güvencesi.',
  },
  {
    term: 'Kullanım ömrü',
    text: 'Ürünün işlevini sürdürebilmesi için yedek parçasının bulundurulduğu, mevzuatta ürün grubuna göre belirlenen süre.',
  },
]

useSeo({
  title: 'Satış Sonrası Hizmetler Hüküm ve Koşulları',
  description:
    'Kurulum, bakım, onarım ve yedek parça hizmetlerinin koşulları: servis talebi ve randevu, garanti içi ve dışı işlemler, ücretlendirme ilkeleri, başvuru yolları.',
  path: '/after-sales-terms',
})
</script>

<template>
  <article class="info-page">
    <Breadcrumb :items="breadcrumb" class="info-page__breadcrumb" />

    <header class="info-page__header">
      <h1 class="info-page__title">Satış Sonrası Hizmetler Hüküm ve Koşulları</h1>
      <p class="info-page__lead">
        Kurulumdan bakıma, onarımdan yedek parçaya kadar satış sonrasında sunduğumuz hizmetlerin hangi kurallarla
        yürütüldüğünü bu sayfada bulabilirsiniz.
      </p>
      <p class="info-page__meta">Son güncelleme: Aralık 2026</p>
    </header>

    <nav class="info-toc" aria-labelledby="after-sales-toc-title">
      <h2 id="after-sales-toc-title" class="info-toc__title">Bu sayfada</h2>
      <ol class="info-toc__list">
        <li v-for="item in toc" :key="item.id">
          <a :href="`#${item.id}`" class="info-toc__link">{{ item.label }}</a>
        </li>
      </ol>
    </nav>

    <section id="kapsam" class="info-page__section" aria-labelledby="kapsam-title">
      <h2 id="kapsam-title">1. Kapsam</h2>
      <p>
        Bu hüküm ve koşullar; Profilo markalı ürünler için yetkili servis ağı tarafından verilen kurulum, bakım, onarım,
        yedek parça ve teknik destek hizmetlerine uygulanır. Ürünü bu siteden ya da bir
        <NuxtLink to="/stores">yetkili satıcıdan</NuxtLink> satın almış olmanız sonucu değiştirmez.
      </p>
      <p>
        Garanti süreleri ve garantinin kapsamı <NuxtLink to="/warranty">Garanti Koşulları</NuxtLink> sayfasında ayrıca
        açıklanmıştır. Bu metin, yürürlükteki tüketici mevzuatından doğan haklarınızı kısıtlamaz; iki metin arasında bir
        farklılık olması hâlinde sizin lehinize olan hüküm uygulanır.
      </p>
    </section>

    <section id="tanimlar" class="info-page__section" aria-labelledby="tanimlar-title">
      <h2 id="tanimlar-title">2. Tanımlar</h2>
      <dl class="info-terms">
        <div v-for="item in definitions" :key="item.term" class="info-terms__row">
          <dt>{{ item.term }}</dt>
          <dd>{{ item.text }}</dd>
        </div>
      </dl>
    </section>

    <section id="servis-talebi" class="info-page__section" aria-labelledby="servis-talebi-title">
      <h2 id="servis-talebi-title">3. Servis talebi ve randevu</h2>
      <p>Servis talebinizi aşağıdaki kanallardan dilediğiniz biriyle oluşturabilirsiniz:</p>
      <ul>
        <li><NuxtLink to="/services">Servis Hizmetlerimiz</NuxtLink> sayfasındaki çevrim içi talep formu</li>
        <li>
          Haftanın her günü hizmet veren çağrı merkezimiz: <a :href="phoneHref">{{ CUSTOMER_SERVICE_PHONE }}</a>
        </li>
        <li>
          İletişim formunda
          <NuxtLink to="/contact?subject=warranty#iletisim-formu">“Garanti ve teknik servis”</NuxtLink> konusu
        </li>
      </ul>
      <p>
        Talebinizi hızlandırmak için ürünün model ve seri numarasını, fatura ya da sipariş numarasını ve arızanın kısa bir
        tarifini hazır bulundurun. Talebiniz bölgenizdeki yetkili servise iletilir; servis sizinle iletişime geçerek uygun
        gün ve saat aralığında randevu belirler.
      </p>
      <p>
        Randevu saatinde ürünün bulunduğu adreste 18 yaşını doldurmuş bir kişinin bulunması ve ürüne güvenli erişim
        sağlanması gerekir. Talebinizin hangi aşamada olduğunu kayıt numaranızla
        <NuxtLink to="/repair">Onarım Takibi</NuxtLink> sayfasından izleyebilirsiniz.
      </p>
      <div class="info-page__actions">
        <BaseButton to="/services" icon-left="wrench">Servis talebi oluşturun</BaseButton>
        <BaseButton variant="outline" :href="phoneHref" icon-left="phone">{{ CUSTOMER_SERVICE_PHONE }}</BaseButton>
      </div>
    </section>

    <section id="garanti-kapsami" class="info-page__section" aria-labelledby="garanti-kapsami-title">
      <h2 id="garanti-kapsami-title">4. Garanti kapsamındaki işlemler</h2>
      <ul>
        <li>
          Garanti süresi içinde malzeme, işçilik veya üretimden kaynaklanan arızalar için parça, işçilik ve servis ulaşım
          ücreti alınmaz.
        </li>
        <li>Onarım, arızanın servise bildirildiği tarihten itibaren en fazla 20 iş günü içinde tamamlanır.</li>
        <li>
          Aynı arızanın tekrarlanması ya da onarımın mümkün olmaması hâlinde ürünün değiştirilmesini, bedel iadesini veya
          ayıp oranında indirim yapılmasını talep etme haklarınız saklıdır.
        </li>
        <li>Garanti kapsamında değiştirilen arızalı parçalar yetkili servise teslim edilir.</li>
      </ul>
      <p>
        Garanti kapsamı dışında kalan durumların listesi ve ürün gruplarına göre garanti süreleri için
        <NuxtLink to="/warranty">Garanti Koşulları</NuxtLink> sayfasına bakabilirsiniz.
      </p>
    </section>

    <section id="ucretlendirme" class="info-page__section" aria-labelledby="ucretlendirme-title">
      <h2 id="ucretlendirme-title">5. Garanti dışı işlemler ve ücretlendirme ilkeleri</h2>
      <p>
        Garanti süresi dolmuş ürünlerde ve garanti kapsamı dışında kalan durumlarda (ör. kullanım hatası, yetkisiz müdahale,
        voltaj dalgalanması gibi dış etkenler) verilen hizmetler ücretlidir. Ücretlendirmede şu ilkeler uygulanır:
      </p>
      <ul>
        <li>
          <strong>Önce bilgi, sonra onay:</strong> arıza tespitinden sonra parça ve işçilik bedelini içeren tahmini tutar
          size bildirilir; onayınız alınmadan ücretli işleme başlanmaz.
        </li>
        <li>
          <strong>Açık kalemler:</strong> faturada servis ziyaret bedeli, işçilik ve kullanılan yedek parçalar ayrı ayrı
          gösterilir.
        </li>
        <li>
          <strong>Onarımı kabul etmezseniz:</strong> yalnızca size önceden bildirilen servis ziyaret bedeli alınabilir.
        </li>
        <li>
          <strong>Hizmet güvencesi:</strong> ücretli onarımda değiştirilen parçalar ve yapılan işçilik, faturada belirtilen
          süre boyunca aynı arızaya karşı güvence altındadır.
        </li>
        <li>
          <strong>Güncel tarife:</strong> ziyaret ve işçilik bedellerini talep sırasında çağrı merkezimizden
          öğrenebilirsiniz.
        </li>
      </ul>
    </section>

    <section id="yedek-parca" class="info-page__section" aria-labelledby="yedek-parca-title">
      <h2 id="yedek-parca-title">6. Yedek parça</h2>
      <ul>
        <li>Onarımlarda yalnızca orijinal ya da üretici onaylı yedek parça kullanılır.</li>
        <li>Yedek parçalar, ürünün mevzuatta belirlenen kullanım ömrü boyunca temin edilebilir durumda tutulur.</li>
        <li>
          Stokta bulunmayan parçalar sipariş edilir; tedarik süresi randevu sırasında size bildirilir ve garanti
          kapsamındaki onarımlarda azami onarım süresine dahildir.
        </li>
        <li>
          Elektrik, gaz ve su bağlantılı parçaların yetkili servis dışındaki kişilerce değiştirilmesi güvenlik riski
          doğurur ve garanti kapsamını etkileyebilir.
        </li>
      </ul>
    </section>

    <section id="kurulum" class="info-page__section" aria-labelledby="kurulum-title">
      <h2 id="kurulum-title">7. Kurulum</h2>
      <p>
        Ankastre ürünler, çamaşır, kurutma ve bulaşık makineleri ile klimalar gibi kurulum gerektiren ürünlerin ilk kurulumu
        yetkili servis tarafından yapılır. Siparişiniz sırasında randevulu teslimat ve kurulum seçeneğini
        seçebilirsiniz; ayrıntılar <NuxtLink to="/shipping">Kargo ve Teslimat</NuxtLink> sayfasındadır.
      </p>
      <ul>
        <li>
          Kurulum yerinin hazır olması (topraklı priz, uygun su ve gider bağlantısı, ankastre ürünler için ölçüye uygun
          dolap boşluğu) sizin sorumluluğunuzdadır.
        </li>
        <li>
          Standart kurulumun dışında kalan işler (ör. tesisat uzatma, dolap tadilatı, klima için ek boru ve konsol)
          ücretlidir ve işe başlamadan önce size bildirilir.
        </li>
        <li>Kurulumdan sonra ürün çalıştırılarak kontrol edilir ve temel kullanım bilgisi verilir.</li>
        <li>Yetkili servis dışında yapılan kurulumlardan kaynaklanan arıza ve hasarlar garanti kapsamı dışında kalır.</li>
      </ul>
      <p>
        Hangi ürünün evinize ve kullanımınıza uygun olduğuna karar verirken
        <NuxtLink to="/buying-guides">Satın Alma Rehberleri</NuxtLink> sayfasından yararlanabilirsiniz.
      </p>
    </section>

    <section id="randevu-degisikligi" class="info-page__section" aria-labelledby="randevu-degisikligi-title">
      <h2 id="randevu-degisikligi-title">8. Randevu iptali ve değişikliği</h2>
      <ul>
        <li>
          Randevunuzu, randevu saatinden en az 24 saat önce kayıt numaranızla çağrı merkezimize başvurarak ücretsiz olarak
          değiştirebilir veya iptal edebilirsiniz.
        </li>
        <li>
          Servis ekibinin randevuya gecikmesi ya da gelememesi hâlinde size önceden haber verilir ve yeni randevunuz
          öncelikli olarak planlanır.
        </li>
        <li>
          Randevu saatinde adreste kimse bulunmazsa talep kapatılır; yeni bir randevu için talebinizi yenilemeniz gerekir.
        </li>
        <li>
          Garanti dışı ücretli işlemlerde, haber verilmeden gerçekleşmeyen randevular için servis ziyaret bedeli
          yansıtılabilir; bu durum randevu oluşturulurken size açıkça bildirilir.
        </li>
      </ul>
    </section>

    <section id="sorumluluk" class="info-page__section" aria-labelledby="sorumluluk-title">
      <h2 id="sorumluluk-title">9. Sorumluluğun sınırları</h2>
      <p>
        Yetkili servis, kendi personelinin yaptığı işlemlerden ve kullandığı parçalardan sorumludur. Aşağıdaki
        durumlardan doğan zararlar bu sorumluluğun dışındadır:
      </p>
      <ul>
        <li>Kullanım kılavuzuna aykırı kullanım ya da yetkisiz kişilerin ürüne müdahalesi</li>
        <li>Uygun olmayan elektrik, su veya gaz tesisatı (ör. topraksız priz, aşırı yüksek su basıncı)</li>
        <li>Servis öncesinde ürünün içinden çıkarılmayan gıda, çamaşır ve benzeri eşyalar</li>
        <li>Ürünün bulunduğu yerin servis ekibinin güvenle çalışmasına imkân vermemesi</li>
      </ul>
      <p>
        Bu sınırlamalar, ayıplı ürün nedeniyle uğradığınız zararlar için 6502 sayılı Tüketicinin Korunması Hakkında
        Kanun’dan doğan haklarınızı ortadan kaldırmaz.
      </p>
    </section>

    <section id="kisisel-veriler" class="info-page__section" aria-labelledby="kisisel-veriler-title">
      <h2 id="kisisel-veriler-title">10. Kişisel veriler</h2>
      <p>
        Servis talebi oluştururken paylaştığınız ad, iletişim, adres ve ürün bilgileri yalnızca talebinizin yerine
        getirilmesi amacıyla işlenir ve bu amaçla sınırlı olarak ilgili yetkili servisle paylaşılır. Kişisel verilerinizin
        işlenmesine ilişkin ayrıntılar ve haklarınız <NuxtLink to="/privacy">Gizlilik ve KVKK</NuxtLink> sayfasında yer alır.
      </p>
    </section>

    <section id="uyusmazlik" class="info-page__section" aria-labelledby="uyusmazlik-title">
      <h2 id="uyusmazlik-title">11. Uyuşmazlıkların çözümü</h2>
      <p>
        Satış sonrası hizmetlerle ilgili şikâyetlerinizi öncelikle müşteri hizmetlerimize iletmenizi rica ederiz.
        Başvurunuzun nasıl ele alındığını <NuxtLink to="/customer-satisfaction">Müşteri Memnuniyeti Politikası</NuxtLink>
        sayfasında bulabilirsiniz; yazılı başvuru için <NuxtLink to="/contact?subject=feedback#iletisim-formu">iletişim
        formunda “Öneri ve şikâyet”</NuxtLink> konusunu seçebilirsiniz.
      </p>
      <p>
        Çözüme ulaşılamaması hâlinde, Ticaret Bakanlığı tarafından her yıl belirlenen parasal sınırlar içinde kalan
        uyuşmazlıklar için yerleşim yerinizdeki ya da işlemi yaptığınız yerdeki tüketici hakem heyetine, bu sınırları aşan
        uyuşmazlıklar için tüketici mahkemesine başvurabilirsiniz. Tüketici hakem heyetine başvuru e-Devlet üzerinden de
        yapılabilir; tüketici mahkemesinde dava açmadan önce, mevzuatın öngördüğü hâllerde arabuluculuk yoluna başvurulması
        gerekir.
      </p>
    </section>

    <section id="yururluk" class="info-page__section" aria-labelledby="yururluk-title">
      <h2 id="yururluk-title">12. Yürürlük</h2>
      <p>
        Bu koşullar yayımlandığı tarihte yürürlüğe girer ve bu tarihten sonra oluşturulan servis taleplerine uygulanır.
        Koşullarda yapılacak değişiklikler bu sayfada yayımlanır; sayfanın başındaki “Son güncelleme” tarihi en son
        değişikliği gösterir. Siteyi kullanmaya ilişkin genel kurallar için
        <NuxtLink to="/terms">Kullanım Koşulları</NuxtLink>, iade ve değişim için
        <NuxtLink to="/returns">İade Koşulları</NuxtLink> sayfalarına göz atabilirsiniz.
      </p>
    </section>

    <AlertBox :live="false" variant="info" title="Eğitim amaçlı örnek metin" class="info-page__note">
      <p>
        Bu metin, Web Programlama dersi için hazırlanmış eğitim amaçlı bir arayüz klonunun parçasıdır ve hukuki bağlayıcılığı
        olmayan örnek bir metindir. Sitede gerçek servis kaydı oluşturulmaz, randevu verilmez ve ücret tahsil edilmez.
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

.info-page__note {
  margin-top: var(--space-12);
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

/* ---- Tanımlar (terms.vue özet listesiyle aynı görünüm) ---- */
.info-terms {
  margin: var(--space-5) 0 0;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-sm);
}

.info-terms__row {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: var(--space-1);
  padding: var(--space-3) var(--space-4);
  border-bottom: 1px solid var(--color-border);
  font-size: var(--fs-sm);
  line-height: var(--lh-normal);
}

.info-terms__row:last-child {
  border-bottom: 0;
}

.info-terms dt {
  font-weight: var(--fw-semibold);
}

.info-terms dd {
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

  .info-terms__row {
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
