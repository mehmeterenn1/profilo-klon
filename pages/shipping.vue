<script setup lang="ts">
/**
 * /shipping — Kargo ve teslimat (info layout; routeRules prerender → SSG, dev'de SSR).
 * Teslimat yöntemleri tablosu GET /api/shipping-methods verisinden (build/prerender anında) üretilir:
 * ad + açıklama, ücret (formatPrice), ücretsiz teslimat eşiği, tahmini süre. Altında teslimat süreci,
 * büyük ev aletleri ve kurulum, teslim alırken dikkat edilecekler ve teslimat bölgeleri bilgileri yer alır.
 */
import { computed } from 'vue'
import type { ApiResponse, ShippingMethod } from '~/types'
import type { IconName } from '~/utils/icons'
import { CUSTOMER_SERVICE_PHONE, FREE_SHIPPING_THRESHOLD } from '~/utils/constants'
import { getApiErrorMessage } from '~/utils/errors'
import { formatPrice } from '~/utils/format'

definePageMeta({ layout: 'info' })

interface Highlight {
  icon: IconName
  title: string
  text: string
}

interface DeliveryStep {
  title: string
  text: string
}

const api = useApi()

const { data, status, error, refresh } = await useAsyncData('info-shipping-methods', () =>
  api<ApiResponse<ShippingMethod[]>>('/shipping-methods'),
)

const methods = computed(() => data.value?.data ?? [])
const loading = computed(() => status.value === 'pending' && !data.value)
const errorMessage = computed(() =>
  error.value ? getApiErrorMessage(error.value, 'Teslimat yöntemleri yüklenemedi.') : '',
)

const freeThreshold = formatPrice(FREE_SHIPPING_THRESHOLD)
const phoneHref = `tel:${CUSTOMER_SERVICE_PHONE.replace(/\s/g, '')}`

function freeOverLabel(method: ShippingMethod): string {
  return method.freeOver === null ? 'Uygulanmaz' : `${formatPrice(method.freeOver)} ve üzeri`
}

const breadcrumb = [
  { label: 'Ana Sayfa', to: '/' },
  { label: 'Müşteri Hizmetleri', to: '/customer-service' },
  { label: 'Kargo ve Teslimat' },
]

const highlights: readonly Highlight[] = [
  { icon: 'truck', title: 'Ücretsiz standart teslimat', text: `${freeThreshold} ve üzeri siparişlerde.` },
  { icon: 'calendar', title: 'Randevulu teslimat ve kurulum', text: 'Büyük ev aletleri seçtiğiniz gün kurulumla birlikte.' },
  { icon: 'package', title: 'Adım adım takip', text: 'Siparişinizin durumunu Hesabım sayfasından izleyin.' },
]

const steps: readonly DeliveryStep[] = [
  {
    title: 'Sipariş onayı',
    text: 'Ödemeniz onaylandığında sipariş numaranız ekranda gösterilir ve sipariş özetiniz e-posta adresinize gönderilir.',
  },
  {
    title: 'Hazırlık',
    text: 'Siparişiniz genellikle 1 iş günü içinde depoda hazırlanır. Bu aşamaya kadar teslimat adresinizi değiştirebilirsiniz.',
  },
  {
    title: 'Yola çıkış',
    text: 'Küçük ev aletleri anlaşmalı kargo firmasına, büyük ev aletleri lojistik ekibimize teslim edilir; takip bilgisi e-posta ile iletilir.',
  },
  {
    title: 'Teslimat',
    text: 'Büyük ev aletlerinde teslimattan önce randevu için aranırsınız. Kurulum gerektiren ürünlerde kurulumu yetkili servis yapar.',
  },
]

useSeo({
  title: 'Kargo ve Teslimat',
  description: `Teslimat yöntemleri ve ücretleri, ${freeThreshold} üzeri ücretsiz teslimat, randevulu teslimat ve kurulum, teslim alırken dikkat edilmesi gerekenler.`,
  path: '/shipping',
})
</script>

<template>
  <article class="info-page">
    <Breadcrumb :items="breadcrumb" class="info-page__breadcrumb" />

    <header class="info-page__header">
      <h1 class="info-page__title">Kargo ve Teslimat</h1>
      <p class="info-page__lead">
        Siparişinizi ürünün türüne ve size uygun zamana göre seçebileceğiniz yöntemlerle Türkiye’nin her yerine
        ulaştırıyoruz. {{ freeThreshold }} ve üzeri siparişlerde standart teslimat ücretsizdir.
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

    <section class="info-page__section" aria-labelledby="shipping-methods-title">
      <h2 id="shipping-methods-title">Teslimat yöntemleri ve ücretler</h2>
      <p>Teslimat yöntemini ödeme adımında seçersiniz; ücret sipariş özetinizde ayrıca gösterilir.</p>

      <div v-if="loading" class="shipping-page__loading" aria-busy="true">
        <span class="visually-hidden">Teslimat yöntemleri yükleniyor</span>
        <BaseSkeleton v-for="row in 3" :key="row" variant="rect" :height="72" />
      </div>

      <ErrorState
        v-else-if="error"
        title="Teslimat yöntemleri yüklenemedi"
        :message="errorMessage"
        @retry="refresh()"
      />

      <EmptyState
        v-else-if="methods.length === 0"
        icon="truck"
        title="Teslimat yöntemi bulunamadı"
        description="Teslimat seçenekleri şu anda listelenemiyor. Siparişinizin nasıl ulaştırılacağını öğrenmek için bize yazabilirsiniz."
        action-label="Bize ulaşın"
        action-to="/contact?subject=orders#iletisim-formu"
        class="shipping-page__empty"
      />

      <div v-else class="info-table-wrap">
        <table class="info-table info-table--stack">
          <caption class="visually-hidden">Teslimat yöntemleri, ücretleri ve tahmini süreleri</caption>
          <thead>
            <tr>
              <th scope="col">Teslimat yöntemi</th>
              <th scope="col" class="info-table__num">Ücret</th>
              <th scope="col" class="info-table__num">Ücretsiz teslimat</th>
              <th scope="col" class="info-table__num">Tahmini süre</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="method in methods" :key="method.id">
              <th scope="row">
                <span class="shipping-page__method">{{ method.label }}</span>
                <span class="shipping-page__method-desc">{{ method.description }}</span>
              </th>
              <td data-label="Ücret" class="info-table__num">{{ formatPrice(method.price) }}</td>
              <td data-label="Ücretsiz teslimat" class="info-table__num">{{ freeOverLabel(method) }}</td>
              <td data-label="Tahmini süre" class="info-table__num">{{ method.estimatedDays }}</td>
            </tr>
          </tbody>
        </table>
      </div>
      <p class="info-page__muted">
        Ücretsiz teslimat eşiği, kupon indirimi düşülmeden önceki ürün toplamına (ara toplam) göre hesaplanır.
        Tahmini süreler kampanya dönemlerinde ve resmî tatillerde uzayabilir.
      </p>
    </section>

    <section class="info-page__section" aria-labelledby="shipping-process-title">
      <h2 id="shipping-process-title">Teslimat süreci</h2>
      <ol class="info-steps">
        <li v-for="step in steps" :key="step.title" class="info-steps__item">
          <h3 class="info-steps__title">{{ step.title }}</h3>
          <p class="info-steps__text">{{ step.text }}</p>
        </li>
      </ol>
    </section>

    <section class="info-page__section shipping-page__media" aria-labelledby="shipping-install-title">
      <div>
        <h2 id="shipping-install-title">Büyük ev aletleri ve kurulum</h2>
        <p>
          Buzdolabı, çamaşır makinesi, bulaşık makinesi, ankastre ürünler ve klimalar lojistik ekibimiz ya da yetkili
          satıcılarımız tarafından adresinize kadar taşınır. “Randevulu teslimat ve kurulum” seçeneğinde ürün
          belirlediğiniz gün teslim edilir ve kurulumu aynı ziyarette yetkili servis tarafından yapılır.
        </p>
        <ul>
          <li>Kurulum gerektiren ürünlerde garanti, kurulumun yetkili servis tarafından yapılmasıyla geçerlidir.</li>
          <li>Klima montajı için ön keşif gerekebilir; montaj malzemeleri bölgeye göre ayrıca ücretlendirilebilir.</li>
          <li>Ankastre ürünlerin yerleşeceği dolap ölçülerinin teslimattan önce hazır olması gerekir.</li>
        </ul>
      </div>
      <BaseImage
        src="/images/lifestyle/homeconnect-3.webp"
        alt="Mutfak dolabına yerleştirilmiş ankastre fırın ve mikrodalga fırın"
        ratio="4/3"
        :width="800"
        :height="450"
        class="shipping-page__image"
      />
    </section>

    <section class="info-page__section" aria-labelledby="shipping-check-title">
      <h2 id="shipping-check-title">Teslim alırken dikkat edilmesi gerekenler</h2>
      <ul>
        <li>Ürünü teslim almadan önce görevlinin yanında ambalajı dışarıdan kontrol edin.</li>
        <li>
          Ambalajda ezik, yırtık veya ıslaklık varsa hasar tespit tutanağı düzenletin ve ürünü teslim almayın; durumu
          müşteri hizmetlerimize bildirin.
        </li>
        <li>Ambalaj sağlam olsa da sonradan fark ettiğiniz hasarları 48 saat içinde bize iletin.</li>
        <li>Ambalajın açılması garantiyi etkilemez; ancak kurulum gerektiren ürünleri kendiniz çalıştırmayın.</li>
      </ul>
    </section>

    <section class="info-page__section" aria-labelledby="shipping-regions-title">
      <h2 id="shipping-regions-title">Teslimat bölgeleri ve adres değişikliği</h2>
      <p>
        Teslimat yalnızca Türkiye’deki adreslere yapılır. Adresinizde bulunamamanız hâlinde size kısa mesajla bilgi
        verilir ve ikinci bir teslimat denemesi planlanır; iki denemede de teslim edilemeyen siparişler için sizinle
        iletişime geçilir.
      </p>
      <p>
        Siparişiniz hazırlanma aşamasına geçmeden önce teslimat adresinizi değiştirmek için
        <a :href="phoneHref">{{ CUSTOMER_SERVICE_PHONE }}</a> numaralı çağrı merkezimizi arayabilir ya da
        <NuxtLink to="/contact?subject=orders#iletisim-formu">iletişim formunu</NuxtLink> kullanabilirsiniz. Kargoya
        verilmiş siparişlerde adres değişikliği yapılamaz.
      </p>
    </section>

    <AlertBox :live="false" variant="info" title="Demo bilgilendirmesi" class="info-page__note">
      <p>Bu site eğitim amaçlı bir demodur; gerçek gönderim yapılmaz, teslimat durumları yalnızca simüle edilir.</p>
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

.info-page__section h2:first-child {
  margin-top: 0;
}

.info-page__muted {
  margin-top: var(--space-3);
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

/* ---- Yöntemler tablosu ---- */
.shipping-page__empty {
  margin-top: var(--space-4);
}

.shipping-page__loading {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
  margin-top: var(--space-4);
}

.shipping-page__method {
  display: block;
  color: var(--color-text);
  font-size: var(--fs-md);
  font-weight: var(--fw-semibold);
}

.shipping-page__method-desc {
  display: block;
  margin-top: var(--space-1);
  color: var(--color-text-secondary);
  font-size: var(--fs-sm);
  font-weight: var(--fw-regular);
}

.shipping-page__media {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: var(--space-6);
  align-items: center;
}

.shipping-page__image {
  border-radius: var(--radius-sm);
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
  padding: var(--space-4);
  border-bottom: 1px solid var(--color-border);
}

.info-table--stack tbody tr:last-child {
  border-bottom: 0;
}

.info-table--stack td {
  margin-top: var(--space-2);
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

  .shipping-page__media {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: var(--space-8);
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
    padding: var(--space-4);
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

  .info-table--stack .info-table__num {
    white-space: nowrap;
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
