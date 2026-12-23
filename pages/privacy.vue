<script setup lang="ts">
/**
 * /privacy — Gizlilik ve KVKK: kişisel verilerin korunmasına ilişkin aydınlatma metni + çerez politikası
 * (info layout; routeRules prerender → SSG, dev'de SSR). Veri sorumlusu kurgusaldır ("Profilo Klon — eğitim projesi").
 *
 * Çerez türleri tablosu CookieBanner ile aynı kategorileri kullanır (Zorunlu, İşlevsellik, Performans, Reklam-Pazarlama).
 * "Çerez tercihlerim" kutusu kayıtlı kararı (localStorage `profilo:cookie-consent`) yalnızca hidrasyondan sonra gösterir;
 * "Tercihlerimi değiştir" kararı sıfırlar → aynı anahtarı dinleyen CookieBanner yeniden açılır.
 */
import { computed } from 'vue'
import type { CookieConsent } from '~/types'
import { STORAGE_KEYS } from '~/utils/constants'
import { formatDate } from '~/utils/format'

definePageMeta({ layout: 'info' })

interface TocItem {
  id: string
  label: string
}

interface DataCategoryRow {
  category: string
  examples: string
  storage: string
}

interface RetentionRow {
  data: string
  period: string
}

interface CookieRow {
  type: string
  purpose: string
  examples: string
  consent: string
}

const SUPPORT_EMAIL = 'destek@profiloklon.example'

const breadcrumb = [{ label: 'Ana Sayfa', to: '/' }, { label: 'Gizlilik ve KVKK' }]

const toc: readonly TocItem[] = [
  { id: 'veri-sorumlusu', label: 'Veri sorumlusu' },
  { id: 'islenen-veriler', label: 'İşlenen kişisel veriler' },
  { id: 'isleme-amaclari', label: 'İşleme amaçları' },
  { id: 'hukuki-sebepler', label: 'Hukuki sebepler' },
  { id: 'aktarim', label: 'Verilerin aktarılması' },
  { id: 'saklama-sureleri', label: 'Saklama süreleri' },
  { id: 'haklariniz', label: 'KVKK kapsamındaki haklarınız' },
  { id: 'basvuru', label: 'Başvuru yolları' },
  { id: 'cerez-politikasi', label: 'Çerez politikası' },
]

const dataCategories: readonly DataCategoryRow[] = [
  {
    category: 'Hesap (kimlik ve iletişim)',
    examples: 'Ad soyad, e-posta adresi, isteğe bağlı telefon numarası',
    storage: 'Firebase Authentication ve Firestore (users)',
  },
  {
    category: 'Sipariş ve işlem',
    examples:
      'Sipariş içeriği, tutarlar, teslimat yöntemi, ödeme özeti (yalnızca kartın son 4 hanesi ve markası — kart numarası saklanmaz)',
    storage: 'Firestore (orders)',
  },
  {
    category: 'Adres',
    examples: 'Teslimat ve fatura adresleri, il, ilçe, posta kodu, adres başlığı',
    storage: 'Firestore (addresses)',
  },
  {
    category: 'Değerlendirme',
    examples: 'Ürün puanı, yorum başlığı ve metni, görünen ad',
    storage: 'Firestore (reviews)',
  },
  {
    category: 'Sepet ve favoriler',
    examples: 'Sepetinizdeki ve favori listenizdeki ürünler',
    storage: 'Oturum açıkken Firestore (carts, favorites); açık değilken tarayıcınız',
  },
  {
    category: 'İletişim talepleri',
    examples: 'İletişim formunda paylaştığınız ad, e-posta, telefon, konu ve mesaj',
    storage: 'Demo API belleği (kalıcı kayıt tutulmaz)',
  },
  {
    category: 'Tercih ve kullanım',
    examples: 'Çerez tercihiniz, son aramalarınız, karşılaştırma listesi',
    storage: 'Tarayıcınızın yerel depolama alanı',
  },
]

const retention: readonly RetentionRow[] = [
  { data: 'Hesap verileri', period: 'Üyelik süresince; silme talebinizden sonra en geç 30 gün içinde silinir.' },
  {
    data: 'Sipariş ve fatura kayıtları',
    period: 'Ticari ve vergisel mevzuatta öngörülen süre boyunca (genel olarak 10 yıl).',
  },
  { data: 'Adresler', period: 'Hesabınızdan silene ya da üyeliğiniz sona erene kadar.' },
  { data: 'Ürün değerlendirmeleri', period: 'Yayında kaldığı sürece; talebiniz üzerine kaldırılır.' },
  { data: 'İletişim talepleri', period: 'Talebin sonuçlanmasından itibaren 2 yıl.' },
  { data: 'Tarayıcıda tutulan tercihler', period: 'Siz tarayıcı verilerinizi silene kadar.' },
]

const cookieRows: readonly CookieRow[] = [
  {
    type: 'Zorunlu',
    purpose: 'Sepet, oturum ve güvenlik gibi sitenin çalışması için gerekli temel işlevler.',
    examples: 'Oturum bilgisi, sepet içeriği, çerez tercihinizin kaydı',
    consent: 'Onay gerekmez, kapatılamaz',
  },
  {
    type: 'İşlevsellik',
    purpose: 'Tercihlerinizi hatırlayarak siteyi kullanmanızı kolaylaştırmak.',
    examples: 'Son aramalar, incelediğiniz ürünler, karşılaştırma listesi',
    consent: 'Açık rızanızla',
  },
  {
    type: 'Performans',
    purpose: 'Sayfaların nasıl kullanıldığını anonim olarak ölçmek; hızı ve içeriği iyileştirmek.',
    examples: 'Sayfa görüntüleme ve hata ölçümleri (bu demoda ölçüm yapılmaz)',
    consent: 'Açık rızanızla',
  },
  {
    type: 'Reklam-Pazarlama',
    purpose: 'İlgi alanlarınıza uygun kampanya ve ürün önerileri göstermek.',
    examples: 'Kampanya ve öneri tercihleri (bu demoda üçüncü taraf reklam çerezi yoktur)',
    consent: 'Açık rızanızla',
  },
]

// ---- Çerez tercihleri (yalnız istemcide; SSR ve ilk çizimde "yükleniyor" durumu) ----
function isCookieConsent(value: unknown): value is CookieConsent {
  return (
    typeof value === 'object' &&
    value !== null &&
    'necessary' in value &&
    value.necessary === true &&
    'functional' in value &&
    typeof value.functional === 'boolean' &&
    'performance' in value &&
    typeof value.performance === 'boolean' &&
    'marketing' in value &&
    typeof value.marketing === 'boolean' &&
    'decidedAt' in value &&
    typeof value.decidedAt === 'string'
  )
}

function isStoredConsent(value: unknown): value is CookieConsent | null {
  return value === null || isCookieConsent(value)
}

const consent = useLocalStorage<CookieConsent | null>(STORAGE_KEYS.cookieConsent, null, { validate: isStoredConsent })
const hydrated = useHydrated()

const consentSummary = computed(() => {
  const value = consent.value
  if (!value) return []
  return [
    { label: 'Zorunlu', enabled: true },
    { label: 'İşlevsellik', enabled: value.functional },
    { label: 'Performans', enabled: value.performance },
    { label: 'Reklam-Pazarlama', enabled: value.marketing },
  ]
})

const consentDate = computed(() => (consent.value ? formatDate(consent.value.decidedAt, true) : ''))

function reopenCookieBanner(): void {
  // Karar silinince CookieBanner (aynı anahtar) yeniden görünür ve seçim yeniden yapılabilir
  consent.value = null
}

useSeo({
  title: 'Gizlilik ve KVKK',
  description:
    'Kişisel verilerin korunmasına ilişkin aydınlatma metni: işlenen veriler, amaçlar, hukuki sebepler, saklama süreleri, KVKK haklarınız ve çerez politikası.',
  path: '/privacy',
})
</script>

<template>
  <article class="info-page privacy-page">
    <Breadcrumb :items="breadcrumb" class="info-page__breadcrumb" />

    <header class="info-page__header">
      <h1 class="info-page__title">Gizlilik ve Kişisel Verilerin Korunması</h1>
      <p class="info-page__lead">
        Kişisel verilerinizi hangi amaçlarla ve nasıl işlediğimizi, kimlerle paylaştığımızı ve 6698 sayılı Kişisel
        Verilerin Korunması Kanunu (KVKK) kapsamındaki haklarınızı bu sayfada bulabilirsiniz.
      </p>
      <p class="info-page__meta">Son güncelleme: Aralık 2026</p>
    </header>

    <AlertBox :live="false" variant="info" title="Eğitim projesi notu">
      <p>
        Bu aydınlatma metni, eğitim amaçlı hazırlanmış bir arayüz klonu için yazılmış kurgusal bir örnektir ve hukuki
        bir metin yerine geçmez. Sitede gerçek satış yapılmaz; veriler yalnızca geliştirme ortamında işlenir.
      </p>
    </AlertBox>

    <nav class="info-toc" aria-labelledby="privacy-toc-title">
      <h2 id="privacy-toc-title" class="info-toc__title">Bu sayfada</h2>
      <ol class="info-toc__list">
        <li v-for="item in toc" :key="item.id">
          <a :href="`#${item.id}`" class="info-toc__link">{{ item.label }}</a>
        </li>
      </ol>
    </nav>

    <section id="veri-sorumlusu" class="info-page__section" aria-labelledby="veri-sorumlusu-title">
      <h2 id="veri-sorumlusu-title">1. Veri sorumlusu</h2>
      <p>
        Kişisel verileriniz, veri sorumlusu sıfatıyla <strong>Profilo Klon — eğitim projesi</strong> (kurgusal) tarafından
        işlenir. Proje yayımlanmayan bir ders çalışması olduğundan açık adres bilgisi bulunmaz; tüm sorularınız için
        <a :href="`mailto:${SUPPORT_EMAIL}`">{{ SUPPORT_EMAIL }}</a> adresine ya da
        <NuxtLink to="/contact">iletişim formuna</NuxtLink> başvurabilirsiniz.
      </p>
    </section>

    <section id="islenen-veriler" class="info-page__section" aria-labelledby="islenen-veriler-title">
      <h2 id="islenen-veriler-title">2. İşlenen kişisel veriler</h2>
      <p>Siteyi kullanırken yalnızca hizmeti sunmak için gerekli olan verileri işleriz:</p>
      <div class="info-table-wrap">
        <table class="info-table info-table--stack">
          <caption class="visually-hidden">İşlenen kişisel veri kategorileri</caption>
          <thead>
            <tr>
              <th scope="col">Kategori</th>
              <th scope="col">Örnek veriler</th>
              <th scope="col">Nerede tutulur?</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="row in dataCategories" :key="row.category">
              <th scope="row">{{ row.category }}</th>
              <td data-label="Örnek veriler">{{ row.examples }}</td>
              <td data-label="Nerede tutulur">{{ row.storage }}</td>
            </tr>
          </tbody>
        </table>
      </div>
      <p class="info-page__muted">
        Kart bilgileri yalnızca ödeme adımında tarayıcınızda kullanılır; kart numarası, son kullanma tarihi ve güvenlik
        kodu hiçbir yerde saklanmaz.
      </p>
    </section>

    <section id="isleme-amaclari" class="info-page__section" aria-labelledby="isleme-amaclari-title">
      <h2 id="isleme-amaclari-title">3. Kişisel verilerin işlenme amaçları</h2>
      <ul>
        <li>Üyelik hesabınızı oluşturmak, oturumunuzu yönetmek ve hesabınızın güvenliğini sağlamak</li>
        <li>Siparişlerinizi almak; teslimat, kurulum ve faturalandırma süreçlerini yürütmek</li>
        <li>İade, değişim, garanti ve servis taleplerinizi sonuçlandırmak</li>
        <li>Soru, öneri ve şikâyetlerinizi yanıtlamak</li>
        <li>Ürün değerlendirmelerinizi yayımlamak ve uygunsuz içerikleri denetlemek</li>
        <li>Sitenin güvenliğini sağlamak, hataları tespit etmek ve kötüye kullanımı önlemek</li>
        <li>Açık rızanız olması hâlinde size özel kampanya ve ürün önerileri sunmak</li>
        <li>Mevzuattan doğan yükümlülükleri yerine getirmek ve yetkili kurumların taleplerini yanıtlamak</li>
      </ul>
    </section>

    <section id="hukuki-sebepler" class="info-page__section" aria-labelledby="hukuki-sebepler-title">
      <h2 id="hukuki-sebepler-title">4. Hukuki sebepler</h2>
      <p>Kişisel verileriniz KVKK’nın 5. maddesinde sayılan şu hukuki sebeplere dayanılarak işlenir:</p>
      <ul>
        <li><strong>Sözleşmenin kurulması ve ifası:</strong> üyelik, sipariş, teslimat ve iade işlemleri</li>
        <li><strong>Hukuki yükümlülük:</strong> fatura ve ticari kayıtların saklanması</li>
        <li><strong>Meşru menfaat:</strong> site güvenliği, hata takibi ve hizmet kalitesinin ölçülmesi</li>
        <li><strong>Bir hakkın tesisi, kullanılması veya korunması:</strong> olası uyuşmazlıklarda kayıtların kullanılması</li>
        <li><strong>Açık rıza:</strong> pazarlama iletileri ile isteğe bağlı (zorunlu olmayan) çerezler</li>
      </ul>
    </section>

    <section id="aktarim" class="info-page__section" aria-labelledby="aktarim-title">
      <h2 id="aktarim-title">5. Kişisel verilerin aktarılması</h2>
      <p>
        Gerçek bir e-ticaret hizmetinde kişisel veriler; barındırma ve kimlik doğrulama hizmeti veren iş ortaklarıyla,
        teslimat için kargo ve lojistik firmalarıyla, kurulum ve onarım için yetkili servislerle ve yasal talep
        hâlinde yetkili kamu kurumlarıyla, yalnızca ilgili amaçla sınırlı olarak paylaşılır. Yurt dışında bulunan
        sunuculara yapılacak aktarımlar KVKK’nın 9. maddesindeki şartlara uygun olarak gerçekleştirilir.
      </p>
      <p>
        Bu eğitim projesinde veriler geliştirme ortamındaki Firebase emülatöründe tutulur ve hiçbir üçüncü tarafa
        aktarılmaz.
      </p>
    </section>

    <section id="saklama-sureleri" class="info-page__section" aria-labelledby="saklama-sureleri-title">
      <h2 id="saklama-sureleri-title">6. Saklama süreleri</h2>
      <p>
        Kişisel verileriniz işlenme amacının gerektirdiği süre boyunca saklanır; süre dolduğunda silinir, yok edilir
        veya anonim hâle getirilir.
      </p>
      <div class="info-table-wrap">
        <table class="info-table info-table--stack">
          <caption class="visually-hidden">Veri türlerine göre saklama süreleri</caption>
          <thead>
            <tr>
              <th scope="col">Veri</th>
              <th scope="col">Saklama süresi</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="row in retention" :key="row.data">
              <th scope="row">{{ row.data }}</th>
              <td data-label="Süre">{{ row.period }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>

    <section id="haklariniz" class="info-page__section" aria-labelledby="haklariniz-title">
      <h2 id="haklariniz-title">7. KVKK’nın 11. maddesi kapsamındaki haklarınız</h2>
      <p>Veri sorumlusuna başvurarak aşağıdaki haklarınızı kullanabilirsiniz:</p>
      <ol class="privacy-page__rights">
        <li>Kişisel verilerinizin işlenip işlenmediğini öğrenme</li>
        <li>İşlenmişse buna ilişkin bilgi talep etme</li>
        <li>İşlenme amacını ve verilerin amacına uygun kullanılıp kullanılmadığını öğrenme</li>
        <li>Yurt içinde veya yurt dışında verilerin aktarıldığı üçüncü kişileri bilme</li>
        <li>Eksik veya yanlış işlenmiş verilerin düzeltilmesini isteme</li>
        <li>KVKK’nın 7. maddesindeki şartlar çerçevesinde verilerin silinmesini veya yok edilmesini isteme</li>
        <li>Düzeltme, silme ve yok etme işlemlerinin verilerin aktarıldığı üçüncü kişilere bildirilmesini isteme</li>
        <li>
          Verilerin yalnızca otomatik sistemlerle analiz edilmesi sonucunda aleyhinize bir sonuç çıkmasına itiraz etme
        </li>
        <li>Kanuna aykırı işleme nedeniyle zarara uğramanız hâlinde zararın giderilmesini talep etme</li>
      </ol>
    </section>

    <section id="basvuru" class="info-page__section" aria-labelledby="basvuru-title">
      <h2 id="basvuru-title">8. Başvuru yolları</h2>
      <p>
        Haklarınıza ilişkin taleplerinizi iletişim formunda “Kişisel veriler (KVKK başvurusu)” konusunu seçerek ya da
        <a :href="`mailto:${SUPPORT_EMAIL}`">{{ SUPPORT_EMAIL }}</a> adresine yazarak iletebilirsiniz. Başvurunuz,
        niteliğine göre en kısa sürede ve en geç 30 gün içinde ücretsiz olarak sonuçlandırılır. Başvurunuzun
        reddedilmesi veya yanıtı yetersiz bulmanız hâlinde Kişisel Verileri Koruma Kurulu’na şikâyette bulunma hakkınız
        saklıdır.
      </p>
      <BaseButton to="/contact?subject=privacy#iletisim-formu" variant="outline" icon-left="mail">
        KVKK başvurusu oluşturun
      </BaseButton>
    </section>

    <section id="cerez-politikasi" class="info-page__section" aria-labelledby="cerez-politikasi-title">
      <h2 id="cerez-politikasi-title">9. Çerez politikası</h2>
      <p>
        Çerezler ve benzeri teknolojiler (ör. tarayıcının yerel depolama alanı), ziyaretiniz sırasında cihazınıza kaydedilen
        küçük veri parçalarıdır. Zorunlu olanlar dışındaki çerezleri yalnızca açık rızanızla kullanırız; tercihinizi ilk
        ziyaretinizde gösterilen çerez bildiriminden verebilir, dilediğiniz zaman değiştirebilirsiniz.
      </p>

      <h3>Kullandığımız çerez türleri</h3>
      <div class="info-table-wrap">
        <table class="info-table info-table--stack">
          <caption class="visually-hidden">Çerez türleri, amaçları ve onay durumu</caption>
          <thead>
            <tr>
              <th scope="col">Tür</th>
              <th scope="col">Amaç</th>
              <th scope="col">Örnekler</th>
              <th scope="col">Onay</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="row in cookieRows" :key="row.type">
              <th scope="row">{{ row.type }}</th>
              <td data-label="Amaç">{{ row.purpose }}</td>
              <td data-label="Örnekler">{{ row.examples }}</td>
              <td data-label="Onay">{{ row.consent }}</td>
            </tr>
          </tbody>
        </table>
      </div>

      <div class="privacy-page__consent" aria-labelledby="privacy-consent-title" role="group">
        <div class="privacy-page__consent-head">
          <BaseIcon name="cookie" :size="28" :stroke-width="1.5" class="privacy-page__consent-icon" />
          <h3 id="privacy-consent-title" class="privacy-page__consent-title">Çerez tercihleriniz</h3>
        </div>
        <p v-if="!hydrated" class="privacy-page__consent-text">Kayıtlı tercihiniz kontrol ediliyor…</p>
        <template v-else-if="consent">
          <p class="privacy-page__consent-text">Bu tarayıcıda {{ consentDate }} tarihinde kaydettiğiniz tercih:</p>
          <ul class="privacy-page__consent-list">
            <li v-for="item in consentSummary" :key="item.label" class="privacy-page__consent-item">
              <BaseIcon
                :name="item.enabled ? 'check-circle' : 'close'"
                :size="18"
                :class="item.enabled ? 'privacy-page__on' : 'privacy-page__off'"
              />
              <span>{{ item.label }}: <strong>{{ item.enabled ? 'açık' : 'kapalı' }}</strong></span>
            </li>
          </ul>
          <BaseButton variant="outline" icon-left="settings" @click="reopenCookieBanner">
            Çerez tercihlerimi değiştir
          </BaseButton>
        </template>
        <p v-else class="privacy-page__consent-text">
          Bu tarayıcıda henüz bir çerez tercihi kaydetmediniz. Sayfanın altında görünen çerez bildiriminden seçiminizi
          yapabilirsiniz.
        </p>
      </div>

      <h3>Tarayıcı ayarları</h3>
      <p>
        Çerezleri ve yerel depolama verilerini tarayıcınızın ayarlarından dilediğiniz zaman silebilir veya
        engelleyebilirsiniz. Zorunlu çerezleri engellemeniz hâlinde sepet ve oturum gibi bazı özellikler çalışmayabilir.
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

.info-page__meta {
  margin-top: var(--space-3);
  color: var(--color-text-muted);
  font-size: var(--fs-sm);
}

.info-page__section {
  margin-top: var(--space-12);
  scroll-margin-top: calc(var(--header-height-compact) + var(--space-4));
}

.info-page__section > h2:first-child {
  margin-top: 0;
}

.info-page__muted {
  margin-top: var(--space-3);
  color: var(--color-text-secondary);
  font-size: var(--fs-sm);
}

/* ---- İçindekiler ---- */
.info-toc {
  margin-top: var(--space-8);
  padding: var(--space-5);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-sm);
}

.info-toc .info-toc__title {
  margin: 0;
  font-size: var(--fs-md);
  font-weight: var(--fw-semibold);
}

.info-toc__list {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  column-gap: var(--space-8);
  margin: var(--space-2) 0 0;
  padding-left: var(--space-5);
}

.info-toc__list > li {
  margin: 0;
  color: var(--color-text-secondary);
}

.info-toc__link {
  display: inline-flex;
  align-items: center;
  min-height: 2.75rem;
  text-underline-offset: 0.2em;
}

/* ---- Tablo (mobilde satırlar kart gibi alt alta; 720px+ klasik tablo) ---- */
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
  padding: var(--space-3);
  border-bottom: 1px solid var(--color-border);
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

.info-table tbody tr:last-child > * {
  border-bottom: 0;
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

.info-table--stack th,
.info-table--stack td {
  padding: 0;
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

/* ---- Haklar listesi: a), b) ... yerine sade numara ---- */
.privacy-page__rights > li {
  padding-left: var(--space-1);
}

/* ---- Çerez tercihleri kutusu ---- */
.privacy-page__consent {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: var(--space-3);
  margin-top: var(--space-6);
  padding: var(--space-5);
  border-radius: var(--radius-sm);
  background: var(--color-surface-alt);
}

.privacy-page__consent-head {
  display: flex;
  align-items: center;
  gap: var(--space-3);
}

.privacy-page__consent-icon {
  color: var(--color-primary);
}

.privacy-page__consent .privacy-page__consent-title {
  margin: 0;
  font-size: var(--fs-lg);
  font-weight: var(--fw-semibold);
}

.privacy-page__consent-text {
  margin: 0;
  color: var(--color-text-secondary);
}

.privacy-page__consent-list {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-2) var(--space-5);
  margin: 0;
  padding: 0;
  list-style: none;
}

.privacy-page__consent-item {
  display: inline-flex;
  align-items: center;
  gap: var(--space-2);
  margin: 0;
  font-size: var(--fs-sm);
}

.privacy-page__on {
  color: var(--color-success-text);
}

.privacy-page__off {
  color: var(--color-text-muted);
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

  .info-toc {
    padding: var(--space-6);
  }

  .info-toc__list {
    grid-template-columns: repeat(2, minmax(0, 1fr));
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

  .privacy-page__consent {
    padding: var(--space-6);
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
