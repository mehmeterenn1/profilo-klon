<script setup lang="ts">
/**
 * /repair — Onarım ve montaj hizmetleri (Profilo /tr/tr/repair düzeni; default layout; routeRules prerender → SSG,
 * dev'de SSR). Profilo'da bu sayfada kahraman görseli, kırıntı ve sayfa sonu bilgi kartları yoktur.
 *
 * - Giriş bölümü (üst / alt 48 / 64 / 80px): H1 (≥1200 en çok 50rem) + açıklama (metin renginin %80'i).
 * - İçerik bölümü (bloklar arası 48 / 64 / 80px):
 *   1) "Hangi ev aletiniz…" başlık grubu + kategori karosu ("Ev Aletleri" → servis talebi formu, onarım türü seçili).
 *   2) Klonun işlevsel eki: onarım takibi (RepairStatusLookup → POST /api/service-requests/lookup; SİMÜLASYON) —
 *      kayıt numarası (SR-YYYY-NNNNNN) + talepteki cep telefonunun son 4 hanesi; demo kayıtları bileşenin içinde.
 *   3) "Sıkça Sorulan Sorular" (AccordionItem; satırların üstünde ve sonunda ince ayırıcı).
 *   4) "Yararlı bağlantılar": çerçeveli bağlantı karoları (mobil 1, 720–1599 2, ≥1600 4 sütun).
 * Metinler Profilo sayfasından yeniden yazılmıştır; telefon CUSTOMER_SERVICE_PHONE (kurgusal).
 */
import { CUSTOMER_SERVICE_PHONE } from '~/utils/constants'

definePageMeta({ layout: 'default', fluidRoot: true })

interface RepairFaq {
  id: string
  question: string
  answer: string
  link?: { label: string; to: string }
}

interface RepairLink {
  label: string
  to: string
}

/** Profilo'daki "Ev Aletleri" karosunun görseliyle aynı ürün çekimi (416×246) */
const TILE_IMAGE = '/images/subcategories/camasir-makinesi.webp'

const faqs: readonly RepairFaq[] = [
  {
    id: 'onarim-gerekli-mi',
    question: 'Onarım gerekli mi, yoksa sorunu kendim çözebilir miyim?',
    answer:
      'Pek çok küçük sorun, kullanım kılavuzundaki sorun giderme adımlarıyla ya da sık sorulan sorulardaki önerilerle giderilebilir. Sorun sürerse yetkili servisten randevu alın.',
    link: { label: 'Sorun giderme önerilerine göz atın', to: '/spotlight/teknik-destek' },
  },
  {
    id: 'yedek-parca',
    question: 'Onarım sırasında hangi yedek parçalar kullanılıyor?',
    answer:
      'Yetkili servislerimiz yalnızca orijinal yedek parça kullanır. Değiştirilen parçalar Türkiye genelinde geçerli 1 yıl malzeme ve işçilik garantisi kapsamındadır.',
  },
  {
    id: 'neden-yetkili-servis',
    question: 'Neden Profilo yetkili servisinden randevu almalıyım?',
    answer:
      'Eğitimli teknisyenler, orijinal parçalar ve iki saatlik randevu aralıkları sayesinde onarımınız hızlı ve güvenli şekilde tamamlanır.',
    link: { label: 'Servis hizmetlerimizi inceleyin', to: '/services' },
  },
  {
    id: 'yakinimda-servis',
    question: 'Yakınımda bir yetkili servis ya da satış noktası var mı?',
    answer: `Size en yakın servisi Yetkili Servisler sayfasından bulabilir ya da ${CUSTOMER_SERVICE_PHONE} numaralı çağrı merkezimizi arayabilirsiniz.`,
    link: { label: 'Yetkili servisleri görün', to: '/service-centers' },
  },
]

const links: readonly RepairLink[] = [
  { label: 'Sorun giderme ve destek', to: '/spotlight/teknik-destek' },
  { label: 'Kullanım kılavuzları', to: '/manuals' },
  { label: 'Üretici garantisi', to: '/warranty' },
  { label: 'Aksesuarlar', to: '/category/temizlik-bakim' },
  { label: 'Profilo Servisi ile İletişime Geçin', to: '/contact' },
]

useSeo({
  title: 'Onarım ve Montaj Hizmetleri',
  description:
    'Büyük ev aletleriniz için yetkili servis onarımı ve montaj talebi oluşturun; kayıt numaranız ve telefonunuzun son 4 hanesiyle onarım durumunu takip edin.',
  path: '/repair',
})
</script>

<template>
  <div class="repair-page">
    <section class="container-wide repair-page__intro" aria-labelledby="repair-title">
      <h1 id="repair-title" class="repair-page__title">Büyük Ev Aletleri için Profilo Onarım ve Montaj Hizmetleri</h1>
      <p class="repair-page__lead">
        Çamaşır makinesinden buzdolabına kadar tüm büyük ev aletleriniz için yetkili servis onarımı ve montaj hizmeti
        alın; servis kaydınızın durumunu da bu sayfadan izleyin.
      </p>
    </section>

    <div class="container-wide repair-page__content">
      <section class="repair-block" aria-labelledby="repair-categories-title">
        <div class="repair-block__head">
          <h2 id="repair-categories-title" class="repair-block__title">
            Hangi ev aletiniz için onarım hizmetine ihtiyacınız var?
          </h2>
          <p class="repair-block__sub">Cihazınızın türüne uygun kategoriyi seçin.</p>
        </div>
        <ul class="repair-tiles">
          <li class="repair-tiles__cell">
            <NuxtLink to="/services?type=repair#servis-talebi" class="repair-tile">
              <!-- Karo her genişlikte ilk ekranda (y ≈ 530–700px): görsel hemen yüklenir -->
              <BaseImage
                :src="TILE_IMAGE"
                alt=""
                :width="416"
                :height="246"
                ratio="16/9"
                fit="cover"
                loading="eager"
                class="repair-tile__image"
              />
              <span class="repair-tile__label">Ev Aletleri</span>
            </NuxtLink>
          </li>
        </ul>
      </section>

      <section class="repair-block" aria-labelledby="repair-lookup-title">
        <div class="repair-block__head">
          <h2 id="repair-lookup-title" class="repair-block__title">Onarım durumunu sorgulayın</h2>
          <p class="repair-block__sub">
            Servis kaydınızın hangi aşamada olduğunu, randevu bilginizi ve teknisyen notlarını tek ekranda görün.
          </p>
        </div>
        <RepairStatusLookup :heading-level="3" />
      </section>

      <section class="repair-block" aria-labelledby="repair-faq-title">
        <h2 id="repair-faq-title" class="repair-block__title">Sıkça Sorulan Sorular</h2>
        <div class="repair-faq">
          <AccordionItem
            v-for="item in faqs"
            :id="`onarim-sss-${item.id}`"
            :key="item.id"
            :title="item.question"
            :heading-level="3"
          >
            <p class="repair-faq__answer">
              {{ item.answer }}
              <NuxtLink v-if="item.link" :to="item.link.to" class="repair-faq__link">{{ item.link.label }}</NuxtLink>
            </p>
          </AccordionItem>
        </div>
      </section>

      <section class="repair-block" aria-labelledby="repair-links-title">
        <h2 id="repair-links-title" class="repair-block__title">Yararlı bağlantılar</h2>
        <ul class="repair-links">
          <li v-for="link in links" :key="link.label" class="repair-links__cell">
            <NuxtLink :to="link.to" class="repair-link">
              <span class="repair-link__title">{{ link.label }}</span>
              <BaseIcon name="arrow-right" size="1em" class="repair-link__icon" />
            </NuxtLink>
          </li>
        </ul>
      </section>
    </div>
  </div>
</template>

<style scoped>
/* ---- Giriş bölümü: H1 + açıklama (üst / alt 48 / 64 / 80px, aralarında 8 / 12 / 16px) ---- */
.repair-page__intro {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
  padding-block: var(--space-12);
}

.repair-page .repair-page__title {
  margin: 0;
  color: var(--color-text);
  font-size: var(--fs-2xl);
  font-weight: var(--fw-semibold);
  line-height: 2.25rem;
  text-wrap: balance;
}

.repair-page .repair-page__lead {
  margin: 0;
  color: color-mix(in srgb, var(--color-text) 80%, transparent);
  font-size: var(--fs-sm);
  line-height: 1.25rem;
}

/* ---- İçerik bölümü: bloklar arası 48 / 64 / 80px ---- */
.repair-page__content {
  display: flex;
  flex-direction: column;
  gap: var(--space-12);
  padding-block: var(--space-12);
}

/* Başlık grubu → içerik arası 24 / 32 / 48px */
.repair-block {
  display: flex;
  flex-direction: column;
  gap: var(--space-6);
  min-width: 0;
}

.repair-block__head {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
}

.repair-page .repair-block__title {
  margin: 0;
  color: var(--color-text);
  font-size: var(--fs-xl);
  font-weight: var(--fw-semibold);
  line-height: 2rem;
}

.repair-page .repair-block__sub {
  margin: 0;
  color: var(--color-text);
  font-size: var(--fs-sm);
  line-height: 1.25rem;
}

/* ---- 1) Kategori karosu (Profilo kategori karosu: 16:9 görsel + ortalı etiket) ---- */
.repair-tiles {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: var(--space-4);
  margin: 0;
  padding: 0;
  list-style: none;
}

.repair-tiles__cell {
  display: flex;
  min-width: 0;
}

.repair-tile {
  display: flex;
  flex: 1 1 auto;
  flex-direction: column;
  gap: var(--space-4);
  min-width: 0;
  padding-bottom: var(--space-4);
  border-radius: var(--radius-md);
  overflow: hidden;
  color: var(--color-text);
  text-decoration: none;
  transition:
    background-color var(--transition-fast),
    transform var(--transition-fast);
}

.repair-tile:focus-visible {
  outline: none;
  box-shadow: var(--focus-ring);
}

.repair-tile:active {
  background: var(--color-surface-footer);
  transform: scale(0.995);
}

.repair-tile__label {
  padding-inline: var(--space-4);
  font-size: var(--fs-xs);
  line-height: 1rem;
  text-align: center;
  transition: opacity var(--transition-fast);
}

@media (hover: hover) {
  .repair-tile:hover {
    background: var(--color-surface-muted);
  }

  .repair-tile:hover .repair-tile__label {
    opacity: 0.8;
  }
}

/* ---- 3) SSS: satırların üstünde ve sonunda %70 opak mavi-gri ayırıcı ---- */
.repair-faq {
  border-top: 1px solid var(--color-border-soft);
}

.repair-page .repair-faq__answer {
  margin: 0;
}

.repair-page .repair-faq__link {
  color: var(--color-primary);
  text-decoration: underline;
  text-underline-offset: 0.15em;
}

.repair-page .repair-faq__link:hover {
  color: var(--color-primary-dark);
}

/* ---- 4) Yararlı bağlantılar ---- */
.repair-links {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  align-items: start;
  gap: var(--space-4);
  margin: 0;
  padding: 0;
  list-style: none;
}

.repair-links__cell {
  display: flex;
  min-width: 0;
}

.repair-link {
  display: flex;
  flex: 1 1 auto;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-3);
  min-width: 0;
  padding: var(--space-4) var(--space-3) var(--space-4) var(--space-4);
  border: 1px solid var(--color-border-soft);
  border-radius: var(--radius-sm);
  background: var(--color-surface);
  color: var(--color-text);
  text-decoration: none;
  transition:
    background-color var(--transition-fast),
    border-color var(--transition-fast);
}

.repair-link:focus-visible {
  outline: none;
  box-shadow: var(--focus-ring);
}

.repair-link__title {
  min-width: 0;
  font-size: var(--fs-xs);
  font-weight: var(--fw-semibold);
  line-height: 1rem;
}

/* Ok ikonu 20px → ≥1200 24px (BaseIcon 1em: boyutu yazı boyutu belirler) */
.repair-link__icon {
  flex-shrink: 0;
  color: var(--color-primary);
  font-size: 1.25rem;
}

@media (hover: hover) {
  .repair-link:hover {
    border-color: var(--color-accent-light);
    background: var(--color-surface-muted);
  }

  .repair-link:hover .repair-link__icon {
    color: var(--color-primary-dark);
  }
}

@media (min-width: 720px) {
  .repair-page__intro {
    gap: var(--space-3);
    padding-block: var(--space-16);
  }

  .repair-page .repair-page__title {
    font-size: var(--fs-3xl);
    line-height: 2.5rem;
  }

  .repair-page .repair-page__lead {
    font-size: var(--fs-md);
    line-height: 1.5rem;
  }

  .repair-page__content {
    gap: var(--space-16);
    padding-block: var(--space-16);
  }

  .repair-block {
    gap: var(--space-8);
  }

  .repair-page .repair-block__title {
    font-size: var(--fs-2xl);
    line-height: 2.25rem;
  }

  .repair-tiles {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }

  /* Profilo SSS yanıtı ≥720 16/24 */
  .repair-faq :deep(.accordion-item__content) {
    font-size: var(--fs-md);
    line-height: 1.5rem;
  }

  .repair-links {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (min-width: 1200px) {
  .repair-page__intro {
    gap: var(--space-4);
    padding-block: var(--space-20);
  }

  .repair-page .repair-page__title {
    max-width: 50rem;
    font-size: var(--fs-4xl);
    line-height: 2.75rem;
  }

  /* Profilo: başlık ve açıklama ≥1200'de en çok 800px genişlikte */
  .repair-page .repair-page__lead {
    max-width: 50rem;
    font-size: var(--fs-lg);
    line-height: 1.75rem;
  }

  .repair-page__content {
    gap: var(--space-20);
    padding-block: var(--space-20);
  }

  .repair-block {
    gap: var(--space-12);
  }

  .repair-block__head {
    gap: var(--space-3);
  }

  .repair-page .repair-block__title {
    font-size: var(--fs-3xl);
    line-height: 2.5rem;
  }

  .repair-page .repair-block__sub {
    font-size: var(--fs-md);
    line-height: 1.5rem;
  }

  .repair-tiles {
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: var(--space-6);
  }

  .repair-tile__label {
    font-size: var(--fs-sm);
    line-height: 1.25rem;
  }

  /* Profilo 1200–1599: bağlantılar hâlâ 2 sütun (640px), aralık 24px; 4 sütun yalnız ≥1600 */
  .repair-links {
    gap: var(--space-6);
  }

  .repair-link {
    gap: var(--space-4);
    padding: var(--space-4) var(--space-5) var(--space-4) var(--space-6);
  }

  .repair-link__title {
    font-size: var(--fs-sm);
    line-height: 1.25rem;
  }

  /* Profilo ≥1200: ok ikonu 24px (kutu 58px); altında 20px (kutu 54px) */
  .repair-link__icon {
    font-size: 1.5rem;
  }
}

@media (min-width: 1600px) {
  .repair-links {
    grid-template-columns: repeat(4, minmax(0, 1fr));
  }
}
</style>
