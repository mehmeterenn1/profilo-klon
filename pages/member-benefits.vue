<script setup lang="ts">
/**
 * /member-benefits — Üyelik Avantajları (BenimProfilom; Profilo /tr/tr/mybenefits düzeni) — info layout + `infoHero`;
 * routeRules prerender → SSG, dev'de SSR. Statik içerik, veri çekmez.
 *
 * - Kahraman alanı (InfoHero `capped`: Profilo'daki gibi oranla büyür, en çok 73vh, en az 35 / 50 / 42rem; Profilo
 *   "BenimProfilom" banner'ı, ortalı `cover`): sol altta "Üye ol" kutusu — başlık, kısa metin ve turuncu "Oturum açın
 *   veya hesap oluşturun" düğmesi (/login; BaseButton `responsive`: 32 / 48 / 64px).
 * - Açık mavi-gri (--color-surface-alt) tam genişlik bant (üst / alt 48 / 64 / 80px, bloklar arası aynı):
 *   1) Ürün kaydı kartı: başlık + "Yeni bir ürün ekle" (/account/products) ve 5 onay maddesi (masaüstünde 3 sütun).
 *   2) "BenimProfilom hesabınızla…" başlığı + 6 avantaj kartı (mobil 1, tablet 2, masaüstü 3 sütun; turuncu ikon,
 *      24/32 başlık, 14/20 metin).
 * - İkinci kahraman alanı (aynı görsel, kutu dikeyde ortada, başlık h2) → sayfa sonu bilgi kartları (info layout).
 *   Profilo'da bu kahraman ile kartlar arası tek bölüm boşluğudur → `definePageMeta({ infoHeroEnd: true })`.
 *
 * Oturum durumu yalnız istemcide bilinir: SSG HTML'i ve hidrasyon çizimi misafir görünümüdür; hidrasyondan sonra
 * (`useHydrated`) oturum açıksa kutular "Hesabıma git" (/account) gösterir → hidrasyon uyuşmazlığı olmaz.
 * Metinler Profilo sayfasından yeniden yazılmıştır.
 */
import { computed } from 'vue'
import type { IconName } from '~/utils/icons'

definePageMeta({ layout: 'info', infoHero: true, infoHeroEnd: true })

interface Benefit {
  icon: IconName
  title: string
  text: string
}

interface HeroCopy {
  title: string
  text: string
  cta: { label: string; to: string }
}

/** Profilo "BenimProfilom" banner'ı (mavi-turuncu "Oh Be Profilo" görseli, 1600×686); iki kahramanda da aynı görsel */
const HERO_IMAGE = '/images/banners/hero-benim-profilom.webp'
const HERO_WIDTH = 1600
const HERO_HEIGHT = 686

const registerItems: readonly string[] = [
  'Bütün ürünlerinizi tek bir hesaptan yönetin.',
  'Garanti süresini uzatma seçeneklerini inceleyin.',
  'Gerektiğinde hızlıca servis kaydı oluşturun.',
  'Ürünlerinize uygun aksesuarları kolayca bulun.',
  'Ürünlerinize ait kullanım kılavuzlarına ve belgelere anında ulaşın.',
]

const benefits: readonly Benefit[] = [
  {
    icon: 'home',
    title: 'Tüm ürünleriniz tek bir yerde',
    text: 'Kayıtlı ev aletlerinizin ürün, aksesuar ve bakım bilgilerine tek bir hesaptan ulaşın; tüm cihazlarınızı ve size özel önerileri birlikte yönetin.',
  },
  {
    icon: 'gift',
    title: 'Özel Avantajlar',
    text: 'Ev aletleri, aksesuarlar ve temizlik ürünlerinde üyelere özel kampanya ve indirimlerden yararlanın.',
  },
  {
    icon: 'file-text',
    title: 'Belgelere hızlı erişim',
    text: 'Ürünlerinizin kullanım kılavuzlarına, garanti belgelerine ve faturalarına istediğiniz an tek bir güvenli yerden ulaşın.',
  },
  {
    icon: 'wrench',
    title: 'Sorun Giderme',
    text: 'Cihazınızla ilgili bir sorun yaşarsanız adım adım çözüm önerilerine ve hata kodlarının açıklamalarına ulaşın; gerektiğinde hemen servis talebi oluşturun.',
  },
  {
    icon: 'package',
    title: 'Kişiselleştirilmiş aksesuar seçimi',
    text: 'Kayıtlı ürünlerinize ve tercihlerinize göre seçilen aksesuar önerileriyle size özel bir alışveriş deneyimi yaşayın.',
  },
  {
    icon: 'clock',
    title: 'Daha hızlı sipariş oluşturma süreci',
    text: 'Kayıtlı adres ve ödeme tercihleriniz sayesinde her alışverişinizde zaman kazanın; siparişinizi birkaç adımda tamamlayın ve hesabınızdan izleyin.',
  },
]

const auth = useAuthStore()
const hydrated = useHydrated()

/** Oturum yalnız istemcide bilinir → SSG HTML'i ve hidrasyon çizimi her zaman misafir görünümüdür */
const isMember = computed(() => hydrated.value && auth.isLoggedIn)

const ACCOUNT_CTA = { label: 'Hesabıma git', to: '/account' }
const GUEST_CTA = { label: 'Oturum açın veya hesap oluşturun', to: '/login' }

const topHero = computed<HeroCopy>(() =>
  isMember.value
    ? {
        title: 'BenimProfilom',
        text: 'Siparişlerinizi, adreslerinizi ve favorilerinizi hesabınızdan yönetin.',
        cta: ACCOUNT_CTA,
      }
    : {
        title: 'Üye ol',
        text: 'Giriş yapmak ya da yeni hesap açmak için aşağıdaki düğmeyi kullanın.',
        cta: GUEST_CTA,
      },
)

const bottomHero = computed<HeroCopy>(() => ({
  title: 'BenimProfilom hesabıyla çok daha fazla seçenek',
  text: isMember.value
    ? 'Hesabınızdan bilgilere, kampanyalara ve size özel avantajlara tek tıkla ulaşın.'
    : 'Hemen kaydolun; bilgilere, kampanyalara ve size özel avantajlara tek tıkla ulaşın.',
  cta: isMember.value ? ACCOUNT_CTA : GUEST_CTA,
}))

useSeo({
  title: 'Üyelik Avantajları',
  description:
    'BenimProfilom hesabıyla ürünlerinizi tek yerden yönetin, belgelere hızla ulaşın, size özel avantajlardan ve daha hızlı alışverişten yararlanın. Üyelik ücretsizdir.',
  path: '/member-benefits',
  image: HERO_IMAGE,
})
</script>

<template>
  <article class="member-page">
    <InfoHero
      :title="topHero.title"
      capped
      :image="HERO_IMAGE"
      image-alt="Mutfakta ankastre fırını açıp yemeği kontrol eden kadın"
      :image-width="HERO_WIDTH"
      :image-height="HERO_HEIGHT"
    >
      <template #content>
        <p class="member-hero__text">{{ topHero.text }}</p>
        <BaseButton :to="topHero.cta.to" size="responsive" class="member-hero__cta">{{ topHero.cta.label }}</BaseButton>
      </template>
    </InfoHero>

    <div class="member-page__band">
      <section class="member-register" aria-labelledby="member-register-title">
        <div class="member-register__inner">
          <div class="member-register__lead">
            <h2 id="member-register-title" class="member-register__title">
              Ürün kaydedin, avantajlardan yararlanın!
            </h2>
            <BaseButton
              to="/account/products"
              variant="outline"
              size="sm"
              icon-left="plus"
              class="member-register__button"
            >
              Yeni bir ürün ekle
            </BaseButton>
          </div>
          <ul class="member-register__list">
            <li v-for="item in registerItems" :key="item" class="member-register__item">
              <BaseIcon name="check" size="1em" :stroke-width="1.75" class="member-register__check" />
              <span class="member-register__text">{{ item }}</span>
            </li>
          </ul>
        </div>
      </section>

      <section class="member-benefits" aria-labelledby="member-benefits-title">
        <h2 id="member-benefits-title" class="member-benefits__title">
          BenimProfilom hesabınızla birlikte sizi birçok ayrıcalık bekliyor.
        </h2>
        <ul class="member-benefits__grid">
          <li v-for="benefit in benefits" :key="benefit.title" class="member-benefit">
            <div class="member-benefit__inner">
              <BaseIcon :name="benefit.icon" size="1.5rem" :stroke-width="1.75" class="member-benefit__icon" />
              <div class="member-benefit__text">
                <h3 class="member-benefit__title">{{ benefit.title }}</h3>
                <p class="member-benefit__desc">{{ benefit.text }}</p>
              </div>
            </div>
          </li>
        </ul>
      </section>
    </div>

    <InfoHero
      :title="bottomHero.title"
      title-tag="h2"
      capped
      box-align="center"
      :image="HERO_IMAGE"
      image-alt=""
      :image-width="HERO_WIDTH"
      :image-height="HERO_HEIGHT"
    >
      <template #content>
        <p class="member-hero__text">{{ bottomHero.text }}</p>
        <BaseButton :to="bottomHero.cta.to" size="responsive" class="member-hero__cta">
          {{ bottomHero.cta.label }}
        </BaseButton>
      </template>
    </InfoHero>
  </article>
</template>

<style scoped>
/* ---- Kahraman kutusu içeriği: metin 16/24 → ≥1200 20/28 (düğme BaseButton `responsive`: 32 / 48 / 64px) ---- */
.member-page .member-hero__text {
  margin: 0;
  color: var(--color-text);
  font-size: var(--fs-md);
  line-height: 1.5rem;
}

/* ---- Açık mavi-gri tam genişlik bant (zemin viewport genişliğinde; layout <main> yatay taşmayı kırpar) ---- */
.member-page__band {
  position: relative;
  isolation: isolate;
  display: flex;
  flex-direction: column;
  gap: var(--space-12);
  padding-block: var(--space-12);
}

.member-page__band::before {
  content: '';
  position: absolute;
  z-index: -1;
  top: 0;
  bottom: 0;
  left: calc(50% - 50vw);
  width: 100vw;
  background: var(--color-surface-alt);
}

/* ---- 1) Ürün kaydı kartı ---- */
.member-register,
.member-benefit {
  display: flex;
  align-items: center;
  justify-content: center;
  min-width: 0;
  padding: var(--space-6) var(--space-4);
  border: 1px solid var(--color-border-soft);
  border-radius: var(--radius-sm);
  background: var(--color-surface);
}

.member-register__inner {
  display: flex;
  flex-direction: column;
  gap: var(--space-5);
  width: 100%;
  min-width: 0;
}

.member-register__lead {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: var(--space-5);
  min-width: 0;
}

.member-page .member-register__title {
  margin: 0;
  color: var(--color-text);
  font-size: var(--fs-lg);
  font-weight: var(--fw-semibold);
  line-height: 1.75rem;
}

/* Profilo "Yeni bir ürün ekle": "+" ikonlu çerçeveli S düğmesi (≥720 M); çerçeve + etiket outline turuncusu değil,
   --color-cta-card tonu */
.member-page .member-register__button {
  --btn-fg: var(--color-cta-card);
  --btn-border: var(--color-cta-card);
}

.member-page .member-register__list {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: var(--space-4);
  margin: 0;
  padding: 0;
  list-style: none;
}

.member-page .member-register__item {
  display: flex;
  align-items: flex-start;
  gap: var(--space-3);
  margin: 0;
}

/* Profilo: mobilde 20px ikon + 12/16 metin, ≥720 24px ikon + 14/20 metin (metin 2px aşağıda) */
.member-register__check {
  flex-shrink: 0;
  color: var(--color-text);
  font-size: 1.25rem;
}

.member-register__text {
  padding-top: 0.125rem;
  color: var(--color-text);
  font-size: var(--fs-xs);
  line-height: 1rem;
}

/* ---- 2) Avantaj kartları ---- */
.member-benefits {
  display: flex;
  flex-direction: column;
  gap: var(--space-6);
  min-width: 0;
}

.member-page .member-benefits__title {
  margin: 1.25rem 0;
  color: var(--color-text);
  font-size: var(--fs-xl);
  font-weight: var(--fw-semibold);
  line-height: 2rem;
}

.member-page .member-benefits__grid {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: var(--space-4);
  margin: 0;
  padding: 0;
  list-style: none;
}

.member-page .member-benefit {
  margin: 0;
}

.member-benefit__inner {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
  width: 100%;
  min-width: 0;
}

.member-benefit__icon {
  color: var(--color-primary);
}

.member-benefit__text {
  display: flex;
  flex-direction: column;
  gap: var(--space-1);
}

.member-page .member-benefit__title {
  margin: 0;
  color: var(--color-text);
  font-size: var(--fs-xl);
  font-weight: var(--fw-semibold);
  line-height: 2rem;
}

.member-page .member-benefit__desc {
  margin: 0;
  color: var(--color-text);
  font-size: var(--fs-sm);
  line-height: 1.25rem;
}

@media (min-width: 720px) {
  .member-page__band {
    gap: var(--space-16);
    padding-block: var(--space-16);
  }

  .member-register,
  .member-benefit {
    padding: var(--space-8) var(--space-4);
  }

  /* Profilo 720–1199: sol 1fr / liste 2fr, toplam en çok 800px ve kart içinde ortalı */
  .member-register__inner {
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(0, 2fr);
    gap: var(--space-8);
    align-items: center;
    max-width: 50rem;
    margin-inline: auto;
  }

  .member-register__lead {
    gap: var(--space-6);
  }

  /* Profilo S → M (≥720), ≥1200'de de M kalır: BaseButton'da bu geçiş yok (`responsive` 1200'de L'ye, `sm-md`
     ancak 1200'de M'ye büyür) → size="sm" üzerine M ölçüleri */
  .member-page .member-register__button {
    --btn-height: 3rem;
    --btn-padding-x: var(--space-6);
    --btn-padding-y: var(--space-2);
    --btn-gap: 0.375rem;
    --btn-icon: 1.25rem;
    --btn-border-width: 0.09375rem;

    font-size: var(--fs-sm);
    line-height: 1.25rem;
  }

  .member-page .member-register__list {
    gap: var(--space-6);
  }

  .member-register__check {
    font-size: 1.5rem;
  }

  .member-register__text {
    font-size: var(--fs-sm);
    line-height: 1.25rem;
  }

  .member-benefits {
    gap: var(--space-8);
  }

  .member-page .member-benefits__title {
    font-size: var(--fs-2xl);
    line-height: 2.25rem;
  }

  .member-page .member-benefits__grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (min-width: 1200px) {
  .member-page .member-hero__text {
    font-size: var(--fs-lg);
    line-height: 1.75rem;
  }

  .member-page__band {
    gap: var(--space-20);
    padding-block: var(--space-20);
  }

  .member-register,
  .member-benefit {
    padding: var(--space-8) var(--space-6);
  }

  .member-register__inner {
    align-items: start;
    max-width: none;
  }

  .member-page .member-register__title {
    font-size: var(--fs-xl);
    line-height: 2rem;
  }

  .member-page .member-register__list {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }

  .member-benefits {
    gap: var(--space-12);
  }

  .member-page .member-benefits__title {
    font-size: var(--fs-3xl);
    line-height: 2.5rem;
  }

  .member-page .member-benefits__grid {
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: var(--space-6);
  }
}
</style>
