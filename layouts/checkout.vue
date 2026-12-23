<script setup lang="ts">
/**
 * Ödeme şablonu (docs/ARCHITECTURE.md §14): sade header (logo + "Güvenli Alışveriş" kilidi + destek telefonu),
 * <main id="main"> slotu ve sade footer (yasal bağlantılar + ödeme logoları + eğitim notu).
 * Dikkat dağıtan menü/arama yoktur. Template katmanı: yalnızca yerleşim — veri çekmez.
 */
const phone = CUSTOMER_SERVICE_PHONE
const phoneHref = `tel:${phone.replace(/\s+/g, '')}`
</script>

<template>
  <div class="layout-checkout">
    <a href="#main" class="skip-link">İçeriğe geç</a>

    <header class="layout-checkout__header">
      <div class="container-wide layout-checkout__header-inner">
        <BaseLogo class="layout-checkout__logo" />

        <p class="layout-checkout__secure">
          <BaseIcon name="lock" :size="20" />
          <span>Güvenli Alışveriş</span>
        </p>

        <a :href="phoneHref" class="layout-checkout__phone" :aria-label="`Müşteri hizmetleri: ${phone}`">
          <BaseIcon name="headset" :size="22" />
          <span class="layout-checkout__phone-text">
            <span class="layout-checkout__phone-label">Yardım mı lazım?</span>
            <span class="layout-checkout__phone-number">{{ phone }}</span>
          </span>
        </a>
      </div>
    </header>

    <main id="main" class="layout-checkout__main" tabindex="-1">
      <slot />
    </main>

    <footer class="layout-checkout__footer">
      <div class="container-wide layout-checkout__footer-inner">
        <nav class="layout-checkout__legal" aria-label="Yasal bağlantılar">
          <NuxtLink to="/privacy" class="layout-checkout__link">Gizlilik ve KVKK</NuxtLink>
          <NuxtLink to="/terms" class="layout-checkout__link">Kullanım Koşulları</NuxtLink>
          <NuxtLink to="/returns" class="layout-checkout__link">İade Koşulları</NuxtLink>
          <NuxtLink to="/contact" class="layout-checkout__link">Bize Ulaşın</NuxtLink>
        </nav>

        <ul class="layout-checkout__payments" aria-label="Kabul edilen kartlar">
          <li>
            <img src="/images/payment/visa.webp" alt="Visa" width="48" height="16" loading="lazy" decoding="async">
          </li>
          <li>
            <img src="/images/payment/mastercard.webp" alt="Mastercard" width="40" height="25" loading="lazy" decoding="async">
          </li>
        </ul>

        <p class="layout-checkout__note">
          © 2026 Profilo Klon — Eğitim amaçlı demo; gerçek ödeme alınmaz, kart bilgisi saklanmaz.
        </p>
      </div>
    </footer>
  </div>
</template>

<style scoped>
.layout-checkout {
  display: flex;
  flex-direction: column;
  min-height: 100vh;
  min-height: 100dvh;
  background: var(--color-surface-alt);
}

/* ---- Header ---- */
.layout-checkout__header {
  background: var(--color-surface);
  border-bottom: 1px solid var(--color-border);
}

.layout-checkout__header-inner {
  display: flex;
  align-items: center;
  gap: var(--space-3) var(--space-4);
  min-height: 4rem;
}

.layout-checkout__header .layout-checkout__logo {
  --logo-width: 7.5rem;
}

.layout-checkout__secure {
  display: inline-flex;
  align-items: center;
  gap: var(--space-2);
  color: var(--color-success-text);
  font-size: var(--fs-sm);
  font-weight: var(--fw-semibold);
  white-space: nowrap;
}

.layout-checkout__phone {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: var(--space-2);
  min-width: 2.75rem;
  min-height: 2.75rem;
  margin-left: auto;
  color: var(--color-brand);
  border-radius: var(--radius-sm);
}

.layout-checkout__phone-text {
  display: none;
}

.layout-checkout__phone-label {
  color: var(--color-text-secondary);
  font-size: var(--fs-xs);
}

.layout-checkout__phone-number {
  font-weight: var(--fw-semibold);
}

/* ---- İçerik ---- */
.layout-checkout__main {
  flex: 1 0 auto;
  min-width: 0;
}

.layout-checkout__main:focus {
  outline: none;
  box-shadow: none;
}

/* ---- Footer ---- */
.layout-checkout__footer {
  background: var(--color-surface-footer);
  border-top: 1px solid var(--color-border);
  font-size: var(--fs-sm);
}

.layout-checkout__footer-inner {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
  padding-block: var(--space-5);
}

.layout-checkout__legal {
  display: flex;
  flex-wrap: wrap;
  gap: 0 var(--space-5);
}

.layout-checkout__link {
  display: inline-flex;
  align-items: center;
  min-height: 2.75rem;
  color: var(--color-text-secondary);
}

@media (hover: hover) {
  .layout-checkout__link:hover {
    color: var(--color-brand);
    text-decoration: underline;
  }
}

.layout-checkout__payments {
  display: flex;
  align-items: center;
  gap: var(--space-3);
}

.layout-checkout__payments li {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  height: 2rem;
  padding: var(--space-1) var(--space-2);
  background: var(--color-surface);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-sm);
}

.layout-checkout__payments img {
  width: auto;
  height: 1.125rem;
}

.layout-checkout__note {
  color: var(--color-text-muted);
  font-size: var(--fs-xs);
}

@media (min-width: 720px) {
  .layout-checkout__header-inner {
    min-height: 4.5rem;
    gap: var(--space-6);
  }

  .layout-checkout__header .layout-checkout__logo {
    --logo-width: 10rem;
  }

  .layout-checkout__secure {
    padding-left: var(--space-6);
    border-left: 1px solid var(--color-border);
    font-size: var(--fs-md);
  }

  .layout-checkout__phone {
    justify-content: flex-start;
  }

  .layout-checkout__phone-text {
    display: flex;
    flex-direction: column;
    line-height: var(--lh-tight);
  }

  .layout-checkout__footer-inner {
    flex-direction: row;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
  }

  .layout-checkout__note {
    flex-basis: 100%;
  }
}
</style>
