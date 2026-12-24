<script setup lang="ts">
/**
 * Ödeme şablonu (docs/ARCHITECTURE.md §14): sade header (logo + "Güvenli Alışveriş" kilidi + destek telefonu),
 * <main id="main"> slotu ve sade footer (ödeme logoları + eğitim notu + yasal bağlantılar). Dikkat dağıtan menü/arama yoktur.
 * Header, Profilo'nun kompakt header'ı gibi tek satır ve tam genişliktir: yükseklik --header-height-compact (64 / 96px),
 * kenar boşluğu --container-wide-pad → logo x = 16 / 29.5 (768, akışkan kök) / 32 / 48 / 48, Profilo sepet sayfasıyla aynı.
 * Footer, ana footer'ın alt bölümü gibidir: <1600'de ortalı 50rem sütun, ≥1600'de 3rem kenar boşluğuyla sola yaslı.
 * Template katmanı: yalnızca yerleşim — veri çekmez.
 */
const phone = CUSTOMER_SERVICE_PHONE
const phoneHref = `tel:${phone.replace(/\s+/g, '')}`
</script>

<template>
  <div class="layout-checkout">
    <a href="#main" class="skip-link">İçeriğe geç</a>

    <header class="layout-checkout__header">
      <div class="layout-checkout__header-inner">
        <BaseLogo class="layout-checkout__logo" />

        <p class="layout-checkout__secure">
          <BaseIcon name="lock" size="1.25em" />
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
      <div class="layout-checkout__footer-inner">
        <ul class="layout-checkout__payments" aria-label="Kabul edilen kartlar">
          <li>
            <img src="/images/payment/visa.webp" alt="Visa" width="48" height="16" loading="lazy" decoding="async">
          </li>
          <li>
            <img src="/images/payment/mastercard.webp" alt="Mastercard" width="40" height="25" loading="lazy" decoding="async">
          </li>
        </ul>

        <div class="layout-checkout__bottom">
          <p class="layout-checkout__note">
            © 2026 Profilo Klon — Eğitim amaçlı demo; gerçek ödeme alınmaz, kart bilgisi saklanmaz.
          </p>

          <nav class="layout-checkout__legal" aria-label="Yasal bağlantılar">
            <NuxtLink to="/privacy" class="layout-checkout__link">Gizlilik ve KVKK</NuxtLink>
            <NuxtLink to="/terms" class="layout-checkout__link">Kullanım Koşulları</NuxtLink>
            <NuxtLink to="/returns" class="layout-checkout__link">İade Koşulları</NuxtLink>
            <NuxtLink to="/contact" class="layout-checkout__link">Bize Ulaşın</NuxtLink>
          </nav>
        </div>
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

/* ---- Header: ana header ile aynı alt çizgi (%70 açık mavi) ---- */
.layout-checkout__header {
  background: var(--color-surface);
  border-bottom: 1px solid var(--color-border-header);
}

.layout-checkout__header-inner {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  min-height: var(--header-height-compact);
  padding-inline: var(--container-wide-pad);
}

/* Logo ana header'la aynı genişlikte: mobil 140px, ≥720 180px (Profilo sepet: 140×32 / 180×40) */
.layout-checkout__header .layout-checkout__logo {
  --logo-width: 8.75rem;
}

/* Mobilde 12px: 140px logo, kilit etiketi ve 44px telefon düğmesi 343px'lik tek satıra sığar */
.layout-checkout__secure {
  display: inline-flex;
  align-items: center;
  gap: var(--space-1);
  color: var(--color-success-text);
  font-size: var(--fs-xs);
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

/* ---- Footer: ana footer'ın zemini, üst çizgisi ve alt bölümü (ödeme logoları · © · yasal bağlantılar) ---- */
.layout-checkout__footer {
  background: var(--color-surface-alt);
  border-top: 1px solid var(--color-border-blue);
}

.layout-checkout__footer-inner {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--space-6);
  padding: var(--space-12) var(--space-4);
  text-align: center;
}

.layout-checkout__payments {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: var(--space-4);
}

/* Ödeme logosu kutuları: ana footer ile aynı (52×34, açık mavi çerçeve) */
.layout-checkout__payments li {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 3.25rem;
  height: 2.125rem;
  background: var(--color-surface);
  border: 1px solid var(--color-border-soft);
  border-radius: var(--radius-sm);
}

.layout-checkout__payments img {
  width: auto;
  max-width: 2.5rem;
  height: auto;
  max-height: 1.375rem;
}

.layout-checkout__bottom {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--space-3);
  width: 100%;
  max-width: var(--container-content);
}

/* © satırı: ana footer'daki gibi 12px/16px koyu metin, %80 opaklık */
.layout-checkout__note {
  color: var(--color-text);
  font-size: var(--fs-xs);
  line-height: 1rem;
  opacity: 0.8;
}

/* Yasal bağlantılar: ana footer gibi 14/20, %40 turuncu alt çizgi. 44px satır, Profilo'nun 20px satır + 24px aralığıyla
   aynı adımı verir ve dokunma hedefini büyütür. */
.layout-checkout__legal {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0 var(--space-6);
}

.layout-checkout__link {
  display: inline-flex;
  align-items: center;
  min-height: 2.75rem;
  color: var(--color-text);
  font-size: var(--fs-sm);
  line-height: 1.25rem;
  text-decoration: underline;
  text-decoration-color: var(--color-link-underline);
  text-decoration-thickness: 0.03125rem;
  text-underline-offset: 0.5rem;
  transition:
    color var(--transition-profilo),
    opacity var(--transition-profilo),
    text-decoration-color var(--transition-profilo);
}

@media (hover: hover) {
  .layout-checkout__link:hover {
    color: var(--color-primary-dark);
    text-decoration-color: var(--color-primary-dark);
    opacity: 0.8;
  }
}

.layout-checkout__link:active {
  color: var(--color-primary-pressed);
  text-decoration-color: var(--color-primary-pressed);
  opacity: 0.65;
}

@media (min-width: 720px) {
  .layout-checkout__header-inner {
    gap: var(--space-6);
  }

  .layout-checkout__header .layout-checkout__logo {
    --logo-width: 11.25rem;
  }

  .layout-checkout__secure {
    gap: var(--space-2);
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
    padding: var(--space-16) var(--space-8);
  }

  .layout-checkout__legal {
    flex-direction: row;
    flex-wrap: wrap;
    justify-content: center;
  }
}

/* ≥1600: ana footer gibi 5rem / 3rem iç boşluk, içerik sola yaslı (2560'ta x=48) */
@media (min-width: 1600px) {
  .layout-checkout__footer-inner {
    align-items: flex-start;
    padding: var(--space-20) var(--space-12);
    text-align: start;
  }

  .layout-checkout__payments,
  .layout-checkout__legal {
    justify-content: flex-start;
  }

  .layout-checkout__bottom {
    align-items: flex-start;
  }
}
</style>
