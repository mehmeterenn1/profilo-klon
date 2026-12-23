<script setup lang="ts">
/**
 * Bilgi sayfaları şablonu (docs/ARCHITECTURE.md §14) — Profilo'nun bilgi sayfaları gibi tek sütun:
 * AppHeader → (yalnız 1200px altında) "Bu bölümde" açılır listesi (InfoSidebar) → `<main id="main">`:
 * `.prose` içerik slotu + sayfa sonunda tam genişlikte 4'lü bilgi kartları (InfoCardsSection) → AppFooter.
 * - Kapsayıcı `.container-wide`: 1440'ta içerik x=68–1372 (1304px), Profilo ile aynı kenar.
 * - Sayfa tam genişlik kahraman görseliyle (InfoHero) başlıyorsa `definePageMeta({ layout: 'info', infoHero: true })`:
 *   açılır liste çizilmez ve üst boşluk kalkar → görsel doğrudan header'ın altına oturur.
 * - `<main>` `overflow-x: clip`: 100vw genişliğindeki bölümler yatay kaydırma çubuğu açmaz (`clip` kaydırma kabı
 *   oluşturmaz; içerideki `position: sticky` öğeler çalışmaya devam eder).
 * Template katmanı: yalnızca yerleşim — veri çekmez.
 */
import { computed } from 'vue'

const route = useRoute()
const hasHero = computed(() => route.meta.infoHero === true)
</script>

<template>
  <div class="layout-info">
    <a href="#main" class="skip-link">İçeriğe geç</a>
    <AppHeader />

    <div v-if="!hasHero" class="container-wide layout-info__nav">
      <InfoSidebar />
    </div>

    <main id="main" class="layout-info__main" :class="{ 'layout-info__main--hero': hasHero }" tabindex="-1">
      <div class="container-wide layout-info__content prose">
        <slot />
      </div>

      <div class="container-wide layout-info__cards">
        <InfoCardsSection />
      </div>
    </main>

    <AppFooter />
  </div>
</template>

<style scoped>
.layout-info {
  display: flex;
  flex-direction: column;
  min-height: 100vh;
  min-height: 100dvh;
}

.layout-info__nav {
  padding-top: var(--space-4);
}

.layout-info__main {
  flex: 1 0 auto;
  min-width: 0;
  overflow-x: clip;
  padding-bottom: var(--space-12);
}

.layout-info__main:focus {
  outline: none;
  box-shadow: none;
}

.layout-info__content {
  min-width: 0;
  padding-top: var(--space-6);
}

.layout-info__main--hero .layout-info__content {
  padding-top: 0;
}

.layout-info__cards {
  margin-top: var(--space-12);
}

@media (min-width: 720px) {
  .layout-info__nav {
    padding-top: var(--space-6);
  }

  .layout-info__main {
    padding-bottom: var(--space-16);
  }

  .layout-info__content {
    padding-top: var(--space-8);
  }

  .layout-info__cards {
    margin-top: var(--space-16);
  }
}

/* Masaüstü: Profilo gibi yan menüsüz tek sütun (bölüm gezintisi header menüsü, içerik kırıntısı ve footer'dadır) */
@media (min-width: 1200px) {
  .layout-info__nav {
    display: none;
  }

  .layout-info__main {
    padding-bottom: var(--space-20);
  }

  .layout-info__content {
    padding-top: var(--space-10);
  }

  .layout-info__cards {
    margin-top: var(--space-20);
  }
}
</style>
