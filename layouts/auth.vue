<script setup lang="ts">
/**
 * Kimlik doğrulama şablonu (docs/ARCHITECTURE.md §14) — Profilo'nun giriş sayfası (SingleKey ID) düzeni; ölçüm 375 / 768 /
 * 1024 / 1440 / 2560 px. Gerçek sayfanın tek kırılımı 768px'tir; klon projenin 720px kırılımını kullanır.
 *
 * - Mobil (< 720): üstte 64px lacivert degrade şerit (solda beyaz logo, sağda beyaz Profilo sekmesi 139×56), altında
 *   18px kenar boşluklu form sütunu (üstten 64px; içerik 55vh çizgisine yaslanır), en altta lacivert alt bilgi bloğu
 *   (ortalanmış, alt alta 12px bağlantılar + eğitim notu). Görsel yoktur.
 * - ≥ 720: solda 520px beyaz panel (sağ kenarı alt köşeden -3° eğik beyaz katmanla görselin üstüne taşar), panelin
 *   üstünde ortalı logo, kenarlardan 36px form sütunu (448px; üst 126 / alt 150px boşlukla dikeyde ortalı), sağda yaşam
 *   tarzı görseli (gövde boyunca; çerçevesi ekran yüksekliğinde ve yapışkan), görselin sağ üstünde 184×96 Profilo
 *   sekmesi (sağdan 50px) ve en altta tam genişlik 33px lacivert alt şerit (solda bağlantılar, sağda eğitim notu).
 * - Gerçek sayfadaki üçüncü taraf marka logosu ve "Tek giriş ile birçok marka" bloğu bilerek çizilmez.
 * Template katmanı: yalnızca yerleşim — veri çekmez.
 */
</script>

<template>
  <div class="layout-auth">
    <a href="#main" class="skip-link">İçeriğe geç</a>

    <!-- Mobilde lacivert şerit; ≥720 saydam, panelin ve görselin üstünde (logo panelde ortalı, sekme sağ üstte) -->
    <header class="layout-auth__header">
      <div class="layout-auth__brand">
        <BaseLogo class="layout-auth__logo" />
      </div>
      <span class="layout-auth__partner" aria-hidden="true">
        <img
          class="layout-auth__partner-logo"
          src="/images/profilo-logo.svg"
          alt=""
          width="112"
          height="12"
          decoding="async"
        >
        <span class="layout-auth__partner-tagline">dayanıklı ev aletleri</span>
      </span>
    </header>

    <div class="layout-auth__body">
      <div class="layout-auth__panel">
        <main id="main" class="layout-auth__main" tabindex="-1">
          <div class="layout-auth__content">
            <slot />
          </div>
        </main>
      </div>

      <!--
        ≥ 720px: büyük yaşam tarzı görseli sayfanın LCP öğesidir → hemen ve yüksek öncelikle yüklenir.
        Daha dar ekranlarda kap gizlidir; <picture> orada 1×1 saydam yer tutucuyu seçer, görsel hiç indirilmez.
      -->
      <div class="layout-auth__visual" aria-hidden="true">
        <picture class="layout-auth__frame">
          <source media="(min-width: 720px)" srcset="/images/banners/giris-arka-plan.webp" width="1920" height="1441">
          <img
            class="layout-auth__image"
            src="data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7"
            alt=""
            width="1920"
            height="1441"
            fetchpriority="high"
            decoding="async"
          >
        </picture>
      </div>
    </div>

    <footer class="layout-auth__footer">
      <nav class="layout-auth__nav" aria-label="Alt bilgi bağlantıları">
        <ul class="layout-auth__links">
          <li><NuxtLink to="/" class="layout-auth__link">Ana sayfaya dön</NuxtLink></li>
          <li><NuxtLink to="/privacy" class="layout-auth__link">Gizlilik</NuxtLink></li>
          <li><NuxtLink to="/terms" class="layout-auth__link">Koşullar</NuxtLink></li>
        </ul>
      </nav>
      <p class="layout-auth__note">Eğitim amaçlı demo — gerçek hesap bilgisi girmeyin.</p>
    </footer>
  </div>
</template>

<style scoped>
/* Sayfa: [üst şerit] + [gövde (panel + görsel)] + [alt bilgi] dikey sütun; içerik kısaysa alt bilgi ekranın altına oturur */
.layout-auth {
  --auth-header-height: 4rem; /* mobil lacivert şerit 64px */
  --auth-bar-height: 2.0625rem; /* ≥720 alt şerit 33px */
  /* SingleKey ID şeridinin Material gölgesi (1 dp): Profilo sekmesinin altında */
  --auth-tab-shadow:
    0 1px 1px color-mix(in srgb, var(--color-text) 14%, transparent),
    0 2px 1px -1px color-mix(in srgb, var(--color-text) 12%, transparent),
    0 1px 3px color-mix(in srgb, var(--color-text) 20%, transparent);

  display: flex;
  flex-direction: column;
  min-height: 100vh;
  min-height: 100dvh;
  background: var(--color-surface);
}

/* ── Üst şerit (mobil): 45° lacivert degrade (#0f1b46 → ≈#124579), logo solda dikeyde ortalı, sekme sağda ── */
.layout-auth__header {
  display: flex;
  flex-shrink: 0;
  align-items: flex-start;
  justify-content: space-between;
  height: var(--auth-header-height);
  background: linear-gradient(
    45deg,
    var(--color-navy),
    var(--color-navy-light)
  );
}

.layout-auth__brand {
  display: flex;
  align-items: center;
  height: 100%;
  padding-inline: var(--space-4);
}

.layout-auth__header .layout-auth__logo {
  --logo-width: 7.5rem;
  color: var(--color-text-inverse);
}

/* Profilo sekmesi: beyaz, alt köşeleri yuvarlak, 1 dp gölge; içinde logo + turuncu çizgi + "dayanıklı ev aletleri" */
.layout-auth__partner {
  display: flex;
  flex-direction: column;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
  gap: var(--space-1);
  width: 8.6875rem;
  height: 3.5rem;
  margin-right: var(--space-4);
  padding: var(--space-2) var(--space-4);
  background: var(--color-surface);
  border-radius: 0 0 var(--radius-sm) var(--radius-sm);
  box-shadow: var(--auth-tab-shadow);
}

.layout-auth__partner-logo {
  width: 5rem;
  height: auto;
}

.layout-auth__partner-tagline {
  width: 5rem;
  padding-top: 0.125rem;
  border-top: 1px solid var(--color-primary);
  color: var(--color-brand);
  font-size: 0.4375rem;
  line-height: 1;
  text-align: center;
  white-space: nowrap;
}

/* ── Gövde ── */
.layout-auth__body {
  display: flex;
  flex: 1 0 auto;
  min-width: 0;
}

/* Mobil panel: şeritle birlikte en az 90vh (gerçek sayfa); kısa formlarda alt bilgi ekranın alt kısmında kalır */
.layout-auth__panel {
  display: flex;
  flex-direction: column;
  flex: 1 1 auto;
  width: 100%;
  min-width: 0;
  min-height: calc(90vh - var(--auth-header-height));
}

/* Form sütunu: şeridin 64px altından başlar, 55vh çizgisine yaslanır (gerçek sayfa: justify-content flex-end) */
.layout-auth__main {
  display: flex;
  flex-direction: column;
  justify-content: flex-end;
  min-height: calc(55vh - var(--auth-header-height));
  padding: var(--auth-header-height) 1.125rem var(--space-12);
}

.layout-auth__main:focus {
  outline: none;
  box-shadow: none;
}

.layout-auth__content {
  width: 100%;
  min-width: 0;
}

.layout-auth__visual {
  display: none;
}

/* ── Alt bilgi (mobil): lacivert blok, ortalanmış alt alta 12px / 28px beyaz bağlantılar, altta eğitim notu ── */
.layout-auth__footer {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 1.5625rem var(--space-4) var(--space-6);
  background: var(--color-navy);
  color: var(--color-text-inverse);
  font-size: var(--fs-xs);
  line-height: 1.75rem;
  letter-spacing: 0.03125rem;
}

.layout-auth__links {
  display: flex;
  flex-direction: column;
  align-items: center;
}

.layout-auth__links li {
  line-height: 1.8125rem;
}

.layout-auth__link {
  color: var(--color-text-inverse);
}

.layout-auth__link:hover {
  text-decoration: underline;
}

.layout-auth__note {
  margin-top: var(--space-2);
  text-align: center;
}

/* ── ≥ 720: 520px eğik panel + görsel + 33px alt şerit (gerçek sayfa ≥768'de; 1440 ve 2560'ta aynı) ── */
@media (min-width: 720px) {
  /* Şerit saydamlaşır ve sayfanın üstüne biner: logo 520px panelde ortalı (merkez y≈65), sekme sağdan 50px */
  .layout-auth__header {
    position: absolute;
    inset: 0 0 auto;
    z-index: 2;
    height: 6rem;
    background: none;
  }

  .layout-auth__brand {
    justify-content: center;
    width: 32.5rem;
    height: 6.25rem;
    margin-top: 0.9375rem;
    padding-inline: 0;
  }

  .layout-auth__header .layout-auth__logo {
    --logo-width: 11.875rem;
    color: var(--color-brand);
  }

  .layout-auth__partner {
    gap: var(--space-2);
    width: 11.5rem;
    height: 6rem;
    margin-right: 3.125rem;
    padding: var(--space-4);
  }

  .layout-auth__partner-logo,
  .layout-auth__partner-tagline {
    width: 7rem;
  }

  .layout-auth__partner-tagline {
    padding-top: var(--space-1);
    font-size: 0.5625rem;
  }

  /* 520px panel; z-index ile eğik kenar katmanı görselin üstünde kalır */
  .layout-auth__panel {
    position: relative;
    z-index: 1;
    flex: 0 0 auto;
    width: 32.5rem;
    min-height: 0;
    background: var(--color-surface);
  }

  /* Eğik sağ kenar: alt sağ köşe sabit, -3° eğimle üst kenar görselin üstüne taşar (SingleKey ID ile aynı) */
  .layout-auth__panel::before {
    content: '';
    position: absolute;
    inset: 0;
    z-index: -1;
    background: var(--color-surface);
    transform: skewX(-3deg);
    transform-origin: 100% 100%;
  }

  /* Form sütunu: kenarlardan 36px (448px), üst 126 / alt 150px boşlukla dikeyde ortalı */
  .layout-auth__main {
    flex: 1 0 auto;
    justify-content: center;
    min-height: 0;
    padding: 7.875rem 2.25rem 9.375rem;
  }

  .layout-auth__content {
    max-width: 28rem;
  }

  /*
    Görsel sütunu gövdenin tüm yüksekliğini kaplar (gerçek sayfada görsel sağ paneli "cover" ile doldurur).
    contain: size → içindeki ekran yüksekliğindeki çerçeve sütunun (dolayısıyla gövdenin) yüksekliğini büyütmez; yükseklik
    yalnız panelden/gövdeden gelir.
  */
  .layout-auth__visual {
    display: block;
    flex: 1 1 auto;
    min-width: 0;
    background: var(--color-surface-alt);
    contain: size;
  }

  /*
    Çerçeve ekran yüksekliğinde ve yapışkan: kısa formlarda gövdeye (ekran − alt şerit) sığar; uzun formlarda (kayıt)
    kaydırma boyunca ekranda kalır, sayfa sonunda alt şeridin üstünde durur — sağ tarafta boş şerit kalmaz.
  */
  .layout-auth__frame {
    position: sticky;
    top: 0;
    display: block;
    height: 100vh;
    height: 100dvh;
    max-height: 100%;
    overflow: hidden;
  }

  .layout-auth__image {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    object-fit: cover;
    object-position: center;
  }

  /* Alt bilgi → tam genişlik 33px lacivert şerit: solda bağlantılar (32px aralık), sağda eğitim notu */
  .layout-auth__footer {
    flex-direction: row;
    gap: 0 2rem;
    min-height: var(--auth-bar-height);
    padding: 0 1.875rem;
  }

  .layout-auth__links {
    flex-direction: row;
    flex-wrap: wrap;
    gap: 0 2rem;
    margin-block: 0.125rem;
  }

  .layout-auth__note {
    margin: 0 0 0 auto;
    white-space: nowrap;
  }
}
</style>
