<script setup lang="ts">
/**
 * /customer-service — Müşteri Hizmetleri merkezi (Profilo /tr/tr/services düzeni; default layout; routeRules prerender →
 * SSG, dev'de SSR). Profilo'da bu sayfada kahraman görseli, kırıntı ve sayfa sonu bilgi kartları yoktur.
 *
 * - Bölüm 1: H1 + "Kategoriler" karoları (ServiceTileGrid; ilk 8 karo görünür, "Daha fazla göster" kalan 4 karoyu ekler).
 * - Bölüm 2: 3 yatay tanıtım satırı (TeaserRows; görsel yarısı + metin yarısı, satırın tamamı bağlantı).
 * - Her bölüm üstte ve altta 48 / 64 / 80px boşlukludur.
 * Statik içerik: veri çekmez. Metinler Profilo sayfasından yeniden yazılmıştır; telefon CUSTOMER_SERVICE_PHONE (kurgusal).
 */
import { CUSTOMER_SERVICE_PHONE } from '~/utils/constants'

definePageMeta({ layout: 'default', fluidRoot: true })

/** Görsel dosyası + gerçek boyutu (width/height öznitelikleri) */
interface HubImage {
  src: string
  width: number
  height: number
}

/** Müşteri hizmetleri karo çizimi: /images/customer-service/<ad>.webp (çoğu 400×237) */
function tileImage(name: string, width = 400, height = 237): HubImage {
  return { src: `/images/customer-service/${name}.webp`, width, height }
}

/** Tanıtım satırı çizimi (1302×896, saydam zemin) */
function teaserImage(name: string): HubImage {
  return { src: `/images/customer-service/${name}.webp`, width: 1302, height: 896 }
}

/** Telefon numarası satır sonunda bölünmesin (bölünmez boşluk) */
const PHONE_TEXT = CUSTOMER_SERVICE_PHONE.replace(/ /g, '\u00A0')

const tiles = [
  { image: tileImage('bize-ulasin'), label: 'Bize Ulaşın', to: '/contact' },
  { image: tileImage('servis-hizmetlerimiz'), label: 'Servis Hizmetlerimiz', to: '/services' },
  { image: tileImage('aksesuarlar'), label: 'Aksesuarlar', to: '/category/temizlik-bakim' },
  { image: tileImage('kullanim-kilavuzlari'), label: 'Kullanım Kılavuzları', to: '/manuals' },
  { image: tileImage('ek-garanti'), label: 'Ek Garanti', to: '/spotlight/ek-garanti' },
  { image: tileImage('sss'), label: 'Sık Sorulan Sorular', to: '/faq' },
  { image: tileImage('temizlik-bakim-urunleri'), label: 'Temizlik ve Bakım Ürünleri', to: '/category/temizlik-bakim' },
  { image: tileImage('urun-etiketi-sorgulama'), label: 'Ürün Etiketi Sorgulama', to: '/product-label' },
  { image: tileImage('online-servis-kaydi'), label: 'Online Servis Kaydı', to: '/services#servis-talebi' },
  {
    // Profilo bu karoda yetkili satıcı başvurusu çizimini kullanır (600×338)
    image: { src: '/images/info/yetkili-satici-basvuru.webp', width: 600, height: 338 },
    label: 'Yetkili Servis Başvuru Formu',
    to: '/applications/service-center',
  },
  { image: tileImage('yedek-parcalar', 387, 227), label: 'Yedek Parçalar', to: '/spotlight/yedek-parcalar' },
  { image: tileImage('guvenlik-uyarisi'), label: 'Güvenlik Uyarısı', to: '/spotlight/guvenlik-bildirimleri' },
]

const teasers = [
  {
    image: teaserImage('satir-musteri-hizmetleri'),
    title: 'Müşteri Hizmetleri',
    text: `Her türlü sorunuz ya da yetkili servis ihtiyacınız için çağrı merkezimize ${PHONE_TEXT} numarasından ulaşın.`,
    to: '/contact',
  },
  {
    image: teaserImage('satir-tum-urunler'),
    title: 'Tüm Ürünler',
    text: 'Gündelik hayatınızı kolaylaştıran Profilo ürünlerinin ayrıntılarını inceleyin.',
    to: '/products',
  },
  {
    image: teaserImage('satir-kampanyalar'),
    title: 'Kampanyalar',
    text: 'Fırsat ürünlerini ve güncel kampanyaları keşfedin.',
    to: '/campaigns',
  },
]

useSeo({
  title: 'Müşteri Hizmetleri',
  description:
    'Bize ulaşın, servis hizmetleri, kullanım kılavuzları, ek garanti, sık sorulan sorular ve online servis kaydı: Profilo müşteri hizmetleri kategorileri tek sayfada.',
  path: '/customer-service',
})
</script>

<template>
  <div class="cs-hub">
    <section class="container-wide cs-hub__section cs-hub__intro" aria-labelledby="cs-hub-title">
      <h1 id="cs-hub-title" class="cs-hub__title">Müşteri Hizmetleri</h1>
      <ServiceTileGrid title="Kategoriler" :tiles="tiles" list-id="musteri-hizmetleri-kategoriler" />
    </section>

    <TeaserRows class="container-wide cs-hub__section" :rows="teasers" label="Öne çıkan bağlantılar" />
  </div>
</template>

<style scoped>
/* Profilo bölüm ritmi: her bölüm üstte ve altta 48 / 64 / 80px */
.cs-hub__section {
  padding-block: var(--space-12);
}

/* Başlık → karolar arası 32 / 48px */
.cs-hub__intro {
  display: flex;
  flex-direction: column;
  gap: var(--space-8);
}

.cs-hub__title {
  margin: 0;
  color: var(--color-text);
  font-size: var(--fs-2xl);
  font-weight: var(--fw-semibold);
  line-height: 2.25rem;
}

@media (min-width: 720px) {
  .cs-hub__section {
    padding-block: var(--space-16);
  }

  .cs-hub__title {
    font-size: var(--fs-4xl);
    line-height: 2.75rem;
  }
}

@media (min-width: 1200px) {
  .cs-hub__section {
    padding-block: var(--space-20);
  }

  .cs-hub__intro {
    gap: var(--space-12);
  }

  .cs-hub__title {
    font-size: 2.625rem;
    line-height: 3.5rem;
  }
}
</style>
