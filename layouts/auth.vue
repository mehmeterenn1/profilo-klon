<script setup lang="ts">
/**
 * Kimlik doğrulama şablonu (docs/ARCHITECTURE.md §14) — SingleKey ID benzeri bölünmüş ekran:
 * sol beyaz panel (logo, ortada form slotu, altta yasal bağlantılar + "Ana sayfaya dön"),
 * sağda ≥1200px'te büyük yaşam tarzı görseli. Mobil/tablette yalnız panel.
 * Template katmanı: yalnızca yerleşim — veri çekmez.
 */
</script>

<template>
  <div class="layout-auth">
    <a href="#main" class="skip-link">İçeriğe geç</a>

    <div class="layout-auth__panel">
      <header class="layout-auth__header">
        <BaseLogo size="lg" />
      </header>

      <main id="main" class="layout-auth__main" tabindex="-1">
        <div class="layout-auth__content">
          <slot />
        </div>
      </main>

      <footer class="layout-auth__footer">
        <NuxtLink to="/" class="layout-auth__home">
          <BaseIcon name="arrow-left" :size="18" />
          <span>Ana sayfaya dön</span>
        </NuxtLink>
        <nav class="layout-auth__legal" aria-label="Yasal bağlantılar">
          <NuxtLink to="/privacy" class="layout-auth__legal-link">Gizlilik</NuxtLink>
          <NuxtLink to="/terms" class="layout-auth__legal-link">Koşullar</NuxtLink>
        </nav>
        <p class="layout-auth__note">Eğitim amaçlı demo — gerçek hesap bilgisi girmeyin.</p>
      </footer>
    </div>

    <!--
      ≥ 1200px: büyük yaşam tarzı görseli sayfanın LCP öğesidir → hemen ve yüksek öncelikle yüklenir.
      Daha dar ekranlarda kap gizlidir; <picture> orada 1×1 saydam yer tutucuyu seçer, görsel hiç indirilmez.
    -->
    <div class="layout-auth__visual" aria-hidden="true">
      <picture>
        <source media="(min-width: 1200px)" srcset="/images/lifestyle/camasir-1.webp" width="800" height="450">
        <img
          class="layout-auth__image"
          src="data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7"
          alt=""
          width="800"
          height="450"
          fetchpriority="high"
          decoding="async"
        >
      </picture>
    </div>
  </div>
</template>

<style scoped>
.layout-auth {
  display: flex;
  min-height: 100vh;
  min-height: 100dvh;
  background: var(--color-surface);
}

.layout-auth__panel {
  display: flex;
  flex-direction: column;
  flex: 1 1 auto;
  width: 100%;
  min-width: 0;
  padding: var(--space-6) var(--gutter) var(--space-5);
}

.layout-auth__header {
  display: flex;
  align-items: center;
  min-height: 2.75rem;
}

.layout-auth__main {
  display: flex;
  flex: 1 0 auto;
  align-items: flex-start;
  justify-content: center;
  padding-block: var(--space-8) var(--space-10);
}

.layout-auth__main:focus {
  outline: none;
  box-shadow: none;
}

.layout-auth__content {
  width: 100%;
  max-width: 26.5rem;
}

.layout-auth__footer {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-2) var(--space-4);
  padding-top: var(--space-4);
  border-top: 1px solid var(--color-border);
  font-size: var(--fs-sm);
}

.layout-auth__home {
  display: inline-flex;
  align-items: center;
  gap: var(--space-2);
  min-height: 2.75rem;
  color: var(--color-brand);
  font-weight: var(--fw-semibold);
}

.layout-auth__legal {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-4);
}

.layout-auth__legal-link {
  display: inline-flex;
  align-items: center;
  min-height: 2.75rem;
  color: var(--color-text-secondary);
}

.layout-auth__note {
  flex-basis: 100%;
  color: var(--color-text-muted);
  font-size: var(--fs-xs);
}

@media (hover: hover) {
  .layout-auth__home:hover,
  .layout-auth__legal-link:hover {
    text-decoration: underline;
  }
}

.layout-auth__visual {
  display: none;
}

@media (min-width: 720px) {
  .layout-auth__panel {
    padding: var(--space-8) var(--space-12) var(--space-6);
  }

  .layout-auth__main {
    align-items: center;
    padding-block: var(--space-12);
  }
}

@media (min-width: 1200px) {
  .layout-auth__panel {
    flex: 0 0 auto;
    width: min(40rem, 44%);
    padding-inline: var(--space-16);
  }

  /* Uzun formlarda (kayıt) görsel ekranda kalır */
  .layout-auth__visual {
    position: sticky;
    top: 0;
    display: block;
    flex: 1 1 auto;
    align-self: flex-start;
    min-width: 0;
    height: 100vh;
    height: 100dvh;
    background: var(--color-surface-alt);
  }

  .layout-auth__image {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    object-fit: cover;
    object-position: center;
  }
}
</style>
