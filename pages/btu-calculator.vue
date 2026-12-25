<script setup lang="ts">
/**
 * /btu-calculator — BTU Hesaplama Asistanı (info layout; routeRules prerender → SSG).
 * Başlık ve kısa giriş, dört soruluk sihirbaz (BtuCalculator), altında dört açıklama bölümü. Hesap tarayıcıda yapılır,
 * API isteği yoktur (utils/btu.ts). Metinler klima satın alma rehberiyle (/buying-guides/klima-secimi) tutarlıdır.
 * JSON-LD: BreadcrumbList (görünür kırıntı yok; diğer bilgi sayfaları gibi).
 */
definePageMeta({ layout: 'info', fluidRoot: true })

const PAGE_PATH = '/btu-calculator'
const PAGE_TITLE = 'BTU Hesaplama Asistanı'

useSeo({
  title: PAGE_TITLE,
  description:
    'Oda büyüklüğü, güneş, yalıtım ve kişi sayısına göre klimanız için gereken yaklaşık BTU değerini hesaplayın, uygun kapasitedeki klimaları görün.',
  image: '/images/lifestyle/klima-1.webp',
  path: PAGE_PATH,
})

const config = useRuntimeConfig()
const siteUrl = String(config.public.siteUrl || '').replace(/\/+$/, '')
useHead({
  script: [
    {
      key: 'btu-calculator-breadcrumb-jsonld',
      type: 'application/ld+json',
      innerHTML: serializeJsonLd(
        buildBreadcrumbJsonLd(
          [{ label: 'Ana Sayfa', to: '/' }, { label: 'Klima', to: '/category/klima' }, { label: PAGE_TITLE }],
          siteUrl,
          PAGE_PATH,
        ),
      ),
    },
  ],
})
</script>

<template>
  <article class="info-page btu-page">
    <header class="info-page__header">
      <h1 class="info-page__title">{{ PAGE_TITLE }}</h1>
      <p class="btu-page__lead">
        Dört soruyu yanıtlayın, odanız için gereken klima kapasitesini yaklaşık olarak hesaplayın. Sonuç bir ön seçim
        içindir; kesin kapasiteyi yetkili satıcınızın yapacağı keşif belirler.
      </p>
    </header>

    <BtuCalculator class="btu-page__calculator" />

    <section class="info-page__section" aria-labelledby="btu-meaning-title">
      <h2 id="btu-meaning-title">BTU nedir?</h2>
      <p>
        BTU, ısı miktarını ölçen bir birimdir (British Thermal Unit). Klimalarda kapasite BTU/h ile yazılır ve cihazın
        odadan bir saatte uzaklaştırabildiği ısıyı gösterir. 1&nbsp;kW yaklaşık 3.412&nbsp;BTU/h eder; 9.000&nbsp;BTU/h
        kapasiteli bir klimanın soğutma gücü yaklaşık 2,6&nbsp;kW’tır.
      </p>
      <p>
        Bu değer elektrik tüketimini göstermez. Tüketimi karşılaştırmak için enerji etiketine ve mevsimsel verimlilik
        değerine (SEER) bakın; SEER yükseldikçe aynı soğutma daha az elektrikle sağlanır.
      </p>
    </section>

    <section class="info-page__section" aria-labelledby="btu-importance-title">
      <h2 id="btu-importance-title">Doğru kapasite neden önemli?</h2>
      <p>
        Kapasitesi yetersiz kalan klima, sıcak günlerde ayarladığınız sıcaklığa ulaşmak için ara vermeden yüksek güçte
        çalışır. Oda geç serinler, elektrik tüketimi ve cihazın sesi artar.
      </p>
      <p>
        Gereğinden büyük klima ise odayı çabuk soğutur, sık sık durup yeniden çalışır. Kısa çalışma sürelerinde havadaki
        nemi yeterince alamaz ve oda sıcaklığı dalgalanır. Bu yüzden asistan, ihtiyacınızı karşılayan en küçük kapasiteyi
        önerir.
      </p>
    </section>

    <section class="info-page__section" aria-labelledby="btu-factors-title">
      <h2 id="btu-factors-title">Hesabı neler etkiler?</h2>
      <ul>
        <li><strong>Oda büyüklüğü:</strong> Hesabın çıkış noktasıdır; alan büyüdükçe ihtiyaç da artar.</li>
        <li><strong>Güneş:</strong> Güneye ya da batıya bakan, geniş pencereli odalar gün boyunca daha çok ısınır.</li>
        <li><strong>Yalıtım:</strong> Yalıtımsız duvar, tek cam ve çatı katı, dışarıdaki sıcağın içeri girmesini kolaylaştırır.</li>
        <li><strong>Kişi sayısı:</strong> Odadaki herkes ortama ısı verir; kalabalık arttıkça ihtiyaç yükselir.</li>
      </ul>
      <p>
        Asistan tavan yüksekliğini, mutfak bağlantısını ve elektronik cihazları sormaz. Tavanı 2,7 metreden yüksek,
        mutfakla birleşik ya da çok sayıda cihazın çalıştığı odalarda bir üst kapasiteyi de değerlendirin.
      </p>
    </section>

    <section class="info-page__section" aria-labelledby="btu-next-title">
      <h2 id="btu-next-title">Sırada ne var?</h2>
      <ul>
        <li>
          Verimlilik, ses düzeyi ve montaj için
          <NuxtLink to="/buying-guides/klima-secimi">Klima Satın Alma Rehberi</NuxtLink>’ni okuyun.
        </li>
        <li>
          Modelleri kapasiteye, renge ve fiyata göre süzmek için <NuxtLink to="/category/klima">klima listesine</NuxtLink>
          gidin.
        </li>
        <li>
          Klimaların öne çıkan özelliklerini <NuxtLink to="/spotlight/klimalar">Profilo klimalar</NuxtLink> sayfasında
          inceleyin.
        </li>
      </ul>
      <p>
        Satın almadan önce <NuxtLink to="/stores">size yakın yetkili satıcıdan</NuxtLink> keşif isteyin. Keşifte odanın
        ölçüsü, iç ve dış ünitenin yeri birlikte değerlendirilir; kesin kapasite buna göre seçilir.
      </p>
    </section>
  </article>
</template>

<style scoped>
/* Başlık, bölüm ritmi ve bağlantı stili info layout'tan gelir */
.info-page {
  min-width: 0;
}

.btu-page .btu-page__lead {
  max-width: 42rem;
  margin: var(--space-4) 0 0;
  font-size: var(--fs-md);
  line-height: 1.5rem;
}

/* Sihirbaz ile ilk metin bölümü arası: layout'un bölüm boşluğu (48 / 64 / 80px) */
.btu-page__calculator {
  margin-bottom: var(--info-section-space);
}
</style>
