<script setup lang="ts">
/**
 * AppFooter — Profilo alt bilgi alanı (docs/ARCHITECTURE.md §6.1, §13.3).
 *
 * - Açık mavi-gri zemin + üst kenarlık (referans ölçümü); ortalanmış üretici/ithalatçı bilgisi (genel ifade, gerçek
 *   adres/telefon yok) + sosyal medya bağlantıları.
 * - 4 bağlantı grubu (dengeli 6/7/6/7 satır): Ürün Kategorileri (catalog.rootCategories + Tüm Ürünler), Online Satış
 *   (alışveriş bilgileri + Kampanyalar + Ürün Karşılaştırma), Müşteri Hizmetleri (iletişim, servis talebi, onarım
 *   takibi, satın alma rehberleri, yetkili satıcılar), Profilo Dünyası (Hakkımızda, catalog.brands'ten 3 seri, üyelik
 *   avantajları, müşteri memnuniyeti ve ürün güvenliği politikaları).
 *   ≥720px sütunlar (tablet 2×2, masaüstü 4), <720px akordeon (AccordionItem).
 *   İki görünüm CSS ile seçilir (JS kırılımı yok → hidrasyon farkı yok); gizli olan `display: none`.
 * - Visa / Mastercard logoları, © satırı (eğitim amaçlı klon notu) ve yasal bağlantılar (gizlilik, kullanım koşulları,
 *   satış sonrası hizmet koşulları, çerez ayarları).
 * - "Çerez Ayarları": CookieBanner ile aynı localStorage anahtarını (STORAGE_KEYS.cookieConsent) null yapar →
 *   çerez bandı yeniden açılır.
 * - Bağlantılar `prefetch-on="interaction"`: ~29 bağlantının rota parçası / `_payload.json` önyüklemesi alt bilgi
 *   görünür olur olmaz değil, üzerine gelince ya da odaklanınca yapılır (her sayfada gereksiz istek yığılmasın).
 */
import type { Brand, Category } from '~/types'

interface FooterLink {
  label: string
  to: string
}

interface FooterColumn {
  id: string
  title: string
  links: FooterLink[]
}

/** Katalog yüklenemezse kullanılacak ana kategoriler (slug'lar sabittir — §8.1) */
const FALLBACK_CATEGORIES: FooterLink[] = [
  { label: 'Beyaz Eşya', to: '/category/beyaz-esya' },
  { label: 'Ankastre', to: '/category/ankastre' },
  { label: 'Küçük Ev Aletleri', to: '/category/kucuk-ev-aletleri' },
  { label: 'Klima', to: '/category/klima' },
  { label: 'Temizlik ve Bakım Ürünleri', to: '/category/temizlik-bakim' },
]

const FALLBACK_SERIES: FooterLink[] = [
  { label: 'Home Connect', to: '/brand/home-connect' },
  { label: 'XXL Seri', to: '/brand/xxl-seri' },
  { label: 'Yıkama & Kurutma Serisi', to: '/brand/yikama-kurutma' },
]

const ONLINE_SALES_LINKS: FooterLink[] = [
  { label: 'Kargo ve Teslimat', to: '/shipping' },
  { label: 'Ödeme Seçenekleri', to: '/payment-options' },
  { label: 'İade Koşulları', to: '/returns' },
  { label: 'Garanti Koşulları', to: '/warranty' },
  { label: 'Sıkça Sorulan Sorular', to: '/faq' },
  { label: 'Kampanyalar', to: '/campaigns' },
  { label: 'Ürün Karşılaştırma', to: '/compare' },
]

const CUSTOMER_SERVICE_LINKS: FooterLink[] = [
  { label: 'Müşteri Hizmetleri', to: '/customer-service' },
  { label: 'Bize Ulaşın', to: '/contact' },
  { label: 'Servis Hizmetlerimiz', to: '/services' },
  { label: 'Onarım Takibi', to: '/repair' },
  { label: 'Satın Alma Rehberleri', to: '/buying-guides' },
  { label: 'Yetkili Satıcılar', to: '/stores' },
]

const PROFILO_WORLD_LINKS: FooterLink[] = [
  { label: 'Üyelik Avantajları', to: '/member-benefits' },
  { label: 'Müşteri Memnuniyeti Politikası', to: '/customer-satisfaction' },
  { label: 'Ürün Güvenlik Açığı Bildirimi', to: '/product-security' },
]

const LEGAL_LINKS: FooterLink[] = [
  { label: 'Gizlilik ve KVKK', to: '/privacy' },
  { label: 'Kullanım Koşulları', to: '/terms' },
  { label: 'Satış Sonrası Hizmetler Hüküm ve Koşulları', to: '/after-sales-terms' },
]

const catalog = useCatalogStore()

/** CookieBanner ile ortak kayıt: { necessary, functional, performance, marketing, decidedAt } | null */
const cookieConsent = useLocalStorage<unknown>(STORAGE_KEYS.cookieConsent, null)

const categoryLinks = computed<FooterLink[]>(() => {
  const roots: Category[] = catalog.rootCategories
  if (roots.length === 0) return FALLBACK_CATEGORIES
  return roots.map((category) => ({ label: category.name, to: `/category/${category.slug}` }))
})

const seriesLinks = computed<FooterLink[]>(() => {
  const brands: Brand[] = catalog.brands
  if (brands.length === 0) return FALLBACK_SERIES
  return brands.slice(0, 3).map((brand) => ({ label: brand.name, to: `/brand/${brand.slug}` }))
})

const columns = computed<FooterColumn[]>(() => [
  {
    id: 'footer-kategoriler',
    title: 'Ürün Kategorileri',
    links: [...categoryLinks.value, { label: 'Tüm Ürünler', to: '/products' }],
  },
  { id: 'footer-online-satis', title: 'Online Satış', links: ONLINE_SALES_LINKS },
  { id: 'footer-musteri-hizmetleri', title: 'Müşteri Hizmetleri', links: CUSTOMER_SERVICE_LINKS },
  {
    id: 'footer-profilo-dunyasi',
    title: 'Profilo Dünyası',
    links: [{ label: 'Hakkımızda', to: '/about' }, ...seriesLinks.value, ...PROFILO_WORLD_LINKS],
  },
])

function openCookieSettings(): void {
  cookieConsent.value = null
}
</script>

<template>
  <footer class="app-footer">
    <div class="app-footer__inner">
      <!-- Üretici / ithalatçı bilgisi + sosyal medya -->
      <div class="app-footer__maker">
        <p class="app-footer__maker-title">İmalatçı / İthalatçı Firma Bilgisi</p>
        <p class="app-footer__maker-text">
          Profilo markalı ürünlerin imalatçı ve ithalatçı firma bilgileri ürün etiketinde ve garanti belgesinde yer alır.
          Bu eğitim projesinde gerçek firma adresi ve iletişim bilgisi paylaşılmaz.
        </p>
        <SocialLinks variant="muted" class="app-footer__social" />
      </div>

      <!-- ≥720px: sütunlar -->
      <div class="app-footer__columns">
        <section v-for="column in columns" :key="column.id" class="app-footer__column" :aria-labelledby="`${column.id}-title`">
          <h2 :id="`${column.id}-title`" class="app-footer__column-title">{{ column.title }}</h2>
          <ul class="app-footer__links">
            <li v-for="link in column.links" :key="link.to">
              <NuxtLink :to="link.to" prefetch-on="interaction" class="app-footer__link">{{ link.label }}</NuxtLink>
            </li>
          </ul>
        </section>
      </div>

      <!-- <720px: akordeon -->
      <div class="app-footer__accordions">
        <AccordionItem v-for="column in columns" :key="column.id" :title="column.title" :heading-level="2" class="app-footer__accordion">
          <ul class="app-footer__links">
            <li v-for="link in column.links" :key="link.to">
              <NuxtLink :to="link.to" prefetch-on="interaction" class="app-footer__link">{{ link.label }}</NuxtLink>
            </li>
          </ul>
        </AccordionItem>
      </div>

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
        <p class="app-footer__copyright">
          © 2026 Profilo Klon — Bu site yalnızca eğitim amaçlı bir klondur; ticari değildir.
        </p>
        <ul class="app-footer__legal" aria-label="Yasal bağlantılar">
          <li v-for="link in LEGAL_LINKS" :key="link.to">
            <NuxtLink :to="link.to" prefetch-on="interaction" class="app-footer__legal-link">{{ link.label }}</NuxtLink>
          </li>
          <li>
            <button type="button" class="app-footer__legal-link" @click="openCookieSettings">Çerez Ayarları</button>
          </li>
        </ul>
      </div>
    </div>
  </footer>
</template>

<style scoped>
.app-footer {
  border-top: 1px solid var(--color-border-blue);
  background: var(--color-surface-alt);
  color: var(--color-text);
}

/* Sayfa içeriğiyle aynı kenar: .container-wide ölçüleri (1440'ta x=68–1372) */
.app-footer__inner {
  width: 100%;
  max-width: calc(var(--container-wide) + 2 * var(--container-wide-pad));
  margin-inline: auto;
  padding: var(--space-12) var(--container-wide-pad) var(--space-10);
}

/* ---- Üretici bilgisi ---- */
.app-footer__maker {
  display: flex;
  flex-direction: column;
  align-items: center;
  max-width: 40rem;
  margin-inline: auto;
  text-align: center;
}

.app-footer__maker-title {
  font-size: var(--fs-lg);
  font-weight: var(--fw-semibold);
  line-height: var(--lh-tight);
}

.app-footer__maker-text {
  margin-top: var(--space-3);
  color: var(--color-text-secondary);
  font-size: var(--fs-sm);
}

.app-footer__social {
  justify-content: center;
  margin-top: var(--space-5);
}

.app-footer .app-footer__social :deep(.social-links__link) {
  color: var(--color-text);
}

/* ---- Bağlantı listeleri ---- */
.app-footer__links {
  display: flex;
  flex-direction: column;
}

.app-footer__link {
  display: inline-flex;
  align-items: center;
  min-height: 2.75rem;
  color: var(--color-text-secondary);
  font-size: var(--fs-md);
  line-height: var(--lh-tight);
  transition: color var(--transition-fast);
}

@media (hover: hover) {
  .app-footer__link:hover {
    color: var(--color-brand);
    text-decoration: underline;
    text-underline-offset: 0.2em;
  }
}

/* Mobil akordeon */
.app-footer__accordions {
  margin-top: var(--space-10);
  border-top: 1px solid var(--color-border-blue);
}

.app-footer__accordions .app-footer__accordion {
  border-bottom-color: var(--color-border-blue);
}

.app-footer__accordions .app-footer__links {
  padding-left: var(--space-1);
}

/* Sütunlar (≥720px) */
.app-footer__columns {
  display: none;
}

.app-footer__column-title {
  margin-bottom: var(--space-3);
  font-size: var(--fs-md);
  font-weight: var(--fw-bold);
}

/* ---- Ödeme logoları ---- */
.app-footer__payments {
  display: flex;
  justify-content: center;
  gap: var(--space-4);
  margin-top: var(--space-12);
}

.app-footer__payment {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 3.25rem;
  height: 2.125rem;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-sm);
  background: var(--color-surface);
}

.app-footer__payment img {
  width: auto;
  max-width: 2.5rem;
  height: auto;
  max-height: 1.375rem;
}

/* ---- © + yasal ---- */
.app-footer__bottom {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--space-4);
  margin-top: var(--space-10);
  text-align: center;
}

.app-footer__copyright {
  color: var(--color-text-secondary);
  font-size: var(--fs-xs);
}

.app-footer__legal {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--space-1) var(--space-6);
}

/* Referanstaki turuncu alt çizgili yasal bağlantılar */
.app-footer__legal-link {
  display: inline-flex;
  align-items: center;
  min-height: 2.75rem;
  padding: 0;
  color: var(--color-text);
  font-size: var(--fs-sm);
  text-decoration: underline;
  text-decoration-color: var(--color-primary);
  text-decoration-thickness: 1px;
  text-underline-offset: 0.45em;
  transition: color var(--transition-fast);
}

@media (hover: hover) {
  .app-footer__legal-link:hover {
    color: var(--color-primary-strong);
  }
}

/* ==========================================================================
   Tablet (≥720px): 2×2 sütun
   ========================================================================== */
@media (min-width: 720px) {
  .app-footer__inner {
    padding-top: var(--space-16);
  }

  .app-footer__maker-title {
    font-size: var(--fs-xl);
  }

  .app-footer__accordions {
    display: none;
  }

  .app-footer__columns {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: var(--space-8) var(--space-10);
    margin-top: var(--space-12);
    padding-top: var(--space-10);
    border-top: 1px solid var(--color-border-blue);
  }

  .app-footer__link {
    font-size: var(--fs-sm);
  }

  .app-footer__legal {
    flex-direction: row;
    flex-wrap: wrap;
    justify-content: center;
  }
}

/* Fareyle kullanımda sütun bağlantıları daha sık dizilir (dokunmatikte 44px kalır) */
@media (min-width: 720px) and (pointer: fine) {
  .app-footer__columns .app-footer__link {
    min-height: 2rem;
  }
}

/* ==========================================================================
   Masaüstü (≥1200px): 4 sütun
   ========================================================================== */
@media (min-width: 1200px) {
  .app-footer__columns {
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: var(--space-8);
  }
}
</style>
