<script lang="ts">
import type { IconName } from '~/utils/icons'

interface SocialLink {
  name: string
  icon: IconName
  url: string
}

/**
 * Eğitim amaçlı klon: gerçek kurum hesaplarına değil, platformların genel ana sayfalarına bağlanır.
 */
const SOCIAL_LINKS: readonly SocialLink[] = [
  { name: 'Facebook', icon: 'facebook', url: 'https://www.facebook.com/' },
  { name: 'Instagram', icon: 'instagram', url: 'https://www.instagram.com/' },
  { name: 'YouTube', icon: 'youtube', url: 'https://www.youtube.com/' },
  { name: 'X', icon: 'x-social', url: 'https://x.com/' },
  { name: 'LinkedIn', icon: 'linkedin', url: 'https://www.linkedin.com/' },
]
</script>

<script setup lang="ts">
/**
 * SocialLinks — sosyal medya ikon bağlantıları (footer).
 *
 * - Her bağlantı yeni sekmede açılır (`BaseLink external` → `rel="noopener noreferrer"` +
 *   ekran okuyucu için "(yeni sekmede açılır)"); erişilebilir ad, gizli platform adıdır.
 * - `default`: kenarlıklı yuvarlak düğmeler; `muted`: yalnız gri ikonlar (koyu/sade zeminler için).
 */
withDefaults(
  defineProps<{
    variant?: 'default' | 'muted'
  }>(),
  { variant: 'default' },
)
</script>

<template>
  <ul class="social-links" :class="`social-links--${variant}`" aria-label="Sosyal medya hesapları">
    <li v-for="link in SOCIAL_LINKS" :key="link.icon" class="social-links__item">
      <BaseLink :to="link.url" external class="social-links__link">
        <BaseIcon :name="link.icon" :size="20" class="social-links__icon" />
        <span class="visually-hidden">{{ link.name }}</span>
      </BaseLink>
    </li>
  </ul>
</template>

<style scoped>
.social-links {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-2);
}

.social-links__item {
  display: flex;
}

.social-links .social-links__link {
  position: relative;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 2.5rem;
  height: 2.5rem;
  border-radius: 50%;
  line-height: 0;
  transition:
    color var(--transition-fast),
    border-color var(--transition-fast),
    background-color var(--transition-fast);
}

/* Görsel 40px, dokunma alanı 44px */
.social-links .social-links__link::after {
  content: '';
  position: absolute;
  inset: -0.125rem;
}

.social-links .social-links__link:focus-visible {
  border-radius: 50%;
}

/* ---- default: kenarlıklı yuvarlak ---- */
.social-links--default .social-links__link {
  border: 1px solid var(--color-border-strong);
  background: var(--color-surface);
  color: var(--color-text);
}

/* ---- muted: yalnız ikon ---- */
.social-links--muted .social-links__link {
  color: var(--color-text-secondary);
}

@media (hover: hover) {
  .social-links--default .social-links__link:hover {
    border-color: var(--color-brand);
    color: var(--color-brand);
  }

  .social-links--muted .social-links__link:hover {
    background: var(--color-surface-alt);
    color: var(--color-brand);
  }
}

@media (min-width: 720px) {
  .social-links {
    gap: var(--space-3);
  }
}

@media (min-width: 1200px) {
  .social-links .social-links__link {
    width: 2.75rem;
    height: 2.75rem;
  }

  .social-links .social-links__link::after {
    inset: 0;
  }
}
</style>
