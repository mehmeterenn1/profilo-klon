<script setup lang="ts">
/**
 * /after-sales-terms — Satış Sonrası Hizmetler Hüküm ve Koşulları (info layout; routeRules prerender → SSG, dev'de SSR).
 * Statik bölümler (ara başlıklar kalın paragraf görünümünde, info-page--plain). Kurulum, bakım, onarım, yedek parça ve
 * randevu kurallarını özetler; garanti süreleri /warranty, servis talebi /services, onarım takibi /repair ile tutarlıdır
 * (garanti en az 2 yıl, azami onarım süresi 20 iş günü). Metin özgün ve kurgusaldır: hukuki bağlayıcılığı yoktur,
 * telefon CUSTOMER_SERVICE_PHONE, gerçek firma adresi yok.
 * Profilo metin sayfaları gibi H1 + zengin metin; kırıntı, giriş paragrafı, öne çıkan kartlar, uyarı kutuları,
 * "Bu sayfada" listesi ve düğme satırları Profilo'da olmadığı için kaldırıldı (stiller info layout'ta).
 */
import { CUSTOMER_SERVICE_PHONE } from '~/utils/constants'

definePageMeta({ layout: 'info', fluidRoot: true })

interface Definition {
  term: string
  text: string
}

const phoneHref = `tel:${CUSTOMER_SERVICE_PHONE.replace(/\s/g, '')}`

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
  <article class="info-page info-page--plain">
    <header class="info-page__header">
      <h1 class="info-page__title">Satış Sonrası Hizmetler Hüküm ve Koşulları</h1>
    </header>

    <section id="kapsam" class="info-page__section" aria-labelledby="kapsam-title">
      <h2 id="kapsam-title">Kapsam</h2>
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
      <h2 id="tanimlar-title">Tanımlar</h2>
      <dl class="info-terms">
        <div v-for="item in definitions" :key="item.term" class="info-terms__row">
          <dt>{{ item.term }}</dt>
          <dd>{{ item.text }}</dd>
        </div>
      </dl>
    </section>

    <section id="servis-talebi" class="info-page__section" aria-labelledby="servis-talebi-title">
      <h2 id="servis-talebi-title">Servis talebi ve randevu</h2>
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
    </section>

    <section id="garanti-kapsami" class="info-page__section" aria-labelledby="garanti-kapsami-title">
      <h2 id="garanti-kapsami-title">Garanti kapsamındaki işlemler</h2>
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
      <h2 id="ucretlendirme-title">Garanti dışı işlemler ve ücretlendirme ilkeleri</h2>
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
      <h2 id="yedek-parca-title">Yedek parça</h2>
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
      <h2 id="kurulum-title">Kurulum</h2>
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
      <h2 id="randevu-degisikligi-title">Randevu iptali ve değişikliği</h2>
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
      <h2 id="sorumluluk-title">Sorumluluğun sınırları</h2>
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
      <h2 id="kisisel-veriler-title">Kişisel veriler</h2>
      <p>
        Servis talebi oluştururken paylaştığınız ad, iletişim, adres ve ürün bilgileri yalnızca talebinizin yerine
        getirilmesi amacıyla işlenir ve bu amaçla sınırlı olarak ilgili yetkili servisle paylaşılır. Kişisel verilerinizin
        işlenmesine ilişkin ayrıntılar ve haklarınız <NuxtLink to="/privacy">Gizlilik ve KVKK</NuxtLink> sayfasında yer alır.
      </p>
    </section>

    <section id="uyusmazlik" class="info-page__section" aria-labelledby="uyusmazlik-title">
      <h2 id="uyusmazlik-title">Uyuşmazlıkların çözümü</h2>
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
      <h2 id="yururluk-title">Yürürlük</h2>
      <p>
        Bu koşullar yayımlandığı tarihte yürürlüğe girer ve bu tarihten sonra oluşturulan servis taleplerine uygulanır.
        Koşullarda yapılacak değişiklikler bu sayfada yayımlanır; sayfanın başındaki “Son güncelleme” tarihi en son
        değişikliği gösterir. Siteyi kullanmaya ilişkin genel kurallar için
        <NuxtLink to="/terms">Kullanım Koşulları</NuxtLink>, iade ve değişim için
        <NuxtLink to="/returns">İade Koşulları</NuxtLink> sayfalarına göz atabilirsiniz.
      </p>
    </section>

  </article>
</template>

<style scoped>
/* Başlık, bölüm, tablo, adım ve terim stilleri info layout'tan gelir (zengin metin) */
.info-page {
  min-width: 0;
}
</style>
