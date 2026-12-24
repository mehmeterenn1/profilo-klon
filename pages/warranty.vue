<script setup lang="ts">
/**
 * /warranty — Garanti koşulları (info layout; routeRules prerender → SSG, dev'de SSR).
 * Profilo "Online Satış Garanti Koşulları" sayfası gibi: H1 + tek zengin metin akışı (14/20 paragraflar, kalın ara
 * başlıklar — `info-page--plain`). Kırıntı, giriş paragrafı, öne çıkan kartlar, süre tablosu, düğme satırı ve demo
 * kutusu Profilo'da olmadığı için kaldırıldı; içerik (süreler, kapsam, servis, istisnalar) metin olarak korunur.
 */
definePageMeta({ layout: 'info', fluidRoot: true })

useSeo({
  title: 'Garanti Koşulları',
  description:
    'Ürün gruplarına göre garanti süreleri, 10 yıla varan motor ve kompresör garantisi, yetkili servis talebi ve garanti kapsamı dışındaki durumlar.',
  path: '/warranty',
})
</script>

<template>
  <article class="info-page info-page--plain">
    <header class="info-page__header">
      <h1 class="info-page__title">Online Satış Garanti Koşulları</h1>
    </header>

    <section class="info-page__section" aria-labelledby="warranty-periods-title">
      <h2 id="warranty-periods-title">Garanti süreleri</h2>
      <p>
        Online mağazadan aldığınız tüm ürünler, size teslim edildiği tarihten itibaren en az 2 yıl garanti kapsamındadır.
        Garanti süresince yapılan onarımlarda işçilik ve parça ücreti alınmaz. Seçili buzdolabı modellerinde kompresöre,
        seçili çamaşır makinesi ve elektrikli süpürge modellerinde motora 10 yıla varan ek garanti sunulur; ek garanti
        bulunan modellerde bu bilgi ürün sayfasında ayrıca belirtilir.
      </p>
      <p>
        Ürün seçerken <NuxtLink to="/buying-guides">Satın Alma Rehberleri</NuxtLink> sayfamızdan da yararlanabilirsiniz.
      </p>
    </section>

    <section class="info-page__section" aria-labelledby="warranty-scope-title">
      <h2 id="warranty-scope-title">Garanti kapsamı</h2>
      <p>
        Garanti süresi içindeki malzeme ve üretim kaynaklı arızalar ücretsiz onarılır; onarım süresi, servise bildirim
        tarihinden itibaren en fazla 20 iş günüdür. Aynı arızanın garanti süresi içinde tekrarlanması ya da onarımın
        azami süreyi aşması hâlinde ürünün değiştirilmesini, bedel iadesini veya ayıp oranında indirim yapılmasını talep
        edebilirsiniz.
      </p>
    </section>

    <section class="info-page__section" aria-labelledby="warranty-service-title">
      <h2 id="warranty-service-title">Yetkili servis talebi</h2>
      <p>
        Arıza, bakım veya kurulum talepleriniz için <NuxtLink to="/services">Servis Hizmetlerimiz</NuxtLink> sayfasından
        çevrim içi talep oluşturabilir, çağrı merkezimizi arayabilir ya da
        <NuxtLink to="/contact?subject=warranty#iletisim-formu">iletişim formunda</NuxtLink> “Garanti ve teknik servis”
        konusunu seçebilirsiniz. Talep oluştururken ürün etiketindeki model ve seri numarasını, fatura ya da sipariş
        numaranızı ve arızanın kısa bir tarifini hazır bulundurun. Onarımınızın hangi aşamada olduğunu kayıt numaranızla
        <NuxtLink to="/repair">Onarım Takibi</NuxtLink> sayfasından izleyebilirsiniz.
      </p>
      <p>
        Randevu, ücretlendirme, yedek parça ve kurulum kuralları için
        <NuxtLink to="/after-sales-terms">Satış Sonrası Hizmetler Hüküm ve Koşulları</NuxtLink> sayfasına bakabilirsiniz.
      </p>
    </section>

    <section class="info-page__section" aria-labelledby="warranty-excluded-title">
      <h2 id="warranty-excluded-title">Garanti kapsamı dışında kalan durumlar</h2>
      <p>
        Kullanım kılavuzuna aykırı kullanım, yetkili servis dışındaki kişilerin müdahalesi, teslimattan sonra taşıma,
        düşme ya da çarpma sonucu oluşan hasarlar, voltaj dalgalanması, yangın ve su baskını gibi dış etkenler, ev tipi
        ürünlerin ticari amaçla kullanılması ve lamba, filtre, conta gibi kullanıma bağlı olarak eskiyen sarf parçaları
        garanti kapsamı dışındadır.
      </p>
    </section>

    <section class="info-page__section" aria-labelledby="warranty-document-title">
      <h2 id="warranty-document-title">Garanti belgesi</h2>
      <p>
        Garanti kaydınız ürünün seri numarası üzerinden elektronik olarak tutulur; garanti belgenizi kaybetmeniz
        garantinizi etkilemez. Teslimat ve kurulum için <NuxtLink to="/shipping">Kargo ve Teslimat</NuxtLink>, iade
        koşulları için <NuxtLink to="/returns">İade Koşulları</NuxtLink> sayfalarına göz atabilirsiniz. Bu site eğitim
        amaçlı bir demodur; gerçek bir servis kaydı oluşturulmaz.
      </p>
    </section>
  </article>
</template>

<style scoped>
/* Başlık, bölüm ve metin stilleri info layout'tan gelir (zengin metin, `info-page--plain`) */
.info-page {
  min-width: 0;
}
</style>
