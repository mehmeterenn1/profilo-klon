<script setup lang="ts">
/**
 * /product-security — Ürün Güvenlik Açığı Bildirimi (info layout; routeRules prerender → SSG, dev'de SSR). Statik içerik.
 * Bağlantılı ürünler (Home Connect) ve dijital hizmetler için sorumlu açıklama politikası: kapsam / kapsam dışı, bildirim
 * kanalları, bildirim içeriği, süreç ve hedef süreler (tablo), iyi niyetli araştırmacılara güvence, yapılmaması gerekenler.
 * Profilo metin sayfaları gibi H1 + zengin metin; kırıntı, giriş paragrafı, öne çıkan kartlar, uyarı kutuları,
 * "Bu sayfada" listesi ve düğme satırları Profilo'da olmadığı için kaldırıldı (stiller info layout'ta).
 * E-posta adresi açıkça kurgusaldır (`@profiloklon.example`).
 */

definePageMeta({ layout: 'info', fluidRoot: true })

interface ProcessRow {
  stage: string
  target: string
}

/** Kurgusal güvenlik bildirimi adresi — eğitim projesi, ileti kabul etmez */
const SECURITY_EMAIL = 'guvenlik@profiloklon.example'
const securityMailHref = `mailto:${SECURITY_EMAIL}?subject=${encodeURIComponent('Güvenlik açığı bildirimi')}`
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
    <header class="info-page__header">
      <h1 class="info-page__title">Ürün Güvenlik Açıklarını Bildirme</h1>
    </header>

    <section id="kapsam" class="info-page__section" aria-labelledby="kapsam-title">
      <h2 id="kapsam-title">Kapsam</h2>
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
      <h2 id="kapsam-disi-title">Kapsam dışı konular</h2>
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
    </section>

    <section id="nasil-bildirilir" class="info-page__section" aria-labelledby="nasil-bildirilir-title">
      <h2 id="nasil-bildirilir-title">Nasıl bildirilir?</h2>
      <p>Güvenlik bildirimlerinizi aşağıdaki kanallardan iletebilirsiniz:</p>
      <ul>
        <li>
          E-posta: <a :href="securityMailHref">{{ SECURITY_EMAIL }}</a>
          <span> (eğitim projesi için kurgusal adres)</span>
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
    </section>

    <section id="bildirim-icerigi" class="info-page__section" aria-labelledby="bildirim-icerigi-title">
      <h2 id="bildirim-icerigi-title">Bildirimde yer alması gerekenler</h2>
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
      <h2 id="surec-title">Süreç ve hedef süreler</h2>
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
      <p>
        Önem derecesini belirlerken açığın ne kadar kolay kötüye kullanılabileceğini, etkilediği kullanıcı sayısını ve
        kişisel veriler ya da fiziksel güvenlik üzerindeki olası etkisini birlikte değerlendiririz.
      </p>
    </section>

    <section id="guvence" class="info-page__section" aria-labelledby="guvence-title">
      <h2 id="guvence-title">İyi niyetli araştırmacılar için güvence</h2>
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
      <h2 id="yapilmamasi-gerekenler-title">Yapılmaması gerekenler</h2>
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

  </article>
</template>

<style scoped>
/* Başlık, bölüm, tablo, adım ve terim stilleri info layout'tan gelir (zengin metin) */
.info-page {
  min-width: 0;
}
</style>
