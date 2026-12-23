<script setup lang="ts">
/**
 * /warranty — Garanti koşulları (info layout; routeRules prerender → SSG, dev'de SSR). Statik içerik.
 * Ürün gruplarına göre genel garanti süreleri katalog verisiyle tutarlıdır (tüm ürünler 2 yıl; seçili buzdolaplarında
 * 10 yıl kompresör, seçili çamaşır makineleri ve süpürgelerde 10 yıl motor garantisi — bkz. products.json `warranty`).
 */
import type { IconName } from '~/utils/icons'
import { CUSTOMER_SERVICE_PHONE } from '~/utils/constants'

definePageMeta({ layout: 'info' })

interface Highlight {
  icon: IconName
  title: string
  text: string
}

interface WarrantyRow {
  group: string
  standard: string
  extra: string
}

const breadcrumb = [
  { label: 'Ana Sayfa', to: '/' },
  { label: 'Müşteri Hizmetleri', to: '/customer-service' },
  { label: 'Garanti Koşulları' },
]

const phoneHref = `tel:${CUSTOMER_SERVICE_PHONE.replace(/\s/g, '')}`

const highlights: readonly Highlight[] = [
  { icon: 'shield', title: 'En az 2 yıl garanti', text: 'Tüm ürünler size teslim edildiği tarihten itibaren garanti kapsamındadır.' },
  { icon: 'award', title: '10 yıla varan ek garanti', text: 'Seçili modellerde motor veya kompresör için uzun süreli güvence.' },
  { icon: 'wrench', title: 'Yetkili servis desteği', text: 'Onarım, parça değişimi ve kurulum yetkili servislerce yapılır.' },
]

const warrantyRows: readonly WarrantyRow[] = [
  { group: 'Buzdolabı', standard: '2 yıl', extra: 'Kompresör: 10 yıl (seçili modeller)' },
  { group: 'Derin dondurucu', standard: '2 yıl', extra: '—' },
  { group: 'Çamaşır makinesi', standard: '2 yıl', extra: 'Motor: 10 yıl (seçili modeller)' },
  { group: 'Kurutma makinesi', standard: '2 yıl', extra: '—' },
  { group: 'Bulaşık makinesi (solo ve ankastre)', standard: '2 yıl', extra: '—' },
  { group: 'Fırın, ocak ve davlumbaz', standard: '2 yıl', extra: '—' },
  { group: 'Klima', standard: '2 yıl', extra: '—' },
  { group: 'Elektrikli süpürge', standard: '2 yıl', extra: 'Motor: 10 yıl (seçili modeller)' },
  { group: 'Küçük ev aletleri', standard: '2 yıl', extra: '—' },
]

useSeo({
  title: 'Garanti Koşulları',
  description:
    'Ürün gruplarına göre garanti süreleri, 10 yıla varan motor ve kompresör garantisi, yetkili servis talebi ve garanti kapsamı dışındaki durumlar.',
  path: '/warranty',
})
</script>

<template>
  <article class="info-page">
    <Breadcrumb :items="breadcrumb" class="info-page__breadcrumb" />

    <header class="info-page__header">
      <h1 class="info-page__title">Garanti Koşulları</h1>
      <p class="info-page__lead">
        Profilo ürünleri uzun yıllar kullanılmak üzere tasarlanır ve size teslim edildiği tarihten itibaren en az 2 yıl
        garanti kapsamındadır. Garanti süresince yapılan onarımlarda işçilik ve parça ücreti alınmaz.
      </p>
    </header>

    <ul class="info-highlights">
      <li v-for="item in highlights" :key="item.title" class="info-highlights__item">
        <BaseIcon :name="item.icon" :size="28" :stroke-width="1.5" class="info-highlights__icon" />
        <div>
          <p class="info-highlights__title">{{ item.title }}</p>
          <p class="info-highlights__text">{{ item.text }}</p>
        </div>
      </li>
    </ul>

    <section class="info-page__section" aria-labelledby="warranty-periods-title">
      <h2 id="warranty-periods-title">Ürün gruplarına göre garanti süreleri</h2>
      <p>
        Garanti süresi, ürünün size teslim edildiği tarihten itibaren başlar. Ek garanti sunulan modellerde bu bilgi ürün
        sayfasında ayrıca belirtilir. Ürün seçerken <NuxtLink to="/buying-guides">Satın Alma Rehberleri</NuxtLink>
        sayfamızdan da yararlanabilirsiniz.
      </p>
      <div class="info-table-wrap">
        <table class="info-table info-table--stack">
          <caption class="visually-hidden">Ürün gruplarına göre garanti süreleri</caption>
          <thead>
            <tr>
              <th scope="col">Ürün grubu</th>
              <th scope="col">Genel garanti</th>
              <th scope="col">Ek garanti</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="row in warrantyRows" :key="row.group">
              <th scope="row">{{ row.group }}</th>
              <td data-label="Genel garanti">{{ row.standard }}</td>
              <td data-label="Ek garanti">{{ row.extra }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>

    <section class="info-page__section" aria-labelledby="warranty-scope-title">
      <h2 id="warranty-scope-title">Garanti kapsamında neler var?</h2>
      <ul>
        <li>Garanti süresi içindeki malzeme ve üretim kaynaklı tüm arızalar ücretsiz onarılır.</li>
        <li>Onarım sırasında değiştirilen parçalar ve servis işçiliği için ücret alınmaz.</li>
        <li>Onarım süresi, servise bildirim tarihinden itibaren en fazla 20 iş günüdür.</li>
        <li>
          Aynı arızanın garanti süresi içinde tekrarlanması ya da onarımın azami süreyi aşması hâlinde ürünün
          değiştirilmesini, bedel iadesini veya ayıp oranında indirim yapılmasını talep edebilirsiniz.
        </li>
      </ul>
    </section>

    <section class="info-page__section" aria-labelledby="warranty-service-title">
      <h2 id="warranty-service-title">Yetkili servis talebi</h2>
      <p>
        Arıza, bakım veya kurulum talepleriniz için <NuxtLink to="/services">Servis Hizmetlerimiz</NuxtLink> sayfasından
        çevrim içi talep oluşturabilir, çağrı merkezimizi arayabilir ya da
        <NuxtLink to="/contact?subject=warranty#iletisim-formu">iletişim formunda</NuxtLink> “Garanti ve teknik servis”
        konusunu seçebilirsiniz. Talebiniz bölgenizdeki yetkili servise yönlendirilir ve randevu için sizinle iletişime
        geçilir. Onarımınızın hangi aşamada olduğunu kayıt numaranızla <NuxtLink to="/repair">Onarım Takibi</NuxtLink>
        sayfasından izleyebilirsiniz.
      </p>
      <p>Servis talebi oluştururken yanınızda bulunması gerekenler:</p>
      <ul>
        <li>Ürünün etiketinde yer alan model ve seri numarası</li>
        <li>Fatura ya da sipariş numarası</li>
        <li>Arızanın kısa bir tarifi (hata kodu, ses, sızıntı vb.)</li>
      </ul>
      <div class="info-page__actions">
        <BaseButton to="/services" icon-left="wrench">Servis talebi oluşturun</BaseButton>
        <BaseButton variant="outline" :href="phoneHref" icon-left="phone">{{ CUSTOMER_SERVICE_PHONE }}</BaseButton>
      </div>
      <p class="info-page__muted">
        Randevu, ücretlendirme ilkeleri, yedek parça ve kurulum kuralları için
        <NuxtLink to="/after-sales-terms">Satış Sonrası Hizmetler Hüküm ve Koşulları</NuxtLink> sayfasına bakabilirsiniz.
      </p>
    </section>

    <section class="info-page__section" aria-labelledby="warranty-excluded-title">
      <h2 id="warranty-excluded-title">Garanti kapsamı dışında kalan durumlar</h2>
      <ul>
        <li>Kullanım kılavuzunda belirtilen talimatlara aykırı kullanımdan doğan arızalar</li>
        <li>Yetkili servis dışındaki kişilerin müdahalesi veya onarımı</li>
        <li>Teslimattan sonra taşıma, düşme ya da çarpma sonucu oluşan hasarlar</li>
        <li>Voltaj dalgalanması, yangın, su baskını, yıldırım gibi dış etkenlerden kaynaklanan arızalar</li>
        <li>Ev tipi ürünlerin ticari amaçla (ör. çamaşırhane, restoran) kullanılması</li>
        <li>Lamba, filtre ve conta gibi kullanıma bağlı olarak eskiyen sarf parçaları</li>
      </ul>
    </section>

    <section class="info-page__section" aria-labelledby="warranty-document-title">
      <h2 id="warranty-document-title">Garanti belgesi</h2>
      <p>
        Garanti kaydınız ürünün seri numarası üzerinden elektronik olarak tutulur; bu nedenle garanti belgenizi
        kaybetmeniz garantinizi etkilemez. Fatura veya sipariş numaranızla müşteri hizmetlerine başvurarak garanti
        durumunuzu her zaman öğrenebilirsiniz. Teslimat ve kurulum hakkında bilgi için
        <NuxtLink to="/shipping">Kargo ve Teslimat</NuxtLink>, iade koşulları için
        <NuxtLink to="/returns">İade Koşulları</NuxtLink> sayfalarına göz atabilirsiniz.
      </p>
    </section>

    <AlertBox :live="false" variant="info" title="Demo bilgilendirmesi" class="info-page__note">
      <p>
        Bu site eğitim amaçlı bir demodur. Garanti süreleri katalogdaki örnek verilerle uyumlu olacak şekilde genel
        olarak özetlenmiştir; gerçek bir servis kaydı oluşturulmaz.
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

.info-page__section {
  margin-top: var(--space-12);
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

.info-page__muted {
  margin-top: var(--space-5);
  color: var(--color-text-secondary);
  font-size: var(--fs-sm);
}

.info-page__note {
  margin-top: var(--space-12);
}

/* ---- Öne çıkanlar ---- */
.info-highlights {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: var(--space-3);
  margin: 0;
  padding: 0;
  list-style: none;
}

.info-highlights__item {
  display: flex;
  align-items: flex-start;
  gap: var(--space-3);
  margin: 0;
  padding: var(--space-4) var(--space-5);
  border-radius: var(--radius-sm);
  background: var(--color-surface-alt);
}

.info-highlights__icon {
  flex-shrink: 0;
  color: var(--color-primary);
}

.info-highlights__title {
  margin: 0;
  font-weight: var(--fw-semibold);
  line-height: var(--lh-tight);
}

.info-highlights__item .info-highlights__text {
  margin: var(--space-1) 0 0;
  color: var(--color-text-secondary);
  font-size: var(--fs-sm);
  line-height: var(--lh-normal);
}

/* ---- Tablo (mobilde satırlar alt alta; 720px+ klasik tablo) ---- */
.info-table-wrap {
  margin-top: var(--space-4);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-sm);
}

.info-table {
  width: 100%;
  border-collapse: collapse;
  font-size: var(--fs-sm);
  line-height: var(--lh-normal);
}

.info-table th,
.info-table td {
  text-align: left;
  vertical-align: top;
}

.info-table thead th {
  background: var(--color-surface-alt);
  font-weight: var(--fw-semibold);
}

.info-table tbody th {
  font-weight: var(--fw-semibold);
}

.info-table--stack thead {
  display: none;
}

.info-table--stack,
.info-table--stack tbody,
.info-table--stack tr,
.info-table--stack th,
.info-table--stack td {
  display: block;
}

.info-table--stack tr {
  padding: var(--space-3) var(--space-4);
  border-bottom: 1px solid var(--color-border);
}

.info-table--stack tbody tr:last-child {
  border-bottom: 0;
}

.info-table--stack td {
  margin-top: var(--space-1);
  color: var(--color-text-secondary);
}

.info-table--stack td::before {
  content: attr(data-label) ': ';
  color: var(--color-text);
  font-weight: var(--fw-semibold);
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

  .info-highlights {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }

  .info-highlights__item {
    flex-direction: column;
  }

  .info-table--stack {
    display: table;
  }

  .info-table--stack thead {
    display: table-header-group;
  }

  .info-table--stack tbody {
    display: table-row-group;
  }

  .info-table--stack tr {
    display: table-row;
    padding: 0;
    border-bottom: 0;
  }

  .info-table--stack th,
  .info-table--stack td {
    display: table-cell;
    margin-top: 0;
    padding: var(--space-3) var(--space-4);
    border-bottom: 1px solid var(--color-border);
  }

  .info-table--stack td {
    color: var(--color-text);
  }

  .info-table--stack td::before {
    content: none;
  }

  .info-table--stack tbody tr:last-child > * {
    border-bottom: 0;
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
