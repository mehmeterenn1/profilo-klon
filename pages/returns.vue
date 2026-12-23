<script setup lang="ts">
/**
 * /returns — İade ve değişim koşulları (info layout; routeRules prerender → SSG, dev'de SSR). Statik içerik.
 * 14 günlük cayma hakkı, numaralı iade adımları, istisnalar, iade gönderimi ve ücret iade süreleri.
 * Bilgiler SSS (server-api/data/faq.json) yanıtlarıyla tutarlıdır; gerçek iade işlemi yapılmaz (demo).
 */
import type { IconName } from '~/utils/icons'
import { CUSTOMER_SERVICE_PHONE } from '~/utils/constants'

definePageMeta({ layout: 'info' })

interface Highlight {
  icon: IconName
  title: string
  text: string
}

interface ReturnStep {
  title: string
  text: string
}

interface RefundRow {
  method: string
  detail: string
}

const breadcrumb = [
  { label: 'Ana Sayfa', to: '/' },
  { label: 'Müşteri Hizmetleri', to: '/customer-service' },
  { label: 'İade Koşulları' },
]

const phoneHref = `tel:${CUSTOMER_SERVICE_PHONE.replace(/\s/g, '')}`

const highlights: readonly Highlight[] = [
  { icon: 'calendar', title: '14 gün cayma hakkı', text: 'Teslimattan itibaren gerekçe göstermeden iade edebilirsiniz.' },
  { icon: 'truck', title: 'Adresinizden teslim alma', text: 'Cayma hakkı kapsamındaki iadelerde gönderim ücretsizdir.' },
  { icon: 'credit-card', title: '3 iş günü içinde iade', text: 'Ürün kontrol edildikten sonra ücret iadesi başlatılır.' },
]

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
    <Breadcrumb :items="breadcrumb" class="info-page__breadcrumb" />

    <header class="info-page__header">
      <h1 class="info-page__title">İade ve Değişim Koşulları</h1>
      <p class="info-page__lead">
        Aldığınız üründen memnun kalmadıysanız endişelenmeyin. Teslimattan itibaren 14 gün içinde, hiçbir gerekçe
        göstermeden cayma hakkınızı kullanabilirsiniz.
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
      <div class="info-page__actions">
        <BaseButton to="/contact?subject=returns#iletisim-formu" icon-left="mail">İade talebi oluşturun</BaseButton>
        <BaseButton variant="outline" :href="phoneHref" icon-left="phone">{{ CUSTOMER_SERVICE_PHONE }}</BaseButton>
      </div>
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
      <AlertBox :live="false" variant="warning" title="48 saat içinde bildirin">
        <p>
          Ambalaj sağlam olsa bile sonradan fark ettiğiniz hasarları teslimattan itibaren 48 saat içinde müşteri
          hizmetlerimize bildirmeniz gerekir.
        </p>
      </AlertBox>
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
      <p class="info-page__muted">
        Tüm ödemeler, cayma bildiriminizin bize ulaştığı tarihten itibaren en geç 14 gün içinde iade edilir.
      </p>
    </section>

    <AlertBox :live="false" variant="info" title="Demo bilgilendirmesi" class="info-page__note">
      <p>
        Bu site eğitim amaçlı bir demodur; gerçek satış yapılmadığı için iade talepleri ve ücret iadeleri de yalnızca
        simüle edilir.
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

.info-page__muted {
  margin-top: var(--space-3);
  color: var(--color-text-secondary);
  font-size: var(--fs-sm);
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

/* ---- Numaralı adımlar ---- */
.info-steps {
  margin: var(--space-6) 0 0;
  padding: 0;
  list-style: none;
  counter-reset: info-step;
}

.info-steps__item {
  position: relative;
  min-height: 2.5rem;
  margin: 0;
  padding-left: 3.5rem;
  counter-increment: info-step;
}

.info-steps__item + .info-steps__item {
  margin-top: var(--space-6);
}

.info-steps__item::before {
  content: counter(info-step);
  position: absolute;
  top: 0;
  left: 0;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 2.5rem;
  height: 2.5rem;
  border-radius: 50%;
  background: var(--color-primary-fill);
  color: var(--color-text-inverse);
  font-weight: var(--fw-bold);
}

.info-steps .info-steps__title {
  margin: 0;
  padding-top: var(--space-2);
  font-size: var(--fs-lg);
  font-weight: var(--fw-semibold);
  line-height: var(--lh-tight);
}

.info-steps__text {
  margin: var(--space-2) 0 0;
  color: var(--color-text-secondary);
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
