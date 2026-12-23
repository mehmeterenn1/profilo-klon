<script setup lang="ts">
/**
 * /contact — Bize Ulaşın (info layout + `infoHero`; routeRules prerender → SSG, dev'de SSR).
 * Profilo deseni: header'ın altında tam genişlik kahraman alanı (InfoHero; fotoğraf yerine token renkleriyle çizilmiş
 * dekoratif sahne: mavi kapsül + turuncu iletişim küpleri) ve görsel panel / metin dönüşümlü satırlar — çağrı merkezi,
 * kişisel veri başvuruları, yetkili satıcılık. Ardından "Bize yazın" formu (ContactForm; gönderim istemcide
 * POST /api/contact) ve çalışma saatleri. Sayfa sonu bilgi kartlarını info layout'u çizer.
 * Gerçek adres/telefon yoktur: telefon CUSTOMER_SERVICE_PHONE, e-posta örnek (destek@profiloklon.example) adresidir.
 */
import { CUSTOMER_SERVICE_PHONE } from '~/utils/constants'

definePageMeta({ layout: 'info', infoHero: true })

interface HoursRow {
  day: string
  callCenter: string
  service: string
}

const SUPPORT_EMAIL = 'destek@profiloklon.example'
const phoneHref = `tel:${CUSTOMER_SERVICE_PHONE.replace(/\s/g, '')}`
const mailHref = `mailto:${SUPPORT_EMAIL}`

const breadcrumb = [
  { label: 'Ana Sayfa', to: '/' },
  { label: 'Müşteri Hizmetleri', to: '/customer-service' },
  { label: 'Bize Ulaşın' },
]

const hours: readonly HoursRow[] = [
  { day: 'Hafta içi', callCenter: '08.00–22.00', service: '08.00–20.00' },
  { day: 'Cumartesi', callCenter: '09.00–20.00', service: '09.00–18.00' },
  { day: 'Pazar ve resmî tatiller', callCenter: '09.00–18.00', service: 'Kapalı' },
]

useSeo({
  title: 'Bize Ulaşın',
  description:
    'Çağrı merkezi, e-posta ve iletişim formu ile bize ulaşın; çalışma saatlerini, KVKK başvuru yolunu ve yetkili satıcı bilgilerini görün.',
  path: '/contact',
})
</script>

<template>
  <article class="info-page contact-page">
    <InfoHero title="Bize Ulaşın">
      <div class="contact-hero-art">
        <span class="contact-hero-art__pill" />
        <span class="contact-hero-art__cubes">
          <span class="contact-hero-art__cube">
            <BaseIcon name="phone" size="5.5em" :stroke-width="1.75" />
          </span>
          <span class="contact-hero-art__cube contact-hero-art__cube--shift">
            <BaseIcon name="mail" size="6em" :stroke-width="1.5" />
          </span>
          <span class="contact-hero-art__cube">
            <BaseIcon name="message" size="5.5em" :stroke-width="1.5" />
          </span>
          <span class="contact-hero-art__cube contact-hero-art__cube--shift" />
        </span>
      </div>
    </InfoHero>

    <Breadcrumb :items="breadcrumb" class="info-page__breadcrumb" />

    <section class="contact-row" aria-labelledby="contact-call-title">
      <div class="contact-row__text">
        <h2 id="contact-call-title" class="contact-row__title">Çağrı merkezimiz haftanın her günü yanınızda</h2>
        <p>
          Sipariş, teslimat, kurulum ve servis talepleriniz için
          <a :href="phoneHref" class="contact-page__phone">{{ CUSTOMER_SERVICE_PHONE }}</a> numaralı çağrı merkezimizi
          arayabilirsiniz; ekibimiz ürün seçiminden arıza kaydına kadar her konuda yardımcı olur.
        </p>
        <p>
          Yazılı başvurularınızı <a :href="mailHref">{{ SUPPORT_EMAIL }}</a> adresine 7/24 iletebilirsiniz; en geç 2 iş
          günü içinde yanıtlıyoruz. En çok merak edilen konuların yanıtlarını
          <NuxtLink to="/faq">Sıkça Sorulan Sorular</NuxtLink> sayfasında bulabilirsiniz.
        </p>
        <BaseButton to="/contact#iletisim-formu" class="contact-row__cta" aria-current="false">Bize yazın</BaseButton>
      </div>
      <div class="contact-row__panel" aria-hidden="true">
        <span class="contact-row__art">
          <BaseIcon name="phone" size="1em" :stroke-width="1" class="contact-row__icon" />
          <BaseIcon name="wifi" size="0.5em" :stroke-width="1.5" class="contact-row__accent contact-row__accent--waves" />
        </span>
      </div>
    </section>

    <section class="contact-row contact-row--reverse" aria-labelledby="contact-kvkk-title">
      <div class="contact-row__text">
        <h2 id="contact-kvkk-title" class="contact-row__title">Kişisel verilerinizle ilgili başvurular</h2>
        <p>
          6698 sayılı Kişisel Verilerin Korunması Kanunu kapsamındaki haklarınızı kullanmak için iletişim formunda
          “Kişisel veriler (KVKK başvurusu)” konusunu seçerek başvurabilirsiniz. Başvurunuz en geç 30 gün içinde
          sonuçlandırılır.
        </p>
        <p>
          Kişisel verilerinizin hangi amaçlarla işlendiğini ve haklarınızı aşağıdaki metinlerde ayrıntılı olarak
          bulabilirsiniz.
        </p>
        <ul class="contact-row__links">
          <li>
            <NuxtLink :to="{ path: '/contact', query: { subject: 'privacy' }, hash: '#iletisim-formu' }" aria-current="false">
              KVKK başvurusu oluşturun
            </NuxtLink>
          </li>
          <li><NuxtLink to="/privacy">KVKK Aydınlatma Metni ve Çerez Politikası</NuxtLink></li>
          <li><NuxtLink to="/terms">Kullanım Koşulları</NuxtLink></li>
        </ul>
      </div>
      <div class="contact-row__panel" aria-hidden="true">
        <span class="contact-row__art">
          <BaseIcon name="shield" size="1em" :stroke-width="1" class="contact-row__icon" />
          <BaseIcon name="check" size="0.42em" :stroke-width="2" class="contact-row__accent contact-row__accent--center" />
        </span>
      </div>
    </section>

    <section class="contact-row" aria-labelledby="contact-dealer-title">
      <div class="contact-row__text">
        <h2 id="contact-dealer-title" class="contact-row__title">Yetkili satıcımız olmak ister misiniz?</h2>
        <p>
          Bölgenizde Profilo ürünlerinin satışını ve kurulumunu üstlenmek istiyorsanız iletişim formunda “Diğer”
          konusunu seçip işletmenizi kısaca tanıtın; iş ortaklığı ekibimiz sizinle iletişime geçsin.
        </p>
        <BaseButton to="/contact?subject=other#iletisim-formu" class="contact-row__cta" aria-current="false">Başvuru mesajı yazın</BaseButton>
      </div>
      <div class="contact-row__panel" aria-hidden="true">
        <span class="contact-row__art">
          <BaseIcon name="store" size="1em" :stroke-width="1" class="contact-row__icon" />
          <BaseIcon
            name="check-circle"
            size="0.4em"
            :stroke-width="1.75"
            class="contact-row__accent contact-row__accent--badge"
          />
        </span>
      </div>
    </section>

    <div class="contact-page__write">
      <section id="iletisim-formu" class="contact-page__form" aria-labelledby="contact-form-title">
        <h2 id="contact-form-title" class="contact-row__title">Bize yazın</h2>
        <p class="contact-page__form-intro">
          Formu doldurun, mesajınız ilgili ekibe iletilsin. Siparişinizle ilgili bir konuysa sipariş numaranızı eklemeniz
          yanıt süresini kısaltır.
        </p>
        <ContactForm class="contact-page__form-body" />
      </section>

      <section class="contact-page__hours" aria-labelledby="contact-hours-title">
        <h2 id="contact-hours-title" class="contact-page__hours-title">Çalışma saatleri</h2>
        <div class="info-table-wrap">
          <table class="info-table">
            <caption class="visually-hidden">Çağrı merkezi ve teknik servis randevu hattı çalışma saatleri</caption>
            <thead>
              <tr>
                <th scope="col">Gün</th>
                <th scope="col">Çağrı merkezi</th>
                <th scope="col">Teknik servis randevusu</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="row in hours" :key="row.day">
                <th scope="row">{{ row.day }}</th>
                <td>{{ row.callCenter }}</td>
                <td>{{ row.service }}</td>
              </tr>
            </tbody>
          </table>
        </div>
        <p class="info-page__muted">
          İletişim formu ve e-posta ile gönderdiğiniz mesajlar 7/24 alınır, iş günlerinde yanıtlanır. Yetkili satıcıların
          çalışma saatleri mağazaya göre değişir; güncel bilgiyi
          <NuxtLink to="/stores">Yetkili Satıcılar</NuxtLink> sayfasında bulabilirsiniz.
        </p>
      </section>
    </div>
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

.info-page__muted {
  margin-top: var(--space-3);
  color: var(--color-text-secondary);
  font-size: var(--fs-sm);
}

/* ---- Kahraman alanı çizimi (InfoHero varsayılan slotu; ölçüler em → genişliğe göre ölçeklenir) ---- */
.contact-hero-art {
  position: absolute;
  inset: 0;
  font-size: clamp(0.5rem, 1.12vw, 1rem);
}

/* Çapraz mavi kapsül: sağ üst ucu (yarım daire merkezi) sahnenin sol üçte birinde, gövdesi sol alta uzanır */
.contact-hero-art__pill {
  position: absolute;
  bottom: 15.75em;
  left: -36em;
  width: 72em;
  height: 21em;
  border-radius: var(--radius-pill);
  background: var(--color-brand);
  transform: rotate(-35deg);
  transform-origin: calc(100% - 10.5em) 50%;
}

.contact-hero-art__cubes {
  position: absolute;
  bottom: 2.25em;
  left: 8.25em;
  display: flex;
  flex-direction: column;
  gap: 0.125em;
}

.contact-hero-art__cube {
  display: grid;
  place-items: center;
  width: 11.75em;
  height: 9.5em;
  border-radius: 0.25em;
  background: var(--color-primary);
  color: var(--color-brand);
  /* Küpün gölgede kalan yan yüzleri */
  box-shadow:
    inset -1em -0.6em 0 color-mix(in srgb, var(--color-primary) 82%, var(--color-text)),
    0.6em 0.8em 1.6em color-mix(in srgb, var(--color-text) 22%, transparent);
}

.contact-hero-art__cube--shift {
  transform: translateX(-0.5em);
}

/* ---- Panel / metin satırları (Profilo: 2 eşit sütun; panel 16/9, mobilde üstte) ---- */
.contact-row {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: var(--space-6);
  align-items: start;
  margin-top: var(--space-10);
}

.contact-row__panel {
  order: -1;
  display: grid;
  place-items: center;
  aspect-ratio: 16 / 9;
  background: var(--color-surface-muted);
  font-size: 6rem;
}

.contact-row__art {
  position: relative;
  display: inline-flex;
  line-height: 0;
}

.contact-row__icon {
  color: var(--color-brand);
}

.contact-row__accent {
  position: absolute;
  color: var(--color-primary);
}

/* Telefonun sağ üstünde "çalan" dalgalar */
.contact-row__accent--waves {
  top: -0.08em;
  right: -0.14em;
  transform: rotate(45deg);
}

/* Kalkanın ortasında onay işareti */
.contact-row__accent--center {
  top: 50%;
  left: 50%;
  transform: translate(-50%, -54%);
}

/* Mağazanın sağ altında onay rozeti */
.contact-row__accent--badge {
  right: -0.12em;
  bottom: -0.08em;
  border-radius: 50%;
  background: var(--color-surface-muted);
}

.contact-row .contact-row__title {
  margin: 0;
  font-size: var(--fs-xl);
  font-weight: var(--fw-semibold);
  line-height: var(--lh-tight);
}

.contact-row__text > p {
  margin-top: var(--space-4);
}

.contact-row__cta {
  margin-top: var(--space-6);
}

.contact-page__phone {
  font-weight: var(--fw-semibold);
  white-space: nowrap;
}

/* Profilo: turuncu metin bağlantıları, açık turuncu alt çizgi */
.contact-row__links {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  margin: var(--space-4) 0 0;
  padding: 0;
  list-style: none;
}

.contact-row__links > li {
  margin: 0;
}

.contact-row__links a {
  display: inline-flex;
  align-items: center;
  min-height: 2.75rem;
  color: var(--color-primary-strong);
  text-decoration: underline;
  text-decoration-color: var(--color-primary-underline);
  text-decoration-thickness: 1px;
  text-underline-offset: 0.35em;
  transition:
    color var(--transition-fast),
    text-decoration-color var(--transition-fast);
}

@media (hover: hover) {
  .contact-row__links a:hover {
    color: var(--color-primary-dark);
    text-decoration-color: currentColor;
  }
}

/* ---- Form + çalışma saatleri ---- */
.contact-page__write {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: var(--space-10);
  align-items: start;
  margin-top: var(--space-12);
}

.contact-page__form {
  scroll-margin-top: calc(var(--header-height-compact) + var(--space-4));
}

.contact-page__form .contact-row__title {
  margin: 0;
  font-size: var(--fs-xl);
  font-weight: var(--fw-semibold);
  line-height: var(--lh-tight);
}

.contact-page__form-intro {
  margin-top: var(--space-4);
}

.contact-page__form-body {
  margin-top: var(--space-6);
}

.contact-page__hours {
  padding: var(--space-5);
  border-radius: var(--radius-sm);
  background: var(--color-surface-alt);
}

.contact-page__hours .contact-page__hours-title {
  margin: 0 0 var(--space-4);
  font-size: var(--fs-lg);
  font-weight: var(--fw-semibold);
  line-height: var(--lh-tight);
}

/* ---- Tablo ---- */
.info-table-wrap {
  overflow-x: auto;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-sm);
  background: var(--color-surface);
}

.info-table {
  width: 100%;
  border-collapse: collapse;
  font-size: var(--fs-sm);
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
  color: var(--color-text);
  font-weight: var(--fw-semibold);
}

.info-table tbody th {
  font-weight: var(--fw-semibold);
}

.info-table tbody tr:last-child > * {
  border-bottom: 0;
}

@media (min-width: 720px) {
  .contact-row {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    margin-top: var(--space-16);
  }

  /* Metin solda, panel sağda; --reverse satırda panel solda */
  .contact-row__panel {
    order: 0;
    font-size: 8rem;
  }

  .contact-row--reverse .contact-row__panel {
    order: -1;
  }

  .contact-row__text {
    padding-inline-end: var(--space-6);
  }

  .contact-row--reverse .contact-row__text {
    padding-inline: var(--space-6) 0;
  }

  .contact-row .contact-row__title,
  .contact-page__form .contact-row__title {
    font-size: var(--fs-2xl);
  }

  .contact-page__write {
    margin-top: var(--space-16);
  }

  .contact-page__hours {
    padding: var(--space-6);
  }

  .info-table th,
  .info-table td {
    padding: var(--space-3) var(--space-4);
  }
}

@media (min-width: 1200px) {
  .contact-row,
  .contact-page__write {
    margin-top: var(--space-20);
  }

  .contact-row__panel {
    font-size: 10rem;
  }

  .contact-row .contact-row__title,
  .contact-page__form .contact-row__title {
    font-size: var(--fs-3xl);
  }

  /* Form solda geniş sütun, çalışma saatleri sağda */
  .contact-page__write {
    grid-template-columns: minmax(0, 3fr) minmax(0, 2fr);
    gap: var(--space-12);
  }

  .contact-page__hours {
    position: sticky;
    top: calc(var(--header-height-compact) + var(--space-6));
  }
}
</style>
