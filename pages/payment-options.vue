<script setup lang="ts">
/**
 * /payment-options — Ödeme seçenekleri (info layout; routeRules prerender → SSG, dev'de SSR).
 * Kart logoları (/images/payment), ödeme yöntemleri, taksit bilgisi ve GET /api/installments?amount=20000 verisiyle
 * örnek taksit tablosu (InstallmentTable, seçilemez), güvenli ödeme (3D Secure, şifreli bağlantı) ve demo notu.
 */
import { computed } from 'vue'
import type { ApiResponse, InstallmentOption } from '~/types'
import type { IconName } from '~/utils/icons'
import { getApiErrorMessage } from '~/utils/errors'
import { formatPrice } from '~/utils/format'

definePageMeta({ layout: 'info' })

interface PaymentMethodCard {
  icon: IconName
  title: string
  text: string
}

interface SecurityItem {
  icon: IconName
  title: string
  text: string
}

/** Örnek taksit tablosu tutarı */
const SAMPLE_AMOUNT = 20000

const api = useApi()

const { data, status, error, refresh } = await useAsyncData('info-installments-sample', () =>
  api<ApiResponse<InstallmentOption[]>>('/installments', { query: { amount: SAMPLE_AMOUNT } }),
)

const installments = computed(() => data.value?.data ?? [])
const loading = computed(() => status.value === 'pending' && !data.value)
const errorMessage = computed(() =>
  error.value ? getApiErrorMessage(error.value, 'Örnek taksit tablosu yüklenemedi.') : '',
)
const sampleAmount = formatPrice(SAMPLE_AMOUNT)

const breadcrumb = [
  { label: 'Ana Sayfa', to: '/' },
  { label: 'Müşteri Hizmetleri', to: '/customer-service' },
  { label: 'Ödeme Seçenekleri' },
]

const methods: readonly PaymentMethodCard[] = [
  {
    icon: 'credit-card',
    title: 'Kredi kartı',
    text: 'Tek çekim ya da 2, 3, 6, 9 ve 12 taksit seçenekleriyle ödeme yapabilirsiniz.',
  },
  {
    icon: 'credit-card',
    title: 'Banka kartı',
    text: 'Visa veya Mastercard logolu banka kartlarınızla tek çekim ödeme yapabilirsiniz.',
  },
]

const security: readonly SecurityItem[] = [
  {
    icon: 'lock',
    title: 'Şifreli bağlantı',
    text: 'Ödeme sayfasındaki tüm bilgiler, tarayıcınız ile sunucu arasında şifrelenmiş bağlantı üzerinden iletilir.',
  },
  {
    icon: 'shield',
    title: '3D Secure doğrulaması',
    text: 'Gerçek bir mağazada ödemeniz, bankanızın telefonunuza gönderdiği tek kullanımlık şifreyle doğrulanır.',
  },
  {
    icon: 'credit-card',
    title: 'Kart bilgisi saklanmaz',
    text: 'Kart numarası, son kullanma tarihi ve güvenlik kodu kaydedilmez; siparişte yalnızca son 4 hane ve kart markası tutulur.',
  },
]

useSeo({
  title: 'Ödeme Seçenekleri',
  description:
    'Visa ve Mastercard logolu kredi ve banka kartlarıyla ödeme, 12 aya varan taksit seçenekleri, örnek taksit tablosu ve güvenli ödeme bilgileri.',
  path: '/payment-options',
})
</script>

<template>
  <article class="info-page">
    <Breadcrumb :items="breadcrumb" class="info-page__breadcrumb" />

    <header class="info-page__header">
      <h1 class="info-page__title">Ödeme Seçenekleri</h1>
      <p class="info-page__lead">
        Visa ve Mastercard logolu kredi ve banka kartlarınızla güvenle ödeme yapabilir, kredi kartınızla 12 aya varan
        taksit seçeneklerinden yararlanabilirsiniz.
      </p>
      <ul class="payment-logos" aria-label="Kabul edilen kart markaları">
        <li class="payment-logos__item">
          <BaseImage src="/images/payment/visa.webp" alt="Visa" :width="69" :height="44" loading="eager" />
        </li>
        <li class="payment-logos__item">
          <BaseImage src="/images/payment/mastercard.webp" alt="Mastercard" :width="69" :height="46" loading="eager" />
        </li>
      </ul>
    </header>

    <section class="info-page__section" aria-labelledby="payment-methods-title">
      <h2 id="payment-methods-title">Ödeme yöntemleri</h2>
      <ul class="payment-methods">
        <li v-for="method in methods" :key="method.title" class="payment-methods__item">
          <BaseIcon :name="method.icon" :size="28" :stroke-width="1.5" class="payment-methods__icon" />
          <div>
            <h3 class="payment-methods__title">{{ method.title }}</h3>
            <p class="payment-methods__text">{{ method.text }}</p>
          </div>
        </li>
      </ul>
      <p class="info-page__muted">
        Bu demoda havale/EFT ve kapıda ödeme seçenekleri bulunmaz. Ödeme yöntemi ve taksit sayısı, siparişin son
        adımında seçilir.
      </p>
    </section>

    <section class="info-page__section" aria-labelledby="payment-installments-title">
      <h2 id="payment-installments-title">Taksit seçenekleri</h2>
      <ul>
        <li>Kredi kartınızla 2, 3, 6, 9 ve 12 taksit seçeneklerinden birini seçebilirsiniz.</li>
        <li><strong>3 taksite kadar vade farkı uygulanmaz</strong>; toplam tutar peşin fiyatla aynıdır.</li>
        <li>6, 9 ve 12 taksitte aylık %1,5 vade farkı uygulanır ve toplam tutar ödeme adımında açıkça gösterilir.</li>
        <li>Taksit seçenekleri yalnızca kredi kartlarında geçerlidir; banka kartlarıyla tek çekim ödeme yapılır.</li>
      </ul>

      <h3>Örnek: {{ sampleAmount }} tutarındaki bir alışveriş</h3>
      <div v-if="loading" class="payment-page__loading" aria-busy="true">
        <span class="visually-hidden">Örnek taksit tablosu yükleniyor</span>
        <BaseSkeleton v-for="row in 6" :key="row" variant="rect" :height="44" />
      </div>
      <ErrorState
        v-else-if="error"
        title="Taksit tablosu yüklenemedi"
        :message="errorMessage"
        @retry="refresh()"
      />
      <EmptyState
        v-else-if="installments.length === 0"
        icon="credit-card"
        title="Taksit seçeneği bulunamadı"
        description="Bu tutar için örnek taksit seçeneği şu anda gösterilemiyor. Güncel taksit seçeneklerini ürün sayfasında ve ödeme adımında görebilirsiniz."
        action-label="Ürünlere göz atın"
        action-to="/products"
        class="payment-page__empty"
      />
      <InstallmentTable
        v-else
        :options="installments"
        :selectable="false"
        class="payment-page__table"
      />
      <p class="info-page__muted">
        Tablo bilgilendirme amaçlıdır; sepetinizdeki tutara göre hesaplanan güncel taksit seçenekleri ürün sayfasında ve
        ödeme adımında gösterilir.
      </p>
    </section>

    <section class="info-page__section" aria-labelledby="payment-security-title">
      <h2 id="payment-security-title">Güvenli ödeme</h2>
      <ul class="payment-security">
        <li v-for="item in security" :key="item.title" class="payment-security__item">
          <span class="payment-security__icon" aria-hidden="true">
            <BaseIcon :name="item.icon" :size="22" />
          </span>
          <div>
            <h3 class="payment-security__title">{{ item.title }}</h3>
            <p class="payment-security__text">{{ item.text }}</p>
          </div>
        </li>
      </ul>
      <AlertBox :live="false" variant="warning" title="Bu bir demo ödemedir" class="payment-page__demo">
        <p>
          Bu sitede gerçek tahsilat yapılmaz ve bankaya bağlanılmaz; 3D Secure dahil tüm ödeme adımları simüle edilir.
          Ödeme formuna gerçek kart bilgilerinizi girmeyin, formda gösterilen test kartını kullanın.
        </p>
      </AlertBox>
    </section>

    <section class="info-page__section" aria-labelledby="payment-invoice-title">
      <h2 id="payment-invoice-title">Fatura ve ödeme sorunları</h2>
      <p>
        Siparişinize ait fatura, ürün tesliminden sonra e-posta adresinize gönderilir; sipariş ayrıntılarına Hesabım &gt;
        Siparişlerim sayfasından da ulaşabilirsiniz.
      </p>
      <p>
        Ödemeniz reddedildiyse kart limitinizi ve girdiğiniz bilgileri kontrol edip yeniden deneyin. Sorun devam ederse
        bankanızla görüşebilir ya da <NuxtLink to="/contact?subject=payment#iletisim-formu">bize yazabilirsiniz</NuxtLink>.
      </p>
    </section>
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

/* ---- Kart logoları ---- */
.payment-logos {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-3);
  margin: var(--space-5) 0 0;
  padding: 0;
  list-style: none;
}

.payment-logos__item {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  margin: 0;
  padding: var(--space-1) var(--space-2);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-sm);
  background: var(--color-surface);
}

/* ---- Ödeme yöntemleri ---- */
.payment-methods {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: var(--space-4);
  margin: var(--space-5) 0 0;
  padding: 0;
  list-style: none;
}

.payment-methods__item {
  display: flex;
  align-items: flex-start;
  gap: var(--space-4);
  margin: 0;
  padding: var(--space-5);
  border-radius: var(--radius-sm);
  background: var(--color-surface-alt);
}

.payment-methods__icon {
  flex-shrink: 0;
  color: var(--color-primary);
}

.payment-methods .payment-methods__title {
  margin: 0;
  font-size: var(--fs-lg);
  font-weight: var(--fw-semibold);
  line-height: var(--lh-tight);
}

.payment-methods__text {
  margin: var(--space-2) 0 0;
  color: var(--color-text-secondary);
  font-size: var(--fs-sm);
  line-height: var(--lh-normal);
}

/* ---- Taksit tablosu ---- */
.payment-page__loading {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
}

.payment-page__table {
  max-width: 40rem;
}

.payment-page__empty {
  max-width: 40rem;
}

/* ---- Güvenli ödeme ---- */
.payment-security {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: var(--space-5);
  margin: var(--space-5) 0 0;
  padding: 0;
  list-style: none;
}

.payment-security__item {
  display: flex;
  align-items: flex-start;
  gap: var(--space-4);
  margin: 0;
}

.payment-security__icon {
  display: inline-flex;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
  width: 2.75rem;
  height: 2.75rem;
  border-radius: 50%;
  background: var(--color-primary-soft);
  color: var(--color-primary-strong);
}

.payment-security .payment-security__title {
  margin: 0;
  font-size: var(--fs-md);
  font-weight: var(--fw-semibold);
  line-height: var(--lh-tight);
}

.payment-security__text {
  margin: var(--space-1) 0 0;
  color: var(--color-text-secondary);
  font-size: var(--fs-sm);
  line-height: var(--lh-normal);
}

.payment-page__demo {
  margin-top: var(--space-8);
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

  .payment-methods {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .payment-security {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }

  .payment-security__item {
    flex-direction: column;
    gap: var(--space-3);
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
