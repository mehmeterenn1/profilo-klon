<script setup lang="ts">
/**
 * /member-benefits — Üyelik Avantajları (BenimProfilom) — info layout + `infoHero`; routeRules prerender → SSG, dev'de SSR.
 * Statik içerik, veri çekmez. Klonda gerçekten çalışan ve yalnız üyeye özgü olan özellikleri (sipariş takibi, kayıtlı
 * adresler, favori ve sepet eşitleme, değerlendirmeler, hızlı ödeme, profil + şifre yenileme, servis formunun profilden
 * dolması + onarım takibi, isteğe bağlı kampanya duyuruları) ilgili sayfalara bağlantılarla tanıtır. Misafirin de aynen
 * kullandığı özellikler (ör. karşılaştırma) kart olarak değil, misafir / üye tablosunda gösterilir. Üç adımlık üyelik
 * akışı içerir.
 *
 * Oturum durumu yalnız istemcide bilinir: SSG HTML'i ve hidrasyon çizimi misafir görünümüdür ("Üye ol" + "Giriş yap");
 * hidrasyondan sonra (`useHydrated`) oturum açıksa "Hesabıma git" gösterilir → hidrasyon uyuşmazlığı olmaz (PromoBlock ile aynı).
 *
 * Kahraman alanı: benimprofilom.webp yalnızca 616×462 olduğundan tam genişlik kapak görseli olarak bulanık görünür; bu yüzden
 * InfoHero'nun çizim yuvasında, doğal boyutuna yakın çerçeveli fotoğraf + marka şekilleri (mavi kapsül, turuncu küpler —
 * /contact ile aynı dil) olarak kullanılır. Yuva dekoratiftir (aria-hidden); fotoğraf LCP adayı olduğu için `eager` +
 * `fetchpriority="high"`.
 */
import { computed } from 'vue'
import type { IconName } from '~/utils/icons'

definePageMeta({ layout: 'info', infoHero: true })

interface BenefitLink {
  label: string
  to: string
}

interface Benefit {
  icon: IconName
  title: string
  text: string
  links: readonly BenefitLink[]
}

interface CompareCell {
  available: boolean
  text: string
}

interface CompareRow {
  feature: string
  guest: CompareCell
  member: CompareCell
}

interface JoinStep {
  title: string
  text: string
}

interface CtaAction {
  label: string
  to: string
  variant: 'primary' | 'outline'
  iconRight?: IconName
}

const HERO_IMAGE = '/images/features/benimprofilom.webp'

const breadcrumb = [{ label: 'Ana Sayfa', to: '/' }, { label: 'Üyelik Avantajları' }]

const benefits: readonly Benefit[] = [
  {
    icon: 'package',
    title: 'Sipariş takibi',
    text: 'Tüm siparişlerinizi tek listede görün; her siparişin alındı, hazırlanıyor, kargoda ve teslim edildi adımlarını, teslimat adresini ve ödeme özetini inceleyin.',
    links: [{ label: 'Siparişlerim', to: '/account/orders' }],
  },
  {
    icon: 'map-pin',
    title: 'Kayıtlı adresler',
    text: 'Ev, iş ya da yazlık adreslerinizi kaydedin ve birini varsayılan yapın. Varsayılan adresiniz ödeme adımında kendiliğinden seçilir.',
    links: [{ label: 'Adreslerim', to: '/account/addresses' }],
  },
  {
    icon: 'heart',
    title: 'Favoriler',
    text: 'Beğendiğiniz ürünleri kalp simgesiyle kaydedin. Oturum açtığınızda listeniz hesabınızda saklanır, farklı cihazlardan da görünür.',
    links: [{ label: 'Favorilerim', to: '/account/favorites' }],
  },
  {
    icon: 'star',
    title: 'Değerlendirmelerim',
    text: 'Kullandığınız ürünleri puanlayıp yorum yazın; yazdığınız değerlendirmeleri tek sayfadan düzenleyin ya da silin.',
    links: [{ label: 'Değerlendirmelerim', to: '/account/reviews' }],
  },
  {
    icon: 'credit-card',
    title: 'Hızlı ödeme',
    text: 'Sepetiniz hesabınızla eşitlenir, kayıtlı adresleriniz ödeme adımına hazır gelir. Kart numaranız saklanmaz; siparişte yalnızca son 4 hane görünür.',
    links: [{ label: 'Sepetim', to: '/cart' }],
  },
  {
    icon: 'lock',
    title: 'Profil ve hesap güvenliği',
    text: 'Ad, soyad ve telefon bilgilerinizi Profilim sayfasından güncelleyin; şifrenizi yenilemek için e-posta adresinize güvenli bir bağlantı isteyin.',
    links: [{ label: 'Profilim', to: '/account' }],
  },
  {
    icon: 'wrench',
    title: 'Servis talebi ve onarım takibi',
    text: 'Servis talebi formunda ad, e-posta ve telefon bilgileriniz hesabınızdan kendiliğinden gelir; onarımınızın hangi aşamada olduğunu kayıt numaranızla izleyin.',
    links: [
      { label: 'Servis talebi', to: '/services' },
      { label: 'Onarım takibi', to: '/repair' },
    ],
  },
  {
    icon: 'bell',
    title: 'Kampanya duyuruları',
    text: 'İsterseniz üye olurken ya da Profilim sayfasında ticari ileti izni vererek kampanyalardan ilk siz haberdar olun; izninizi dilediğiniz an geri alabilirsiniz.',
    links: [
      { label: 'Kampanyalar', to: '/campaigns' },
      { label: 'İleti tercihlerim', to: '/account' },
    ],
  },
]

const compareRows: readonly CompareRow[] = [
  {
    feature: 'Ürünleri inceleme, arama ve filtreleme',
    guest: { available: true, text: 'Evet' },
    member: { available: true, text: 'Evet' },
  },
  {
    feature: 'Ürün karşılaştırma (en fazla 3 ürün)',
    guest: { available: true, text: 'Evet, bu tarayıcıda' },
    member: { available: true, text: 'Evet, bu tarayıcıda' },
  },
  {
    feature: 'Sepet',
    guest: { available: true, text: 'Bu tarayıcıda saklanır' },
    member: { available: true, text: 'Hesabınızda saklanır, cihazlar arasında eşitlenir' },
  },
  {
    feature: 'Favoriler',
    guest: { available: true, text: 'Bu tarayıcıda saklanır' },
    member: { available: true, text: 'Hesabınızda saklanır, cihazlar arasında eşitlenir' },
  },
  {
    feature: 'Sipariş verme',
    guest: { available: false, text: 'Giriş yapmanız gerekir' },
    member: { available: true, text: 'Evet' },
  },
  {
    feature: 'Sipariş geçmişi ve durum takibi',
    guest: { available: false, text: 'Hayır' },
    member: { available: true, text: 'Evet' },
  },
  {
    feature: 'Kayıtlı teslimat ve fatura adresleri',
    guest: { available: false, text: 'Hayır' },
    member: { available: true, text: 'Evet' },
  },
  {
    feature: 'Ürün değerlendirmesi yazma',
    guest: { available: false, text: 'Giriş yapmanız gerekir' },
    member: { available: true, text: 'Evet' },
  },
  {
    feature: 'Servis talebi ve onarım takibi',
    guest: { available: true, text: 'Evet, iletişim bilgilerinizi elle girersiniz' },
    member: { available: true, text: 'Evet, iletişim bilgileriniz formda hazır gelir' },
  },
]

const joinSteps: readonly JoinStep[] = [
  {
    title: 'Üyelik formunu doldurun',
    text: 'Ad, soyad, e-posta, cep telefonu ve şifrenizi girin; KVKK aydınlatma metnini onaylayın. Ticari ileti izni isteğe bağlıdır.',
  },
  {
    title: 'Hesabınıza giriş yapın',
    text: 'E-posta adresiniz ve şifrenizle ya da Google hesabınızla giriş yapın. Şifrenizi unutursanız giriş sayfasından sıfırlama bağlantısı isteyebilirsiniz.',
  },
  {
    title: 'Hesabınızı kişiselleştirin',
    text: 'Adreslerinizi ekleyin, favorilerinizi toplayın. Giriş yapmadan önce sepete eklediğiniz ürünler ve favorileriniz hesabınıza kendiliğinden taşınır.',
  },
]

const auth = useAuthStore()
const hydrated = useHydrated()

/** Oturum yalnız istemcide bilinir → SSG HTML'i ve hidrasyon çizimi her zaman misafir görünümüdür */
const isMember = computed(() => hydrated.value && auth.isLoggedIn)

const ctaActions = computed<CtaAction[]>(() =>
  isMember.value
    ? [{ label: 'Hesabıma git', to: '/account', variant: 'primary', iconRight: 'arrow-right' }]
    : [
        { label: 'Üye ol', to: '/register', variant: 'primary' },
        { label: 'Giriş yap', to: '/login', variant: 'outline' },
      ],
)

useSeo({
  title: 'Üyelik Avantajları',
  description:
    'BenimProfilom üyeliğiyle siparişlerinizi takip edin, adres ve favorilerinizi saklayın, değerlendirme yazın, servis talebini hızla oluşturun. Üyelik ücretsizdir.',
  path: '/member-benefits',
  image: HERO_IMAGE,
})
</script>

<template>
  <article class="info-page member-page">
    <InfoHero title="Üyelik Avantajları">
      <div class="member-hero-art">
        <span class="member-hero-art__pill" />
        <span class="member-hero-art__cubes">
          <span class="member-hero-art__cube">
            <BaseIcon name="user" size="5em" :stroke-width="1.5" />
          </span>
          <span class="member-hero-art__cube member-hero-art__cube--shift">
            <BaseIcon name="heart" size="5em" :stroke-width="1.5" />
          </span>
          <span class="member-hero-art__cube">
            <BaseIcon name="package" size="5em" :stroke-width="1.5" />
          </span>
        </span>
        <BaseImage
          :src="HERO_IMAGE"
          alt=""
          ratio="4/3"
          :width="616"
          :height="462"
          loading="eager"
          fetchpriority="high"
          class="member-hero-art__photo"
        />
      </div>
    </InfoHero>

    <Breadcrumb :items="breadcrumb" class="info-page__breadcrumb" />

    <section class="member-intro" aria-labelledby="member-intro-title">
      <div class="member-intro__text">
        <h2 id="member-intro-title" class="member-page__section-title">BenimProfilom ile her şey tek hesapta</h2>
        <p>
          BenimProfilom, Profilo’dan yaptığınız alışverişleri ve satış sonrası işlemlerinizi tek bir hesapta toplayan
          ücretsiz üyelik programıdır. Siparişlerinizi izler, adreslerinizi ve favorilerinizi saklar, ürün
          değerlendirmelerinizi tek yerden yönetirsiniz.
        </p>
        <p>
          Aşağıdaki kartlarda her avantajın nasıl çalıştığını bulabilir, bağlantılarla ilgili sayfaya doğrudan
          geçebilirsiniz.
        </p>
      </div>

      <div class="member-cta">
        <BaseIcon :name="isMember ? 'check-circle' : 'gift'" :size="32" :stroke-width="1.5" class="member-cta__icon" />
        <p class="member-cta__title">{{ isMember ? 'Oturumunuz açık' : 'Üyelik ücretsiz' }}</p>
        <p class="member-cta__text">
          {{
            isMember
              ? 'Siparişleriniz, adresleriniz ve favorileriniz hesabınızda sizi bekliyor.'
              : 'Birkaç dakikada hesabınızı oluşturun ya da mevcut hesabınızla giriş yapın.'
          }}
        </p>
        <div class="member-cta__actions">
          <BaseButton
            v-for="action in ctaActions"
            :key="action.label"
            :to="action.to"
            :variant="action.variant"
            :icon-right="action.iconRight"
          >
            {{ action.label }}
          </BaseButton>
        </div>
      </div>
    </section>

    <section class="info-page__section" aria-labelledby="member-benefits-title">
      <h2 id="member-benefits-title" class="member-page__section-title">Üyelikle gelen avantajlar</h2>
      <ul class="member-benefits">
        <li v-for="benefit in benefits" :key="benefit.title" class="member-benefit">
          <BaseIcon :name="benefit.icon" :size="32" :stroke-width="1.5" class="member-benefit__icon" />
          <h3 class="member-benefit__title">{{ benefit.title }}</h3>
          <p class="member-benefit__text">{{ benefit.text }}</p>
          <ul class="member-benefit__links">
            <li v-for="link in benefit.links" :key="link.to">
              <NuxtLink :to="link.to" class="member-benefit__link">
                {{ link.label }}
                <BaseIcon name="chevron-right" :size="18" />
              </NuxtLink>
            </li>
          </ul>
        </li>
      </ul>
    </section>

    <section class="info-page__section" aria-labelledby="member-compare-title">
      <h2 id="member-compare-title" class="member-page__section-title">Misafir mi, üye mi?</h2>
      <p class="member-page__section-intro">
        Ürünleri incelemek ve sepet oluşturmak için üye olmanız gerekmez. Sipariş vermek ve hesabınıza özel özellikleri
        kullanmak için giriş yapmanız yeterlidir.
      </p>
      <div class="info-table-wrap">
        <table class="info-table info-table--stack">
          <caption class="visually-hidden">Misafir ve üye kullanıcıların yararlanabildiği özellikler</caption>
          <thead>
            <tr>
              <th scope="col">Özellik</th>
              <th scope="col">Misafir</th>
              <th scope="col">BenimProfilom üyesi</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="row in compareRows" :key="row.feature">
              <th scope="row">{{ row.feature }}</th>
              <td data-label="Misafir">
                <span class="member-compare__value" :class="{ 'member-compare__value--off': !row.guest.available }">
                  <BaseIcon :name="row.guest.available ? 'check' : 'minus'" :size="18" :stroke-width="2" />
                  {{ row.guest.text }}
                </span>
              </td>
              <td data-label="Üye">
                <span class="member-compare__value" :class="{ 'member-compare__value--off': !row.member.available }">
                  <BaseIcon :name="row.member.available ? 'check' : 'minus'" :size="18" :stroke-width="2" />
                  {{ row.member.text }}
                </span>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>

    <section class="info-page__section" aria-labelledby="member-join-title">
      <h2 id="member-join-title" class="member-page__section-title">Üç adımda üye olun</h2>
      <ol class="info-steps">
        <li v-for="step in joinSteps" :key="step.title" class="info-steps__item">
          <h3 class="info-steps__title">{{ step.title }}</h3>
          <p class="info-steps__text">{{ step.text }}</p>
        </li>
      </ol>
      <div class="info-page__actions">
        <BaseButton
          v-for="action in ctaActions"
          :key="action.label"
          :to="action.to"
          :variant="action.variant"
          :icon-right="action.iconRight"
        >
          {{ action.label }}
        </BaseButton>
      </div>
    </section>

    <section class="info-page__section" aria-labelledby="member-data-title">
      <h2 id="member-data-title" class="member-page__section-title">Hesabınız ve kişisel verileriniz</h2>
      <p>
        Üyelik ücretsizdir ve dilediğiniz zaman sona erdirilebilir. Hesabınızda hangi verilerin tutulduğunu ve KVKK
        kapsamındaki haklarınızı <NuxtLink to="/privacy">Gizlilik ve KVKK</NuxtLink> sayfasında, üyelik kurallarını
        <NuxtLink to="/terms">Kullanım Koşulları</NuxtLink>’nda bulabilirsiniz. Hesabınızla ilgili sorularınız için
        iletişim formunda <NuxtLink to="/contact?subject=account#iletisim-formu">“Üyelik ve hesap”</NuxtLink> konusunu
        seçebilirsiniz.
      </p>
      <p>
        Size nasıl hizmet verdiğimizi <NuxtLink to="/customer-satisfaction">Müşteri Memnuniyeti Politikası</NuxtLink>,
        hesabınızın ve bağlantılı ürünlerinizin güvenliğini nasıl ele aldığımızı
        <NuxtLink to="/product-security">Ürün Güvenlik Açığı Bildirimi</NuxtLink> sayfasında okuyabilirsiniz.
      </p>
    </section>

    <AlertBox :live="false" variant="info" title="Eğitim amaçlı örnek metin" class="info-page__note">
      <p>
        Bu sayfa, Web Programlama dersi için hazırlanmış eğitim amaçlı bir arayüz klonunun parçasıdır; metni örnek
        niteliğindedir. Üyelik işlemleri yalnızca yerel geliştirme ortamında çalışır: gerçek kampanya iletisi gönderilmez,
        gerçek sipariş ya da servis kaydı oluşmaz.
      </p>
    </AlertBox>
  </article>
</template>

<style scoped>
/* ---- Ortak bilgi sayfası parçaları (info layout .prose alanı içinde) ---- */
.info-page {
  min-width: 0;
}

.info-page__breadcrumb {
  margin-top: var(--space-4);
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

.info-page__section {
  margin-top: var(--space-12);
}

.info-page__actions {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-3);
  margin-top: var(--space-8);
}

.info-page__note {
  margin-top: var(--space-12);
}

.member-page .member-page__section-title {
  margin: 0;
  font-size: var(--fs-xl);
  font-weight: var(--fw-semibold);
  line-height: var(--lh-tight);
}

/* Başlığın hemen ardından gelen metin (about.vue ile aynı ritim) */
.member-page .member-page__section-title + p {
  margin-top: var(--space-4);
}

.member-page .member-page__section-intro {
  max-width: 46rem;
  margin-top: var(--space-3);
  color: var(--color-text-secondary);
}

/* ---- Kahraman çizimi (InfoHero yuvası; /contact ile aynı dil: mavi kapsül + turuncu küpler) ---- */
.member-hero-art {
  position: absolute;
  inset: 0;
  font-size: clamp(0.5rem, 1.12vw, 1rem);
}

/* Çapraz mavi kapsül: fotoğrafın arkasından sol alta (mobil) / sağ üste uzanır */
.member-hero-art__pill {
  position: absolute;
  top: 26em;
  right: -20em;
  width: 62em;
  height: 20em;
  border-radius: var(--radius-pill);
  background: var(--color-brand);
  transform: rotate(-32deg);
}

.member-hero-art__cubes {
  display: none;
}

.member-hero-art__cube {
  display: grid;
  place-items: center;
  width: 10.5em;
  height: 8.5em;
  border-radius: 0.25em;
  background: var(--color-primary);
  color: var(--color-brand);
  /* Küpün gölgede kalan yan yüzleri */
  box-shadow:
    inset -0.9em -0.55em 0 color-mix(in srgb, var(--color-primary) 82%, var(--color-text)),
    0.6em 0.8em 1.6em color-mix(in srgb, var(--color-text) 22%, transparent);
}

.member-hero-art__cube--shift {
  transform: translateY(2.5em);
}

/*
 * Fotoğraf: mobilde başlık kutusunun üstünde kalan alanda (sahne 35rem − kutu ≈ 6.5rem) yatay ve dikey ortalı;
 * çerçeve beyaz, gölgeli.
 */
.member-hero-art .member-hero-art__photo {
  position: absolute;
  top: calc((100% - 6.5rem) / 2);
  left: 50%;
  width: min(26rem, calc(100% - 2 * var(--gutter)));
  border: 0.5rem solid var(--color-surface);
  box-shadow: 0.6em 0.8em 2em color-mix(in srgb, var(--color-text) 25%, transparent);
  transform: translate(-50%, -50%);
}

/* ---- Giriş satırı: metin + üyelik kutusu ---- */
.member-intro {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: var(--space-6);
  align-items: start;
  margin-top: var(--space-10);
}

.member-intro__text > p {
  margin-top: var(--space-4);
}

.member-cta {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: var(--space-2);
  padding: var(--space-6) var(--space-5);
  border-radius: var(--radius-sm);
  background: var(--color-surface-alt);
}

.member-cta__icon {
  color: var(--color-primary);
}

.member-cta .member-cta__title {
  margin: var(--space-2) 0 0;
  font-size: var(--fs-lg);
  font-weight: var(--fw-semibold);
  line-height: var(--lh-tight);
}

.member-cta .member-cta__text {
  margin: 0;
  color: var(--color-text-secondary);
  font-size: var(--fs-sm);
  line-height: var(--lh-normal);
}

.member-cta__actions {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-3);
  margin-top: var(--space-4);
}

/* ---- Avantaj kartları ---- */
.member-benefits {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: var(--space-4);
  margin: var(--space-6) 0 0;
  padding: 0;
  list-style: none;
}

.member-benefit {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: var(--space-2);
  min-width: 0;
  margin: 0;
  padding: var(--space-6) var(--space-5) var(--space-4);
  border-radius: var(--radius-sm);
  background: var(--color-surface-alt);
}

.member-benefit__icon {
  margin-bottom: var(--space-2);
  color: var(--color-primary);
}

.member-benefit .member-benefit__title {
  margin: 0;
  font-size: var(--fs-lg);
  font-weight: var(--fw-semibold);
  line-height: var(--lh-tight);
}

.member-benefit .member-benefit__text {
  margin: 0;
  color: var(--color-text-secondary);
  font-size: var(--fs-sm);
  line-height: var(--lh-normal);
}

.member-benefit .member-benefit__links {
  display: flex;
  flex-wrap: wrap;
  gap: 0 var(--space-5);
  margin: auto 0 0;
  padding: 0;
  list-style: none;
}

.member-benefit__links > li {
  margin: 0;
}

.member-benefit .member-benefit__link {
  display: inline-flex;
  align-items: center;
  gap: var(--space-1);
  min-height: 2.75rem;
  color: var(--color-brand);
  font-weight: var(--fw-semibold);
  line-height: var(--lh-tight);
  text-decoration: none;
}

@media (hover: hover) {
  .member-benefit .member-benefit__link:hover {
    color: var(--color-brand-dark);
    text-decoration: underline;
    text-underline-offset: 0.2em;
  }
}

/* ---- Misafir / üye tablosu (mobilde satırlar alt alta; 720px+ klasik tablo) ---- */
.info-table-wrap {
  margin-top: var(--space-5);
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

/* Mobilde etiket ve değer yan yana; uzun değer etiketin yanında kendi içinde satır kaydırır */
.info-table--stack td {
  display: flex;
  align-items: flex-start;
  gap: var(--space-2);
  margin-top: var(--space-1);
}

.info-table--stack td::before {
  content: attr(data-label) ':';
  flex-shrink: 0;
  font-weight: var(--fw-semibold);
}

.member-compare__value {
  display: inline-flex;
  align-items: flex-start;
  gap: var(--space-2);
  min-width: 0;
  color: var(--color-text);
}

.member-compare__value :deep(svg) {
  flex-shrink: 0;
  margin-top: 0.1em;
  color: var(--color-success-text);
}

.member-compare__value--off {
  color: var(--color-text-secondary);
}

.member-compare__value--off :deep(svg) {
  color: var(--color-text-muted);
}

/* ---- Üyelik adımları ---- */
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
  max-width: 46rem;
  margin: var(--space-2) 0 0;
  color: var(--color-text-secondary);
}

@media (min-width: 720px) {
  .info-page__section {
    margin-top: var(--space-16);
  }

  .member-page .member-page__section-title {
    font-size: var(--fs-2xl);
  }

  /* Kahraman: fotoğraf sağda dikey ortalı, küpler solda (başlık kutusunun üstünde) */
  .member-hero-art__pill {
    top: 50%;
    right: -12em;
    width: 66em;
    height: 22em;
    transform: translateY(-50%) rotate(-32deg);
  }

  .member-hero-art__cubes {
    position: absolute;
    top: 5em;
    left: 6em;
    display: flex;
    gap: 0.75em;
  }

  .member-hero-art .member-hero-art__photo {
    top: 50%;
    right: 4em;
    left: auto;
    width: 36em;
    border-width: 0.625em;
    transform: translateY(-50%);
  }

  /* Tablette eşit sütunlar: üyelik kutusu 720px'te de iki düğmeyi tek satırda taşır (3fr/2fr'de alt alta kırılıyordu) */
  .member-intro {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: var(--space-10);
    margin-top: var(--space-16);
  }

  .member-cta {
    padding: var(--space-8);
  }

  .member-benefits {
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

  .info-table--stack td::before {
    content: none;
  }

  .info-table--stack tbody tr:last-child > * {
    border-bottom: 0;
  }
}

@media (min-width: 1200px) {
  .info-page__section {
    margin-top: var(--space-20);
  }

  .member-page .member-page__section-title {
    font-size: var(--fs-3xl);
  }

  .member-intro {
    grid-template-columns: minmax(0, 3fr) minmax(0, 2fr);
    margin-top: var(--space-20);
    gap: var(--space-16);
  }

  .member-benefits {
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: var(--space-6);
  }
}
</style>
