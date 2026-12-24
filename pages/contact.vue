<script setup lang="ts">
/**
 * /contact — Bize Ulaşın (info layout + `infoHero`; routeRules prerender → SSG, dev'de SSR).
 * Profilo deseni: header'ın altında tam genişlik kahraman görseli (InfoHero; Profilo'daki turuncu iletişim küpleri +
 * mavi kapsül görseli, `cover` + ortalı kırpma; dekoratif → alt="") ve metin / görsel dönüşümlü satırlar — çağrı
 * merkezi, kişisel veri başvuruları, yetkili satıcılık (Profilo: <1200 görsel üstte tam genişlik, ≥1200 metin 616px +
 * görsel 640×360; satırlar arası 32 → 64 → 80px; satır stilleri info layout'taki ortak `.info-row`). Satır görselleri
 * Profilo'daki gibi açık gri zeminde ikon panelleridir (telefon ikonu ilk iki satırda, başvuru formu ikonu üçüncüde;
 * dekoratif → alt=""). Satır CTA'ları BaseButton `size="sm-md"` (S 32px → ≥1200 M 48px).
 * Profilo'da form yoktur; klonun işlevsel "Bize yazın" formu (ContactForm; gönderim istemcide POST /api/contact) aynı
 * satır deseniyle sona eklenir. "Onarım randevusu alın" klonun servis talebi formuna (/services#servis-talebi),
 * "Yetkili Satıcı Başvuru Formu" bu sayfadaki forma ("Diğer" konusu seçili) gider.
 * Kırıntı ve çalışma saatleri tablosu Profilo'da olmadığı için yok.
 * Sayfa sonu bilgi kartlarını info layout'u çizer.
 * Gerçek adres/telefon yoktur: telefon CUSTOMER_SERVICE_PHONE, e-posta örnek (destek@profiloklon.example) adresidir.
 */
import { CUSTOMER_SERVICE_PHONE } from '~/utils/constants'

definePageMeta({ layout: 'info', infoHero: true, fluidRoot: true })

const HERO_IMAGE = '/images/banners/hero-iletisim.webp'
/** Satır görseli: <1200 tam genişlik (alt alta), ≥1200 640px sütun */
const IMAGE_SIZES = '(min-width: 1200px) 640px, 100vw'
const SUPPORT_EMAIL = 'destek@profiloklon.example'
const phoneHref = `tel:${CUSTOMER_SERVICE_PHONE.replace(/\s/g, '')}`
const mailHref = `mailto:${SUPPORT_EMAIL}`

useSeo({
  title: 'Bize Ulaşın',
  description:
    'Çağrı merkezi, e-posta ve iletişim formu ile bize ulaşın; KVKK başvuru yolunu ve yetkili satıcılık bilgilerini görün.',
  path: '/contact',
  image: HERO_IMAGE,
})
</script>

<template>
  <article class="info-page contact-page">
    <InfoHero title="Bize Ulaşın" :image="HERO_IMAGE" :image-width="1600" :image-height="620" />

    <div class="info-rows">
      <section class="info-row" aria-labelledby="contact-call-title">
        <div class="info-row__text">
          <div class="info-row__body">
            <h2 id="contact-call-title" class="info-row__title">
              {{ CUSTOMER_SERVICE_PHONE }} Profilo Çağrı Merkezimiz 7 gün 24 saat yanınızda
            </h2>
            <p>
              Sipariş, teslimat, kurulum ve servis talepleriniz için <a :href="phoneHref">{{ CUSTOMER_SERVICE_PHONE }}</a>
              numaralı hattımızı haftanın 7 günü, günün 24 saati arayabilirsiniz.
            </p>
            <p>Yazılı başvurularınızı <a :href="mailHref">{{ SUPPORT_EMAIL }}</a> adresine 7/24 iletebilirsiniz.</p>
            <p>Merak ettikleriniz <NuxtLink to="/faq">Sıkça Sorulan Sorular</NuxtLink> sayfasında.</p>
          </div>
          <div class="info-row__actions">
            <BaseButton to="/services#servis-talebi" size="sm-md" class="info-row__cta">Onarım randevusu alın</BaseButton>
          </div>
        </div>
        <div class="info-row__media">
          <BaseImage
            src="/images/customer-service/bize-ulasin.webp"
            alt=""
            ratio="16/9"
            :width="400"
            :height="237"
            :sizes="IMAGE_SIZES"
            class="info-row__image contact-page__icon-image"
          />
        </div>
      </section>

      <section class="info-row info-row--reverse" aria-labelledby="contact-kvkk-title">
        <div class="info-row__text">
          <div class="info-row__body">
            <h2 id="contact-kvkk-title" class="info-row__title">Kişisel verilerinizle ilgili başvurular</h2>
            <p>
              6698 sayılı Kişisel Verilerin Korunması Kanunu’ndan doğan haklarınız için iletişim formunda
              “Kişisel veriler (KVKK başvurusu)” konusunu seçerek başvuru yapabilirsiniz.
            </p>
            <p>
              Başvurunuz en geç 30 gün içinde sonuçlandırılır. Verilerinizin hangi amaçlarla işlendiğini aşağıdaki
              metinlerde bulabilirsiniz.
            </p>
          </div>
          <ul class="info-row__links">
            <li>
              <NuxtLink :to="{ path: '/contact', query: { subject: 'privacy' }, hash: '#iletisim-formu' }" aria-current="false">
                Kişisel verilere ilişkin talep formu
              </NuxtLink>
            </li>
            <li><NuxtLink to="/privacy">Müşteri Aydınlatma Metni</NuxtLink></li>
            <li><NuxtLink to="/privacy#cerez-politikasi">Çerez Politikası</NuxtLink></li>
          </ul>
        </div>
        <div class="info-row__media">
          <BaseImage
            src="/images/customer-service/bize-ulasin.webp"
            alt=""
            ratio="16/9"
            :width="400"
            :height="237"
            :sizes="IMAGE_SIZES"
            class="info-row__image contact-page__icon-image"
          />
        </div>
      </section>

      <section class="info-row" aria-labelledby="contact-dealer-title">
        <div class="info-row__text">
          <div class="info-row__body">
            <h2 id="contact-dealer-title" class="info-row__title">Profilo yetkili satıcısı olmak ister misiniz?</h2>
            <p>Başvurunuzu iletişim formumuz üzerinden iletebilirsiniz.</p>
          </div>
          <div class="info-row__actions">
            <BaseButton to="/contact?subject=other#iletisim-formu" size="sm-md" class="info-row__cta" aria-current="false">
              Yetkili Satıcı Başvuru Formu
            </BaseButton>
          </div>
        </div>
        <div class="info-row__media">
          <BaseImage
            src="/images/info/yetkili-satici-basvuru.webp"
            alt=""
            ratio="16/9"
            :width="600"
            :height="338"
            :sizes="IMAGE_SIZES"
            class="info-row__image"
          />
        </div>
      </section>

      <section id="iletisim-formu" class="info-row info-row--text-first contact-page__form-row" aria-labelledby="contact-form-title">
        <div class="info-row__text">
          <div class="info-row__body">
            <h2 id="contact-form-title" class="info-row__title">Bize yazın</h2>
            <p>
              Formu doldurun, mesajınız ilgili ekibe iletilsin. Siparişinizle ilgili bir konuysa sipariş numaranızı
              eklemeniz yanıt süresini kısaltır. Form ve e-posta ile gönderilen mesajlar 7/24 alınır, iş günlerinde
              yanıtlanır.
            </p>
          </div>
        </div>
        <div class="info-row__media">
          <ContactForm />
        </div>
      </section>
    </div>
  </article>
</template>

<style scoped>
.contact-page {
  min-width: 0;
}

/* Satır stilleri info layout'ta (.info-rows / .info-row) */

/* Telefon ikonu paneli (400×237, 1px gri çerçeveli kaynak): Profilo'daki 16:9 panelde ikon genişliğin ~%24'ü, bizim
   kaynağımızda ~%19,5 → görsel 1.22 kat büyütülüp kutuda kırpılır; kaynaktaki çerçeve de kutunun dışında kalır */
.contact-page__icon-image :deep(img) {
  transform: scale(1.22);
}

.contact-page__form-row {
  scroll-margin-top: calc(var(--header-height-compact) + var(--space-4));
}
</style>
