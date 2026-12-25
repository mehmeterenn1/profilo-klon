<script setup lang="ts">
/**
 * /privacy — Gizlilik ve KVKK: kişisel verilerin korunmasına ilişkin aydınlatma metni + çerez politikası
 * (info layout; routeRules prerender → SSG, dev'de SSR). Veri sorumlusu kurgusaldır ("Profilo Klon — eğitim projesi").
 *
 * Çerez türleri tablosu CookieBanner ile aynı kategorileri kullanır (Zorunlu, İşlevsellik, Performans, Reklam-Pazarlama).
 * "Çerez tercihlerim" kutusu kayıtlı kararı (localStorage `profilo:cookie-consent`) yalnızca hidrasyondan sonra gösterir;
 * "Tercihlerimi değiştir" kararı sıfırlar → aynı anahtarı dinleyen CookieBanner yeniden açılır ve odağı alır. Düğme
 * v-if ile kalkar, karar verilince yeniden oluşturulur; CookieBanner odağı sabit `id`'si (`privacy-consent-change`)
 * ile bulduğu yeni düğmeye döndürür. Yerine gelen "henüz tercih yok" metni `role="status"` ile duyurulur.
 * Tarayıcı depolaması tabloları koddaki anahtarlarla uyumludur: localStorage → sepet + kupon, favoriler, karşılaştırma,
 * son incelenen ürünler, çerez kararı, senkron durumu, "Beni hatırla" oturumu; sessionStorage (sekmeye özgü) → son
 * aramalar, ödeme adımı seçimleri, "Beni hatırla" seçilmeden açılan oturum.
 * Profilo metin sayfaları gibi H1 + zengin metin; kırıntı, giriş paragrafı, öne çıkan kartlar, uyarı kutuları,
 * "Bu sayfada" listesi ve düğme satırları Profilo'da olmadığı için kaldırıldı (stiller info layout'ta).
 */
import { computed } from 'vue'
import type { CookieConsent } from '~/types'
import { STORAGE_KEYS } from '~/utils/constants'
import { formatDate } from '~/utils/format'

definePageMeta({ layout: 'info', fluidRoot: true })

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

const dataCategories: readonly DataCategoryRow[] = [
  {
    category: 'Hesap (kimlik ve iletişim)',
    examples: 'Ad soyad, e-posta adresi, isteğe bağlı telefon numarası',
    storage: 'Firebase Authentication ve Firestore (users); oturum bilgisi tarayıcınızda',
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
    category: 'Ürün kaydı',
    examples: 'Hesabınıza kaydettiğiniz ürünler ve satın alma tarihleri',
    storage: 'Firestore (users)',
  },
  {
    category: 'Değerlendirme',
    examples: 'Ürün puanı, yorum başlığı ve metni, görünen ad',
    storage: 'Firestore (reviews)',
  },
  {
    category: 'Sepet ve favoriler',
    examples: 'Sepetinizdeki ve favori listenizdeki ürünler',
    storage:
      'Tarayıcınızın yerel depolama alanı; oturum açıkken ayrıca Firestore (carts, favorites). Oturumu kapattığınızda tarayıcıdaki kopya silinir.',
  },
  {
    category: 'Ödeme adımları',
    examples: 'Seçtiğiniz teslimat ve fatura adresi, kargo yöntemi, taksit sayısı (kart bilgileri değil)',
    storage: 'Tarayıcınızın oturum deposu: yalnız açık sekmede tutulur, sekme kapanınca silinir',
  },
  {
    category: 'İletişim talepleri',
    examples: 'İletişim formunda paylaştığınız ad, e-posta, telefon, konu ve mesaj',
    storage: 'Demo API belleği (kalıcı kayıt tutulmaz)',
  },
  {
    category: 'Servis talepleri ve başvurular',
    examples:
      'Servis talebindeki ad, telefon, adres ve ürün bilgileri; yetkili servis ve yetkili satıcı başvurusundaki iletişim, işletme ve deneyim bilgileri',
    storage: 'Demo API belleği (kalıcı kayıt tutulmaz)',
  },
  {
    category: 'Tercih ve kullanım',
    examples: 'Çerez tercihiniz, karşılaştırma listesi, son incelediğiniz ürünler, son aramalarınız',
    storage:
      'Tarayıcınız: son aramalar yalnız açık sekmenin oturum deposunda (sekme kapanınca silinir), diğerleri yerel depolama alanında',
  },
]

const retention: readonly RetentionRow[] = [
  { data: 'Hesap verileri', period: 'Üyelik süresince; silme talebinizden sonra en geç 30 gün içinde silinir.' },
  {
    data: 'Sipariş ve fatura kayıtları',
    period: 'Ticari ve vergisel mevzuatta öngörülen süre boyunca (genel olarak 10 yıl).',
  },
  { data: 'Adresler ve kayıtlı ürünler', period: 'Hesabınızdan silene ya da üyeliğiniz sona erene kadar.' },
  { data: 'Ürün değerlendirmeleri', period: 'Yayında kaldığı sürece; talebiniz üzerine kaldırılır.' },
  { data: 'İletişim ve servis talepleri, başvurular', period: 'Sonuçlanmasından itibaren 2 yıl.' },
  {
    data: 'Tarayıcıda tutulan veriler',
    period:
      'Yerel depolamadakiler (sepet, favoriler, karşılaştırma listesi, son incelenen ürünler, çerez tercihi, “Beni hatırla” ile açılan oturum) siz tarayıcı verilerinizi silene kadar; oturum deposundakiler (son aramalar, ödeme adımı seçimleri, “Beni hatırla” seçilmeden açılan oturum) sekme kapanınca silinir.',
  },
]

const cookieRows: readonly CookieRow[] = [
  {
    type: 'Zorunlu',
    purpose: 'Sepet, oturum ve güvenlik gibi sitenin çalışması için gerekli temel işlevler.',
    examples: 'Oturum bilgisi, sepet içeriği, ödeme adımı seçimleri, çerez tercihinizin kaydı',
    consent: 'Onay gerekmez, kapatılamaz',
  },
  {
    type: 'İşlevsellik',
    purpose: 'Tercihlerinizi hatırlayarak siteyi kullanmanızı kolaylaştırmak.',
    examples: 'Son aramalar (yalnız açık sekmede), incelediğiniz ürünler, karşılaştırma listesi',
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
  // Karar silinince CookieBanner (aynı anahtar) yeniden görünür ve odağı alır; seçim yeniden yapılabilir. Odak
  // yönetimi bantta: bu düğmeyi DOM'dan kalkmadan önce yakalar, karar verilince aynı id'li yeni düğmeye döner.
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
    <header class="info-page__header">
      <h1 class="info-page__title">Gizlilik ve Kişisel Verilerin Korunması</h1>
    </header>

    <section id="veri-sorumlusu" class="info-page__section" aria-labelledby="veri-sorumlusu-title">
      <h2 id="veri-sorumlusu-title">Veri sorumlusu</h2>
      <p>
        Kişisel verileriniz, veri sorumlusu sıfatıyla <strong>Profilo Klon — eğitim projesi</strong> (kurgusal) tarafından
        işlenir. Proje yayımlanmayan bir ders çalışması olduğundan açık adres bilgisi bulunmaz; tüm sorularınız için
        <a :href="`mailto:${SUPPORT_EMAIL}`">{{ SUPPORT_EMAIL }}</a> adresine ya da
        <NuxtLink to="/contact">iletişim formuna</NuxtLink> başvurabilirsiniz.
      </p>
    </section>

    <section id="islenen-veriler" class="info-page__section" aria-labelledby="islenen-veriler-title">
      <h2 id="islenen-veriler-title">İşlenen kişisel veriler</h2>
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
      <p>
        Kart bilgileri yalnızca ödeme adımında tarayıcınızda kullanılır; kart numarası, son kullanma tarihi ve güvenlik
        kodu hiçbir yerde saklanmaz.
      </p>
    </section>

    <section id="isleme-amaclari" class="info-page__section" aria-labelledby="isleme-amaclari-title">
      <h2 id="isleme-amaclari-title">Kişisel verilerin işlenme amaçları</h2>
      <ul>
        <li>Üyelik hesabınızı oluşturmak, oturumunuzu yönetmek ve hesabınızın güvenliğini sağlamak</li>
        <li>Siparişlerinizi almak; teslimat, kurulum ve faturalandırma süreçlerini yürütmek</li>
        <li>İade, değişim, garanti ve servis taleplerinizi sonuçlandırmak</li>
        <li>Soru, öneri ve şikâyetlerinizi yanıtlamak</li>
        <li>Yetkili servis ve yetkili satıcı başvurularını değerlendirmek</li>
        <li>Ürün değerlendirmelerinizi yayımlamak ve uygunsuz içerikleri denetlemek</li>
        <li>Sitenin güvenliğini sağlamak, hataları tespit etmek ve kötüye kullanımı önlemek</li>
        <li>Açık rızanız olması hâlinde size özel kampanya ve ürün önerileri sunmak</li>
        <li>Mevzuattan doğan yükümlülükleri yerine getirmek ve yetkili kurumların taleplerini yanıtlamak</li>
      </ul>
    </section>

    <section id="hukuki-sebepler" class="info-page__section" aria-labelledby="hukuki-sebepler-title">
      <h2 id="hukuki-sebepler-title">Hukuki sebepler</h2>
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
      <h2 id="aktarim-title">Kişisel verilerin aktarılması</h2>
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
      <h2 id="saklama-sureleri-title">Saklama süreleri</h2>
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
      <h2 id="haklariniz-title">KVKK’nın 11. maddesi kapsamındaki haklarınız</h2>
      <p>Veri sorumlusuna başvurarak aşağıdaki haklarınızı kullanabilirsiniz:</p>
      <ol>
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
      <h2 id="basvuru-title">Başvuru yolları</h2>
      <p>
        Haklarınıza ilişkin taleplerinizi iletişim formunda “Kişisel veriler (KVKK başvurusu)” konusunu seçerek ya da
        <a :href="`mailto:${SUPPORT_EMAIL}`">{{ SUPPORT_EMAIL }}</a> adresine yazarak iletebilirsiniz. Başvurunuz,
        niteliğine göre en kısa sürede ve en geç 30 gün içinde ücretsiz olarak sonuçlandırılır. Başvurunuzun
        reddedilmesi veya yanıtı yetersiz bulmanız hâlinde Kişisel Verileri Koruma Kurulu’na şikâyette bulunma hakkınız
        saklıdır.
      </p>
      <p>
        <NuxtLink to="/contact?subject=privacy#iletisim-formu">İletişim formundan KVKK başvurusu oluşturun</NuxtLink>
      </p>
    </section>

    <section id="cerez-politikasi" class="info-page__section" aria-labelledby="cerez-politikasi-title">
      <h2 id="cerez-politikasi-title">Çerez politikası</h2>
      <p>
        Çerezler ve benzeri teknolojiler (ör. tarayıcının yerel depolama ve oturum deposu alanları), ziyaretiniz sırasında
        cihazınıza kaydedilen küçük veri parçalarıdır. Zorunlu olanlar dışındaki çerezleri yalnızca açık rızanızla
        kullanırız; tercihinizi ilk ziyaretinizde gösterilen çerez bildiriminden verebilir, dilediğiniz zaman
        değiştirebilirsiniz.
      </p>
      <p>
        Bu eğitim projesinde seçiminiz kaydedilir ve aşağıda gösterilir; işlevsellik verileri (son aramalar, son
        incelenen ürünler, karşılaştırma listesi) ise seçiminizden bağımsız olarak yalnızca tarayıcınızda tutulur,
        hesabınıza yazılmaz. Performans ve reklam çerezi hiç kullanılmaz.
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
        <h3 id="privacy-consent-title" class="privacy-page__consent-title">Çerez tercihleriniz</h3>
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
          <!-- Sabit id: düğme v-if ile yeniden oluşturulunca CookieBanner odağı bununla geri getirir -->
          <BaseButton id="privacy-consent-change" variant="outline" icon-left="settings" @click="reopenCookieBanner">
            Çerez tercihlerimi değiştir
          </BaseButton>
        </template>
        <p v-else class="privacy-page__consent-text" role="status">
          Bu tarayıcıda henüz bir çerez tercihi kaydetmediniz. Sayfanın altında görünen çerez bildiriminden seçiminizi
          yapabilirsiniz.
        </p>
      </div>

      <h3>Tarayıcı ayarları</h3>
      <p>
        Çerezleri ve yerel depolama verilerini tarayıcınızın ayarlarından dilediğiniz zaman silebilir veya
        engelleyebilirsiniz; oturum deposundaki veriler sekmeyi kapattığınızda kendiliğinden silinir. Zorunlu çerezleri
        engellemeniz hâlinde sepet ve oturum gibi bazı özellikler çalışmayabilir.
      </p>
    </section>
  </article>
</template>

<style scoped>
/* Başlık, bölüm, tablo, adım ve terim stilleri info layout'tan gelir (zengin metin) */
.info-page {
  min-width: 0;
}

/* Çerez tercihi kutusu (klona özgü ama işlevsel: kayıtlı tercihi gösterir, çerez bildirimini yeniden açar) —
   Profilo metin sayfasının sade diliyle: ince açık mavi çerçeve, 14/20 metin */
.privacy-page__consent {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: var(--space-3);
  padding: var(--space-4);
  border: 1px solid var(--color-border-soft);
  border-radius: var(--radius-sm);
}

.privacy-page__consent-title {
  margin: 0;
}

.privacy-page__consent-text {
  margin: 0;
}

.privacy-page__consent-list {
  margin: 0;
  padding: 0;
  list-style: none;
}

.privacy-page__consent-item {
  display: flex;
  align-items: center;
  gap: var(--space-2);
}

.privacy-page__on {
  color: var(--color-success-text);
}

.privacy-page__off {
  color: var(--color-text-secondary);
}

@media (min-width: 1200px) {
  .privacy-page__consent {
    gap: var(--space-4);
    padding: var(--space-6);
  }
}
</style>
