<script lang="ts">
import type { IconName } from '~/utils/icons'

interface SocialLink {
  name: string
  icon: IconName
  url: string
}

/**
 * Profilo footer'ındaki üç platform (Facebook, Instagram, YouTube). Eğitim amaçlı klon: gerçek kurum hesaplarına
 * değil, platformların genel ana sayfalarına bağlanır.
 */
const SOCIAL_LINKS: readonly SocialLink[] = [
  { name: 'Facebook', icon: 'facebook', url: 'https://www.facebook.com/' },
  { name: 'Instagram', icon: 'instagram', url: 'https://www.instagram.com/' },
  { name: 'YouTube', icon: 'youtube', url: 'https://www.youtube.com/' },
]
</script>

<script setup lang="ts">
/**
 * SocialLinks — sosyal medya ikon bağlantıları (footer).
 *
 * - Her bağlantı yeni sekmede açılır (`BaseLink external` → `rel="noopener noreferrer"` +
 *   ekran okuyucu için "(yeni sekmede açılır)"); erişilebilir ad, gizli platform adıdır.
 * - `default`: kenarlıklı yuvarlak düğmeler; `muted`: Profilo footer'ı gibi çerçevesiz 24px koyu ikonlar, 1.5rem aralık
 *   (görünür alan 24px, görünmez dokunma alanı 44px; hover %80, basılı %65 opaklık).
 */
import { computed } from 'vue'

const props = withDefaults(
  defineProps<{
    variant?: 'default' | 'muted'
  }>(),
  { variant: 'default' },
)

const iconSize = computed(() => (props.variant === 'muted' ? 24 : 20))
</script>

<template>
  <ul class="social-links" :class="`social-links--${variant}`" aria-label="Sosyal medya hesapları">
    <li v-for="link in SOCIAL_LINKS" :key="link.icon" class="social-links__item">
      <BaseLink :to="link.url" external class="social-links__link">
        <BaseIcon :name="link.icon" :size="iconSize" class="social-links__icon" />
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

@media (hover: hover) {
  .social-links--default .social-links__link:hover {
    border-color: var(--color-brand);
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

/* ---- muted (Profilo footer'ı): çerçevesiz 24px koyu ikonlar, her genişlikte 1.5rem aralık ----
   Çift sınıf özgüllüğü, yukarıdaki genişliğe bağlı varsayılan boyut kurallarını her kırılımda ezer. */
.social-links.social-links--muted {
  gap: var(--space-6);
}

.social-links.social-links--muted .social-links__link {
  width: 1.5rem;
  height: 1.5rem;
  border-radius: var(--radius-sm);
  color: var(--color-text);
  transition: opacity var(--transition);
}

/* Görünür 24px, dokunma alanı 44px (komşu hedeflerle çakışmaz: aralık 24px > 2 × 10px) */
.social-links.social-links--muted .social-links__link::after {
  inset: -0.625rem;
}

.social-links.social-links--muted .social-links__link:focus-visible {
  border-radius: var(--radius-sm);
}

@media (hover: hover) {
  .social-links.social-links--muted .social-links__link:hover {
    opacity: 0.8;
  }
}

.social-links.social-links--muted .social-links__link:active {
  opacity: 0.65;
}
</style>
