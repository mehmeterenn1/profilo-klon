<script setup lang="ts">
/**
 * /customer-satisfaction — Müşteri Memnuniyeti Politikası (info layout; routeRules prerender → SSG, dev'de SSR). Statik içerik.
 * İlkeler (liste), talep/şikâyet süreci (numaralı adımlar), hizmet taahhütleri tablosu ve iletişim kanalları (liste).
 * Taahhüt süreleri diğer bilgi sayfalarıyla tutarlıdır: yazılı başvuruya ilk yanıt 2 iş günü (/contact), garanti içi
 * onarım en fazla 20 iş günü (/warranty), ücret iadesi kontrolden sonra 3 iş günü (/returns), KVKK başvurusu 30 gün (/privacy).
 * Metin özgündür; telefon CUSTOMER_SERVICE_PHONE (kurgusal). Başlık Profilo'daki gibi "B/S/H Müşteri Memnuniyeti
 * Politikası" (≥1200 iki satır, <720 üç satır; footer/menü etiketi kısa ad "Müşteri Memnuniyeti Politikası" olarak kalır).
 * Profilo metin sayfaları gibi H1 + zengin metin; kırıntı, giriş paragrafı, öne çıkan kartlar, uyarı kutuları,
 * "Bu sayfada" listesi ve düğme satırları Profilo'da olmadığı için kaldırıldı (stiller info layout'ta).
 */
import { CUSTOMER_SERVICE_PHONE } from '~/utils/constants'

definePageMeta({ layout: 'info', fluidRoot: true })

interface Principle {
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
  title: string
  text: string
  linkLabel: string
  to?: string
  href?: string
}

const phoneHref = `tel:${CUSTOMER_SERVICE_PHONE.replace(/\s/g, '')}`

const principles: readonly Principle[] = [
  {
    title: 'Erişilebilirlik',
    text: 'Bize telefonla, yazılı olarak ya da çevrim içi formlarla ulaşabilirsiniz. Kanallarımızı herkesin rahatça kullanabileceği sadelikte tutar, desteğe ihtiyaç duyan müşterilerimize öncelik veririz.',
  },
  {
    title: 'Şeffaflık',
    text: 'Talebinizin hangi aşamada olduğunu, olası ücretleri ve tahmini süreleri işlemden önce açıkça paylaşır; verdiğimiz bilgileri yazılı olarak da teyit ederiz.',
  },
  {
    title: 'Hızlı çözüm',
    text: 'Taleplerinizi mümkün olduğunca ilk temasta sonuçlandırır, sonuçlandıramadıklarımızı sorumlu ekibe vakit kaybetmeden aktarırız.',
  },
  {
    title: 'Gizlilik',
    text: 'Paylaştığınız kişisel bilgileri yalnızca talebinizi çözmek için kullanır, KVKK’ya uygun şekilde korur ve gereğinden uzun saklamayız.',
  },
  {
    title: 'Adil ve saygılı yaklaşım',
    text: 'Her başvuruyu aynı özenle, tarafsız ve nazik bir dille değerlendirir; verdiğimiz kararların gerekçesini açıklarız.',
  },
  {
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
  { topic: 'Çağrı merkezine ulaşma', target: 'Haftanın 7 günü, günün 24 saati canlı destek' },
  { topic: 'Yazılı başvurulara (e-posta, iletişim formu) ilk yanıt', target: 'En geç 2 iş günü içinde' },
  { topic: 'Garanti kapsamındaki onarımın tamamlanması', target: 'Servise bildirimden itibaren en fazla 20 iş günü' },
  { topic: 'İade edilen ürünün ücret iadesinin başlatılması', target: 'Ürün kontrolünden sonra 3 iş günü içinde' },
  { topic: 'Kişisel verilere ilişkin (KVKK) başvurular', target: 'En geç 30 gün içinde, ücretsiz' },
]

const channels: readonly Channel[] = [
  {
    title: 'Çağrı merkezi',
    text: 'Haftanın 7 günü, günün 24 saati sorularınızı yanıtlıyoruz.',
    linkLabel: CUSTOMER_SERVICE_PHONE,
    href: phoneHref,
  },
  {
    title: 'Öneri ve şikâyet formu',
    text: 'Görüşlerinizi yazılı olarak iletin; en geç 2 iş günü içinde size dönüş yapıyoruz.',
    linkLabel: 'Formu açın',
    to: '/contact?subject=feedback#iletisim-formu',
  },
  {
    title: 'Servis talebi',
    text: 'Kurulum, bakım veya arıza için yetkili servis randevusu isteyin.',
    linkLabel: 'Servis Hizmetlerimiz',
    to: '/services',
  },
  {
    title: 'Onarım takibi',
    text: 'Servis kayıt numaranızla onarımınızın hangi aşamada olduğunu görün.',
    linkLabel: 'Onarım Takibi',
    to: '/repair',
  },
  {
    title: 'Sıkça sorulan sorular',
    text: 'Sipariş, teslimat, iade ve garantiyle ilgili hazır yanıtlara hemen ulaşın.',
    linkLabel: 'Soruları inceleyin',
    to: '/faq',
  },
  {
    title: 'Yetkili satıcılar',
    text: 'Ürünleri yakından görmek ve yüz yüze destek almak için size en yakın satıcıyı bulun.',
    linkLabel: 'Satıcı bulun',
    to: '/stores',
  },
]

useSeo({
  title: 'BSH Müşteri Memnuniyeti Politikası',
  description:
    'Erişilebilirlik, şeffaflık ve hızlı çözüm ilkelerimiz; talep ve şikâyet süreci, hizmet taahhüt süreleri ve bize ulaşabileceğiniz iletişim kanalları.',
  path: '/customer-satisfaction',
})
</script>

<template>
  <article class="info-page">
    <header class="info-page__header">
      <h1 class="info-page__title">B/S/H Müşteri Memnuniyeti Politikası</h1>
    </header>

    <section class="info-page__section" aria-labelledby="satisfaction-principles-title">
      <h2 id="satisfaction-principles-title">İlkelerimiz</h2>
      <ul>
        <li v-for="item in principles" :key="item.title">
          <strong>{{ item.title }}:</strong> {{ item.text }}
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
      <p>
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
      <ul>
        <li v-for="channel in channels" :key="channel.title">
          <strong>{{ channel.title }}:</strong> {{ channel.text }}
          <a v-if="channel.href" :href="channel.href">{{ channel.linkLabel }}</a>
          <NuxtLink v-else :to="channel.to ?? '/contact'">{{ channel.linkLabel }}</NuxtLink>
        </li>
      </ul>
      <p>
        Kişisel verilerinizin nasıl işlendiğini <NuxtLink to="/privacy">Gizlilik ve KVKK</NuxtLink> sayfasında,
        üyelikle kullanabileceğiniz hizmetleri <NuxtLink to="/member-benefits">Üyelik Avantajları</NuxtLink> sayfasında
        bulabilirsiniz.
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
