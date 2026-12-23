<script setup lang="ts">
/**
 * BaseLogo — Profilo logosu (public/images/profilo-logo.svg yolları satır içi, fill="currentColor").
 * Varsayılan renk --color-brand; `white` varyantı koyu zeminler (footer, kampanya bantları) içindir.
 * Ana sayfaya giden NuxtLink olarak çizilir (aria-label "Profilo ana sayfa").
 */
withDefaults(
  defineProps<{
    to?: string
    variant?: 'default' | 'white'
    size?: 'sm' | 'md' | 'lg'
  }>(),
  { to: '/', variant: 'default', size: 'md' },
)

const LOGO_PATH =
  'm127.822 4.98844h-6.718v-4.643844h6.718zm54.082 4.87059c0-1.9736-.369-3.55635-1.107-4.74827-.915-1.47087-2.315-2.20631-4.198-2.20631-1.91 0-3.321.73544-4.239 2.20631-.762 1.20982-1.144 2.79406-1.144 4.74827 0 4.61997 1.792 6.92777 5.383 6.92777 3.536 0 5.305-2.3078 5.305-6.92777zm6.985.14022c0 2.92385-.979 5.27035-2.939 7.03965-2.163 1.975-5.281 2.9611-9.353 2.9611s-7.202-.9861-9.391-2.9611c-1.96-1.7693-2.939-4.1158-2.939-7.03965 0-2.90445.979-5.25099 2.939-7.0396 2.189-1.973599 5.319-2.95965 9.391-2.95965s7.19.986051 9.353 2.95965c1.96 1.78712 2.939 4.13366 2.939 7.0396zm-48.041 9.60845v-19.21686h6.756v16.34076h8.629v2.8761zm-13.026 0h-6.718v-11.80133h6.718zm-16.786-16.3855h-9.162v5.11225h8.093v2.82095h-8.093v8.4075h-6.7194v-19.218304h15.8814zm-33.2021 6.63683c0-1.9736-.3685-3.55635-1.1069-4.74827-.9146-1.47087-2.3154-2.20631-4.1982-2.20631-1.9096 0-3.3209.73544-4.2369 2.20631-.7638 1.20982-1.1457 2.79406-1.1457 4.74827 0 4.61997 1.7932 6.92777 5.3826 6.92777 3.5373 0 5.3051-2.3078 5.3051-6.92777zm6.9865.14022c0 2.92385-.9787 5.27035-2.939 7.03965-2.1632 1.975-5.2812 2.9611-9.3526 2.9611-4.0728 0-7.2027-.9861-9.3913-2.9611-1.9588-1.7693-2.939-4.1158-2.939-7.03965 0-2.90445.9802-5.25099 2.939-7.0396 2.1886-1.973599 5.3185-2.95965 9.3913-2.95965 4.0714 0 7.1894.986051 9.3526 2.95965 1.9588 1.78712 2.939 4.13366 2.939 7.0396zm-40.4059-3.7995c0-1.26651-.4192-2.19736-1.2606-2.79258-.8131-.59521-2.1379-.89356-3.9699-.89356-.8906 0-1.7186.11188-2.481.33416v7.06795c.5088.09248 1.1458.14018 1.9096.14018 3.8684-.0015 5.8019-1.28586 5.8019-3.85615zm7.9398 13.40795h-7.7115l-7.8622-8.6865-.0761 8.6865h-6.6806v-18.49037c2.6212-.745884 5.6751-1.11733 9.1616-1.11733 3.9445 0 6.9476.548965 9.0094 1.64839 1.9603 1.04274 2.939 2.49571 2.939 4.35594 0 1.32169-.6743 2.43156-2.023 3.32513-1.3486.87564-3.1553 1.41564-5.4214 1.62004zm-37.9234-13.43481c0-2.43902-1.7306-3.65928-5.19323-3.65928-1.01895 0-1.88274.09249-2.59586.27896v6.92772c.68626.09249 1.4501.13874 2.29152.13874 3.66407 0 5.49757-1.22772 5.49757-3.68614zm6.603.02686c0 1.84381-.9414 3.29529-2.8256 4.35745-2.0871 1.1919-5.1529 1.7871-9.19739 1.7871-.81606 0-1.60526-.0358-2.3676-.1119v7.3738h-6.64331v-18.48887c2.49441-.745884 5.57363-1.11733 9.23767-1.11733 4.02063 0 7.04913.604164 9.08553 1.81547 1.8066 1.07854 2.7107 2.54195 2.7107 4.38428z'
</script>

<template>
  <NuxtLink :to="to" class="base-logo" :class="[`base-logo--${variant}`, `base-logo--${size}`]" aria-label="Profilo ana sayfa">
    <svg class="base-logo__svg" viewBox="0 0 189 20" fill="currentColor" aria-hidden="true" focusable="false">
      <path :d="LOGO_PATH" fill-rule="evenodd" clip-rule="evenodd" />
    </svg>
  </NuxtLink>
</template>

<style scoped>
.base-logo {
  --logo-width: 10rem;

  display: inline-flex;
  flex-shrink: 0;
  align-items: center;
  width: var(--logo-width);
  max-width: 100%;
  min-block-size: 1.5rem; /* dokunma hedefi en az 24px (WCAG 2.5.8) — küçük mobil logoda svg ~15px */
  padding-block: var(--space-1);
  border-radius: var(--radius-sm);
  line-height: 0;
  transition: opacity var(--transition-fast);
}

.base-logo--sm {
  --logo-width: 7.5rem;
}

.base-logo--lg {
  --logo-width: 11.875rem;
}

.base-logo--default {
  color: var(--color-brand);
}

.base-logo--white {
  color: var(--color-text-inverse);
}

.base-logo__svg {
  display: block;
  width: 100%;
  height: auto;
  aspect-ratio: 189 / 20;
}

@media (hover: hover) {
  .base-logo:hover {
    opacity: 0.85;
  }
}

.base-logo:focus-visible {
  outline: none;
  box-shadow: var(--focus-ring);
}
</style>
