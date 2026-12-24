<script setup lang="ts">
/**
 * AppFooter — Profilo alt bilgi alanı (docs/ARCHITECTURE.md §6.1, §13.3).
 *
 * Profilo yerleşimi (<1600): tek, ortalanmış sütun (en çok 50rem) — üretici/ithalatçı bilgisi (genel ifade, gerçek
 * adres/telefon yok) + sosyal medya → 4 bağlantı grubu akordeon olarak (AccordionItem; 48px satırlar, her satırın
 * üstünde ve sonuncunun altında ince çizgi) → sayfa yolu (yalnız listeleme sayfaları) → ödeme logoları → © + yasal
 * bağlantılar. Bölümler arası 3rem (≥720 4rem); iç boşluk 3rem 1rem (≥720 4rem 2rem).
 * ≥1600 (Profilo'nun geniş kırılımı): tam genişlik satır düzeni — solda 28rem üretici bilgisi (sola yaslı), sağda
 * 4 bağlantı sütunu (en çok 72.5rem, 3rem aralık); altta sola yaslı yol, ödeme logoları ve © + yasal satırı.
 *
 * - Bağlantı grupları Profilo'daki başlık ve sırayla (yalnız klonda karşılığı olan sayfalar): Ürün Kategorileri,
 *   Online Satış, Müşteri Hizmetleri, Profilo Dünyası. Akordeon/sütun seçimi CSS ile (hidrasyon farkı yok).
 * - "Başa dön" düğmesi (BackToTop `placement="footer"`) footer'ın üst kenarına oturur.
 * - Sayfa yolu: sayfa `useFooterBreadcrumb()` ile bildirir; yalnız istemcide çizilir (<ClientOnly>). ≥1200 tam yol
 *   (Breadcrumb `variant="footer"`), daha darda yalnız bir üst seviyeye dönüş bağlantısı (`variant="compact"`).
 * - © satırı eğitim amaçlı klon notunu taşır. Yasal satır Profilo'daki 7 bağlantı ve sırayla; karşılığı olmayanlar
 *   klondaki en yakın bölüme gider (Sorumlu Firma → /privacy#veri-sorumlusu, Gizlilik ve Çerez Politikaları →
 *   /privacy#cerez-politikasi — oradaki "Çerez tercihlerimi değiştir" çerez bandını yeniden açar —, Yasal → /terms#sorumluluk).
 * - Bağlantılar `prefetch-on="interaction"`: rota parçası / `_payload.json` önyüklemesi üzerine gelince ya da
 *   odaklanınca yapılır (her sayfada gereksiz istek yığılmasın).
 */
interface FooterLink {
  label: string
  to: string
}

interface FooterColumn {
  id: string
  title: string
  links: FooterLink[]
}

/** Profilo footer grupları (sıra ve başlıklar referanstan; hedefler klondaki karşılık gelen sayfalar) */
const COLUMNS: readonly FooterColumn[] = [
  {
    id: 'footer-kategoriler',
    title: 'Ürün Kategorileri',
    links: [
      { label: 'Kampanyalar', to: '/campaigns' },
      { label: 'Satın Alma Rehberleri', to: '/buying-guides' },
      { label: 'Beyaz Eşya', to: '/category/beyaz-esya' },
      { label: 'Ankastre', to: '/category/ankastre' },
      { label: 'Home Connect', to: '/brand/home-connect' },
    ],
  },
  {
    id: 'footer-online-satis',
    title: 'Online Satış',
    links: [
      { label: 'Benim Profilom', to: '/account' },
      { label: 'Siparişlerim', to: '/account/orders' },
      { label: 'Ödeme Seçenekleri', to: '/payment-options' },
      { label: 'Kargo ve Teslimat', to: '/shipping' },
      { label: 'Garanti Koşulları', to: '/warranty' },
      { label: 'İade Koşulları', to: '/returns' },
      { label: 'Sıkça Sorulan Sorular', to: '/faq' },
    ],
  },
  {
    id: 'footer-musteri-hizmetleri',
    title: 'Müşteri Hizmetleri',
    links: [
      { label: 'Bize Ulaşın', to: '/contact' },
      { label: 'Yetkili Satıcılar', to: '/stores' },
      { label: 'Sıkça Sorulan Sorular', to: '/faq' },
      { label: 'Servis Hizmetlerimiz', to: '/services' },
      { label: 'Garanti Uygulamaları', to: '/warranty' },
      { label: 'Onarım Takibi', to: '/repair' },
      { label: 'Temizlik ve Bakım Ürünleri', to: '/category/temizlik-bakim' },
    ],
  },
  {
    id: 'footer-profilo-dunyasi',
    title: 'Profilo Dünyası',
    links: [
      { label: 'Tarihçemiz', to: '/about' },
      { label: 'Üyelik Avantajları', to: '/member-benefits' },
      { label: 'Müşteri Memnuniyeti Politikası', to: '/customer-satisfaction' },
      { label: 'Ürün Güvenlik Açığı Bildirimi', to: '/product-security' },
      { label: 'XXL Seri', to: '/brand/xxl-seri' },
      { label: 'Yıkama & Kurutma Serisi', to: '/brand/yikama-kurutma' },
    ],
  },
]

/** Profilo yasal satırı (aynı etiket ve sıra) */
const LEGAL_LINKS: readonly FooterLink[] = [
  { label: 'Sorumlu Firma', to: '/privacy#veri-sorumlusu' },
  { label: 'Kullanım Koşulları ve İletişim', to: '/terms' },
  { label: 'Kişisel Verilerin Korunması ve İşlenmesi Politikası', to: '/privacy' },
  { label: 'Müşteri Memnuniyeti', to: '/customer-satisfaction' },
  { label: 'Gizlilik ve Çerez Politikaları', to: '/privacy#cerez-politikasi' },
  { label: 'Yasal', to: '/terms#sorumluluk' },
  { label: 'Satış Sonrası Hizmetler Hüküm ve Koşulları', to: '/after-sales-terms' },
]

const breadcrumbItems = useFooterBreadcrumbItems()
</script>

<template>
  <footer class="app-footer">
    <BackToTop placement="footer" />
    <div class="app-footer__inner">
      <div class="app-footer__top">
        <!-- Üretici / ithalatçı bilgisi + sosyal medya -->
        <div class="app-footer__maker">
          <div class="app-footer__maker-copy">
            <p class="app-footer__maker-title">İmalatçı / İthalatçı Firma: Profilo markasının üreticisi ve ithalatçısı</p>
            <p class="app-footer__maker-text">
              Profilo markalı ürünlerin imalatçı ve ithalatçı firma bilgileri ürün etiketinde ve garanti belgesinde
              yer alır. Bu eğitim projesinde gerçek firma adresi ve iletişim bilgisi paylaşılmaz.
            </p>
          </div>
          <SocialLinks variant="muted" class="app-footer__social" />
        </div>

        <!-- <1600px: akordeon (Profilo) -->
        <div class="app-footer__accordions">
          <AccordionItem
            v-for="column in COLUMNS"
            :key="column.id"
            :title="column.title"
            :heading-level="2"
            class="app-footer__accordion"
          >
            <ul class="app-footer__links">
              <li v-for="link in column.links" :key="link.to">
                <NuxtLink :to="link.to" prefetch-on="interaction" class="app-footer__link">{{ link.label }}</NuxtLink>
              </li>
            </ul>
          </AccordionItem>
        </div>

        <!-- ≥1600px: sütunlar -->
        <div class="app-footer__columns">
          <section
            v-for="column in COLUMNS"
            :key="column.id"
            class="app-footer__column"
            :aria-labelledby="`${column.id}-title`"
          >
            <h2 :id="`${column.id}-title`" class="app-footer__column-title">{{ column.title }}</h2>
            <ul class="app-footer__links">
              <li v-for="link in column.links" :key="link.to">
                <NuxtLink :to="link.to" prefetch-on="interaction" class="app-footer__link">{{ link.label }}</NuxtLink>
              </li>
            </ul>
          </section>
        </div>
      </div>

      <!-- Sayfa yolu (listeleme sayfaları; yalnız istemcide) -->
      <ClientOnly>
        <div v-if="breadcrumbItems.length > 0" class="app-footer__breadcrumb">
          <Breadcrumb :items="breadcrumbItems" variant="footer" class="app-footer__breadcrumb-full" />
          <Breadcrumb :items="breadcrumbItems" variant="compact" class="app-footer__breadcrumb-compact" />
        </div>
      </ClientOnly>

      <!-- Ödeme logoları -->
      <ul class="app-footer__payments" aria-label="Kabul edilen kartlar">
        <li class="app-footer__payment">
          <img src="/images/payment/visa.webp" alt="Visa" width="48" height="16" loading="lazy" decoding="async">
        </li>
        <li class="app-footer__payment">
          <img src="/images/payment/mastercard.webp" alt="Mastercard" width="40" height="25" loading="lazy" decoding="async">
        </li>
      </ul>

      <!-- © + yasal bağlantılar -->
      <div class="app-footer__bottom">
        <p class="app-footer__copyright">© 2026 Profilo Klon — eğitim amaçlıdır, ticari değildir.</p>
        <ul class="app-footer__legal" aria-label="Yasal bağlantılar">
          <li v-for="link in LEGAL_LINKS" :key="link.label">
            <NuxtLink :to="link.to" prefetch-on="interaction" class="app-footer__legal-link">{{ link.label }}</NuxtLink>
          </li>
        </ul>
      </div>
    </div>
  </footer>
</template>

<style scoped>
.app-footer {
  /* "Başa dön" düğmesi (BackToTop placement="footer") üst kenara göre konumlanır */
  position: relative;
  border-top: 1px solid var(--color-border-blue);
  background: var(--color-surface-alt);
  color: var(--color-text);
}

/* Profilo: ortalanmış sütun, bölümler arası 3rem (≥720 4rem, ≥1600 5rem) */
.app-footer__inner {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--space-12);
  padding: var(--space-12) var(--space-4);
}

.app-footer__top {
  display: flex;
  flex-direction: column;
  gap: var(--space-12);
  width: 100%;
  max-width: var(--container-content);
}

/* ---- Üretici bilgisi (Profilo: en çok 28rem; başlık → metin 0.5rem, metin → sosyal 1.5rem) ---- */
.app-footer__maker {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--space-6);
  width: 100%;
  max-width: 28rem;
  margin-inline: auto;
  text-align: center;
}

.app-footer__maker-copy {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
}

.app-footer__maker-title {
  font-size: var(--fs-lg);
  font-weight: var(--fw-semibold);
  line-height: 1.75rem;
}

/* Profilo: koyu metin %80 opaklık, 14px/20px (≥1600 16px/24px) */
.app-footer__maker-text {
  color: var(--color-text);
  font-size: var(--fs-sm);
  line-height: 1.25rem;
  opacity: 0.8;
}

/* Profilo: 24px simgeler 28px'lik satırda (bağlantılar satır içi kutu yüksekliğinde) */
.app-footer__social {
  align-items: flex-start;
  justify-content: center;
  min-height: 1.75rem;
}

.app-footer .app-footer__social :deep(.social-links__link) {
  color: var(--color-text);
}

/* ---- Bağlantılar (Profilo metin bağlantısı): koyu metin, %40 turuncu ince alt çizgi (0.5rem aşağıda);
   hover #d36200 + %80, basılı #ba5700 + %65 opaklık — akordeon, sütun ve yasal satırda aynı ---- */
.app-footer__links {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
  font-size: var(--fs-sm);
  line-height: 1.25rem;
}

.app-footer__link,
.app-footer__legal-link {
  display: inline;
  padding: 0;
  color: var(--color-text);
  font-size: var(--fs-sm);
  line-height: 1.25rem;
  text-align: inherit;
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
  .app-footer__link:hover,
  .app-footer__legal-link:hover {
    color: var(--color-primary-dark);
    text-decoration-color: var(--color-primary-dark);
    opacity: 0.8;
  }
}

.app-footer__link:active,
.app-footer__legal-link:active {
  color: var(--color-primary-pressed);
  text-decoration-color: var(--color-primary-pressed);
  opacity: 0.65;
}

/* ---- Akordeon (<1600; Profilo: her genişlikte 48px satır, 16px/24px başlık, 20px turuncu ok) ---- */
.app-footer__accordions {
  width: 100%;
  border-top: 1px solid var(--color-border-soft);
}

.app-footer__accordions :deep(.accordion-item__heading) {
  font-size: var(--fs-md);
  line-height: 1.5rem;
}

.app-footer__accordions :deep(.accordion-item__trigger) {
  gap: var(--space-4);
  padding-block: var(--space-3);
}

.app-footer__accordions :deep(.accordion-item__icon) {
  width: 1.25rem;
  height: 1.25rem;
  font-size: 1.25rem;
}

.app-footer__accordions :deep(.accordion-item__content) {
  padding-bottom: var(--space-3);
}

@media (hover: hover) {
  .app-footer__accordions :deep(.accordion-item__trigger:hover) {
    padding-left: 0.375rem;
  }
}

/* Sütunlar yalnız ≥1600 */
.app-footer__columns {
  display: none;
}

/* ---- Sayfa yolu: <1200 üst seviyeye dönüş, ≥1200 tam yol ---- */
/* <ClientOnly> sunucuda/hidrasyondan önce boş bir <span> bırakır: sütun aralığına (gap) ikinci kez sayılmasın */
.app-footer__inner > span:empty {
  display: none;
}

.app-footer__breadcrumb {
  width: 100%;
  max-width: var(--container-content);
}

.app-footer__breadcrumb .app-footer__breadcrumb-full {
  display: none;
}

/* ---- Ödeme logoları ---- */
.app-footer__payments {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: var(--space-4);
}

.app-footer__payment {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 3.25rem;
  height: 2.125rem;
  border: 1px solid var(--color-border-soft);
  border-radius: var(--radius-sm);
  background: var(--color-surface);
}

.app-footer__payment img {
  width: auto;
  max-width: 2.5rem;
  height: auto;
  max-height: 1.375rem;
}

/* ---- © + yasal (Profilo: 1.5rem aralık; yasal bağlantılar mobilde alt alta, ≥720 sarmalı satır) ---- */
.app-footer__bottom {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--space-6);
  width: 100%;
  max-width: var(--container-content);
  text-align: center;
}

/* © satırı ve eğitim amaçlı klon notu — Profilo © satırı gibi 12px/16px koyu metin, %80 opaklık; Profilo'daki gibi
   375'te de tek satır (≈266px) */
.app-footer__copyright {
  color: var(--color-text);
  font-size: var(--fs-xs);
  line-height: 1rem;
  opacity: 0.8;
}

.app-footer__legal {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--space-6);
  font-size: var(--fs-sm);
  line-height: 1.25rem;
}

/* ==========================================================================
   Tablet ve üstü (≥720px): 4rem 2rem iç boşluk, 4rem bölüm aralığı; yasal satır yatay
   ========================================================================== */
@media (min-width: 720px) {
  .app-footer__inner {
    gap: var(--space-16);
    padding: var(--space-16) var(--space-8);
  }

  .app-footer__maker-title {
    font-size: var(--fs-xl);
    line-height: 2rem;
  }

  .app-footer__legal {
    flex-direction: row;
    flex-wrap: wrap;
    justify-content: center;
  }
}

@media (min-width: 1200px) {
  .app-footer__breadcrumb .app-footer__breadcrumb-full {
    display: block;
  }

  .app-footer__breadcrumb .app-footer__breadcrumb-compact {
    display: none;
  }
}

/* ==========================================================================
   Geniş (≥1600px) — Profilo satır düzeni: 5rem dikey / 3rem yatay iç boşluk, bölümler arası 5rem;
   üst satırda 28rem üretici bilgisi + 3rem + bağlantı sütunları (flex, 3rem aralık, en çok 72.5rem);
   yol, ödeme logoları ve © + yasal bağlantılar sola yaslı (en çok 50rem). 2560'ta sütunlar x=544/846/1148/1450.
   ========================================================================== */
@media (min-width: 1600px) {
  .app-footer__inner {
    align-items: stretch;
    gap: var(--space-20);
    padding: var(--space-20) var(--space-12);
  }

  .app-footer__top {
    display: grid;
    grid-template-columns: 28rem minmax(0, 72.5rem);
    align-items: start;
    column-gap: var(--space-12);
    max-width: none;
  }

  .app-footer__maker {
    align-items: flex-start;
    gap: var(--space-8);
    max-width: none;
    margin-inline: 0;
    text-align: start;
  }

  .app-footer__maker-title {
    font-size: var(--fs-2xl);
    line-height: 2.25rem;
  }

  .app-footer__maker-text {
    font-size: var(--fs-md);
    line-height: 1.5rem;
  }

  .app-footer__social {
    justify-content: flex-start;
  }

  .app-footer__accordions {
    display: none;
  }

  .app-footer__columns {
    display: flex;
    gap: var(--space-12);
  }

  .app-footer__column {
    display: flex;
    flex: 1 1 0;
    flex-direction: column;
    gap: var(--space-4);
    min-width: 0;
  }

  .app-footer__column-title {
    font-size: var(--fs-lg);
    font-weight: var(--fw-semibold);
    line-height: 1.75rem;
  }

  .app-footer__breadcrumb {
    max-width: none;
  }

  .app-footer__payments {
    justify-content: flex-start;
  }

  .app-footer__bottom {
    align-items: flex-start;
    max-width: var(--container-content);
    text-align: start;
  }

  .app-footer__legal {
    justify-content: flex-start;
  }
}
</style>
