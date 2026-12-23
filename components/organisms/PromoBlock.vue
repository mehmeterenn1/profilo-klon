<script setup lang="ts">
/**
 * PromoBlock — ana sayfa "Benim Profilom" tanıtım bloğu.
 *
 * - Masaüstü/tablet: solda 4:3 görsel, sağda dikey ortalı başlık + metin + turuncu çerçeveli 32px CTA; mobilde görsel üstte.
 * - CTA oturum durumuna göre değişir: misafir → banner CTA'sı ("Hemen üye ol!" → /register) + "Giriş yapın" bağlantısı;
 *   giriş yapmış kullanıcı → "Hesabıma git" (/account).
 *   Oturum yalnız istemcide bilinir: sunucu çıktısı ve ilk istemci çizimi misafir görünümüdür, hidrasyondan sonra
 *   (`useHydrated`) güncellenir → hidrasyon uyumsuzluğu olmaz.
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
      <h2 :id="titleId" class="promo-block__title">{{ banner.title }}</h2>
      <p v-if="banner.text" class="promo-block__text">{{ banner.text }}</p>
      <div class="promo-block__actions">
        <BaseButton :to="cta.to" variant="outline" size="sm" class="promo-block__cta">{{ cta.label }}</BaseButton>
        <p v-if="!isMember" class="promo-block__login">
          Zaten üye misiniz?
          <NuxtLink to="/login" class="promo-block__login-link">Giriş yapın</NuxtLink>
        </p>
      </div>
    </div>
  </section>
</template>

<style scoped>
.promo-block {
  display: flex;
  flex-direction: column;
  min-width: 0;
}

.promo-block__media {
  overflow: hidden;
  background: var(--color-surface-alt);
}

.promo-block__body {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: var(--space-3);
  padding: var(--space-6) var(--space-4) 0;
}

.promo-block__title {
  font-size: var(--fs-xl);
  font-weight: var(--fw-semibold);
  line-height: var(--lh-tight);
}

.promo-block__text {
  max-width: 34rem;
  color: var(--color-text-secondary);
  font-size: var(--fs-md);
  line-height: var(--lh-normal);
}

.promo-block__actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-3) var(--space-5);
  margin-top: var(--space-3);
}

/* Profilo ikincil CTA: 32px yükseklik, 12px kalın metin; görünmez genişletme ile 44px dokunma alanı */
.promo-block .promo-block__cta {
  --btn-height: 2rem;
  --btn-padding-x: var(--space-4);

  padding-block: 0;
  font-size: var(--fs-xs);
  font-weight: var(--fw-bold);
}

.promo-block .promo-block__cta::after {
  position: absolute;
  inset: -0.375rem 0;
  content: '';
}

.promo-block__login {
  color: var(--color-text-secondary);
  font-size: var(--fs-sm);
}

.promo-block__login-link {
  display: inline-flex;
  align-items: center;
  min-height: 2.75rem;
  color: var(--color-brand);
  font-weight: var(--fw-semibold);
  text-decoration: underline;
  text-underline-offset: 0.2em;
}

@media (hover: hover) {
  .promo-block__login-link:hover {
    color: var(--color-brand-dark);
  }
}

@media (min-width: 720px) {
  .promo-block {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    align-items: center;
    gap: var(--space-8);
  }

  .promo-block__body {
    padding: 0;
  }

  .promo-block__title {
    font-size: var(--fs-2xl);
  }
}

@media (min-width: 1200px) {
  .promo-block {
    gap: var(--space-12);
  }

  .promo-block__title {
    font-size: var(--fs-3xl);
  }

  .promo-block__body {
    gap: var(--space-4);
  }
}
</style>
