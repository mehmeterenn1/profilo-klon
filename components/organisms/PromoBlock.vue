<script setup lang="ts">
/**
 * PromoBlock — ana sayfa "Benim Profilom" tanıtım bloğu (Profilo "editorial teaser" kartı).
 *
 * - Mobilde görsel üstte, metin altta (metin alanı 24 / 16px iç boşluk, başlık 24 / 32px, başlık-metin arası 8px).
 *   ≥720px'te kart iki eşit yarıdır: solda 4:3 görsel, sağda beyaz metin alanı
 *   (başlık + metin + turuncu çerçeveli CTA, dikey ortalı). Metin alanının iç boşluğu, en az yüksekliği ve başlık boyu
 *   Profilo'daki gibi 720 / 1200 / 1600 kırılımlarında büyür.
 * - Profilo'da metin alanının tamamı tek bağlantıdır: CTA bağlantısının görünmez katmanı alanı kaplar; üzerine gelince
 *   alan açık gri zemin, CTA vurgulu hâlini alır.
 * - CTA oturum durumuna göre değişir: misafir → banner CTA'sı ("Hemen üye ol!" → /register); giriş yapmış kullanıcı →
 *   "Hesabıma git" (/account). Oturum yalnız istemcide bilinir: sunucu çıktısı ve ilk istemci çizimi misafir
 *   görünümüdür, hidrasyondan sonra (`useHydrated`) güncellenir → hidrasyon uyumsuzluğu olmaz.
 */
import { computed, useId } from 'vue'
import type { Banner } from '~/types'

const props = defineProps<{
  banner: Banner
}>()

const auth = useAuthStore()
const hydrated = useHydrated()
const titleId = useId()

const isMember = computed(() => hydrated.value && auth.isLoggedIn)

const cta = computed(() =>
  isMember.value
    ? { label: 'Hesabıma git', to: '/account' }
    : { label: props.banner.ctaLabel?.trim() || 'Hemen üye ol!', to: props.banner.link || '/register' },
)
</script>

<template>
  <section class="promo-block" :aria-labelledby="titleId">
    <div class="promo-block__media">
      <BaseImage class="promo-block__image" :src="banner.image" alt="" ratio="4/3" fit="cover" sizes="(min-width: 720px) 50vw, 100vw" />
    </div>

    <div class="promo-block__body">
      <div class="promo-block__content">
        <h2 :id="titleId" class="promo-block__title">{{ banner.title }}</h2>
        <p v-if="banner.text" class="promo-block__text">{{ banner.text }}</p>
      </div>
      <BaseButton :to="cta.to" variant="outline" size="sm-md-wide" class="promo-block__cta">{{ cta.label }}</BaseButton>
    </div>
  </section>
</template>

<style scoped>
.promo-block {
  display: flex;
  flex-direction: column;
  min-width: 0;
  overflow: hidden;
  border: 1px solid transparent;
  border-radius: var(--radius-sm);
}

.promo-block__media {
  overflow: hidden;
  background: var(--color-surface-alt);
}

/* Metin alanı: metin grubu ile CTA arası 24px (Profilo: her genişlikte 1.5rem); mobilde 24 / 16px iç boşluk */
.promo-block__body {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: var(--space-6);
  padding: var(--space-6) var(--space-4);
  background: var(--color-surface);
  transition: background-color var(--transition);
}

.promo-block__content {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
}

.promo-block__title {
  font-size: var(--fs-xl);
  font-weight: var(--fw-semibold);
  line-height: 2rem;
  text-wrap: balance;
}

/* Profilo metni: 16 / 24px, metin renginin %80'i; satırlar Profilo'daki gibi dengeli kırılır (text-wrap: balance) */
.promo-block__text {
  color: color-mix(in srgb, var(--color-text) 80%, transparent);
  font-size: var(--fs-md);
  line-height: var(--lh-normal);
  text-wrap: balance;
}

/* Profilo ikincil CTA = BaseButton `sm-md-wide` (1600px altında S: 32px, 12 / 16px yarı kalın; ≥1600 M: 48px, 14 / 20px) */
.promo-block .promo-block__cta {
  --btn-press: none;

  position: static;
}

/* Genişletilmiş bağlantı: metin alanının tamamı tıklanır */
.promo-block .promo-block__cta::after {
  position: absolute;
  inset: 0;
  content: '';
}

@media (hover: hover) {
  .promo-block__body:hover {
    background: var(--color-surface-muted);
  }

  .promo-block__body:hover .promo-block__cta {
    border-color: var(--btn-border-hover);
    background: var(--btn-bg-hover);
    color: var(--btn-fg-hover);
  }
}

.promo-block__body:active {
  background: var(--color-surface-footer);
}

/* ≥720: iki eşit yarı (görsel | beyaz metin alanı), metin dikey ortalı; alan en az 23.5rem, iç boşluk 32px */
@media (min-width: 720px) {
  .promo-block {
    flex-direction: row;
    align-items: stretch;
  }

  /* İki eşit yarı: genişlik iç boşluk dahil %50 (yalnız flex-basis 0 olsaydı metin alanının iç boşluğu yarıları bozardı) */
  .promo-block__media,
  .promo-block__body {
    flex: 0 0 50%;
    min-width: 0;
    max-width: 50%;
  }

  .promo-block__body {
    justify-content: center;
    min-height: 23.5rem;
    padding: var(--space-8);
  }

  /* Profilo: metin alanı görselden uzun olduğunda (768 / 1024) görsel yarısı tam yükseklikte kalır (cover; 4:3 oran
     yalnız en küçük yüksekliği belirler — genişlik ve yükseklik birlikte verilince oran yok sayılır) */
  .promo-block__image {
    height: 100%;
  }

  .promo-block__title {
    font-size: var(--fs-2xl);
    line-height: 2.25rem;
  }
}

/* ≥1200: alan en az 26rem, iç boşluk 48px; başlık 32 / 40px, metin grubu aralığı 12px */
@media (min-width: 1200px) {
  .promo-block__body {
    min-height: 26rem;
    padding: var(--space-12);
  }

  .promo-block__content {
    gap: var(--space-3);
  }

  .promo-block__title {
    font-size: var(--fs-3xl);
    line-height: 2.5rem;
  }
}

/* ≥1600: alan en az 28rem, iç boşluk 48 / 64px; başlık 36 / 44px, metin grubu aralığı 16px (CTA `sm-md-wide` ile M) */
@media (min-width: 1600px) {
  .promo-block__body {
    min-height: 28rem;
    padding: var(--space-12) var(--space-16);
  }

  .promo-block__content {
    gap: var(--space-4);
  }

  .promo-block__title {
    font-size: var(--fs-4xl);
    line-height: 2.75rem;
  }
}
</style>
