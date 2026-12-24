<script setup lang="ts">
/**
 * /about — Tarihçemiz (Profilo Dünyası › Kurumsal; info layout + `infoHero`; routeRules prerender → SSG, dev'de SSR).
 * Statik içerik, veri çekmez. Profilo deseni: header'ın altında tam genişlik görsel (tepedeki ağaç; `cover` + ortalı
 * kırpma) + sol altta başlık kutusu (InfoHero), ardından üç metin / görsel dönüşümlü satır — "Profilo" (siyah ankastre
 * mutfak), "Üretim" (fabrika yerleşkesi), "Dayanıklı ve fonksiyonel" (fırın) — Profilo'daki görsellerle (700×394, 16:9
 * kutuda `cover`); her satırda bir paragraf, satır stilleri info layout'taki ortak `.info-row`. Paragraf uzunlukları
 * Profilo'daki satır sayılarını (5 genişlikte) korur. Kırıntı, zaman çizelgesi, değer kartları ve not kutusu
 * Profilo'da olmadığı için yok; eğitim amaçlı klon notu footer'dadır. Sayfa sonu bilgi kartlarını (InfoCardsSection) info layout'u çizer.
 * Metinler özgündür; tarihçe genel bir özettir (temsilî), Profilo/BSH'nin resmî kurumsal metni değildir.
 */
definePageMeta({ layout: 'info', infoHero: true, fluidRoot: true })

const HERO_IMAGE = '/images/banners/hero-hakkimizda.webp'
/** Satır görseli: <1200 tam genişlik (alt alta), ≥1200 640px sütun */
const IMAGE_SIZES = '(min-width: 1200px) 640px, 100vw'

useSeo({
  title: 'Tarihçemiz',
  description:
    'Dayanıklı ev aletlerinin hikâyesi: kısa tarihçemiz, BSH ailesindeki yerimiz ve üretim yaklaşımımız.',
  path: '/about',
  image: HERO_IMAGE,
})
</script>

<template>
  <article class="info-page about-page">
    <InfoHero title="Tarihçemiz" :image="HERO_IMAGE" image-alt="Tarihçe" :image-width="1600" :image-height="620" />

    <div class="info-rows">
      <section class="info-row" aria-labelledby="about-profilo-title">
        <div class="info-row__text">
          <div class="info-row__body">
            <h2 id="about-profilo-title" class="info-row__title">Profilo</h2>
            <p>
              Ev işlerini kolaylaştıran ilk ürünlerle başlayan Profilo yolculuğu; çamaşır makinesi, buzdolabı ve fırın gibi
              temel ürünlerde geniş bir aileye, ülkenin dört bir yanına yayılan satış ve servis ağına dönüştü. 1995’te BSH Ev
              Aletleri grubuna katılımla Avrupa’nın köklü üreticilerinden birinin birikimi Profilo ürünlerine taşındı; bugün
              beyaz eşyadan ankastreye, klimadan küçük ev aletlerine uzanan bir yelpazeyle evlerde yer alıyoruz.
            </p>
          </div>
        </div>
        <div class="info-row__media">
          <BaseImage
            src="/images/info/hakkimizda-profilo.webp"
            alt="Siyah buzdolabı, ankastre fırın, davlumbaz ve bulaşık makinesinin yer aldığı beyaz dolaplı mutfak"
            ratio="16/9"
            :width="700"
            :height="394"
            :sizes="IMAGE_SIZES"
            class="info-row__image"
          />
        </div>
      </section>

      <section class="info-row info-row--reverse" aria-labelledby="about-production-title">
        <div class="info-row__text">
          <div class="info-row__body">
            <h2 id="about-production-title" class="info-row__title">Üretim</h2>
            <p>
              Ürünlerimiz BSH’nin üretim ve kalite standartlarıyla geliştirilir; her model banttan çıkmadan önce dayanıklılık
              ve güvenlik testlerinden geçer. Enerji ve su tasarrufu sağlayan modeller ile uzun süre bulunabilen yedek
              parçalar da bu anlayışın parçasıdır.
            </p>
          </div>
        </div>
        <div class="info-row__media">
          <BaseImage
            src="/images/info/hakkimizda-uretim.webp"
            alt="Geniş bir alana yayılan fabrika ve depo binaları; arkada şehir ve bulutlu mavi gökyüzü"
            ratio="16/9"
            :width="700"
            :height="394"
            :sizes="IMAGE_SIZES"
            class="info-row__image"
          />
        </div>
      </section>

      <section class="info-row" aria-labelledby="about-durable-title">
        <div class="info-row__text">
          <div class="info-row__body">
            <h2 id="about-durable-title" class="info-row__title">Dayanıklı ve fonksiyonel</h2>
            <p>
              Bir ev aletinin ailenin bir parçası hâline geldiğini biliyor; bu yüzden ürünlerimizi yalnızca ilk gün değil, yıllar
              sonra da aynı güvenle çalışacak şekilde tasarlıyoruz. Anlaşılır kontrol panelleri, gerçekten işe yarayan
              programlar ve sade tasarımlarla günlük işleri herkes için kolaylaştırmayı amaçlıyoruz.
            </p>
          </div>
        </div>
        <div class="info-row__media">
          <BaseImage
            src="/images/info/hakkimizda-dayanikli.webp"
            alt="Fırın eldiveni takmış bir kadın, ankastre fırından sebzeli kızarmış hindi tepsisini çıkarıyor"
            ratio="16/9"
            :width="700"
            :height="394"
            :sizes="IMAGE_SIZES"
            class="info-row__image"
          />
        </div>
      </section>
    </div>
  </article>
</template>

<style scoped>
/* Satır stilleri info layout'ta (.info-rows / .info-row) */
.about-page {
  min-width: 0;
}
</style>
