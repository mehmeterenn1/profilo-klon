<script setup lang="ts">
/**
 * /returns — İade ve değişim koşulları (info layout; routeRules prerender → SSG, dev'de SSR). Statik içerik.
 * 14 günlük cayma hakkı, numaralı iade adımları, istisnalar, iade gönderimi ve ücret iade süreleri.
 * Bilgiler SSS (server-api/data/faq.json) yanıtlarıyla tutarlıdır; gerçek iade işlemi yapılmaz (demo).
 * Profilo metin sayfaları gibi H1 + zengin metin; kırıntı, giriş paragrafı, öne çıkan kartlar, uyarı kutuları,
 * "Bu sayfada" listesi ve düğme satırları Profilo'da olmadığı için kaldırıldı (stiller info layout'ta).
 */

definePageMeta({ layout: 'info', fluidRoot: true })

interface ReturnStep {
  title: string
  text: string
}

interface RefundRow {
  method: string
  detail: string
}

const steps: readonly ReturnStep[] = [
  {
    title: 'Talebinizi iletin',
    text: 'Çağrı merkezimizi arayın ya da iletişim formunda “İade ve değişim” konusunu seçin. Sipariş numaranızı ve iade etmek istediğiniz ürünü belirtmeniz yeterlidir.',
  },
  {
    title: 'Ürünü hazırlayın',
    text: 'Ürünü tüm aksesuarları, kullanım kılavuzu ve faturasıyla birlikte, mümkünse orijinal ambalajında gönderime hazır hâle getirin.',
  },
  {
    title: 'Teslim alma randevusu',
    text: 'Talebiniz onaylandığında anlaşmalı kargo ya da lojistik firması sizinle iletişime geçer ve ürünü adresinizden teslim alır. Büyük ev aletlerinde demontaj yetkili servis tarafından yapılır.',
  },
  {
    title: 'Kontrol',
    text: 'Ürün depomuza ulaştığında iade koşullarına uygunluğu kontrol edilir ve sonuç size e-posta ile bildirilir.',
  },
  {
    title: 'Ücret iadesi',
    text: 'Kontrolün ardından ücret iadesi 3 iş günü içinde, ödemeyi yaptığınız karta başlatılır.',
  },
]

const refundRows: readonly RefundRow[] = [
  {
    method: 'Kredi kartı — tek çekim',
    detail: 'Tutar kartınıza iade edilir; hesap özetinize yansıması bankanıza göre 2–10 iş günü sürebilir.',
  },
  {
    method: 'Kredi kartı — taksitli',
    detail: 'İade tutarı bankanız tarafından, alışverişteki taksit sayısına bağlı olarak taksitler hâlinde kartınıza yansıtılabilir.',
  },
  {
    method: 'Banka kartı',
    detail: 'Tutar kartınızın bağlı olduğu hesaba aktarılır; yansıma süresi bankanıza göre 2–10 iş günüdür.',
  },
]

useSeo({
  title: 'İade Koşulları',
  description:
    '14 günlük cayma hakkı, adım adım iade süreci, iade edilemeyen ürünler, ücretsiz teslim alma ve ücret iade süreleri hakkında bilgi alın.',
  path: '/returns',
})
</script>

<template>
  <article class="info-page">
    <header class="info-page__header">
      <h1 class="info-page__title">Online Satış İade Koşulları</h1>
    </header>

    <section class="info-page__section" aria-labelledby="returns-right-title">
      <h2 id="returns-right-title">Cayma hakkı</h2>
      <p>
        Mesafeli sözleşmelerle satın aldığınız ürünler için, ürünün size teslim edildiği günden itibaren 14 gün içinde
        cayma hakkınızı kullanabilirsiniz. Birden fazla ürünün ayrı ayrı teslim edildiği siparişlerde süre, son ürünün
        teslim alındığı gün başlar. Cayma hakkını kullanmanız için gerekçe göstermeniz gerekmez ve herhangi bir cezai
        şart uygulanmaz.
      </p>
      <p>İadenin kabul edilebilmesi için ürünün:</p>
      <ul>
        <li>kullanılmamış ve yeniden satılabilir durumda olması,</li>
        <li>tüm aksesuarları, kullanım kılavuzu ve garanti belgesiyle eksiksiz gönderilmesi,</li>
        <li>mümkünse orijinal ambalajında ve faturasıyla birlikte teslim edilmesi gerekir.</li>
      </ul>
    </section>

    <section class="info-page__section" aria-labelledby="returns-steps-title">
      <h2 id="returns-steps-title">Adım adım iade</h2>
      <ol class="info-steps">
        <li v-for="step in steps" :key="step.title" class="info-steps__item">
          <h3 class="info-steps__title">{{ step.title }}</h3>
          <p class="info-steps__text">{{ step.text }}</p>
        </li>
      </ol>
    </section>

    <section class="info-page__section" aria-labelledby="returns-exceptions-title">
      <h2 id="returns-exceptions-title">Cayma hakkının kullanılamadığı durumlar</h2>
      <p>Mevzuat gereği aşağıdaki ürünlerde cayma hakkı kullanılamaz:</p>
      <ul>
        <li>Sizin isteğiniz ya da kişisel ihtiyaçlarınız doğrultusunda özel olarak hazırlanan ürünler</li>
        <li>
          Teslimattan sonra koruyucu ambalajı, bandı veya mührü açılmış olup iadesi sağlık ve hijyen açısından uygun
          olmayan ürünler (ör. kişisel bakım aletleri)
        </li>
        <li>Teslimattan sonra başka ürünlerle karışan ve doğası gereği ayrıştırılamayan ürünler</li>
        <li>Kurulumu yetkili servis tarafından yapılarak kullanılmaya başlanmış ürünler</li>
      </ul>
      <p>
        Kurulumu yapılmış ürünlerde değişim, yalnızca yetkili servisin tespit ettiği üretim kaynaklı arızalarda mümkündür.
        Bu durumda <NuxtLink to="/warranty">garanti koşulları</NuxtLink> geçerlidir.
      </p>
    </section>

    <section class="info-page__section" aria-labelledby="returns-damaged-title">
      <h2 id="returns-damaged-title">Hasarlı veya hatalı ürün teslimatı</h2>
      <p>
        Teslimat sırasında ambalajda ezik, yırtık ya da ıslaklık fark ederseniz görevliden hasar tespit tutanağı
        düzenlemesini isteyin ve ürünü teslim almayın. Yeni ürününüz size en kısa sürede yeniden gönderilir.
      </p>
    </section>

    <section class="info-page__section" aria-labelledby="returns-refund-title">
      <h2 id="returns-refund-title">Gönderim ücreti ve ücret iadesi</h2>
      <p>
        Cayma hakkı kapsamındaki iadelerde ürün adresinizden ücretsiz olarak teslim alınır; ürünü kendiniz kargoya
        vermeniz gerekmez. Ücret iadesi, ödemeyi yaptığınız yönteme göre aşağıdaki şekilde gerçekleşir:
      </p>
      <div class="info-table-wrap">
        <table class="info-table info-table--stack">
          <caption class="visually-hidden">Ödeme yöntemine göre ücret iadesi</caption>
          <thead>
            <tr>
              <th scope="col">Ödeme yöntemi</th>
              <th scope="col">İade süreci</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="row in refundRows" :key="row.method">
              <th scope="row">{{ row.method }}</th>
              <td data-label="İade süreci">{{ row.detail }}</td>
            </tr>
          </tbody>
        </table>
      </div>
      <p>
        Tüm ödemeler, cayma bildiriminizin bize ulaştığı tarihten itibaren en geç 14 gün içinde iade edilir.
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
