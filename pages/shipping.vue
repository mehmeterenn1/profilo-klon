<script setup lang="ts">
/**
 * /shipping — Kargo ve teslimat (info layout; routeRules prerender → SSG, dev'de SSR).
 * Teslimat yöntemleri tablosu GET /api/shipping-methods verisinden (build/prerender anında) üretilir:
 * ad + açıklama, ücret (formatPrice), ücretsiz teslimat eşiği, tahmini süre. Altında teslimat süreci,
 * büyük ev aletleri ve kurulum, teslim alırken dikkat edilecekler ve teslimat bölgeleri bilgileri yer alır.
 * Profilo metin sayfaları gibi H1 + zengin metin; kırıntı, giriş paragrafı, öne çıkan kartlar, uyarı kutuları,
 * "Bu sayfada" listesi ve düğme satırları Profilo'da olmadığı için kaldırıldı (stiller info layout'ta).
 */
import { computed } from 'vue'
import type { ApiResponse, ShippingMethod } from '~/types'
import { CUSTOMER_SERVICE_PHONE, FREE_SHIPPING_THRESHOLD } from '~/utils/constants'
import { getApiErrorMessage } from '~/utils/errors'
import { formatPrice } from '~/utils/format'

definePageMeta({ layout: 'info', fluidRoot: true })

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
    <header class="info-page__header">
      <h1 class="info-page__title">Kargo ve Teslimat</h1>
    </header>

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
      <p>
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

    <section class="info-page__section" aria-labelledby="shipping-install-title">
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

  </article>
</template>

<style scoped>
/* Başlık, bölüm, tablo ve adım stilleri info layout'tan gelir (zengin metin) */
.info-page {
  min-width: 0;
}

.shipping-page__loading {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
}

.shipping-page__method {
  display: block;
}

.shipping-page__method-desc {
  display: block;
  font-weight: var(--fw-regular);
}
</style>
