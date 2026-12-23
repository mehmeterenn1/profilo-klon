# Profilo Klon — Mimari Sözleşme

> Bu belge projedeki **tek doğruluk kaynağıdır** (single source of truth). Kod yazan her geliştirici / yapay zekâ ajanı
> işe başlamadan önce bu belgeyi ve kökteki `AGENTS.md` dosyasını okur. Buradaki isimler, imzalar ve dosya yolları
> sözleşmedir: değiştirmek gerekirse önce bu belge güncellenir, sonra tüm kullanım yerleri düzeltilir.

Hedef site: **https://www.profilo.com/tr/tr** (BSH grubunun Profilo markası; beyaz eşya / ankastre / küçük ev aletleri e-ticaret sitesi).
Amaç: Web Programlama dönem projesi gereksinimlerini (proje_gereksinimleri.pdf) eksiksiz karşılayan, görünüm ve akış olarak
Profilo'ya benzeyen, **yalnızca eğitim amaçlı** bir ön yüz klonu. Gerçek ödeme / kargo / stok entegrasyonu yoktur (simülasyon).

---

## 1. Teknoloji yığını

| Katman | Teknoloji | Not |
|---|---|---|
| UI | Vue 3.5 Composition API | Her SFC `<script setup lang="ts">`. Options API **yasak**. |
| Framework | Nuxt 3.21 (`nuxt ~3.21.11`) | Dosya tabanlı rota, layout, auto-import, `routeRules` ile sayfa bazlı render modu. **Nuxt 4 değil.** |
| Dil | TypeScript 5.9, `strict: true` | Açık `any` yasak (`npm run check:any`). Paylaşılan alan ve API tipleri `types/` altında (`types/index.ts`); yalnız tek bir modülün iç/dönüş tipleri (ör. `UseBreakpointReturn`, `server-api/lib/*` iç tipleri, `utils/compression.ts` → `CompressionContext`) kendi dosyasında kalır. |
| Durum | Pinia 3 + `@pinia/nuxt` 0.11 | **Setup store** sözdizimi: `defineStore('x', () => { ... })` |
| Katalog API | Express 5 + cors (TypeScript, `tsx` ile çalışır) | `server-api/` — port 3001, veriler `server-api/data/*.json` |
| Kullanıcı verisi | Firebase Auth (e-posta/şifre + Google) + Cloud Firestore | `firebase` 13 modüler SDK; yalnızca istemci, **tembel yüklenir** (§9.2) |
| Stil | Saf CSS + CSS custom properties (token'lar `assets/css/main.css`) + bileşen içi `<style scoped>` | UI kütüphanesi yok. Font: Source Sans 3 (`@fontsource/source-sans-3`) |
| Test | Vitest 4 (+ supertest API testleri, happy-dom) | `npm test` |

## 2. Komutlar

| Komut | Açıklama |
|---|---|
| `npm install` | Bağımlılıklar; `postinstall`: `.env` yoksa `.env.example`'dan kopyalar (`scripts/ensure-env.mjs`) + `nuxt prepare` |
| `npm run dev:full` | Tek komutla her şey: API + Nuxt + Firebase emülatörleri + emülatör açılınca örnek veri (`scripts/seed-when-ready.mjs`) |
| `npm run api` | Express API — http://localhost:3001/api (tsx watch) |
| `npm run dev` | Nuxt geliştirme sunucusu — http://localhost:3000 |
| `npm run dev:all` | API + Nuxt birlikte (concurrently; Firebase'siz) |
| `npm run emulators` | Firebase Auth (9099) + Firestore (8080) emülatörleri, UI: 4000 (Java 21+ gerekir; firebase-tools 15.40.0'a sabit) |
| `npm run seed:firebase` | Test kullanıcısı + adres + örnek sipariş + yorum oluşturur (idempotent) |
| `npm run build` / `npm run generate` | API'yi geçici başlatıp `nuxt build` / `nuxt generate` çalıştırır (`scripts/with-api.mjs`); çıktı sayıları §15 |
| `npm run preview` | Üretim derlemesini önizler: API (`npm run api:start`) + `nuxt preview` — sıkıştırma eklentisi (§12) yalnız üretim sunucusunda çalışır |
| `npm run typecheck` | `nuxt typecheck` + `tsc -p server-api` |
| `npm run check:any` | Kaynak kodda açık `any` kullanımını arar |
| `npm test` | Vitest (birim + API testleri; emülatör açıksa `tests/rules/` Firestore kural testleri de çalışır) |
| `npm run docs:usage` | `docs/USAGE-MAP.md`'yi üretir: hangi store/organizma/molekül/atom hangi sayfada kullanılıyor |

## 3. Klasör yapısı

```
profilowebsite/
├─ app.vue                    # Kök: <NuxtLayout><NuxtPage/></NuxtLayout> + global overlay organizmaları + katalog bootstrap
├─ app/router.options.ts      # Kaydırma davranışı: sayfa değişiminde anında başa dön, sayfa içi çapalarda yumuşak kaydır
├─ error.vue                  # Genel hata sayfası (404/500) — sistem sayfası
├─ nuxt.config.ts             # routeRules (SSR/SSG/CSR), nitro.prerender, app.pageTransition, runtimeConfig, modules
├─ assets/css/main.css        # Tasarım token'ları + reset + yardımcı sınıflar + geçişler
├─ components/
│  ├─ atoms/                  # Base* — tek sorumluluk, başka bileşene bağımlı değil
│  ├─ molecules/              # Atom kombinasyonları — sadece props/emits, store yok
│  └─ organisms/              # Bağımsız UI bölümleri — store/composable kullanabilir
├─ layouts/                   # TEMPLATES: default, auth, checkout, account, info — veri çekmez
├─ pages/                     # PAGES: rotalar — veri çeker (useAsyncData), organizmaları birleştirir
├─ composables/               # use* — yeniden kullanılabilir mantık
├─ stores/                    # Pinia: auth, cart, favorites, catalog, ui, checkout, compare
├─ services/                  # Firestore/Auth erişim katmanı (auto-import YOK). SDK'lı modüller yalnız tembel yüklenir;
│                             #   store/composable/eklentiler yalnız services/firebase-shared.ts'i statik içe aktarır (§9.2)
├─ middleware/                # auth, guest, cart-not-empty, checkout-step, ui-reset.global
├─ plugins/                   # firebase.client.ts, persistence.client.ts, page-transition.client.ts (3 istemci eklentisi, §12)
├─ server/                    # Nitro (§12): plugins/compression.ts — dinamik SSR HTML/JSON yanıtlarını brotli/gzip ile sıkıştırır
│                             #   (yalnız üretim; karar utils/compression.ts), routes/robots.txt.ts + routes/sitemap.xml.ts
│                             #   (routeRules'tan türetilir), utils/site-config.ts (ikisinin ortak yapılandırma okuması)
├─ types/                     # Merkezi tipler (api, product, catalog, commerce, user, ui, consent, service, guide → types/index.ts)
├─ utils/                     # Saf yardımcılar (format, validators, constants, icons, cart, errors, price, order-status,
│                             #   product-detail, faq, redirect, guards, address, seo, site-map, guide, service-request,
│                             #   compression — constants ve icons dışında hepsinin Vitest testi var)
├─ public/images/             # Görseller (products, categories, campaigns, banners, lifestyle, ...)
├─ server-api/                # Express API (index.ts, app.ts, routes/, lib/, data/*.json)
├─ scripts/                   # with-api.mjs, check-no-any.mjs, seed-firebase.ts, seed-when-ready.mjs, ensure-env.mjs, usage-map.mjs
├─ tests/                     # 35 dosya / 416 test: unit/ (18; saf modüller), api/ (16; supertest), rules/ (1; Firestore kuralları — emülatör gerekir)
├─ firestore.rules, firestore.indexes.json, firebase.json, .firebaserc
├─ .env.example, AGENTS.md, AI-LOG.md, README.md, RAPOR.md, SUNUM-REHBERI.md
└─ docs/ARCHITECTURE.md       # bu belge (+ docs/USAGE-MAP.md: `npm run docs:usage` çıktısı)
```

## 4. Adlandırma kuralları

- Bileşen dosyaları PascalCase: `components/atoms/BaseButton.vue`. Nuxt `pathPrefix: false` ile kayıtlıdır →
  şablonda doğrudan `<BaseButton>`, `<ProductCard>`, `<AppHeader>`. **Bileşen adları proje genelinde benzersizdir.**
- Atomlar `Base` önekiyle başlar. Molekül/organizma adları amaç bildirir (`ProductCard`, `FilterPanel`).
  Bir **tip** ile aynı adı taşıyan bileşen yasaktır (ör. `CartItem` tipi var → bileşen adı `CartLineItem`).
- Composable: `useXxx` (`composables/useCart.ts`, dosya başına bir ana export).
- Store: `stores/cart.ts` → `export const useCartStore = defineStore('cart', () => { ... })`.
- Servis: `services/order.service.ts` → isimli fonksiyonlar (`createOrder`, `listOrders`).
- Middleware dosya adları kebab-case: `cart-not-empty.ts` → `definePageMeta({ middleware: ['auth', 'cart-not-empty'] })`.
- Rotalar İngilizce (gereksinim belgesindeki örnekler gibi), arayüz metinleri **Türkçe**.
- CSS sınıfları BEM benzeri: `.product-card`, `.product-card__title`, `.product-card--compact`.
- Olaylar (emits) kebab-case: `add-to-cart`, `toggle-favorite`, `update:modelValue`.

## 5. Atomic Design kuralları (zorunlu)

| Katman | Klasör | İçerebilir | İçeremez |
|---|---|---|---|
| Atom | `components/atoms` | HTML, `NuxtLink`, `utils/` importları, saf UI composable'ları (`useId` vb.) | Başka **bizim** bileşenimiz (atom dahil), store, API, servis |
| Molekül | `components/molecules` | Atomlar, `utils/`, saf UI composable'ları (`useScrollLock`, `useFocusTrap`, `useClickOutside`, `useBreakpoint`) | Organizma, store, API/servis çağrısı, veri composable'ları (`useCart`, `useProducts`...) |
| Organizma | `components/organisms` | Atom + molekül + **diğer organizmalar**, store'lar, composable'lar | Sayfa/layout importu |
| Template | `layouts/` | Organizmalar (header/footer/sidebar), `<slot />` | Veri çekme (`useAsyncData`/`useFetch`/API) |
| Page | `pages/` | Her şey; **veri çekme burada** (`useAsyncData` + `useApi`), SEO (`useSeo`) | — |

- Bağımlılık yönü yalnızca yukarı doğrudur: atom → molekül → organizma → layout/page.
- Atomlar ikon gerektiğinde `<BaseIcon>` **kullanamaz** (başka bileşen olur); `utils/icons.ts` içindeki `ICONS` path verisini
  kendi `<svg>` etiketiyle çizer (bkz. §7).
- Moleküllerde yerel UI durumu (`const open = ref(false)`) serbesttir; uygulama durumu yoktur.
- Global veri (navigasyon, kategoriler, seriler) `app.vue` içinde `callOnce` ile `useCatalogStore().bootstrap()` üzerinden yüklenir;
  header/footer/drawer organizmaları bu store'dan okur. Sayfaya özgü veri sayfada çekilir ve organizmalara **props** ile verilir.

## 6. Tasarım sistemi

Token'lar `assets/css/main.css` içindedir; bileşenler **yalnızca** bu değişkenleri kullanır (sabit renk kodu yazılmaz).

- Renkler: metin `--color-text` (#2b3345), ikincil metin `--color-text-muted` (#666d7c; beyazda 5.19:1, `#eff3f9`'da 4.66:1 — Faz 3'te
  #959aa6'dan koyulaştırıldı, eski değer 2.82:1 idi). Turuncu ölçeği (Faz 3, WCAG 1.4.3): marka turuncusu `--color-primary` (#eb6e01; yalnız ikon,
  kenarlık, gösterge, ilerleme — beyaz metinle 3.11:1 olduğundan **beyaz metin zemini olarak kullanılmaz**), beyaz metinli turuncu dolgu
  `--color-primary-fill` (#ba5700; 4.72:1 — birincil düğme, turuncu rozet/sayaç, adım numarası, menü CTA'sı), hover `--color-primary-dark` (#964600;
  dolgu ve turuncu metin koyulaşır, 6.62:1), turuncu metin-kenarlık `--color-primary-strong` (#a34c00; beyazda 5.85:1, `#eff3f9`'da 5.25:1).
  Odak halkası `--focus-ring` = 2px beyaz ayraç + 2px marka mavisi (bkz. §16), marka mavisi `--color-brand` (#004a93), ikincil mavi `--color-accent` (#527cb4;
  beyazda 4.28:1 → yalnız metin dışı: ilerleme çubuğu, odak/aktif kenarlık), ikincil mavi **metin** `--color-accent-text` (#3e6aa6; beyazda 5.5:1,
  `#eff3f9`'da 4.9:1 — ürün kodu, metin bağlantı düğmeleri),
  açık mavi-gri zemin `--color-surface-alt` (#eff3f9), indirim moru `--color-purple` (#662d91), stok yeşili `--color-success` (#afd23f).
- Tipografi: `--font-sans` (Source Sans 3), ölçek `--fs-xs … --fs-5xl`, ağırlık 400/600/700.
- Boşluk: `--space-1 … --space-20` (4px tabanlı). Köşe: `--radius-sm` (4px), `--radius-md` (8px). Gölge: `--shadow-sm/md/lg`.
- **Kırılımlar (3 zorunlu):** mobil `< 720px` · tablet `≥ 720px` · masaüstü `≥ 1200px`. (Hedef sitede ayrıca `≥ 1600px` kırılımı var; klonda ayrı
  bir kırılım kullanılmadı, geniş ekranları `--container-max` (87.5rem) sınırı karşılar.)
  Mobile-first yazılır: `@media (min-width: 720px)` ve `@media (min-width: 1200px)`.
- Kapsayıcılar: `.container` (50rem ≈ 742px dar sütun; 404/hata sayfası), `.container-wide` (81.5rem içerik + `--container-wide-pad` iç boşluk:
  mobil/tablet `--gutter`, ≥1200 3rem → 1440'ta içerik x=68–1372, Profilo ölçümü; ana sayfa/kampanya kabıyla aynı kenar): footer, arama katmanı,
  ürün detayı bölümleri, sepet/ödeme/hesap, bilgi sayfaları, karşılaştırma, mağazalar ve **kategori / tüm ürünler / arama / seri listeleri**
  (Faz 3'te bu sayfalardaki `container-max` + `calc(var(--gutter) + var(--space-10))` yamaları kaldırıldı; kenar tek kaynaktan gelir).
  Aynı hizayı kendi kutusunda kuran bileşenler `calc(var(--container-wide) + 2 * var(--container-wide-pad))` kullanır.
  `.container-max` (87.5rem + `--gutter`): header satırları ve ürün detayının üst galeri/satın alma ızgarası (1440'ta x=48–1392, Profilo ile aynı).
- Yardımcılar: `.section`, `.section-title`, `.page-title`, `.bg-alt`, `.text-muted`, `.visually-hidden`, `.prose`, `.skip-link`.
- Geçiş adları: `page` (sayfa), `fade`, `slide-left`, `slide-right`, `pop`. Sayfa geçişi açıktır (Faz 4 sonunda yeniden açıldı): `nuxt.config.ts` →
  `app.pageTransition: { name: 'page', mode: 'out-in' }`, `.page-enter-active` / `.page-leave-active` 180 ms opaklık;
  `prefers-reduced-motion: reduce`'da global kural geçiş süresini ~0'a indirir. Layout geçişi tanımlı değildir; çıkan eski sayfa olmayan
  gezinmelerde asılı kalan geçiş sözünü `plugins/page-transition.client.ts` çözer (§12, §17.5 madde 8).
- z-index: `--z-sticky` 40, `--z-header` 50, `--z-overlay` 90, `--z-drawer` 100, `--z-modal` 200, `--z-toast` 300.
- Header yükseklikleri (Faz 2'de ölçümle hizalandı): `--header-height` = AppHeader'ın gerçek tam yüksekliği — mobil `6.5rem` (104px, 2 satır),
  ≥720 `4.5rem` (72px, tek satır), ≥1200 `10.5rem` (168px, 2 satır); AppHeader kabuğu bu token'ı kullanır. `--header-height-compact` `3.5rem` (56px):
  120px kaydırmadan sonraki sabit kompakt header — **yapışkan öğelerin `top` değeri ve `scroll-padding-top` bunu kullanır.**
- Alt sabit katman değişkenleri (`<html>` üzerinde, görünür katman yayınlar): `--cookie-banner-height`, `--compare-bar-height`, `--back-to-top-offset`
  (bkz. §17.3). Ürün detayı ayrıca `--product-bar-offset`, CheckoutSummary `--checkout-summary-top`, scroll kilidi `--scroll-lock-gap` kullanır.

### 6.1 Profilo arayüz referansı (ölçümlerden)

- **Header (masaüstü):** 2 satır. Satır 1: sol `PROFiLO` logosu (mavi SVG, ~190×20), sağda gri küçük "Profilo Dayanıklı Ev Aletleri".
  Satır 2: hamburger + yatay menü (Ürünler, Kampanyalar, Müşteri Hizmetleri, Profilo Dünyası, Öne Çıkanlar, BenimProfilom; 16px semibold,
  hover'da turuncu alt çizgi) + sağda ikonlar (kullanıcı, arama, sepet + sayaç rozeti). Alt kenarlık `--color-border`.
  120px kaydırınca **sticky kompakt tek satır** (56px): hamburger, logo, menü, ikonlar + gölge.
  Tablet (720–1199): tek satır (logo, slogan, Hesabım·Ara·Sepet + hamburger), menü çekmecede. Mobil: **2 satır** (logo + slogan /
  sağa yaslı ikonlar + hamburger; referans `home__mobile__01`, 104px); kompakt hâlde tek satır.
- **Menü çekmecesi (NavDrawer):** soldan açılır, 3 seviye (L1 listesi → L2 → L3 kayan paneller), "Geri" butonu, turuncu kapatma ×.
- **Ana sayfa:** tam genişlik hero görsel + sol altta beyaz metin kutusu (başlık "Oh be Profilo yapmış!", turuncu dolu CTA "Hemen Keşfet!");
  "Öne Çıkan Yenilikler" kampanya kart slider'ı (masaüstü 3 görünür, sağ üstte oklar, altta ilerleme çubuğu, kartta görsel + başlık + metin +
  turuncu çerçeveli "Hemen Keşfet" butonu); "Hangi ürünü arıyorsunuz?" 4×3 kategori kutucukları (görsel + etiket); özellik kartları slider'ı;
  "Benim Profilom" bloğu (solda görsel, sağda metin + çerçeveli "Hemen üye ol!"); `#eff3f9` zeminde 4 bilgi kartı
  (Müşteri Hizmetleri, Tüm Ürünler, Kampanyalar, Yetkili Satıcılar — ikon, başlık, metin, "Ayrıntılı Bilgi").
- **Footer:** açık mavi-gri zemin `--color-surface-alt` (#eff3f9; referans piksel ölçümü — `--color-surface-footer` kullanılmadı) + üstte
  `--color-border-blue` kenarlık; ortalanmış üretici firma satırı; sosyal ikonlar; ≥720px 4 sütun (720–1199: 2×2; Ürün Kategorileri, Online Satış,
  Müşteri Hizmetleri, Profilo Dünyası), <720px akordeon; Visa/Mastercard logoları; © satırı + yasal linkler + "Çerez Ayarları";
  "Bu site yalnızca eğitim amaçlı bir klondur" notu. "Yukarı çık" düğmesi footer'da değil, global `BackToTop` organizmasıdır.
- **Kategori sayfası:** zemin `#eff3f9`; breadcrumb; H1 + açıklama ("Daha fazla göster"); "Kategoriler" alt kategori kutucukları;
  "Toplam N Ürün"; yatay **sticky filtre çubuğu** (Sıralama, kategoriye özgü 3-4 filtre açılır menüsü, "Tüm filtreler" huni butonu);
  aktif filtre çipleri; 3 sütun ürün kartı (tablet 2, mobil 1-2); sayfalama.
- **Ürün kartı:** beyaz kart; üstte rozetler (turuncu "10 yıl motor garantisi", mavi wifi ikonu = Home Connect, mor "İndirim", turuncu "Yeni"),
  sağ üstte favori kalbi; görsel (contain); ince ayırıcı; ürün kodu (gri, küçük) + yıldız + "(n)"; mavi başlık (nameParts[0]) +
  alt satır (nameParts devamı); gri özellik çipi ("En yüksek sıkma sayısı: 1400 rpm"); enerji etiketi oku (renkli, harf) + "AB Ürün Bilgi Formu";
  fiyat "₺58.200,00" + "KDV dahil" (indirimde eski fiyat üstü çizili + mor yeni fiyat + "%10"); "Stokta mevcut" yeşil nokta;
  tam genişlik turuncu "Sepete Ekle" (sepet ikonlu); "Karşılaştırın" onay kutusu; hover'da "Hızlı Bak".
  Uygulamada (Faz 3 GS-01): enerji etiketi solda, fiyat sütunu (eski fiyat, fiyat, "KDV dahil", "Stokta mevcut ●") sağda; "Sepete Ekle"
  32px, masaüstünde sağa yaslı ~177px (mobilde tam genişlik), altında sağa yaslı turuncu "Karşılaştırın"; "%N" çipi yok (referansta da yok).
  Düğme zemini AA kontrastlı `--color-primary-fill` (Profilo #de6805 beyaz metinle 3.45:1 kalıyordu).
- **Ürün detayı:** 1440'ta tam genişlik, header ile aynı 48px kenar: solda galeri (≈%62, x=48–887; rozet, sağ üstte "1/3" sayacı, sütun
  kenarlarında 32px oklar, ≤30rem görsel, küçük resim şeridi), x≈935'te 1px dikey ayırıcı, sağda 408px sütun: breadcrumb, yıldızlar, mavi başlık,
  kod; fiyat (20px yarı kalın, altında 12px "KDV dahil"), stok (12px gri + yeşil nokta), enerji etiketi, düz 12px ana özellik satırı, hemen
  ardından turuncu "Sepete Ekle" (y≈655), 24px turuncu "Karşılaştırın" kutusu, üç ikonlu bilgi satırı (kamyon "Teslimat Süresi: 2-20 gün",
  rozet "Bakım Fırsatları", zil "Ek Garanti Fırsatları"; her birinin sonunda ⓘ), ikonsuz "Taksit Seçenekleri" kartı. Mobil sıra: başlık bloğu →
  galeri → fiyat/satın alma. Kaydırınca üstte **sticky ürün çubuğu** (ad, fiyat, Sepete Ekle) +
  bölüm sekmeleri (Özet Teknik Bilgi, Öne Çıkanlar, Sertifikalar, Ek Ürün Bilgileri, Benzer Ürünler, Kılavuz ve Dokümanlar, Yorumlar).
  Bölümler arasında çizgi yok (yalnız boşluk). Özet Teknik Bilgi 4 sütun ızgara (etiket 14px kalın koyu, değer 13px gri, sütunlar arası dikey
  ayırıcı) + "Tüm ürün bilgileri"; Öne Çıkanlar 2 sütun çerçevesiz `#eff3f9` kartlar (≈244px, ≈26–28px büyük metin, sağ altta ince turuncu "+");
  Kılavuz ve Dokümanlar çerçevesiz `#eff3f9` 128px kartlar (20px başlık, sağ altta küçük turuncu indirme ikonu); Ek Ürün Bilgileri akordeon +
  "Ürün bilgisi ara" kutusu; Yorumlar: solda büyük puan + yıldız + "N Değerlendirme" + 5→1 dağılım çubukları, sağda sıralama + liste.
- **Butonlar:** birincil = turuncu dolu (beyaz metin, radius 4px, 48px yükseklik, semibold); ikincil = turuncu çerçeve
  (`--color-primary-strong` kenarlık + metin, şeffaf zemin); bağlantı = mavi metin. Disabled = %40 opaklık.
  **Bilinçli sapma (Faz 3, erişilebilirlik):** Profilo birincil dolguyu #eb6e01 ile çizer (beyaz metinle 3.11:1, WCAG AA altı); klonda dolgu
  `--color-primary-fill` (#ba5700, 4.72:1), hover `--color-primary-dark` (#964600). Turuncu rozet/sayaç/adım numaraları da aynı dolguyu kullanır.
- **Giriş (SingleKey ID benzeri):** bölünmüş ekran — solda beyaz panel + form ("Kayıt olun veya giriş yapın"), sağda büyük yaşam tarzı görseli.
- **Kampanyalar:** büyük hero banner + "Kampanyalar" H1 + dönüşümlü 2 sütun satırlar (görsel | başlık/metin/"Hemen Keşfet").
- **SSS:** H1 + gruplu akordeonlar (turuncu chevron).
- **Sepet (boş):** "0 ürün alışveriş sepetinizde", bilgi kutusu, "Alışveriş sepetinizde ürün bulunmamaktadır.", bilgi kartları.

## 7. İkonlar — `utils/icons.ts`

```ts
export const ICONS = { menu: ['M3 6h18', 'M3 12h18', 'M3 18h18'], /* ... */ } as const satisfies Record<string, readonly string[]>
export type IconName = keyof typeof ICONS
export const FILLED_ICONS: ReadonlySet<IconName>   // dolgu ile çizilecekler (star-filled, heart-filled, marka logoları)
```
24×24 viewBox, `stroke="currentColor"`, `stroke-width` 1.75, `fill="none"` (FILLED_ICONS hariç). Her ikon bir veya birden çok `path d` dizesidir.
**Zorunlu isimler:** `menu, close, search, user, cart, heart, heart-filled, chevron-left, chevron-right, chevron-down, chevron-up, arrow-left,
arrow-right, arrow-up, plus, minus, check, check-circle, info, alert-circle, alert-triangle, x-circle, star, star-filled, star-half, trash, edit,
eye, eye-off, filter, sort, home, phone, mail, map-pin, truck, credit-card, lock, shield, package, gift, tag, percent, wifi, compare, logout,
settings, calendar, clock, download, file-text, external-link, store, headset, grid, list, refresh, facebook, instagram, youtube, x-social,
linkedin, google, zoom-in, share, thumbs-up, thumbs-down, flag, message, bolt, leaf, droplet, snowflake, flame, wrench, award, help-circle,
cookie, sun, moon, loader`. Yeni ikon gerekirse bu dosyaya eklenir (mevcutlar değiştirilmez). Faz 3'te eklenen: `chevron-up-down`
(SortDropdown "Sıralama" düğmesi).
Tipler auto-import edilmez: `import type { IconName } from '~/types'` (Faz 3 UYUM-06: `types/ui.ts` tipi `utils/icons.ts`'ten yeniden
dışa aktarır — tek kaynak ikon verisidir; eski `from '~/utils/icons'` içe aktarmaları da geçerlidir).

**Ek dışa aktarımlar (atom katmanı, eklendi):** ek ikonlar `arrow-down`, `image`; Faz 3'te `bell` (ürün detayı "Ek Garanti Fırsatları"
satırı), `menu-start` / `menu-end` (Profilo'nun kademeli hamburger çizgileri; Faz 3 GS-12) — güncel toplam `ICON_NAMES.length`
ile okunur (Faz 2 sonunda 83).
`iconPaths(name): readonly string[]`, `isFilledIcon(name): boolean`, `isIconName(value: unknown): value is IconName`
(ör. `ProductBadge.icon` / `NavItem.icon` string'ini daraltmak için), `ICON_NAMES: readonly IconName[]`, `ICON_STROKE_WIDTH` (1.75),
`ICON_VIEWBOX` ('0 0 24 24'), `iconSvgAttrs(name, strokeWidth?)` → `<svg v-bind>` için viewBox/fill/stroke öznitelikleri (`IconSvgAttrs` tipi).
Atom dışındaki katmanlar ikon için `<BaseIcon>` kullanır; atomlar kendi `<svg>`'lerini `iconSvgAttrs` + `iconPaths` ile çizer.

## 8. Express katalog API'si (`server-api/`)

- Taban: `http://localhost:3001/api` (`NUXT_PUBLIC_API_BASE`). Port `API_PORT` (3001). `.env` → `process.loadEnvFile()` ile okunur.
- `server-api/app.ts` → `export function createApp(): Express` (supertest için); `server-api/index.ts` dinlemeyi başlatır.
- CORS: `API_CORS_ORIGIN` listesi (varsayılan `http://localhost:3000,http://127.0.0.1:3000`). JSON gövde limiti 100kb.
- `API_DELAY_MS` > 0 ise her yanıta yapay gecikme (skeleton durumlarını göstermek için).
- Tüm başarılı yanıtlar `{ data }` (`ApiResponse<T>`) veya `{ data, meta }` (`PaginatedResponse<T, M>`) biçimindedir.
- Tüm hatalar `ApiErrorBody`: `{ error: { status, code, message, details? } }` — kodlar: 400 `BAD_REQUEST`, 404 `NOT_FOUND`,
  405 `METHOD_NOT_ALLOWED`, 422 `VALIDATION_ERROR`, 500 `INTERNAL_ERROR`. Bilinmeyen rota → 404 JSON. Mesajlar Türkçe.
- Veriler başlangıçta `server-api/data/*.json` dosyalarından okunur (`lib/data.ts`), tipleri `types/` (göreli `import type`).
- Filtre/sıralama/sayfalama mantığı saf fonksiyonlardır (`server-api/lib/query.ts`) → birim testlenebilir.
- `Cache-Control: public, max-age=60` (GET katalog uçları).
- Toplam **24 uç: 21 GET + 3 POST** (`/contact`, `/service-requests`, `/service-requests/lookup`); her yol desteklemediği yöntemlere
  405 + `Allow` döner (`methodNotAllowed`).

| # | Uç | Sorgu parametreleri | Yanıt |
|---|---|---|---|
| 1 | `GET /api/health` | — | `ApiResponse<HealthStatus>` |
| 2 | `GET /api/products` | `category, brand, campaign, q, ids (virgüllü), sort (ProductSort), page (1..), limit (1..48, vars. 12), minPrice, maxPrice, inStock=true, onSale=true` + facet filtreleri `energyClass, capacity, spinSpeed, color, size, type, feature` (virgüllü değerler) | `PaginatedResponse<ProductSummary, ProductListMeta>` — `meta.facets` seçili kategoriye göre, `meta.priceRange` |
| 3 | `GET /api/products/:id` | — | `ApiResponse<Product>` / 404 |
| 4 | `GET /api/products/:id/similar` | `limit` (vars. 8) | `ApiResponse<ProductSummary[]>` (aynı kategori, fiyatça yakın) |
| 5 | `GET /api/categories` | `tree=true` (iç içe), `home=true` (ana sayfa vitrini) | `ApiResponse<Category[] \| CategoryNode[]>` |
| 6 | `GET /api/categories/:slug` | — | `ApiResponse<CategoryDetail>` (children + breadcrumb) / 404 |
| 7 | `GET /api/brands` | — | `ApiResponse<Brand[]>` |
| 8 | `GET /api/brands/:slug` | — | `ApiResponse<Brand>` / 404 |
| 9 | `GET /api/campaigns` | `active=true`, `page`, `limit`, `sort=endDate\|newest` | `PaginatedResponse<Campaign>` |
| 10 | `GET /api/campaigns/:slug` | — | `ApiResponse<CampaignDetail>` (products dahil) / 404 |
| 11 | `GET /api/banners` | `placement` (BannerPlacement) | `ApiResponse<Banner[]>` (order'a göre) |
| 12 | `GET /api/search` | `q` (zorunlu, ≥2 karakter → aksi 400), `page`, `limit`, `sort` + facet filtreleri | `PaginatedResponse<ProductSummary, ProductListMeta & SearchMeta>` |
| 13 | `GET /api/search/suggestions` | `q` | `ApiResponse<SearchSuggestions>` (≤5 ürün, ≤4 kategori, ≤5 anahtar kelime) |
| 14 | `GET /api/navigation` | — | `ApiResponse<NavItem[]>` (3 seviyeli menü) |
| 15 | `GET /api/stores` | `city`, `q`, `page`, `limit` | `PaginatedResponse<DealerStore, { cities: string[] }>` |
| 16 | `GET /api/faq` | `q` (soru/cevapta arama) | `ApiResponse<FaqGroup[]>` |
| 17 | `GET /api/shipping-methods` | — | `ApiResponse<ShippingMethod[]>` |
| 18 | `GET /api/installments` | `amount` (zorunlu, > 0) | `ApiResponse<InstallmentOption[]>` (1,2,3,6,9,12 ay; 1-3 ay vade farksız, sonrası aylık %1,5) |
| 19 | `GET /api/coupons/:code` | — | `ApiResponse<Coupon>` / 404 ("Kupon kodu geçersiz") |
| 20 | `POST /api/contact` | gövde `ContactInput` | 201 `ApiResponse<ContactResult>` / 422 `VALIDATION_ERROR` + `details` |
| 21 | `GET /api/guides` | `category` (katalog slug'ı; üst kategori alt kategorilerin rehberlerini de kapsar — `beyaz-esya` → 3, `ankastre` → 1; bilinmeyen/yinelenen değer → 400) | `ApiResponse<BuyingGuideSummary[]>` (`order` sırasıyla; `sections`/`checklist` yok) — Faz 4 satın alma rehberleri; sitemap `data[].slug` → `/buying-guides/<slug>` |
| 22 | `GET /api/guides/:slug` | — | `ApiResponse<BuyingGuide>` / 404 ("Rehber bulunamadı"); iki uçta da GET dışı yöntem → 405 (`Allow: GET`) |
| 23 | `POST /api/service-requests` | gövde `ServiceRequestInput` (Faz 4 servis talebi; `kvkkAccepted: true` zorunlu) | 201 `ApiResponse<ServiceRequestReceipt>` (`reference` `SR-<yıl>-<6 hane>`, `status: 'received'`) / 422 `VALIDATION_ERROR` + alan `details` / 400 (JSON nesnesi olmayan gövde); `no-store` |
| 24 | `POST /api/service-requests/lookup` | gövde `ServiceRequestLookupInput` (`reference` + `phoneLast4`) | 200 `ApiResponse<ServiceRequestStatusView>` (kişisel veri yok) / 404 tek tip mesaj (numara yok **veya** son 4 hane uyuşmuyor) / 422; iki uçta da POST dışı yöntem → 405 (`Allow: POST`); `no-store` |

Arama ve filtreleme Türkçe karakter duyarsızdır (`İ/ı`, `ş`, `ğ` ... normalize). `sort=recommended` → `popularity` azalan.
Facet değerleri URL-dostu slug'lardır (`capacity=11-kg`, `energyClass=A`, `color=beyaz`); `meta.facets[].options[].label` görüntü metnini verir
(ör. `{ value: '11-kg', label: '11 kg', count: 4 }`). Facet etiketleri kategoriye göre değişebilir (ör. çamaşır makinesinde `capacity` →
"Maksimum kapasite (kg)", klimada "Soğutma kapasitesi (BTU/h)").

### 8.1 Veri dosyaları (`server-api/data/`)

| Dosya | İçerik | Minimum |
|---|---|---|
| `products.json` | `Product[]` (tam model) — liste uçları `toSummary()` ile `ProductSummary` döndürür | **≥ 100** (hedef ~124) |
| `categories.json` | `Category[]` (düz liste, `parentSlug` ile ağaç); isteğe bağlı `tileImage` — "Kategoriler" kutucuğu için beyaz zeminli dekupe görsel (yoksa `image`; Faz 3 GS-06) | **≥ 10** (hedef ~20) |
| `brands.json` | `Brand[]` — Profilo'nun öne çıkan **serileri** (tek marka olduğu için); isteğe bağlı `features: BrandFeature[]` (`title`, `text`, `image`, `imageAlt?`, `linkLabel?`, `link?`) — seri sayfasındaki görsel/metin satırları (home-connect: 4 satır; Faz 3 GS-11) | **≥ 8** |
| `campaigns.json` | `Campaign[]` (`productIds` dolu) | 12 |
| `banners.json` | `Banner[]` (home-hero, home-feature, home-promo, campaigns-hero) | ~8 |
| `navigation.json` | `NavItem[]` — Faz 4: Müşteri Hizmetleri altına Servis Hizmetlerimiz `/services`, Onarım Takibi `/repair`, Satın Alma Rehberleri `/buying-guides`, Satış Sonrası Hizmet Koşulları `/after-sales-terms`; Profilo Dünyası altına `/customer-satisfaction`, `/product-security`; BenimProfilom altına Üyelik Avantajları `/member-benefits` (her yeni rota tek üst bölümde → AppHeader etkin menüsü tekil) | 3 seviye |
| `stores.json` | `DealerStore[]` (kurgusal yetkili satıcılar) | ~12 |
| `faq.json` | `FaqGroup[]` | 5-6 grup |
| `shipping-methods.json` | `ShippingMethod[]` (standard 99,90 TL / 2.000 TL üzeri ücretsiz; express 249,90; scheduled "Randevulu teslimat ve kurulum" 149,90 / 10.000 TL üzeri ücretsiz) | 3 |
| `coupons.json` | `Coupon[]` (`PROFILO10` %10 min 5.000; `HOSGELDIN500` 500 TL min 3.000; `KAHVE15` %15 min 1.000) | 3 |
| `guides.json` | `BuyingGuide[]` (Faz 4; **JSON dizi**, her öğede string `slug` — `nuxt.config` prerender rotaları ve sitemap buna dayanır). Sabit slug'lar: `camasir-makinesi-secimi` (`camasir-makinesi`), `buzdolabi-secimi` (`buzdolabi`), `bulasik-makinesi-secimi` (`bulasik-makinesi`), `ankastre-firin-ocak-secimi` (`ankastre`). Alanlar: `title`, `seoTitle`, `summary` (≤160), `categorySlug` (katalogda olmalı), `image`/`imageAlt`/`imageWidth`/`imageHeight` (`/images/lifestyle/*.webp`), `readingMinutes`, `updatedAt` (`YYYY-MM-DD`), `order`, `sections[]` (`id`, `title`, `paragraphs[]`, `tips?[]`, `table?{caption, columns[], rows[][]}` — ≥2 benzersiz sütun başlığı, her satırda sütun sayısı kadar hücre, `links?[{label, to}]` — yalnız site içi yol), `checklist[]`. Özgün metin (600–950 kelime); sayısal değerler `products.json` ile tutarlı. Okuyucu/doğrulayıcı: `server-api/lib/guides.ts` (`parseGuides`, `loadGuides`, `guideCatalog`; `lib/data.ts`'e dokunmaz) | 4 |
| `service-requests.json` | `ServiceRequestRecord[]` (Faz 4; kurgusal tohum servis kayıtları — kişisel veri **yok**, yalnız telefonun son 4 hanesi). `SR-2026-100001`/`4521` çamaşır makinesi onarımı `completed` (5 adım + teknisyen notu), `SR-2026-100002`/`7380` buzdolabı `in-repair`, `SR-2026-100003`/`1906` bulaşık makinesi kurulumu `scheduled` (randevu 2026-12-28 sabah), `SR-2026-100004`/`2468` klima bakımı `cancelled` (randevu `null`). Okuyucu/doğrulayıcı: `server-api/lib/service-requests.ts` (`loadServiceRequestSeeds` — izinli alan listesi dışındaki anahtar, ör. `fullName`/`phone`, yüklemeyi durdurur; `timeline[0]` `received`, son olay `status`; `lib/data.ts`'e dokunmaz) | 4 |

**Kategori ağacı (slug'lar sabittir):**
- `beyaz-esya` (Beyaz Eşya) → `buzdolabi`, `derin-dondurucu`, `camasir-makinesi`, `kurutma-makinesi`, `bulasik-makinesi`, `firin`, `set-ustu-ocak`
- `ankastre` (Ankastre) → `ankastre-firin`, `ankastre-ocak`, `ankastre-bulasik`
- `kucuk-ev-aletleri` (Küçük Ev Aletleri) → `turk-kahve-makinesi`, `cay-makinesi`, `tost-makinesi`, `elektrikli-supurge`
- `klima` (Klima) — kök yaprak
- `temizlik-bakim` (Temizlik ve Bakım Ürünleri) — kök yaprak

Ana sayfa vitrini (`showOnHome`, sırayla): buzdolabi, camasir-makinesi, kurutma-makinesi, bulasik-makinesi, derin-dondurucu, ankastre-firin,
ankastre, turk-kahve-makinesi, elektrikli-supurge, klima, temizlik-bakim (+ ön yüzde sabit "Kampanyalar" kutucuğu → `/campaigns`).

**Seriler (brands.json slug'ları sabittir):** `home-connect` (Home Connect — akıllı ürünler, öncelikli atanır), `xxl-seri` (buzdolabı + derin dondurucu),
`yikama-kurutma` (çamaşır + kurutma), `bulasik-serisi` (bulaşık + ankastre bulaşık), `ankastre-serisi` (ankastre fırın + ocak),
`pisirme-serisi` (solo fırın + set üstü ocak), `keyif-serisi` (Türk kahvesi, çay, tost), `temiz-ev-serisi` (süpürge + temizlik-bakım),
`iklimlendirme` (klima).

**Kampanya slug'ları:** `aralik-beyaz-esya`, `aralik-kahve-cay`, `aralik-supurge`, `secili-2li-5000`, `ankastre-set-5000`,
`camasir-kurutma-15000`, `davlumbaz-hediye`, `tv-kahve-hediye`, `klima-btu`, `aile-genclik-fonu`, `kadin-isi-girisim`, `oh-be-profilo`
(görseller `/images/campaigns/<slug>.webp`). `isActive` sabit bayraktır (tarih yalnızca gösterim içindir); 2 tanesi `false` ("Sona erdi").

**Görsel yolları:** ürün `/images/products/<KOD>.webp` (+ varsa `-2`, `-3`), kategori `/images/categories/*.webp` ve `/images/subcategories/*.webp`,
yaşam tarzı `/images/lifestyle/*.webp`, banner `/images/banners/*.webp`, özellik `/images/features/*.webp`, ödeme `/images/payment/{visa,mastercard}.webp`,
logo `/images/profilo-logo.svg`.

**Metin kuralı:** Ürün adları, kodları, enerji sınıfları ve fiyatlar olgusal veridir. Açıklama/öne çıkan özellik metinleri Profilo'dan **birebir
kopyalanmaz**; yeniden yazılır (parafraz).

### 8.2 API davranış ayrıntıları ve veri notları (eklendi)

**Dosyalar:** `lib/data.ts` (JSON'ları bir kez okur + yapısal doğrulama + Map dizinleri; `catalog`, `loadCatalog()`, `getCategoryScope()`,
`getCategoryAncestry()`, `productInBrand()`, `getDataCounts()`), `lib/http.ts` (`ApiError`, `sendData`, `sendPaginated`, `parsePositiveInt`,
`parseList`, `parseBoolean`, `parseNumber`, `parseString`, `parseEnum`, `methodNotAllowed`, `cacheCatalog`, `noStore`), `lib/query.ts` (saf:
`normalizeText`, `tokenize`, `filterProducts`, `sortProducts`, `paginate`, `computeFacets`, `computePriceRange`, `searchProducts`, `matchCategories`,
`suggestKeywords`, `buildCategoryTree`, `toSummary`), `lib/facets.ts` (facet başlık/değer etiketleri, seçenek sırası), `lib/listing.ts`
(/products ve /search ortak parametre + yanıt katmanı), `lib/commerce.ts` (`calculateInstallments`, `validateContactInput`),
`lib/guides.ts` (Faz 4: `parseGuides`, `toGuideSummary`, `loadGuides`, `guideCatalog`), `lib/service-requests.ts` (Faz 4: saf doğrulama +
bellek deposu; ayrıntı aşağıda), `routes/*.ts` (her kaynak grubu için `xxxRouter(): Router`; `contactRouter(inbox)` ve
`serviceRequestsRouter(store)` `createApp()`'in kurduğu bellek listesini alır).

- **Facet'ler:** `category` verilmişse o kategorinin `facetKeys`'i; verilmemişse bağlamdaki ürünler tek kategorideyse onunki, aksi halde
  `type, energyClass, color`. Seçimi olan facet her zaman eklenir. Seçenekler bağlam kümesinde (kategori/seri/kampanya/q/ids uygulanmış,
  fiyat-stok-facet filtreleri uygulanmamış) geçen değerlerdir; sayılar **o facet hariç** tüm filtrelerle hesaplanır (0 olabilir); bağlamda olmayan
  seçili değer `count: 0` ile eklenir; hiç değeri olmayan facet dönmez. Sıra: enerji A→G; kapasite/sıkma/boyut sayısal artan; diğerleri sayı azalan.
  Kategoriye göre başlıklar: `capacity` → çamaşır/kurutma "Maksimum kapasite (kg)", klima "Soğutma kapasitesi (BTU/h)", derin dondurucu "Hacim",
  bulaşık "Kapasite (kişilik)", kahve/çay "Fincan kapasitesi", temizlik-bakım "Paket içeriği" (temizlik-bakımda `feature` → "Uygun cihaz").
- **`meta.priceRange`** bağlam kümesinden (fiyat/facet filtresinden bağımsız); boş kümede `{ min: 0, max: 0 }`. Boş sonuçta `totalPages: 0`.
- **/products:** bilinmeyen `category`/`brand`/`campaign` → 200 + boş liste (404 değil). `ids` en fazla 100; `sort` verilmezse verilen sıra korunur,
  bilinmeyen kodlar atlanır. `q` (/products ve /search) varken `recommended` = alaka puanı (eşitlikte popülerlik). Geçersiz `sort`, `limit` ∉ 1..48,
  `page` < 1, sayı olmayan fiyat, `minPrice > maxPrice`, `true/false` dışı bayrak, tekil parametrenin tekrarı, facet başına 30'dan fazla değer → 400.
  `brand=home-connect` (ve `Brand.productCount`) `homeConnect: true` olan tüm ürünleri kapsar (klimaların `brandSlug`'ı `iklimlendirme` kalır).
  `Category.productCount` / `Brand.productCount` yüklemede ürünlerden yeniden hesaplanır. Ürün kodu araması büyük/küçük harf duyarsızdır.
- **/products/:id/similar:** `limit` 1..24 (vars. 8); aynı kategori fiyat yakınlığına göre, yetmezse aynı ana kategoriden tamamlanır.
- **/categories:** `tree=true` ve `home=true` birlikte → 400. Breadcrumb: `Ana Sayfa (/)` → üst kategoriler (`/category/<slug>`) → aktif (bağlantısız).
- **/campaigns:** aktifler her zaman önce; varsayılan dosya sırası, `endDate` bitişi en yakın önce, `newest` başlangıcı en yeni önce;
  `active=false` → sona erenler; `limit` vars. 12, en fazla 48. Detaydaki `products` `productIds` sırasıyladır.
- **/banners:** `placement` yoksa tümü (yerleşim sırası, sonra `order`); geçersiz `placement` → 400.
- **/search:** `q` 2..100 karakter. Arama ad, ad parçaları, kod, kategori adı ve etiketlerde; tüm kelimeler eşleşmeli; Türkçe ek toleransı
  ("buzdolapları" ↔ "buzdolabı"); yalnız Türkçe harf katlanınca eşleşen kelime yarım puan alır ("çam" → önce çamaşır, sonra "cam").
  `matchedCategories`: adı sorguyla eşleşen kategoriler, yoksa sonuçların en çok bulunduğu kategoriler (en fazla 6; önerilerde 4).
  `/search/suggestions`: 2 karakterden kısa `q` → boş listeler (200).
- **/stores:** `limit` vars. 12 (en fazla 48); şehir → ilçe → ad sırası; `cities` filtreden bağımsız tüm şehirler (Türkçe alfabetik).
- **/installments:** vade farkı = aylık %1,5 × ay (6 ay %9, 9 ay %13,5, 12 ay %18); `monthly`/`total` 2 ondalığa yuvarlanır; `amount` ≤ 10.000.000.
- **/coupons/:code:** kod kırpılıp büyük harfe çevrilir. **/contact:** telefon `+90`/boşluk/parantez biçimleri `05xxxxxxxxx`'e normalize edilir;
  JSON nesnesi olmayan gövde → 400; talep no `PRF-` + 6 karakter (I, O, 0, 1 hariç); son 500 kayıt yalnız bellekte (her `createApp()` kendi listesi).
- **/service-requests (Faz 4):** `lib/service-requests.ts` (saf doğrulama + bellek deposu) + `routes/service-requests.ts`
  (`serviceRequestsRouter(store)`). "Bugün" `Europe/Istanbul` takvimine göre hesaplanır (`istanbulIsoDate`); `preferredDate` `YYYY-MM-DD`,
  en erken yarın, en geç bugün + 30 gün, pazar → 422 (istemci `utils/service-request.ts` aynı kuralları ve mesajları kullanır; birim testi
  eşliği denetler). Telefon `/contact` ile aynı normalize edilir (`normalizeTrMobile`); model/seri no isteğe bağlı (harf, rakam, boşluk, `-`, `/`),
  açıklama 20–1000, adres 10–300 karakter. Kayıt no `SR-<İstanbul yılı>-<sıra>`; sıra deponun en büyük numarasından +1 (tohumlar 100001–100004
  → ilk yeni kayıt 100005). Ad/telefon/e-posta/adres yalnız bellekteki kayıtta tutulur; sorgu yanıtı alan beyaz listesiyle kurulur
  (`toServiceRequestStatusView`). Sorgu: numara biçimi toleranslı (`sr 2026 100001` → `SR-2026-100001`), eşleşme numara **ve** son 4 hane;
  yanlış numara ile yanlış hane aynı 404 mesajını alır (kayıt varlığı sızdırılmaz). Depo tohumlarla birlikte en fazla 500 kayıt tutar
  (aşılınca en eski kayıt düşer); her `createApp()` kendi deposunu kurar, API yeniden başlayınca yeni kayıtlar silinir.
- **Hatalar/başlıklar:** desteklenmeyen yöntem → 405 + `Allow`; bozuk JSON → 400; 100 KB üstü gövde → 400 (`ApiErrorCode`'da 413 yok);
  beklenmeyen hata → 500 (yığın izi yalnız konsolda). `Cache-Control: no-store`: health, installments, coupons, contact, service-requests ve tüm hata yanıtları.
  Origin başlığı olmayan istekler (SSR, curl) CORS'tan etkilenmez; izinsiz kaynağa CORS başlığı eklenmez. `API_DELAY_MS` /api/health'e uygulanmaz.

**Veri notları:** Kategori `order` alanı tek ve küreseldir; `?home=true` sırası bununla sağlandığından `derin-dondurucu` (6) `bulasik-makinesi`'nden (5),
`ankastre-firin` (9) `ankastre`'den (10) sonra/önce gelir — ağaçta beyaz eşya çocukları: buzdolabi, camasir, kurutma, bulasik, derin-dondurucu, firin,
set-ustu-ocak. Ham veride fiyatı olmayan 9 ürünün (`BMS682V7`, `KSX09VW32N`, `KSX12VW32N`, `KSX18VW32N`, `KSX24VW32N`, `KSX12XB32N`, `KSX18XB32N`,
`KM8612HTR`, `PSP6U630`) fiyatı kardeş modellerden **tahmin edilmiştir**. Ad düzeltmeleri: klimalarda `nameParts` = ["Klima, Ev Tipi", "<BTU>",
"<renk>"]; `PSP6U630` → "Toz torbasız Süpürge"; `ON28Q9P11D` sondaki virgül. Sona eren 2 kampanyanın tarihleri geçmiştedir (2026 Eylül-Kasım) ve
ürünlerin `campaignSlugs`'ına yalnız aktif kampanyalar yazılır. Renk adda yoksa `color: null`. Puanı olmayan ürünlerin ~%60'ına ürün kodundan
türetilen (deterministik) puan/yorum sayısı verilmiştir. Üretici betik repo dışındadır; JSON dosyaları elle düzenlenebilir (yüklemede doğrulanır).

## 9. Firebase

`plugins/firebase.client.ts` yapılandırmayı `configureFirebase()` ile kaydeder (SDK yüklemez); Firebase ilk servis çağrısında
`services/firebase.ts` → `requireFirebase()` içinde başlatılır (§9.2 tembel yükleme). Yapılandırma yalnızca
`runtimeConfig.public.firebase` (`NUXT_PUBLIC_FIREBASE_*`) üzerinden gelir; repoda gerçek anahtar yoktur.
`firebaseUseEmulator=true` ise `connectAuthEmulator(auth, 'http://<host>:9099')` ve `connectFirestoreEmulator(db, host, 8080)`.
Yapılandırma eksikse (apiKey/projectId boş) Firebase başlatılmaz → `auth.status = 'unavailable'`, giriş formları anlaşılır Türkçe hata gösterir,
site gezinmeye devam eder.

### 9.1 Koleksiyonlar (≥ 4; kurallar `firestore.rules`)

| Koleksiyon | Belge kimliği | Alanlar | Kural |
|---|---|---|---|
| `users` | uid | `AppUser` alanları (uid hariç) | yalnız sahibi okur/yazar |
| `carts` | uid | `{ items: CartItem[], couponCode: string \| null, updatedAt }` | yalnız sahibi; `items` dizi olmalı |
| `favorites` | uid | `{ productIds: string[], updatedAt }` | yalnız sahibi; `productIds` dizi olmalı |
| `addresses` | otomatik | `Address` (+ `userId`) | `userId == auth.uid`; güncellemede `userId` değiştirilemez (sahiplik devredilemez) |
| `orders` | otomatik | `Order` (+ `userId`) | sahibi oluşturur/okur; güncelleme/silme yok |
| `reviews` | otomatik | `Review` | herkes okur; sahibi yazar/düzenler/siler; oluşturma **ve güncellemede** puan 1-5 tam sayı, yorum ≤ 2000, başlık ≤ 100; `userId` ve `productId` değiştirilemez |

Kurallar `tests/rules/firestore-rules.test.ts` ile emülatöre karşı uçtan uca test edilir (iki ayrı oturum + misafir; 5 senaryo).
Tarihler ISO string (`new Date().toISOString()`). Kullanıcıya göre listeler `where('userId', '==', uid)` ile çekilir ve **istemcide sıralanır**
(bileşik index gerektirmemek için). Firestore çağrıları `withTimeout(promise, 8000)` ile sarılır (emülatör kapalıysa sonsuz beklemesin).

### 9.2 Servisler (`services/`) ve tembel yükleme

**Kural (performans sözleşmesi):** Firebase SDK'sı (Auth + Firestore, ~600 KB küçültülmüş / ~155 KB br) ilk sayfa paketine girmez.
Bu ortak SDK parçası `npm run build`'in Vite uyarısının ("> 500 kB chunk") kaynağıdır; parça tembel yüklendiği için uyarı bilinçli
olarak bastırılmaz. (Build'in diğer uyarısı prerender başlarken Nitro'dan gelir: Nuxt'ın kendi iç modülü `@nuxt/nitro-server/…/cache-driver.js`
"could not be resolved – treating it as an external dependency"; proje kodundan değildir, derleme ve prerender etkilenmez.)
- `services/*.service.ts` ve `services/firebase.ts` SDK içe aktarır → services/ **dışındaki** dosyalar bunları **statik içe aktarmaz**
  (yalnız `import type` serbest; derlemede silinir). Store/composable/eklenti/sayfalar servisleri `services/firebase-shared.ts`
  yükleyicileriyle ilk ihtiyaçta dinamik yükler: `const { createOrder } = await loadOrderService()`.
- `services/firebase-shared.ts` SDK içermez ve her yerden statik içe aktarılabilir: yapılandırma kaydı, yükleyiciler, Türkçe hata
  eşleme (`mapAuthError`, `mapFirestoreError`), `ServiceError`, `withTimeout`, `toPlainData`.
- SDK'sız saf yardımcılar `utils/guards.ts` (güvenilmeyen veri okuma) ve `utils/address.ts` (adres snapshot/temizleme/sıralama).
- Oturum dinleyicisi `onNuxtReady` ile (hidrasyon bitip tarayıcı boşa çıkınca) kurulur; korumalı sayfalarda middleware `waitForInit()`
  ile hemen başlatır. Google girişinde açılır pencere tıklamayla aynı görevde açılsın diye store yüklenmiş auth servisini saklar.
- Auth kalıcılık sırası (`services/firebase.ts` → `initializeAuth`): `[browserLocalPersistence, indexedDBLocalPersistence,
  browserSessionPersistence]` — girişteki `setPersistence(local|session)` ile aynı mekanizma ilk sıradadır. (IndexedDB ilk sıradayken
  yeni açılan her sekme oturumu localStorage'dan IndexedDB'ye taşıyıp localStorage kaydını siliyor, girişi yapan sekme kendini çıkış
  yapmış sanıyordu — Faz 3 ISLEV-01.) "Beni hatırla" kapalı → sessionStorage: oturum yalnız o sekmede sürer.
- **bfcache ve bağlantı sınırı (Faz 3 ISLEV-05):** `initFirebase` Firestore örneğine `pagehide` (`event.persisted`) → `disableNetwork(db)`,
  `pageshow` (`event.persisted`) → `enableNetwork(db)` bağlar. Chromium, açık Listen/Write akışlı (WebChannel uzun GET) sayfaları da
  geri/ileri önbelleğine alır ve soketlerini açık tutar; HTTP/1.1 emülatörde (ana makine başına 6 bağlantı) birkaç tam sayfa yüklemesinden
  sonra yeni sayfanın Write POST'u soket bulamıyor ve ilk yazım 8 sn zaman aşımına düşüyordu. Bekleyen yazımlar bellek önbelleğinde kalır,
  sayfa önbellekten dönünce gönderilir. `getFirestore(app)` varsayılanı (`experimentalAutoDetectLongPolling: true`) değiştirilmedi.
- `nuxt.config.ts` `build:manifest` kancası services/ parçaları ve ortak SDK parçası için `<link rel="prefetch">` üretmez
  (yavaş mobil ağda LCP görseliyle yarışıyordu). Doğrulama: `.output/public/_nuxt` içindeki en büyük parça HTML'de anılmamalı.

```ts
// services/firebase-shared.ts (SDK yok)
export interface PublicFirebaseConfig { apiKey: string; authDomain: string; projectId: string; storageBucket: string; messagingSenderId: string; appId: string }
export interface FirebaseOptions { config: PublicFirebaseConfig; useEmulator: boolean; emulatorHost: string }
export function configureFirebase(options: FirebaseOptions): void      // plugins/firebase.client.ts çağırır
export function getFirebaseOptions(): FirebaseOptions | null
export function isFirebaseConfigured(): boolean                        // apiKey + projectId dolu mu (SDK yüklemeden)
export function loadAuthService(): Promise<typeof import('./auth.service')>   // + loadUserService, loadAddressService, loadCartService,
                                                                              //   loadFavoritesService, loadOrderService, loadReviewService
export function withTimeout<T>(promise: Promise<T>, ms?: number, message?: string): Promise<T>
export function mapAuthError(error: unknown): string                   // Firebase Auth hata kodu → Türkçe mesaj (auth/ dışı → Firestore eşlemesi)

// services/firebase.ts (SDK — yalnız servis modülleri içe aktarır)
export interface FirebaseServices { app: FirebaseApp; auth: Auth; db: Firestore; usingEmulator: boolean }
export function requireFirebase(): FirebaseServices   // ilk çağrıda kayıtlı yapılandırmayla başlatır; yoksa ServiceError('app/not-configured')

// services/auth.service.ts
export function subscribeToAuth(cb: (user: User | null) => void): Unsubscribe
export async function signIn(email: string, password: string, remember: boolean): Promise<User>
export async function signUp(input: RegisterInput): Promise<User>          // + updateProfile(displayName) + users/{uid} belgesi
export async function signInWithGoogle(): Promise<User>                      // popup; ilk girişte users belgesi oluşturur
export async function signOutUser(): Promise<void>
export async function sendResetEmail(email: string): Promise<void>

// services/user.service.ts
export async function getUserProfile(uid: string): Promise<AppUser | null>
export async function ensureUserProfile(user: User, extra?: Partial<AppUser>): Promise<AppUser>
export async function updateUserProfile(uid: string, input: ProfileUpdateInput): Promise<void>

// services/cart.service.ts      → loadCart(uid): Promise<{ items: CartItem[]; couponCode: string | null } | null>; saveCart(uid, items, couponCode): Promise<void>
// services/favorites.service.ts → loadFavorites(uid): Promise<string[]>; saveFavorites(uid, productIds): Promise<void>
// services/address.service.ts   → listAddresses(uid); createAddress(uid, input: AddressInput): Promise<Address>; updateAddress(id, input); deleteAddress(id); setDefaultAddress(uid, id)
//                                  createAddress: aynı içerikte adres varsa (utils/address.ts isSameAddress; liste bekleyen yerel yazımları da
//                                  içerir) yenisini açmaz, mevcudu döndürür → zaman aşımı sonrası yeniden deneme çift kayıt üretmez; commit
//                                  zaman aşımı mesajı "kayıt sonradan tamamlanabilir, tekrar denemek güvenli" der (Faz 3 ISLEV-02)
// services/order.service.ts     → createOrder(input: OrderInput): Promise<Order>; listOrders(uid): Promise<Order[]>; getOrder(id): Promise<Order | null>
// services/review.service.ts    → listProductReviews(productId): Promise<Review[]>; listUserReviews(uid): Promise<Review[]>;
//                                  createReview(input: Omit<Review, 'id' | 'createdAt'>): Promise<Review>; updateReview(id, input: ReviewInput); deleteReview(id)
```

**Ek dışa aktarımlar (durum/veri katmanı, eklendi):**

```ts
// services/firebase-shared.ts
export class ServiceError extends Error { readonly code: string }   // 'app/not-configured' | 'app/timeout' | 'app/not-found' | 'app/invalid'
export const DEFAULT_TIMEOUT_MS = 8000
export const TIMEOUT_MESSAGE = 'Sunucuya ulaşılamadı. Lütfen daha sonra tekrar deneyin.'   // withTimeout varsayılan mesajı
export function getErrorCode(error: unknown): string | null          // Firebase/ServiceError `code` alanı
export function mapFirestoreError(error: unknown, fallback?: string): string   // permission-denied, unavailable … → Türkçe mesaj
export function toPlainData<T>(value: T): T                          // Firestore'a yazmadan önce reaktif proxy/undefined temizliği (JSON)

// services/auth.service.ts — signIn/signUp/sendResetEmail 20 sn üst süreyle (withTimeout) çalışır; Google girişinde setPersistence yapılmaz (popup engellenmesin)
// services/user.service.ts
export function profileFromAuthUser(user: User): AppUser            // Firestore'a ulaşılamazsa Auth bilgisinden profil
// ensureUserProfile: belge varsa ve `extra` yoksa TEK getDoc (her sayfa yüklemesinde işlem/transaction yok — Faz 3 UYUM-02);
// oluşturma ve `extra` birleştirme transaction ile çalışır (oturum dinleyicisi ve kayıt akışı aynı anda çağırsa da tek belge)
// Faz 2: aynı uid için çağrılar modül içi kuyrukla sıraya alınır — eşzamanlı iki transaction'ın ikisi de "belge yok" görüp
// oluşturmaya çalışınca emülatör 409 already-exists veriyordu; sıradaki çağrı öncekinin yazdığı belgeyi görüp birleştirir.
// utils/guards.ts (saf)
export function isRecord(value: unknown): value is Record<string, unknown>
export function readString(value: unknown, fallback?: string): string   // + readNumber, readBoolean, readStringArray, readIsoDate (Timestamp → ISO)
// utils/address.ts (saf; ödeme adımı ve kalıcılık eklentisi de kullanır)
export function readAddressType(value: unknown): AddressType
export function toAddressSnapshot(address: Address): AddressSnapshot
export function readAddressSnapshot(value: unknown): AddressSnapshot | null   // sipariş belgesi / sessionStorage doğrulaması
export function normalizeAddressInput(input: AddressInput): AddressInput      // metinleri kırpar; bireysel adreste kurumsal alanları boşaltır
export function sortAddresses(list: readonly Address[]): Address[]            // varsayılan önce, sonra en yeni
// services/address.service.ts
export function toAddress(id: string, data: unknown): Address
// createAddress: kullanıcının ilk adresi otomatik varsayılan; isDefault=true ise diğerleri batch ile false yapılır
// services/order.service.ts
export function toOrder(id: string, data: unknown): Order          // createOrder: orderNumber (createOrderNumber), status 'received', statusHistory, createdAt üretir
// getOrder: belge yoksa veya kurallar okumayı reddederse (başkasının siparişi) null
// services/review.service.ts
export function toReview(id: string, data: unknown): Review         // puan 1-5 tam sayıya sınırlanır, yorum ≤ 2000 karakter
// listProductReviews / listUserReviews: getDocsFromServer (getDocs çevrimdışıyken boş önbellekten "0 yorum" döndürürdü) → ulaşılamazsa
// 'unavailable' reddi → mapFirestoreError → "Sunucuya ulaşılamadı…" (ReviewSection ErrorState + "Tekrar dene")
```

### 9.3 Emülatör ve örnek veri

`npm run emulators` (proje `demo-profilo`). `npm run seed:firebase` (`tsx --env-file=.env scripts/seed-firebase.ts`) istemci SDK ile:
test kullanıcısı (`SEED_USER_EMAIL` / `SEED_USER_PASSWORD`), `users` belgesi, 2 adres, 1 örnek sipariş (durum `shipped`), favoriler, sepet ve
3 yorum; ayrıca 2 demo kullanıcı ile birkaç ürüne yorum. Betik idempotenttir (kullanıcı varsa giriş yapar, belgeleri yeniden yazar).
Ayrıntılar (eklendi): belgeler sabit kimliklerle yazılır (`seed-home-<uid>`, `seed-<uid>-<ürün>` …); siparişler kurallar gereği güncellenemediği için
örnek sipariş yalnızca yoksa oluşturulur. Ürün bilgileri `server-api/data/products.json`'dan, dosya yoksa sabit yedekten (CGK264Y0TR, BD3186ICFP,
TKP1001) alınır. (Faz 2: katalogda olmayan `TKP2061` → `TKP1001` olarak düzeltildi; buzdolabı yorumları ürüne uygun yeniden yazıldı. Çalışan
emülatördeki mevcut tohum verisi aynı değişiklikle REST üzerinden hizalandı; yeni tohumlama da aynı veriyi üretir.) Demo kullanıcı şifreleri `SEED_USER_PASSWORD`'dan türetilir (kodda şifre yok). Firestore işlemleri 15 sn üst süreyle çalışır;
hata durumunda anlaşılır Türkçe mesaj + çıkış kodu 1, başarıda özet + çıkış kodu 0.

## 10. Pinia store'ları (`stores/`, 7 setup store)

```ts
// stores/auth.ts — useAuthStore
state:   user: Ref<AppUser | null>; status: Ref<AuthStatus>; error: Ref<string | null>
         profileLoading: Ref<boolean>       // oturum açık, Firestore profili (telefon, ileti izni …) arka planda okunuyor
         profileStale: Ref<boolean>         // profil okunamadı → `user` yalnız Auth bilgileri (ProfileForm kaydetmeyi kapatır)
getters: isLoggedIn, displayName, initials, isAvailable (status !== 'unavailable')
actions: init(): void                       // firebase.client plugin onNuxtReady'de çağırır; auth servisini (SDK) yükleyip subscribeToAuth başlatır (tek sefer)
         waitForInit(): Promise<void>       // status 'idle'/'loading' değilse hemen çözülür; Firestore profilini BEKLEMEZ
         waitForProfile(): Promise<void>    // ilk durum + (oturum varsa) profil okuması bitene kadar; hata fırlatmaz
         // Oturum açılışı: Auth bilgilerinden AppUser (profileFromAuthUser) ile HEMEN 'authenticated'; ensureUserProfile arka planda,
         // gelince `user` güncellenir (Faz 3 UYUM-02: korumalı sayfalar profil okunana dek 8-16 sn boş kalıyordu).
         // login/register/loginWithGoogle profil okuması da bitince çözülür.
         login(input: LoginInput), register(input: RegisterInput), loginWithGoogle(), logout(),
         sendPasswordReset(email: string), updateProfile(input: ProfileUpdateInput)   // hepsi Promise<void>; hata → Türkçe mesajlı Error fırlatır

// stores/cart.ts — useCartStore
state:   items: Ref<CartItem[]>; coupon: Ref<Coupon | null>; hydrated: Ref<boolean>
getters: itemCount, isEmpty, totals: ComputedRef<CartTotals> (utils/cart.ts calculateCartTotals; standart kargo), freeShippingRemaining
actions: getQuantity(id): number; hasItem(id): boolean
         addItem(product: ProductSummary, quantity?: number): { added: number; limited: boolean }   // MAX_QUANTITY_PER_ITEM ve stok sınırı
         updateQuantity(id: string, quantity: number): void; removeItem(id: string): void; clear(): void
         applyCoupon(code: string): Promise<Coupon>   // GET /api/coupons/:code + minAmount kontrolü; hata → Türkçe Error
         removeCoupon(): void; replaceAll(items: CartItem[], coupon?: Coupon | null): void

// stores/favorites.ts — useFavoritesStore
state: ids: Ref<string[]>; hydrated
actions: has(id): boolean; toggle(id): boolean (yeni durum); add(id); remove(id); clear(); replaceAll(ids)

// stores/compare.ts — useCompareStore
state: ids: Ref<string[]> (en fazla MAX_COMPARE_ITEMS = 3)
actions: has(id); toggle(id): 'added' | 'removed' | 'limit'; remove(id); clear(); replaceAll(ids)

// stores/catalog.ts — useCatalogStore
state:   navigation: NavItem[]; categories: Category[]; brands: Brand[]; recentlyViewed: string[]; loaded: boolean; error: string | null
getters: rootCategories, homeCategories, leafCategories, categoryBySlug(slug), childrenOf(slug), brandBySlug(slug)
actions: bootstrap(): Promise<void>   // navigation + categories + brands paralel; hata yutulur → error doldurulur (site çalışmaya devam eder)
         addRecentlyViewed(id: string): void   // en fazla 12, localStorage

// stores/ui.ts — useUiStore
state:   toasts: Toast[]; activeModal: ModalName | null; modalPayload; drawers: Record<DrawerName, boolean>; navSection: string | null
actions: showToast(input: ToastInput): number; dismissToast(id: number)
         openModal<N extends ModalName>(name: N, payload: ModalPayloads[N]): void; closeModal(): void
         openDrawer(name: DrawerName): void; closeDrawer(name: DrawerName): void; toggleDrawer(name: DrawerName): void
         openNav(section?: string): void      // NavDrawer'ı belirli L1 bölümüyle açar
         closeAll(): void
         confirm(options: { title: string; message: string; confirmLabel?: string }): Promise<boolean>   // 'confirm' modalı

// stores/checkout.ts — useCheckoutStore (sessionStorage'da saklanır)
state:   shippingAddress: AddressSnapshot | null; billingAddress: AddressSnapshot | null; billingSameAsShipping: boolean
         shippingMethod: ShippingMethod | null; installments: number; completed: CheckoutStep[]; placing: boolean; lastOrderId: string | null
         lastOrder: Order | null            // yalnız bellekte (sessionStorage'a yazılmaz); kullanıcı değişince null
getters: totals: ComputedRef<CartTotals> (seçili kargo ücretiyle), canAccess(step: CheckoutStep): boolean
actions: setAddresses(shipping: AddressSnapshot, billing: AddressSnapshot | null): void; setShippingMethod(m: ShippingMethod): void
         markCompleted(step: CheckoutStep): void
         placeOrder(card: CardFormInput, installments: number): Promise<string>   // ~1.5 sn simülasyon; DEMO_DECLINED_CARD_NUMBER → "Kartınız bankanız tarafından reddedildi."
                                                                                     // createOrder → cart.clear() → reset() → lastOrder + lastOrderId; orderId döndürür
                                                                                     // sipariş onay sayfası lastOrder'ı Firestore'a gitmeden gösterir (Faz 3 UYUM-03)
         reset(): void
```

Saf iş mantığı `utils/cart.ts` içindedir ve test edilir:
`calculateCartTotals(items: CartItem[], coupon: Coupon | null, shippingFee: number): CartTotals`,
`calculateCouponDiscount(subtotal: number, coupon: Coupon | null): number`, `getShippingFee(method: ShippingMethod | null, subtotal: number): number`.
**`utils/` dosyaları Nuxt auto-import'una güvenmez; ihtiyaç duydukları her şeyi göreli `import` ile alır** (Vitest'te Nuxt ortamı yoktur).

**Store eklemeleri (durum/veri katmanı, eklendi):**

```ts
// stores/cart.ts
getters: subtotal: ComputedRef<number>
actions: markHydrated(): void          // persistence eklentisi localStorage'ı yükleyince çağırır (tüm kalıcı durum yüklendikten sonra)
         whenHydrated(): Promise<void>  // sepet yüklenene kadar bekler (cart-not-empty / checkout-step middleware'i kullanır)
         // addItem: stokta olmayan ürün eklenmez ({ added: 0, limited: true }); applyCoupon kodu trim + büyük harfe çevirir.
         // Kupon, ara toplam sonradan minAmount altına düşerse otomatik kaldırılmaz (calculateCouponDiscount indirimi 0 hesaplar).
// stores/favorites.ts → count;  stores/compare.ts → hydrated, count, isFull
// stores/catalog.ts
actions: loadRecentlyViewed(): void    // localStorage 'profilo:recent-products' (persistence eklentisi çağırır); clearRecentlyViewed(): void
         // bootstrap(): üç istekten biri başarısızsa `error` dolar, loaded false kalır (sonraki çağrı yeniden dener); başarıdan sonra istek atmaz
// stores/ui.ts
getters: modalPayload (aktif modalın verisi), isAnyDrawerOpen, isOverlayOpen
actions: resolveConfirm(result: boolean): void   // ConfirmDialog: "Onayla" → resolveConfirm(true), "Vazgeç"/ESC → resolveConfirm(false) veya closeModal()
         getModalPayload<N extends ModalName>(name: N): ModalPayloads[N] | null   // tip güvenli okuma (modal açık değilse null)
         // toast varsayılan süresi 4000 ms (zamanlayıcı yalnız istemcide; duration 0 → kalıcı), aynı anda en fazla 4 toast;
         // çekmeceler tekildir (biri açılınca diğerleri kapanır); başka modal açılırsa / closeModal'da bekleyen confirm false ile çözülür.
// stores/checkout.ts
getters: effectiveBillingAddress  // billingSameAsShipping ise teslimat adresi
         // setAddresses 'address' adımını tamamlanmış işaretler; placeOrder giriş/sepet/adres/kargo yoksa Türkçe Error fırlatır.
```

`utils/cart.ts` ek dışa aktarımları: `roundMoney(x)` (`Math.round(x*100)/100`), `getStandardShippingFee(subtotal)`, `getFreeShippingRemaining(subtotal)`,
`calculateSubtotal(items)`, `getMaxCartQuantity(product)` (min(5, stok); stokta yoksa 0), `mergeCartItems(base, incoming)` (adetler toplanır,
ürün başına en fazla 5), `parseCartItems(value: unknown)` / `parseCoupon(value: unknown)` (depolama/Firestore verisini doğrular).
`getShippingFee(null, subtotal)` standart kargo ücretini döndürür; ücretsiz kargo eşiği dahildir (ara toplam ≥ 2.000 TL → 0).

## 11. Composable'lar (`composables/`, 24)

```ts
useApi(): $Fetch                                         // $fetch.create({ baseURL: runtimeConfig.public.apiBase })
useProducts(query: MaybeRefOrGetter<ProductQuery>, options?: { key?: string; lazy?: boolean })
  → { products: ComputedRef<ProductSummary[]>; meta: ComputedRef<(PaginationMeta & ProductListMeta) | null>; pending; error; refresh }
useProduct(id: MaybeRefOrGetter<string>) → { product: ComputedRef<Product | null>; pending; error; refresh }
useProductFilters(facets?: MaybeRefOrGetter<ProductFacet[] | null | undefined>)   // route.query ↔ ProductQuery senkronu (filtre/sıralama: navigateTo({ query }, { replace: true }); setPage: push → geri tuşu önceki sayfaya döner — Faz 3 ISLEV-07)
  → { query: ComputedRef<ProductQuery>; activeFilters: ComputedRef<ActiveFilterChip[]>; hasActiveFilters: ComputedRef<boolean>;
      setFilter(key, values); toggleFilterValue(key, value); setSort(sort); setPage(page); setPriceRange(min?, max?); setInStock(value);
      setOnSale(value); removeFilter(chip: ActiveFilterChip); clearAll() }   // eylemler Promise<void>; filtre/sıralama değişince sayfa 1'e döner
      // URL anahtarları: sort, page, minPrice, maxPrice, inStock, onSale + facet anahtarları (energyClass, capacity, spinSpeed, color, size, type, feature — virgülle)
      // Çip etiketleri `facets` (API meta.facets) seçeneklerinden okunur, yoksa değerin kendisi. Yönetilmeyen sorgu anahtarları (ör. arama `q`) korunur.
      // ActiveFilterChip = { key: FacetKey | 'price' | 'inStock' | 'onSale'; value: string; label: string } (types/ui.ts)
useCart()        → { add(product: ProductSummary, quantity?): void /* toast + mini sepet aç */; remove(id); updateQuantity(id, qty); store }
useFavorites()   → { isFavorite(id): boolean; toggle(product: ProductSummary): void /* toast */ }
useCompare()     → { isCompared(id): boolean; toggle(product: ProductSummary): void /* limit toast */; count }
useFormValidation<T extends object>(initial: T, schema: ValidationSchema<T>)
  → { values: T (reactive); errors: Ref<FormErrors<T>>; touched; validate(): boolean; validateField(field: keyof T): boolean;
      touch(field: keyof T): void; reset(next?: T): void; setErrors(e: FormErrors<T>): void; isValid: ComputedRef<boolean> }
useToast()       → { show(input: ToastInput); success(message, title?); error(message, title?); info(message, title?); warning(message, title?) }
useDebouncedRef<T>(source: Ref<T>, delay?: number): Ref<T>
useSearchSuggestions(query: Ref<string>) → { suggestions: Ref<SearchSuggestions | null>; pending: Ref<boolean>; error: Ref<string | null> }  // ≥2 karakter, 250 ms debounce, yalnız istemci
useRecentSearches() → { items: Ref<string[]>; add(q); remove(q); clear() }  // localStorage, en fazla 6
useBreakpoint()  → { isMobile; isTablet; isDesktop }   // yalnız davranış için; SSR'da masaüstü varsayılır, şablon farkı için CSS kullanılır
useScrollLock(active: Ref<boolean>): void
useStickyHeader(offset?: number) → { isCompact: Ref<boolean> }
useClickOutside(target: Ref<HTMLElement | null>, handler: () => void): void
useFocusTrap(container: Ref<HTMLElement | null>, active: Ref<boolean>): void
useLocalStorage<T>(key: string, defaultValue: T): Ref<T>   // SSR'da varsayılan döner
useHydrated(): Readonly<Ref<boolean>>                     // onMounted sonrası true
useAddresses()  → { addresses; defaultAddress; loading; error; load(); create(input); update(id, input); remove(id); setDefault(id) }
useOrders()     → { orders; loading; error; load(); getById(id): Promise<Order | null> }
useLogout()     → { loggingOut: Ref<boolean>; logout(): Promise<boolean> }   // tek çıkış akışı: onaysız → navigateTo('/') → auth.logout() → başarı toast'ı
useReviews(productId?: MaybeRefOrGetter<string>) → { reviews; breakdown: ComputedRef<RatingBreakdown>; loading; error; load(); loadMine();
                                                     create(input: ReviewInput, product: Pick<ProductSummary,'id'|'name'|'image'>); update(id, input); remove(id) }
useSeo(options: MaybeRefOrGetter<SeoOptions>): void      // useSeoMeta (title, description, og:*, twitter:card) + canonical link
  // SeoOptions = { title: string; description: string; image?: string; path?: string; type?: 'website' | 'product' | 'article'; noindex?: boolean;
  //               canonical?: boolean }   // canonical verilmezse = !noindex (Faz 3)
```

`utils/errors.ts`: `getApiErrorMessage(error: unknown, fallback?: string): string`, `getApiErrorStatus(error: unknown): number | null`.

**Composable eklemeleri/ayrıntıları (durum/veri katmanı, eklendi):**

- `utils/errors.ts` ayrıca `getApiErrorDetails(error: unknown): Record<string, string> | null` (API 422 `details` → `setErrors`). Hata zinciri
  (`error.cause`, Nuxt `createError` sarmalı, SSR yükünden canlanan hata) taranır; API'ye ulaşılamazsa kullanıcıya dönük mesaj
  "Sunucuya şu anda ulaşılamıyor. Bağlantınızı kontrol edip biraz sonra tekrar deneyin." — yalnız geliştirmede (`import.meta.dev`) sonuna
  " (Geliştirici notu: Express API çalışmıyor olabilir — npm run api)" eklenir — ve `getApiErrorStatus` → `null` (Faz 4 sonu; önceki
  metin geliştiriciye yönelikti; testler `tests/unit/errors.test.ts`).
- `useProducts` / `useProduct` dönüşü hem doğrudan kullanılabilir hem `await` edilebilir (`await useProducts(...)` SSR'da veriyi bekler);
  ek olarak `status` döner. Anahtarlar: `products-<sıralı sorgu JSON>` (veya `options.key` öneki), `product-<id>`; sorgu/id değişince yeniden çekilir.
  `useProduct` 404'ü `error` olarak döndürür (`getApiErrorStatus(error.value) === 404` → sayfa `createError` fırlatır).
- `useToast()` ayrıca `dismiss(id)`; `useFavorites()` ayrıca `count`, `store`; `useCompare()` ayrıca `isFull`, `store`. `toggle` yalnızca `id` alanını kullanır.
- `useCart().add`: stokta yoksa hata toast'ı; sınıra takılırsa uyarı ("Bu üründen en fazla N adet ekleyebilirsiniz."); eklenirse
  "Ürün sepetinize eklendi" (+ "Sepete git" → /cart) ve `ui.openDrawer('miniCart')`.
- `useFormValidation`: `values` sığ reaktiftir (`shallowReactive`; alanlar düz değer olmalı), dokunulan alanlar değiştikçe canlı doğrulanır
  (`sameAs` için tüm dokunulmuş alanlar yeniden denetlenir); `reset(next?)` başlangıç değerlerini de günceller.
- `useSearchSuggestions`: yarış güvenli (yalnız son isteğin yanıtı yazılır, eski istek `AbortController` ile iptal edilir); 2 karakterden kısa sorguda
  `suggestions` null olur. `useRecentSearches`: `useState` ile paylaşılır, büyük/küçük harf duyarsız tekilleştirir, hidrasyon sonrası yüklenir.
- `useAddresses()`: liste bileşenler arasında paylaşılır (`useState('account-addresses')`, kullanıcı değişince boş); `load()` hata fırlatmaz,
  `create/update/remove/setDefault` hata → Türkçe mesajlı Error (ayrıca `error` dolar). Varsayılan adres silinirse en yeni adres varsayılan olur.
  `error` örnek başına tek alandır ve SON işlemin hatasını tutar → liste yükleme hatasını ayrı gösterecek sayfa `load()` sonrasındaki değeri
  kendisi saklar (`/checkout/address` `loadError`: kaydetme hatası satır içi formu kaldırmaz, formun içinde "Adres kaydedilemedi" gösterilir).
  `create` servisin döndürdüğü mevcut (aynı içerikli) adresi listeye ikinci kez eklemez.
- `useLogout()`: UserMenu ve AccountSidebar'ın ortak çıkışı (Faz 3 ISLEV-06). Önce ana sayfaya gidilir (korumalı sayfa içeriği boş durumlara
  düşmez, §12'deki oturum-bitti yönlendirmesi tetiklenmez), sonra `auth.logout()`, tek toast "Oturumunuz kapatıldı. Yine bekleriz!";
  hata → hata toast'ı ve `false`.
- `useOrders()`: `load()`/`getById()` hata fırlatmaz (`error` dolar); `getById` önce yüklenmiş listeye bakar, başka kullanıcının siparişine null döner.
- `useReviews()` ayrıca `myReview: ComputedRef<Review | null>` döner; `breakdown.average` bir ondalık basamağa yuvarlanır (yorum yoksa 0);
  herkese açık yorumda ad "Ayşe Y." biçiminde saklanır; `productId` değişirse (daha önce yüklendiyse) liste yenilenir.
- `useSeo`: başlık zaten "| Profilo" ile bitiyorsa sonek eklenmez; `og:image`/`og:url`/canonical `siteUrl` ile mutlak; varsayılan görsel
  `/images/banners/hero-camasir.webp`; `og:type` `useHead` meta ile ('product' için); `noindex` → robots "noindex, nofollow" (aksi "index, follow").
  Faz 3 (KAL-18): description (ve og/twitter description) `utils/seo.ts` `truncateAtWord` ile kelime sınırında en çok 160 karaktere
  (… dahil) kısaltılır. canonical yalnız dizine eklenen sayfalarda çizilir — `noindex: true` sayfalarında (404/hata, CSR, arama) varsayılan
  olarak yoktur, `canonical: true|false` ile ezilir. canonical'ı istemeyen sayfa etiketi silmez, aynı `key: 'canonical'` ile
  `data-seo-canonical="off"` yazar; head örneği başına bir kez kurulan `tags:resolve` kancası 'off' etiketi atar ve işareti her etiketten siler.
  Gerekçe: Nuxt eski sayfanın head kaydını `nuxtApp['~transitionPromise']` çözülünce kaldırır; layout değişen istemci gezinmelerinde (ör.
  default → info) bu söz Nuxt'ta hiç çözülmüyor, önceki sayfanın kayıtları kalıyordu (aynı nedenle /faq'ın `faq-jsonld` betiği sonraki
  sayfalarda da görünüyordu). Sızıntı Faz 4 sonunda `plugins/page-transition.client.ts` ile giderildi (§12, §17.5 madde 8); aynı anahtarlı
  yeni kayıt eskisini ezdiği için bu yöntem canonical için ek güvence olarak kalır.
  Ürün sayfası başlığı `pickSeoTitle([ad + kod, nameParts[0] + kod, nameParts[0]])` ile " | Profilo" dahil ≤ 65 karaktere sığan ilk adaydır.
  `/robots.txt` statik dosya değildir (`public/robots.txt` yerine `server/routes/robots.txt.ts`, §12): kullanıcıya özel / CSR rotaları
  `routeRules`'taki `ssr: false` kurallarından türetilip `Disallow` edilir (/account, /cart, /checkout, /compare, /forgot-password, /login,
  /order-confirmation, /register) ve `Sitemap:` satırı eklenir; /search sunucuda çizilip kendi noindex etiketini taşıdığı için engellenmez.
  CSR yanıtları ayrıca `X-Robots-Tag: noindex, nofollow` başlığı taşır (`privateCsr()`, §15).

**UI composable ayrıntıları (atom katmanı, eklendi):**

- `useBreakpoint()` ayrıca `breakpoint: ComputedRef<Breakpoint>` döner; tüm çağrılar tek bir matchMedia (720/1200) dinleyici çiftini paylaşır.
  SSR ve hidrasyon sırasında masaüstü değerleri döner, gerçek değer bileşen hidrasyonu bitince gelir (hidrasyon uyumsuzluğu olmaz).
- `useLocalStorage<T>(key, defaultValue, options?: { validate?: (v: unknown) => v is T })`: kayıt `onMounted`'da okunur, iç içe değişiklikler
  dahil yazılır; diğer sekmeler (`storage`) ve aynı sekmedeki aynı anahtarlı örnekler eşitlenir. Bozuk JSON / şekli uymayan veri → varsayılan;
  `undefined` atanırsa anahtar silinir. `validate` verilmezse yalnız üst düzey tür (dizi/nesne/ilkel) varsayılanla karşılaştırılır.
- `useScrollLock`: eşzamanlı kilitler sayılır (son kilit kalkınca stiller geri yüklenir); kaydırma çubuğu genişliği body `padding-right`'a eklenir
  ve `--scroll-lock-gap` CSS değişkeni olarak sunulur (sabit header için).
- `useFocusTrap`: açılınca odak `[autofocus]`/`[data-autofocus]` → ilk odaklanabilir öğe → kapsayıcı (tabindex -1); Tab/Shift+Tab döngüsü;
  kapanınca önceki öğeye geri döner. İç içe tuzaklarda yalnız en son açılan etkindir. Kapsayıcı `v-if` ile gelse de çalışır (`flush: 'post'`).
- `useClickOutside`: `pointerdown` (capture) + `composedPath()`; tetikleyici düğme hedef kapsayıcının içindeyse aç/kapa yarışı olmaz.
- `useStickyHeader`: pasif scroll + requestAnimationFrame; `isCompact = scrollY > offset` (vars. 120). Header yüksekliği değişimi belge
  akışını kaydırmamalıdır (sabit yükseklikli sarmalayıcı), aksi halde eşik çevresinde titreşim olabilir.
- `useHydrated`: hidrasyon bittikten sonra oluşturulan bileşenlerde baştan `true`.

## 12. Middleware ve plugin'ler

5 middleware (`ui-reset.global` dahil), 3 istemci eklentisi (`plugins/*.client.ts`) ve Nitro sunucu dosyaları (`server/plugins`, `server/routes`;
ortak okuma `server/utils/site-config.ts`):

| Dosya | Görev |
|---|---|
| `middleware/auth.ts` | İstemcide `await auth.waitForInit()` (Firestore profilini beklemez); giriş yoksa `/login?redirect=<to.fullPath>` |
| `middleware/guest.ts` | Giriş yapmışsa `redirect` sorgusuna (`resolveSafeRedirect`, `utils/redirect.ts`) veya `/account`'a yönlendirir |
| `middleware/cart-not-empty.ts` | Sepet boşsa bilgi toast'ı + `/cart` |
| `middleware/checkout-step.ts` | Adım sırası: address → shipping → payment (`checkout.canAccess`) |
| `middleware/ui-reset.global.ts` | Her gezinmede çekmece/modal kapatır (istemci) |
| `plugins/firebase.client.ts` | Firebase yapılandırmasını kaydeder (`configureFirebase`, SDK yüklemez); `onNuxtReady(() => auth.init())`. `auth.status` 'authenticated' → 'guest' olduğunda (başka sekmede çıkış, oturum iptali) rota `auth` middleware'li ise `/login?redirect=<fullPath>` (replace) — Faz 3 ISLEV-01 |
| `plugins/persistence.client.ts` | cart/favorites/compare (localStorage) ve checkout (sessionStorage) hidrasyonu; SSR sayfalarında **`app:suspense:resolve`'da** (kök + layout + sayfa Suspense'lerinin hepsi çözülünce, tek sefer), SSR'sız (CSR) rotalarda hemen; değişiklikleri kaydeder; oturum açılınca Firestore ile birleştirip senkronlar (debounce 600 ms), çıkışta yerel duruma döner |
| `plugins/page-transition.client.ts` | Faz 4 sonu; eklenti adı `page-transition-guard`. `app.pageTransition` açıkken iki güvenlik ağı: (1) **asılı geçiş sözü** — `page:loading:end` ve `app:error` kancalarında bekleyen `nuxtApp['~transitionPromise']` varsa ve DOM'da `.page-leave-active, .layout-leave-active` yoksa sözü Nuxt'ın `onAfterLeave`'i gibi çözer (`~transitionFinish` çağrılır, iki iç alan silinir); çıkış animasyonu sürüyorsa Nuxt'ın kendisi çözer, takılırsa 1000 ms güvenlik süresinin sonunda. Kancalar açılışta kurulduğu için `app/router.options.ts`'in her gezinmede eklediği kaydırma kancasından önce çalışır → başa kaydırma asılı sözü beklemez. (2) **kaçırılan head güncellemesi** — head `entries:updated` kancasında unhead DOM çizimi sürüyorsa (`head._domUpdatePromise`) çizim bitince bir kez daha `head.invalidate()`. Nuxt iç alanlarına yalnız `Reflect` ile erişilir (tip dönüşümü yok). Gerekçe ve doğrulama: §17.5 madde 8 |
| `server/plugins/compression.ts` | Nitro `beforeResponse`: dinamik SSR HTML / `_payload.json` yanıtlarını brotli (q5) / gzip (6) ile sıkıştırır (`Vary: Accept-Encoding`, `Content-Length` kaldırılır); geliştirme ve prerender'da kapalı. Karar saf `utils/compression.ts` → `pickResponseEncoding(context: CompressionContext): ResponseEncoding \| null` (`'br' \| 'gzip'`): Nuxt'ın iç hata çizimi (`x-nuxt-error` istek başlığı veya `/__nuxt_error` yolu) hiç sıkıştırılmaz; `COMPRESSION_MIN_BYTES` (1024) altı, zaten `Content-Encoding`'li ve `text/html` / `application/json` dışı yanıtlar atlanır; `;q=0` ile reddedilen kodlama seçilmez; br, gzip'ten önce gelir (`tests/unit/compression.test.ts`). Statik dosyalar `compressPublicAssets` ile derlemede .br/.gz üretilir (`nuxt.config.ts` → `nitro:config` kancası) |
| `server/routes/robots.txt.ts` | `GET /robots.txt` (`text/plain`): `Disallow` satırları `routeRules`'taki `ssr: false` kurallarının taban yollarıdır (`utils/site-map.ts` → `privatePathsFromRules`), sonda mutlak `Sitemap:` satırı (`renderRobots`). Kurallar ve adresler `server/utils/site-config.ts` → `readSiteConfig(event)` ile okunur (`useRuntimeConfig(event).nitro.routeRules`, `public.siteUrl`, `public.apiBase`) → robots ve site haritası render modu tablosuyla (§15) hep tutarlıdır. `nuxt build` / `generate`'te prerender edilir (`nitro.prerender.routes`) |
| `server/routes/sitemap.xml.ts` | `GET /sitemap.xml` (`application/xml`, sitemaps.org): statik kısım `staticPathsFromRules` (yıldızsız, CSR olmayan, Nuxt iç yolu olmayan kural anahtarları; `/search` hariç — `SITEMAP_EXCLUDED_PATHS`), dinamik kısım katalog API'sinden kategoriler, seriler, kampanyalar, rehberler (`/guides`) ve ürünler (48'lik sayfalarla, en fazla 20 sayfa); başarısız grup atlanır (500 yerine kısmi harita, statik yollar hep var). Faz 4 sonunda 189 URL (21 sabit yol + 19 kategori + 9 seri + 12 kampanya + 4 rehber + 124 ürün). `nuxt build` / `generate`'te prerender edilir |

Ayrıntılar (eklendi):

- Tüm middleware'ler sunucuda hemen döner (`import.meta.server`). `guest`: `redirect` yalnızca "/" ile başlayan site içi yol olabilir
  ("//" veya "/\" ile başlayan, boşluk/kontrol karakteri ya da ters bölü içeren ve /login, /register, /forgot-password hedefleri — harf duyarsız —
  reddedilir → `/account`). Kural tek kaynaktır: `utils/redirect.ts` `resolveSafeRedirect` (login/register sayfaları, LoginForm, RegisterForm ve LoginModal da kullanır).
- **Neden `app:suspense:resolve`?** `app:mounted`, `vueApp.mount()`'tan hemen sonra çalışır; `await useAsyncData` kullanan (async setup) sayfaların
  hidrasyonu ise daha sonra biter. Store'lar `app:mounted`'ta doldurulunca localStorage'da favori/karşılaştırma varken SSR sayfalarındaki
  `ProductCard`'lar "Hydration attribute mismatch" veriyor ve DOM eski durumda kalıyordu (Faz 2 bulgusu). `app:suspense:resolve`, Nuxt'ın
  `deferHydration` sayacı (nuxt-root + NuxtLayout + NuxtPage) sıfırlanınca bir kez çağrılır → gerçek "hidrasyon bitti" anı. `useHydrated` ve
  `useLocalStorage` da bileşen dışı bağlamda aynı kancayı kullanır.
- `cart-not-empty` ve `checkout-step` önce `cart.whenHydrated()` bekler. SSR ile gelen sayfanın hidrasyonunda (yükleme `app:suspense:resolve`'da, ilk gezinme
  ondan önce) beklemek kilitleneceği için kontrol yükleme sonrasına ertelenir. `checkout-step` adımı yolun son parçasından okur
  (`/checkout/<address|shipping|payment>`) ve erişilebilen en ileri adıma `replace` ile yönlendirir. `ui-reset.global`: yalnız `to.path !== from.path`.
- `persistence.client.ts` depolama biçimleri: `STORAGE_KEYS.cart` = `{ items: CartItem[], couponCode: string | null }`; `STORAGE_KEYS.coupon` =
  `Coupon` nesnesi (yalnız kodu `couponCode` ile eşleşirse kullanılır, yeniden doğrulanmaz); `favorites`/`compare` = `string[]`;
  sessionStorage `'profilo:checkout'` = `{ shippingAddress, billingAddress, billingSameAsShipping, shippingMethod, installments, completed, lastOrderId }`;
  ayrıca `'profilo:recent-products'` (catalog). Okunan veriler doğrulanır (`parseCartItems`, `parseCoupon`, `readAddressSnapshot`).
- Senkron durumu localStorage `'profilo:sync-state'` = `{ uid, cartDirty, favoritesDirty }`: yerel verinin sahibi + Firestore'a yazılmamış değişiklik.
  Giriş: yerel veri misafirinse birleştirilir (adetler toplanır, en fazla 5; favoriler birleşim; yerel kupon korunur), aynı kullanıcınınsa yerel değişiklik
  varsa yerel, yoksa Firestore sürümü alınır (sayfa yenilenince sepet iki katına çıkmaz), başka hesabınsa Firestore sürümü alınır. Misafir açılışında
  `sync-state.uid` doluysa (oturum kapanmış/süresi dolmuş) yerel sepet ve favoriler temizlenir. Çıkışta ödeme akışı da sıfırlanır; karşılaştırma yerel kalır.
  Firestore okunamazsa o oturumda yalnız yerel veriyle devam edilir. Diğer sekmelerdeki değişiklikler `storage` olayıyla yansıtılır.
- **Sıkıştırma ve hata sayfaları (Faz 4 sonu düzeltmesi; yalnız üretim sunucusu — eklenti geliştirmede kapalı):** Nuxt'ın hata işleyicisi
  hata sayfasını `/__nuxt_error`'a iç istekle çizer: istemcinin `Accept-Encoding`'ini iletir, gövdeyi `res.text()` ile okur ve iç yanıtın
  başlıklarını dış yanıta kopyalar. Eklenti iç yanıtı da sıkıştırdığında ikili brotli gövde metin olarak okunup bozuluyor, `content-encoding: br`
  ve sıkıştırılmış veriye ait `Content-Length` yine kopyalanıyordu → tarayıcı sayfa düzeyindeki 404'lerde (`/product/YOK`,
  `/category/yok-kategori`, `/buying-guides/yok-rehber`) çözülemeyen gövdeyle boş sayfada "loading" durumunda kalıyordu; yönlendirici
  düzeyindeki 404'ler (`/yok-boyle-sayfa` → `pages/[...slug].vue`) etkilenmiyordu. Karar bu yüzden saf `pickResponseEncoding`'e taşındı ve iç
  hata çizimi dışarıda bırakıldı; sayfa düzeyindeki hata sayfaları artık sıkıştırmasız gider (~190 KB). Doğrulandı: her kodlama çözülüyor,
  tarayıcı 404 sayfasını "Sayfa bulunamadı | Profilo" başlığı ve "noindex, nofollow" robots etiketiyle gösteriyor.

## 13. Bileşen envanteri

Props her zaman `defineProps<{...}>()` + `withDefaults`, emits `defineEmits<{...}>()` (tip tabanlı) ile tanımlanır.
v-model gereken yerde `defineModel<T>()` kullanılabilir.
Faz 4 sonunda **131 bileşen** (25 atom + 52 molekül + 54 organizma). Hangi store/organizma/molekül/atomun hangi sayfada kullanıldığı
`docs/USAGE-MAP.md`'dedir (`npm run docs:usage` ile üretilir; Faz 4 sonunda yeniden üretildi: 46 sayfa, 131 bileşen, 7 store).

### 13.1 Atomlar (`components/atoms/`, 25)

| Bileşen | Props | Emits / Slot |
|---|---|---|
| `BaseButton` | `variant?: 'primary'\|'outline'\|'secondary'\|'ghost'\|'link'\|'danger'` (vars. primary), `size?: 'sm'\|'md'\|'lg'`, `type?: 'button'\|'submit'\|'reset'`, `to?: string` (NuxtLink), `href?: string`, `block?: boolean`, `loading?: boolean`, `disabled?: boolean`, `iconLeft?: IconName`, `iconRight?: IconName`, `ariaLabel?: string` | `click(e: MouseEvent)`; slot default |
| `BaseIconButton` | `icon: IconName`, `label: string` (aria-label, zorunlu), `size?: 'sm'\|'md'\|'lg'`, `variant?: 'ghost'\|'solid'\|'outline'`, `to?: string`, `disabled?: boolean`, `pressed?: boolean` | `click` |
| `BaseIcon` | `name: IconName`, `size?: number \| string` (24), `strokeWidth?: number`, `title?: string` (yoksa aria-hidden) | — |
| `BaseInput` | `modelValue: string`, `type?: 'text'\|'email'\|'password'\|'tel'\|'number'\|'search'\|'date'`, `id?`, `name?`, `placeholder?`, `autocomplete?`, `inputmode?`, `maxlength?`, `disabled?`, `readonly?`, `invalid?`, `required?`, `describedby?` — password tipinde göz ikonu ile göster/gizle | `update:modelValue`, `blur`, `focus`, `enter` |
| `BaseTextarea` | `modelValue`, `id?`, `rows?`, `maxlength?`, `placeholder?`, `invalid?`, `describedby?`, `showCount?` | `update:modelValue`, `blur` |
| `BaseSelect` | `modelValue: string`, `options: SelectOption[]`, `placeholder?`, `id?`, `invalid?`, `disabled?`, `describedby?` | `update:modelValue`, `change` |
| `BaseCheckbox` | `modelValue: boolean`, `label?`, `id?`, `name?`, `disabled?`, `invalid?`, `tone?: 'default'\|'primary'` (eklendi; `primary`: Profilo turuncu çerçeveli 24px kutu, seçilince `--color-primary-fill` — ürün kartı "Karşılaştırın") | `update:modelValue`; slot default (zengin etiket) |
| `BaseRadio` | `modelValue: string`, `value: string`, `name: string`, `label?`, `id?`, `disabled?` | `update:modelValue`; slot default |
| `BaseSwitch` | `modelValue: boolean`, `label: string`, `id?`, `disabled?` | `update:modelValue` |
| `BaseBadge` | `variant?: BadgeVariant`, `size?: 'sm'\|'md'`, `icon?: IconName`, `iconOnly?: boolean` (eklendi; yalnız ikon görünür, metin ekran okuyucuda kalır — kart "Home Connect" Wi-Fi rozeti) | slot default |
| `BaseTag` | `label?`, `active?`, `removable?`, `size?` | `click`, `remove`; slot |
| `BaseRating` | `value: number`, `max?: number` (5), `size?: 'sm'\|'md'\|'lg'`, `interactive?: boolean`, `label?: string` | `select(value: number)` |
| `BasePrice` | `amount: number`, `variant?: 'default'\|'discount'\|'old'\|'large'\|'small'` | — |
| `BaseSpinner` | `size?: 'sm'\|'md'\|'lg'`, `label?: string` ("Yükleniyor"), `inverse?: boolean` | — |
| `BaseSkeleton` | `width?`, `height?`, `radius?`, `variant?: 'text'\|'rect'\|'circle'`, `lines?: number` | — |
| `BaseImage` | `src: string`, `alt: string`, `width?`, `height?`, `ratio?: string` ('1/1', '4/3', '16/9'), `fit?: 'cover'\|'contain'`, `loading?: 'lazy'\|'eager'`, `sizes?` — hata durumunda gri yer tutucu | `load`, `error` |
| `BaseLink` | `to: string`, `external?: boolean`, `variant?: 'default'\|'brand'\|'muted'\|'underline'\|'inverse'` | slot |
| `BaseLabel` | `for: string`, `required?: boolean` | slot |
| `BaseDivider` | `orientation?`, `spacing?: 'none'\|'sm'\|'md'\|'lg'` | — |
| `BaseEnergyLabel` | `energyClass: EnergyClass`, `size?: 'sm'\|'md'\|'lg'`, `showInfoLink?: boolean` ("AB Ürün Bilgi Formu") — Profilo biçimi: sınıf renginde ok + sağda "A–G" ölçek kutusu; bağlantı turuncu metin + açık turuncu alt çizgi (`--color-primary-underline`), her yerde aynı (Faz 3 GS-10) | `info-click` |
| `BaseStockStatus` | `status: StockStatus`, `quantity?: number`, `tone?: 'status'\|'muted'` (eklendi; `muted`: gri 13px metin), `dot?: 'start'\|'end'` (eklendi; `end`: nokta metnin sağında — ürün kartı) | — |
| `BaseCounterBadge` | `count: number`, `max?: number` (99), `variant?: 'orange'\|'blue'` | — |
| `BaseLogo` | `to?: string` ('/'), `variant?: 'default'\|'white'`, `size?: 'sm'\|'md'\|'lg'` — SVG satır içi, `currentColor` | — |
| `BaseProgressBar` | `value: number`, `max?: number`, `label?: string`, `variant?: 'blue'\|'orange'\|'green'`, `size?: 'xs'\|'sm'\|'md'` | — |
| `BaseHeading` | `level?: 1\|2\|3\|4\|5\|6`, `size?: '3xl'\|'2xl'\|'xl'\|'lg'\|'md'\|'sm'`, `color?: 'default'\|'brand'` | slot |

**Atom davranış notları (atom katmanı, eklendi):**

- Form atomları (`BaseInput`, `BaseTextarea`, `BaseSelect`, `BaseCheckbox`, `BaseRadio`, `BaseSwitch`) `inheritAttrs: false` kullanır:
  `class`/`style` sarmalayıcıya, diğer tüm öznitelikler ve dinleyiciler (`name`, `required`, `disabled`, `aria-*`, `enterkeyhint`, `@keydown` ...)
  yerel kontrole gider. `id` verilmezse `useId()` ile üretilir. `BaseInput type="number"` olsa da model string kalır.
- `BaseInput type="date"` (Faz 4, servis randevusu): yerel tarih seçici; model `YYYY-MM-DD` string'idir, `min`/`max` öznitelik olarak
  verilir (kurala bağlı tarih hesabı istemcide `onMounted` sonrası yapılır — SSG çıktısı deterministik kalır). Değer metni sola hizalanır.
- `BaseImage`: `class`/`style` sarmalayıcıya, diğer öznitelikler (`srcset`, `fetchpriority`, `id` ...) `<img>`'ye gider; `load`/`error` `Event` taşır.
- `BaseTag`: `active` tanımlıysa `aria-pressed`'li düğme, yalnız `@click` dinleniyorsa düğme, aksi halde `<span>`; `click`/`remove` `MouseEvent` taşır.
  Kaldır düğmesi `aria-label="Kaldır"` + etiket metnine `aria-describedby`.
- `BaseIconButton`: `pressed` verilmezse `aria-pressed` yazılmaz; `aria-pressed="true"` iken ikon turuncu.
- `BasePrice`: `default`/`discount` yazı boyutunu kapsayıcıdan devralır; `old` (--fs-sm, üstü çizili), `small` (--fs-sm), `large` (--fs-2xl) sabittir.
- `BaseRating`: gösterimde değer en yakın 0,5'e yuvarlanır (aria-label bir ondalıklı gerçek değeri söyler); `interactive` → radiogroup
  (ok tuşları/Home/End seçer, Enter/Boşluk seçer). `BaseEnergyLabel` `info-click` `MouseEvent` taşır.
- `BaseSkeleton` `width`/`height`/`radius`: sayı (px) veya CSS uzunluğu. `BaseDivider` `orientation?: 'horizontal'|'vertical'`.
- Hedef boyutu (Faz 4 sonu, WCAG 2.5.8 ≥ 24px): `BaseLogo` bağlantısı ve `BaseEnergyLabel`'ın "AB Ürün Bilgi Formu" bilgi düğmesi
  `min-block-size: 1.5rem` taşır (küçük mobil logoda SVG ~15px; enerji etiketinde `::after` dokunma alanını ayrıca büyütür).

### 13.2 Moleküller (`components/molecules/`, 52: Faz 1 sonunda 48; Faz 3'te + `MediaTextRow`; Faz 4'te + `GuideCard`, `GuideToc`, `StatusTimeline`)

| Bileşen | Props | Emits / Slot |
|---|---|---|
| `FormField` | `label: string`, `id: string`, `error?: string`, `hint?: string`, `required?: boolean` | slot default (giriş alanı); hata `role="alert"`, id `${id}-error` |
| `SearchBar` | `modelValue: string`, `placeholder?`, `loading?`, `autofocus?`, `size?: 'md'\|'lg'` | `update:modelValue`, `submit(q: string)`, `clear`, `focus` |
| `QuantitySelector` | `modelValue: number`, `min?` (1), `max?` (5), `disabled?`, `size?: 'sm'\|'md'`, `itemLabel?: string` (ürün adı → "Adedi artır: <ad>", grup "Adet seçimi: <ad>") | `update:modelValue` |
| `Breadcrumb` | `items: BreadcrumbItem[]` (ilk öğe ev ikonu) | — |
| `ProductPrice` | `price: number`, `oldPrice?: number \| null`, `discountRate?: number \| null`, `size?: 'sm'\|'md'\|'lg'`, `showVatNote?: boolean` (`lg`: 20px fiyat, "KDV dahil" alt satırda — ürün detayı) | — |
| `ProductCard` | `product: ProductSummary`, `isFavorite?`, `isCompared?`, `compareDisabled?`, `adding?: boolean`, `headingLevel?: 2\|3`, `priority?: boolean` (eklendi; görsel `eager` + `fetchpriority="high"`) — Profilo alt yarısı: kod \| yıldız puanı (yorumlara bağlantı), 20px mavi ad, özellik çipi, solda enerji etiketi / sağda fiyat sütunu (eski fiyat, fiyat, "KDV dahil", stok), sağa yaslı 32px "Sepete Ekle" (mobilde tam genişlik) + turuncu "Karşılaştırın". Düğme/hızlı bakış/karşılaştır ürün adını içeren erişilebilir ad taşır. `compareDisabled` iken kutu `aria-disabled` + soluk + açıklama; tıklama yine `toggle-compare` yayar (useCompare sınır uyarısını gösterir) — Faz 3 GS-01, ISLEV-08 | `add-to-cart`, `toggle-favorite`, `toggle-compare`, `quick-view` (payload: product) |
| `ProductCardSkeleton` | — | — |
| `ProductMiniCard` | `product: Pick<ProductSummary,'id'\|'name'\|'image'\|'price'>`, `to?: string`, `meta?: string` | slot `actions` |
| `CategoryTile` | `name: string`, `image: string`, `to: string`, `count?: number`, `fit?: 'cover'\|'contain'` (eklendi; `contain`: beyaz zeminde dekupe görsel) | — |
| `CampaignCard` | `campaign: Campaign`, `layout?: 'card'\|'row'\|'row-reverse'` — CTA kompakt 32px çerçeveli düğme (12px kalın, 44px dokunma alanı; Faz 3 GS-08) | — |
| `FeatureCard` | `title: string`, `text: string`, `image: string`, `to?: string`, `ctaLabel?: string` — `to` varsa kompakt 32px çerçeveli CTA düğmesi (Faz 3 GS-08) | — |
| `InfoCard` | `icon: IconName`, `title: string`, `text: string`, `to: string`, `linkLabel?: string` ("Ayrıntılı Bilgi"), `samePage?: boolean` (false; Faz 4 sonu — bağlantı bulunulan sayfanın bir çapasına/sorgusuna gidiyorsa `aria-current="false"` yazılır: vue-router tam eşleşmesi sorguyu ve çapayı yok saydığı için ekran okuyucu aksi hâlde "geçerli sayfa" der; `/services` kartları) | — |
| `SectionHeader` | `title: string`, `subtitle?`, `level?: 2\|3`, `linkLabel?`, `linkTo?`, `align?: 'left'\|'center'` | slot `actions` |
| `SliderTrack` | `ariaLabel: string`, `perView?: { mobile: number; tablet: number; desktop: number }` (2.2/4.2/5 vars.), `gap?: string`, `showControls?: boolean`, `showProgress?: boolean` (eklendi, vars. true) — scroll-snap + oklar + ilerleme çubuğu; oklar Profilo kare (mobil 32px / ≥720px 48px, 4px köşe; etkin turuncu, sınırda mavi-gri) | slot default (her çocuk bir slayt) |
| `CarouselControls` | `canPrev: boolean`, `canNext: boolean`, `progress?: number` (0-1), `label?: string`, `controls?: string` (eklendi; okların `aria-controls` id'si) — Profilo kare okları: mobil 32px / ≥720px 48px, etkin turuncu kenarlık + ok, sınırda mavi-gri kenarlık + gri ok (Faz 3 GS-07) | `prev`, `next` |
| `SortDropdown` | `modelValue: ProductSort`, `options?: { value: ProductSort; label: string }[]` — beyaz kenarlıksız düğme (mobil 32px / ≥720px 48px), "Sıralama[: değer]" + sağda `chevron-up-down`; etkin seçenek zemin + 3px mavi sol çizgi, klavye odağında mavi çerçeve (Faz 3 GS-13, KAL-08) | `update:modelValue` |
| `FilterGroup` | `facet: ProductFacet`, `selected: string[]`, `collapsible?`, `initiallyOpen?` | `update:selected(values: string[])` |
| `FilterDropdown` | `facet: ProductFacet`, `selected: string[]` (filtre çubuğundaki açılır menü) — beyaz kenarlıksız 48px düğme, 14px yarı kalın + 20px chevron; seçim varken mavi kenarlık (Faz 3 GS-13) | `update:selected` |
| `PriceRangeFilter` | `min: number`, `max: number`, `modelValue: { min?: number; max?: number }` | `update:modelValue` |
| `FilterChips` | `chips: ActiveFilterChip[]` | `remove(chip)`, `clear-all` |
| `Pagination` | `page: number`, `totalPages: number`, `siblingCount?: number` | `update:page(page: number)` |
| `MediaTextRow` | `title: string`, `text: string`, `image: string`, `imageAlt?` (''), `linkLabel?` + `link?`, `mediaPosition?: 'start'\|'end'` ('end'), `headingLevel?: 2\|3` (2) — yeni (Faz 3 GS-11): <720 görsel üstte tek sütun; ≥720 iki eşit sütun, görsel sağda/solda (yalnız CSS `order`); 16:9 `lazy` görsel; turuncu bağlantı açık turuncu alt çizgili | — |
| `AccordionItem` | `title: string`, `open?: boolean`, `id?: string`, `headingLevel?: 2\|3\|4` | `update:open`; slot default |
| `TabNav` | `tabs: { id: string; label: string }[]`, `active: string`, `variant?: 'underline'\|'pill'`, `ariaLabel?: string` (eklendi; vars. "Sayfa bölümleri") | `select(id: string)` |
| `SpecGrid` | `specs: ProductSpec[]`, `columns?: 2\|3\|4` (etiket 14px kalın koyu, değer 13px gri; satırlar arası yatay, ≥720 sütunlar arası dikey ayırıcı) | — |
| `HighlightCard` | `highlight: ProductHighlight` (çerçevesiz `#eff3f9`; büyük başlık + açıklama görünür, ince turuncu "+" ayrıntıyı aç/kapa) | — |
| `DocumentCard` | `document: ProductDocument` (çerçevesiz `#eff3f9`; başlık + sağ altta turuncu indir/bağlantı ikonu; tür yalnız ekran okuyucuya) | `open` |
| `VariantSelector` | `group: ProductVariantGroup`, `currentId: string` | — (NuxtLink ile diğer ürüne gider) |
| `RatingSummary` | `breakdown: RatingBreakdown` | slot `actions` |
| `ReviewItem` | `review: Review`, `canEdit?: boolean`, `showHelpful?: boolean` (Faz 2'de eklendi, vars. `true`; `false` → "faydalı mıydı?" oylaması çizilmez — kullanıcının kendi yorumu) | `edit`, `delete`, `vote(helpful: boolean)` |
| `CartLineItem` | `item: CartItem`, `compact?: boolean`, `disabled?: boolean` | `update-quantity(qty: number)`, `remove` |
| `PriceSummary` | `totals: CartTotals`, `couponCode?: string \| null`, `title?: string` | slot `footer` |
| `CouponForm` | `appliedCode?: string \| null`, `loading?: boolean`, `error?: string` | `apply(code: string)`, `remove` |
| `ShippingOptionCard` | `method: ShippingMethod`, `selected: boolean`, `subtotal: number` | `select` |
| `PaymentCardPreview` | `number: string`, `holder: string`, `expiry: string`, `brand: CardBrand` | — |
| `InstallmentTable` | `options: InstallmentOption[]`, `selected?: number`, `selectable?: boolean` | `select(months: number)` |
| `AddressCard` | `address: Address`, `selectable?`, `selected?`, `showActions?` | `select`, `edit`, `delete`, `set-default` |
| `OrderCard` | `order: Order` | — (detay linki) |
| `OrderStatusBadge` | `status: OrderStatus` | — |
| `StoreCard` | `store: DealerStore` | — |
| `StepIndicator` | `steps: { key: string; label: string }[]`, `current: string`, `completed: string[]` | — |
| `AlertBox` | `variant: 'info'\|'success'\|'warning'\|'error'`, `title?`, `dismissible?`, `icon?: IconName` (türün ikonunu değiştirir), `live?: boolean` (true; Faz 4 sonu — `false` → `role="note"`: sayfayla birlikte gelen sabit not, canlı bölge değil) | `dismiss`; slot. CSS: `--alert-accent`, `--alert-bg`, `--alert-icon-color`, `--alert-title-weight`, `--alert-title-color` |
| `EmptyState` | `icon?: IconName`, `title: string`, `description?`, `actionLabel?`, `actionTo?`, `variant?: 'default'\|'plain'` (plain: ikonsuz, sola hizalı, normal metin başlık, küçük çerçeveli düğme) | slot |
| `ErrorState` | `title?`, `message?`, `retryLabel?` | `retry` |
| `ModalShell` | `open: boolean`, `title: string`, `size?: 'sm'\|'md'\|'lg'\|'xl'`, `hideTitle?: boolean` — `<Teleport to="#teleports">`, ESC/overlay ile kapanır, odak tuzağı, scroll kilidi; başlık ve alt bölüm `<div>` (diyalog içinde banner/contentinfo bölgesi yok — DrawerShell ile aynı, Faz 3 KAL-11) | `close`; slot default, `footer` |
| `DrawerShell` | `open: boolean`, `title?: string`, `side?: 'left'\|'right'\|'bottom'`, `width?: string` | `close`; slot `header`, default, `footer` |
| `ToastItem` | `toast: Toast` | `dismiss(id: number)` |
| `PasswordStrength` | `password: string` | — |
| `SocialLinks` | `variant?: 'default'\|'muted'` | — |
| `GuideCard` | `guide: BuyingGuideSummary`, `headingLevel?: 2\|3` (3), `categoryLabel?: string` (üst satır etiketi), `ctaLabel?: string` ("Rehberi oku") — Faz 4; `<article aria-labelledby>`, 16:9 `BaseImage` (lazy), başlık + 3 satır özet + "N dk okuma"; CTA `aria-label="<cta>: <başlık>"` (44px dokunma alanı) | — |
| `GuideToc` | `items: GuideTocItem[]` (`{ id, title }`), `title?: string` ("Bu rehberde"), `activeId?: string` (okunan bölüm → `--active` + `aria-current="location"`), `placement?: 'inline'\|'aside'` — Faz 4; `<nav aria-labelledby>` + h2 + numaralı `<ol>` çapa bağlantıları (≥720 iki sütun; `aside` ≥1200 tek sütun) | — |
| `StatusTimeline` | `steps: StatusTimelineStep[]` (`{ key, label, state: 'done'\|'current'\|'upcoming', icon: IconName, dateTime: string \| null, dateLabel: string \| null, note?, tone?: 'default'\|'success'\|'cancelled' }`), `label?: string` ("Durum adımları", `<ol aria-label>`), `orientation?: 'vertical'\|'responsive'` (vertical; `responsive` ≥720 yatay), `pendingLabel?: string` ("Bekleniyor") — Faz 4 onarım takibi; adımlar `utils/service-request.ts` → `buildServiceTimelineSteps(view)` ile kurulur. Etkin adım `aria-current="step"`, tamamlanan adıma ekran okuyucu için "(tamamlandı)", tarih `<time datetime>`; görünüm `OrderDetail` zaman çizelgesiyle aynı (2rem işaret, tamamlanan marka mavisi, etkin turuncu halka, `success` yeşil, `cancelled` gri) | — |

**Molekül notları (Grup B — ürün, ticaret ve içerik kartları, eklendi):**

- Olay yükleri (sözleşmede yükü yazılmayanlar; dinleyici yükü yok sayabilir): `DocumentCard` `open(document: ProductDocument)`,
  `ReviewItem` `edit(review: Review)` / `delete(review: Review)`, `CartLineItem` `remove(productId: string)`,
  `ShippingOptionCard` `select(method: ShippingMethod)`, `AddressCard` `select|edit|delete|set-default(address: Address)`.
- Molekül → molekül kullanımı **yoktur** (Faz 1 incelemesinde düzeltildi; önceden `ProductCard` → `ProductPrice`, `OrderCard` → `OrderStatusBadge` idi):
  `ProductCard` fiyatı `BasePrice` + `BaseBadge` ile çizer (karar `utils/price.ts` → `resolvePriceDisplay`, görünüm `ProductPrice size="md"` ile aynı);
  `OrderCard` durumu `BaseBadge` ile çizer (etiket/renk/ikon `utils/order-status.ts` → `getOrderStatusMeta`, `OrderStatusBadge` ile aynı).
  `CartLineItem` `QuantitySelector` kullanmaz; kendi −/+ düğmeleri vardır (üst sınır `item.maxQuantity`, sınırda "En fazla N adet";
  düğme adları ürün adını içerir: "Adedi azalt: <ad>" / "Adedi artır: <ad>"). `ProductBuyBox` ve `QuickViewModal` `QuantitySelector`'a
  `item-label` olarak ürün adını verir.
- `ProductCard`: enerji etiketinin "AB Ürün Bilgi Formu" bağlantısı ürün sayfasına gider (`navigateTo`); üst bileşen karşılaştırma
  değişikliğini reddederse onay kutusu prop değerine geri döner; stokta yoksa buton "Stokta yok" ve devre dışı; rozet ikonu yalnız geçerli `IconName` ise çizilir.
- `CampaignCard`: görsel oranı 4:3 (kampanya görselleri 4:3, kenarlarda fiyat/kod yazıları var); rozetler görselin üstüne bindirilmez,
  metin bloğundadır; `isActive === false` → "Sona erdi" rozeti + soluk görsel + "İncele"; `YYYY-MM-DD` tarihleri yerel öğlen olarak biçimlenir.
- `CartLineItem` kökü `container-type: inline-size` + `width: 100%`: tek satır düzeni (görsel | bilgi | adet | toplam | kaldır) yalnız
  ≥720px VE satır genişliği ≥40rem iken; daha dar sütunda iki satırlı düzen. `compact` → mini sepet düzeni.
- Radyo grupları: `ShippingOptionCard` sabit `name="shipping-method"` (sayfada tek grup); `AddressCard` her kart için benzersiz ad
  (teslimat + fatura listeleri birbirini bozmaz; Tab ile gezilir, Boşluk seçer); `InstallmentTable` tablo başına benzersiz ad, satıra tıklamak da seçer.
- `PriceSummary`: "Ürünler toplamı" = `subtotal + productDiscount` (indirim öncesi); kupon satırı kod varsa veya indirim > 0 ise
  (tutar 0 → "Uygulanmadı"); kargo "Ücretsiz" yalnız `itemCount > 0 && shipping <= 0`.
- `PaymentCardPreview`: yalnız son 4 hane görünür, `role="img"` + özet etiket; Visa/Mastercard logosu `/images/payment/*.webp`, Troy/Amex metin.
- `ReviewItem`: oy yerel ve tek seferlik (`aria-pressed`, sonra `aria-disabled`; teşekkür notu `role="status"`).
- `StoreCard`: telefon `tel:` (yalnız rakam/+), "Yol tarifi" Google Haritalar arama bağlantısı (yeni sekme, `noopener noreferrer`).

**Molekül notları (Grup A — form, gezinme, geri bildirim, kabuklar, eklendi):**

- Sözleşmeye eklenen isteğe bağlı prop'lar: `SliderTrack` `showProgress?` (vars. true), `CarouselControls` `controls?`, `TabNav` `ariaLabel?`.
  SFC `<script>` bloğundan dışa aktarılan sabit: `DEFAULT_SORT_OPTIONS`. Tipler (`SliderPerView`, `SortOption`, `PriceRangeValue`,
  `TabNavItem`) Faz 3'te (UYUM-06) `types/ui.ts`'e taşındı → `import type { … } from '~/types'`; SFC'ler eski içe aktarmalar için aynı adla
  yeniden dışa aktarır.
- `SliderTrack` her slot çocuğunu (v-for/Fragment düzleştirilir) `role="group"` slayta sarar; `defineExpose({ prev, next, scrollToIndex, canPrev, canNext,
  progress, scrollable })` → okları başlık satırında isteyen organizma `:show-controls="false"` verip ref ile `CarouselControls`'ü `SectionHeader #actions` slotuna koyar.
- `FormField` slot props `{ id, describedby, invalid }` (→ `BaseInput :id :describedby :invalid`); ipucu id'si `${id}-hint`.
- `SearchBar`: `<form role="search" action="/search" method="get">` + `name="q"` (JS'siz de çalışır); boş gönderim yalnız odaklar; `defineExpose({ focus })`.
- `QuantitySelector`: alan `role="spinbutton"` (↑/↓/Home/End); yazılan değer blur/Enter'da sınırlara kırpılır; değer değişmezse emit yok.
- `Breadcrumb`: ev ikonu her zaman çizilir, `items` başındaki `to: '/'` öğesi atlanır; mobilde tek satır yatay kaydırma (son öğe görünür alana kaydırılır).
- `SortDropdown` listbox: ↑/↓/Home/End/PageUp/PageDown, Enter/Boşluk seçer, Esc kapatır (odak düğmeye döner), harfle arama.
- `FilterGroup`: 6'dan fazla seçenek → "Daha fazla göster (N)"; adedi 0 olan (seçili olmayan) seçenek devre dışı. `FilterDropdown`: seçimler taslakta tutulur;
  "Uygula" yalnız değişiklik varsa `update:selected` yayar (facet sırasıyla); "Temizle" taslağı boşaltır; Esc / dışarı tıklama taslağı atar.
  Faz 2 düzeltmesi: `onFocusOut`'ta odak bileşeni **içeren** bir üst öğeye (ör. `<main tabindex="-1">`) geçiyorsa çıkış sayılmaz
  (`if (root.value && nextTarget.contains(root.value)) return`) — seçenek etiketine fareyle tıklayınca panelin kapanması giderildi.
- `PriceRangeFilter`: kök `<fieldset>` (bir formun içine konabilir); "15.000" / "1.299,90" kabul edilir; boş sınır anahtarsız yayılır (`{}` = fiyat filtresi yok).
- `Pagination`: öğe sayısı sabit (ilk/son sayfa + komşular + "…"); mobilde (`useBreakpoint().isMobile`) komşu sayısı 0.
- `AccordionItem`: `defineModel('open')` — `v-model:open` bağlanmazsa yerel durum; `id` kök öğeye yazılır (çapa bağlantısı).
- `AlertBox` `dismissible` → `dismiss` yayar ve kendini gizler; `error` → `role="alert"`, diğerleri `role="status"`; `live: false` → `role="note"`
  (Faz 4 sonu; canlı bölge yalnız sonradan beliren/değişen içerik içindir). `:live="false"` kullanan sabit notlar: about, after-sales-terms,
  customer-satisfaction, member-benefits, product-security (2), privacy, terms, buying-guides (liste ve detay), cart ("Önemli Uyarı"),
  payment-options, repair, returns (2), services, shipping, warranty ve `PaymentForm` ("Bu bir demo ödemedir"). `ErrorState` "Tekrar dene" düğmesi
  yalnız `@retry` dinleniyorsa çizilir. `EmptyState` düğmesi `actionLabel` + `actionTo` birlikte verilince çizilir (vars. ikon `package`).
- `ModalShell` / `DrawerShell`: Esc'yi içerideki bir bileşen `preventDefault` ettiyse (ör. açık açılır menü) kabuk kapanmaz; içerikte `[data-autofocus]` varsa
  ilk odak oraya. `ModalShell` mobilde alttan açılan sayfadır. `DrawerShell` slot props: `header` `{ close, titleId }`, `footer` `{ close }`; özel başlıkta
  ad `aria-label` (`title ?? 'Yan panel'`); `width` yalnız ≥720px'te uygulanır (mobilde yan çekmece tam genişlik).
- `ToastItem`: eylem bağlantısı tıklanınca da `dismiss(id)` yayar. `PasswordStrength`: ölçütler 8+ karakter, harf, rakam, özel karakter; 8'den kısa → "Zayıf".
- `CouponForm`: `apply(code)` kırpılmış kodu yayar (büyük harfe çevirme store'da); `error` kullanıcı yazınca gizlenir, yeni hata gelince ya da istek bitince yeniden görünür.
- `SocialLinks`: platformların genel ana sayfalarına (gerçek kurum hesabı değil) yeni sekmede açılan bağlantılar.

**Faz 1 inceleme notları (eklendi — organizma ve sayfa fazı bunlara güvenebilir):**

- Atomic denetim: atomlar yalnız HTML + `NuxtLink` + `utils/` kullanır (ikonlar `iconSvgAttrs` + `iconPaths`); moleküller store, `useApi`,
  veri composable'ı **ve başka molekül** kullanmaz. Paylaşılan gösterim mantığı `utils/` içindedir (Vitest testli, göreli import):
  - `utils/price.ts` → `resolvePriceDisplay(price: number, oldPrice?: number | null, discountRate?: number | null): { current: number; previous: number | null; rate: number | null }`
    (eski fiyat yalnız güncelden büyükse; verilen oran 1-99'a yuvarlanır, verilmezse eski/yeni fiyattan hesaplanır; geçersiz/negatif fiyat → 0).
  - `utils/order-status.ts` → `ORDER_STATUS_META` (`as const satisfies Record<OrderStatus, { label: string; variant: BadgeVariant; icon: IconName }>`)
    ve `getOrderStatusMeta(status: OrderStatus)` (bilinmeyen değer → `received`). `OrderDetail` durum zaman çizelgesi etiket/ikonları buradan okur (yeniden yazılmaz).
- Organizmalar molekül kullanabilir: fiyat için `ProductPrice` (ürün detayı `size="lg" show-vat-note`, sepet/özet `size="sm"`), sipariş durumu için `OrderStatusBadge`.
- Gerçek props/emits farkları yukarıdaki Grup A/B notlarındadır (olay yükleri, eklenen isteğe bağlı prop'lar, SFC'den dışa aktarılan tipler, slot props, `defineExpose`).
- `.env.example` `API_CORS_ORIGIN` §8'deki varsayılana eşitlendi: `http://localhost:3000,http://127.0.0.1:3000`.
- Çalışma zamanı doğrulaması (geçici `pages/sandbox-check.vue`, silindi): 25 atom + 48 molekül canlı API verisiyle SSR'da çizildi; 375px ve masaüstünde
  hidrasyon uyarısı / Vue uyarısı / konsol hatası yok, yatay taşma yok; modal/çekmece odak tuzağı, Esc, odak iadesi ve scroll kilidi
  (`<html>` `overflow: hidden` + `--scroll-lock-gap`) çalışıyor. Sayfalar eklenene kadar `NuxtLink` hedefleri için "No match found" router uyarısı beklenir.
- Gizli (arka plan) sekmede `requestAnimationFrame` durur → `<Transition>` ile kapanan modal/çekmece sekme görünür olunca DOM'dan kalkar; bu hata değildir.

### 13.3 Organizmalar (`components/organisms/`, 54: Faz 2 sonunda 50; Faz 3'te + `ProductHeading`, `InfoHero`; Faz 4'te + `ServiceRequestForm`, `RepairStatusLookup`)

Faz 2 sonundaki **gerçek** dış arayüz (props varsayılanları parantez içinde; Faz 3–4 eklemeleri satırlarda işaretli). Emits/slot sütunu boşsa organizma emit etmez; kart, sepet,
favori ve karşılaştırma olaylarını kendi içinde store/composable ile işler. Organizma → organizma kullanımı (Faz 4 sonunda da) yalnız şunlardır:
`AppHeader` → `UserMenu`, `LoginModal` → `LoginForm`, `AddressFormModal` → `AddressForm`, `ReviewSection` → `ReviewForm`,
`RecentlyViewed` → `ProductCarousel`. Organizmalar sayfa/layout import etmez.

| Bileşen | Props (varsayılan) | Emits / slot | Store / composable | Görev |
|---|---|---|---|---|
| `AppHeader` | — | — | catalog, cart, ui, `useStickyHeader`, `useHydrated` | Masaüstü 2 satır / tablet tek satır / mobil 2 satır; 120px'te 56px sabit kompakt satır (kabuk yüksekliği `--header-height` → belge akışı kaymaz). Menü `catalog.navigation`: alt öğeli → `ui.openNav(label)` (`aria-haspopup="dialog"`), değilse link; aktif rota en uzun eşleşmeyle turuncu alt çizgi. `UserMenu` + sepet rozeti `<ClientOnly>` |
| `UserMenu` | — | — | auth, `useClickOutside`, `useLogout` | WAI-ARIA menü düğmesi (↑/↓/Home/End, Esc → odak düğmeye). Misafir: "Giriş yap" (`/login?redirect=<fullPath>`) + "Üye ol"; oturum açık: 5 hesap bağlantısı + "Çıkış yap" (`useLogout`: onaysız → `/` → `auth.logout()` → toast; AccountSidebar ile aynı) |
| `NavDrawer` | — | — | catalog, ui, auth | Sol `DrawerShell` (26.25rem); L1 → L2 → L3 kayan paneller, "Geri" (←/Backspace), `ui.navSection` ile bölümden açılma; link tıklanınca kapanır; altta oturum bağlantıları + müşteri hizmetleri |
| `SearchOverlay` | — | — | ui, `useSearchSuggestions`, `useRecentSearches`, `useFocusTrap`, `useScrollLock` | Üstten katman (kendi Teleport'u); öneriler (ürün/kategori/terim), son aramalar, popüler aramalar; ↓/↑ dolaşım; gönder → `recent.add` + `/search?q=`; `/search`'te mevcut sorguyla açılır; durum `aria-live`. Faz 3 ISLEV-03: son aramadan silince odak aynı sıradaki (yoksa önceki) silme düğmesine, liste boşalınca / "Temizle"den sonra arama kutusuna geçer; açıkken belge düzeyinde Esc dinleyicisi (odak panel dışına düşse de kapanır) |
| `AppFooter` | — | — | catalog | `--color-surface-alt` zemin; ≥720 4 sütun (720–1199: 2×2), <720 akordeon (h2); ödeme logoları, yasal linkler; "Çerez Ayarları" → `useLocalStorage(STORAGE_KEYS.cookieConsent)` = `null` (CookieBanner yeniden açılır). Faz 4 dengeli 6/7/6/7 satır: Ürün Kategorileri (+ Tüm Ürünler), Online Satış (+ Kampanyalar, Ürün Karşılaştırma), Müşteri Hizmetleri (+ `/services`, `/repair`, `/buying-guides`), Profilo Dünyası (+ `/member-benefits`, `/customer-satisfaction`, `/product-security`); yasal satıra `/after-sales-terms`. Tüm alt bilgi bağlantıları `prefetch-on="interaction"` (~29 bağlantının rota parçası / `_payload.json` önyüklemesi görünürlükte değil, üzerine gelince/odakta) |
| `NotFoundView` | `homeMode?: 'link' \| 'clear-error'` ('link') | — | catalog | "404" + H1 "Aradığınız sayfayı bulamadık", `SearchBar` → `/search`, "Ana sayfaya dön" (`clear-error` → `clearError({ redirect: '/' })`), popüler kategoriler. `pages/[...slug].vue` ve `error.vue` kullanır |
| `MiniCartDrawer` | — | — | cart, ui, `useCart` | Sağ `DrawerShell`; "Sepetim (N ürün)", ücretsiz kargo çubuğu, kompakt `CartLineItem`, boş durum; "Sepete Git" / "Alışverişi Tamamla"; içerideki bağlantı tıklanınca kapanır; kaldırınca odak sonraki satıra |
| `ToastContainer` | — | — | ui | İki kalıcı canlı bölge (polite / hatalar assertive); sağ alt 25rem, mobilde tam genişlik; mini sepet açıkken (≥720) çekmecenin soluna; mobilde çekmece/modal açıkken `top: 4rem` |
| `CookieBanner` | — | — | `useLocalStorage` (+ `ModalShell`, `BaseSwitch`) | Alt sabit bant: "Tümünü kabul et" / "Seçiminizi özelleştirin" / "Tümünü reddet"; karar yalnız mount + kayıt okunduktan sonra verilir (SSR'da bant yok); biçim §17.3 |
| `CompareBar` | — | — | compare, `useApi`, `useHydrated`, `useToast` | `compare.count > 0` iken alt sabit çubuk; ürün bilgisi `/products?ids=…&limit=48`; "Karşılaştır (N/3)" (N<2 devre dışı + ipucu), "Temizle"; `/compare`, `/checkout*`, `/order-confirmation*`'da gizli |
| `BackToTop` | — | — | — | 600px'ten sonra görünür; `scrollTo` (reduced motion → `auto`); klavyeyle → odak `.skip-link`, fareyle → `#main` |
| `ConfirmDialog` | — | — | ui | `ui.confirm()` modalı (ModalShell sm); "Vazgeç" ilk odak; onay `await payload.onConfirm()` → `ui.resolveConfirm(true)`; hata → pencere içi AlertBox; odak güvenlik ağı (açan öğe, yoksa `#main`) |
| `LoginForm` | `redirectTo?: string`, `compact?: boolean` (false) | `success: []` | auth, `useFormValidation`, `useToast` | E-posta + şifre (göster/gizle) + "Beni hatırla" + "Şifremi unuttum" + Google (altında `aria-describedby` notu: açılır pencere desteklemeyen uygulama içi tarayıcılarda e-posta ile giriş / normal tarayıcı); hata AlertBox; başarı toast; güvenli `redirectTo` verilirse kendisi yönlendirir |
| `RegisterForm` | `redirectTo?: string` | `success: []` | auth, `useFormValidation`, `useToast` | Ad, soyad, e-posta, cep telefonu (blur'da `formatPhone`), şifre + `PasswordStrength`, şifre tekrar, KVKK (zorunlu), ticari ileti |
| `ForgotPasswordForm` | — | — | auth, `useFormValidation` | `auth.sendPasswordReset`; başarıda nötr bilgi (kayıtsız e-posta da başarı sayılır — e-posta numaralandırma koruması) |
| `LoginModal` | — | — | ui | `ui.openModal('login', { reason?, redirectTo? })` → ModalShell md + `LoginForm compact`; `reason` → info AlertBox; "Üye olun" → `/register?redirect=` |
| `HeroBanner` | `banners: Banner[]`, `headingLevel?: 1 \| 2 \| 'none'` (2), `contentAlign?: 'left' \| 'right'` ('left'), `ariaLabel?` ('Öne çıkanlar') | — | — | Tam genişlik `<picture>` (mobil görsel <720) + beyaz metin kutusu; çoklu banner → oklar + noktalar + klavye, görünmeyen slaytlar `inert`; **otomatik geçiş yok**; ilk görsel `eager` + `fetchpriority="high"`; CTA mobilde kompakt 32px, ≥720px 56px, ≥1200px 64px (Faz 3 GS-08) |
| `CampaignSlider` | `campaigns: Campaign[]`, `title?` ('Öne Çıkan Yenilikler') | — | — | `SectionHeader` + başlık satırında `CarouselControls`; `SliderTrack` 1 / 2.2 / 3 `CampaignCard`; boşsa çizilmez |
| `CategoryShowcase` | `categories: Category[]`, `title?` ('Hangi ürünü arıyorsunuz?'), `showCampaignsTile?` (true) | — | — | 2 / 3 / 4 sütun `CategoryTile` ızgarası + "Kampanyalar" kutucuğu |
| `FeatureSlider` | `banners: Banner[]`, `title?` | — | — | Görünmez h2 + sağa yaslı oklar (`title` verilirse `SectionHeader`); 1 / 2.2 / 3 `FeatureCard` |
| `PromoBlock` | `banner: Banner` | — | auth | "Benim Profilom": misafir → CTA (`banner.link`, yoksa /register) + "Giriş yapın"; üye (hidrasyondan sonra) → "Hesabıma git"; CTA kompakt 32px (Faz 3 GS-08) |
| `InfoCardsSection` | `variant?: 'default' \| 'compact'` ('default'), `title?` | — | — | 4 statik bilgi kartı (1 / 2 / 4 sütun); başlık yoksa görünmez h2; `compact` boş sepet/404 gibi sayfa altları için. Bilgi sayfalarında `layouts/info.vue` içeriğin sonunda kendisi çizer (sayfalar eklemez) |
| `ProductGrid` | `products: ProductSummary[]`, `loading?` (false), `skeletonCount?` (6), `columns?: 3 \| 4` (3), `emptyTitle?`, `emptyDescription?`, `emptyIcon?: IconName` ('package'), `emptyActionLabel?` + `emptyActionTo?`, `headingLevel?: 2 \| 3` (3), `ariaLabel?` ('Ürün listesi'), `eagerCount?: number` (0; eklendi — ilk N kart görseli `eager` + `fetchpriority="high"`, en fazla 4; arama sayfası 1 verir — Faz 3 KAL-17) | slot `#empty` | `useCart`, `useFavorites`, `useCompare`, ui | Mobil 1 / ≥720 2 (`columns=4` → 3) / ≥1200 `columns`; iskelet (`aria-busy`), yenilenirken soluk liste, `role="status"` duyuru; hızlı bakış `ui.openModal('quickView', { productId })` |
| `ProductCarousel` | `products: ProductSummary[]`, `title: string`, `loading?` (false), `linkTo?`, `linkLabel?` ('Tümünü gör'), `skeletonCount?` (4) | — | `useCart`, `useFavorites`, `useCompare`, `useHydrated`, ui | `SectionHeader` + `SliderTrack` 1.25 / 2.5 / 4 `ProductCard`; olaylar ProductGrid ile aynı; boş + yüklenmiyor → çizilmez. Yer işaretleri: `<section aria-label="title">` + kaydırıcı bölgesi "`title` kaydırıcısı" (sarmalayan sayfa aynı adı vermez) |
| `CategoryHeader` | `category: CategoryDetail`, `total?: number`, `related?: Category[]` ([]) | — | — | Breadcrumb, H1, 3 satır kısaltılmış açıklama (tam metin SSR'da; "Daha fazla göster": açıklama 130 karakteri aşıyorsa yeri SSR'da ayrılır, taşma yoksa yalnız gizlenir → CLS yok), alt/ilgili kategori kutucukları (Profilo: beyaz kart, `tileImage ?? image` sığdırılmış, 2 satırlık ad yeri ayrılmış; <1200 kaydırıcı + ilerleme çubuğu, ≥1200 5 sütunlu ızgara — Faz 3 GS-06), h2 "Toplam N Ürün" |
| `FilterBar` | `facets: ProductFacet[]`, `total: number`, `loading?` (false), `maxInline?` (4) | — | `useProductFilters`, ui | Yapışkan çubuk (`top: var(--header-height-compact)`): sıralama + satıra sığan kadar `FilterDropdown` + "Tüm filtreler" (`ui.openDrawer('filter')`) + aktif çipler; kök `display: contents` (§17.4). Profilo görünümü: beyaz kenarlıksız düğmeler, 24px aralık, mavi-gri ayraç; menü gizle/göster kuralları `.filter-bar__controls` önekiyle (stil sırasından bağımsız, CLS yok — Faz 3 GS-13, KAL-09) |
| `FilterPanel` | `facets: ProductFacet[]`, `priceRange: PriceRange`, `total: number`, `loading?` (false) | — | `useProductFilters`, ui (`drawers.filter`) | Sağ `DrawerShell` (27rem): seçili çipler, `FilterGroup`'lar, fiyat aralığı, "Stokta olanlar" / "İndirimli ürünler"; değişiklik anında URL'ye; "Temizle" / "N ürünü göster" |
| `BrandHero` | `brand: Brand`, `productsAnchor?` ('urunler') | — | — | Tam genişlik `heroImage` + beyaz panel (H1 seri adı, slogan, açıklama, "Ürünleri incele" → `#urunler`) + öne çıkanlar |
| `ProductGallery` | `images: ProductImage[]`, `badges?: ProductBadge[]` ([]), `productName: string` | — | — | Scroll-snap sahne (≥1200 32rem yükseklik, görsel ≤30rem), sağ üstte "1 / 3" sayacı, sütun kenarlarında 32px oklar (≥720, 44px dokunma alanı), noktalar (<720), küçük resimler, lightbox (`ModalShell xl`); sahnede **ve lightbox'ta** ←/→/Home/End. Slayt izi `<div>`, her slayt `<div role="group" aria-roledescription="slayt" aria-label="N / toplam">` (Faz 4 sonu; önceki `<ul>` / `<li role="group">` axe `list` ve `aria-allowed-role` kurallarına takılıyordu → ürün sayfası Lighthouse erişilebilirlik 96 → 100) |
| `ProductHeading` | `product: Pick<Product, 'id' \| 'name' \| 'rating' \| 'reviewCount'>`, `breadcrumb: BreadcrumbItem[]`, `ratingSummary?: RatingBreakdown \| null` (null) | — | — | **Sayfanın tek H1'i**; mobil "‹ üst kategori" / ≥720 Breadcrumb, yıldızlar + "N Değerlendirme" (→ `#yorumlar`, başlığa odak), ürün kodu (`--color-accent-text`). Puan: `ratingSummary.count > 0` ise Firestore özeti, yoksa katalog (ilk çizim hep katalog → hidrasyon güvenli) |
| `ProductBuyBox` | `product: Product` | — | `useCart`, `useFavorites`, `useCompare`, `useToast`, ui | Fiyat (`ProductPrice lg`) + stok, enerji etiketi, düz ana özellik satırı, `#product-buy-box-cta` (adet ≤ `getMaxCartQuantity` + "Sepete Ekle" aynı satırda), varyantlar, "Karşılaştırın" (`BaseCheckbox tone="primary"`) + favori, bilgi satırları (Teslimat Süresi / Bakım Fırsatları / Ek Garanti Fırsatları — ⓘ düğmesi `aria-expanded` ile kısa bilgiyi açar, tek açık, Esc kapatır; garanti süresi burada), ikonsuz "Taksit Seçenekleri" (`ui.openModal('installments', { amount })`). Normal akışta tek blok (`display: contents` / `order` yok) |
| `StickyProductBar` | `product: Product`, `sections: { id: string; label: string }[]`, `triggerId?` ('product-buy-box-cta') | — | `useCart`, compare | `triggerId` görünmez olunca: ≥720 üstte ürün çubuğu + `TabNav` bölüm sekmeleri (kaydır + başlığa odak), <720 altta fiyat + "Sepete Ekle" (karşılaştırma listesi doluyken gizli) |
| `ProductInfoSections` | `product: Product` | slot `#after-specs` | `useToast` | Özet Teknik Bilgi, Öne Çıkanlar, Sertifikalar, Ek Ürün Bilgileri (akordeon + Türkçe duyarsız "Ürün bilgisi ara"), Kılavuz ve Dokümanlar; bölüm id'leri `PRODUCT_SECTION_IDS` |
| `ReviewSection` | `product: Pick<Product, 'id' \| 'name' \| 'image' \| 'rating' \| 'reviewCount'>` | `summary-change(summary: RatingBreakdown \| null)` | `useReviews`, auth, ui, `useToast` | `#yorumlar`; yalnız istemcide yüklenir; özet, yıldız filtresi, sıralama, 5'er artan "Daha fazla değerlendirme göster"; misafir "Değerlendirme yaz" → login modalı; kendi yorumu düzenle/sil, oylama yok (`ReviewItem :show-helpful="false"`). Başarılı yüklemeden sonra (ve yorum ekle/sil ile) güncel özeti, ürün değişince / hata / Firebase yokken `null` yayar. Firestore'a ulaşılamazsa "henüz yorum yok" değil ErrorState + "Tekrar dene" (servis `getDocsFromServer`, §9.2) |
| `ReviewForm` | `initial?: ReviewInput`, `submitting?` (false) | `submit: [input: ReviewInput]`, `cancel: []` | `useFormValidation` | Puan 1–5 (radyo yıldızlar), başlık 3–100, yorum 10–2000, tavsiye; ilk hatalı alana odak |
| `QuickViewModal` | — | — | ui, `useApi`, `useCart` | `ui.openModal('quickView', { productId })` → `/products/:id` (istemci); görsel, ad, fiyat, stok, adet, "Sepete Ekle", "Ürün detayına git" |
| `InstallmentsModal` | — | — | ui, `useApi` | `ui.openModal('installments', { amount })` → `/installments?amount=`; `InstallmentTable selectable=false` |
| `RecentlyViewed` | `excludeId?: string` | — | catalog, `useApi`, `useToast` | Yalnız istemci; `catalog.recentlyViewed` − `excludeId`, ilk 8 → ProductCarousel "Son baktığınız ürünler" + "Geçmişi temizle" |
| `CompareTable` | `products: Product[]` | — | compare, `useCart`, `useToast` | Ürün başına sütun; genel bakış + `specGroups` birleşimi; "Yalnız farkları göster"; yapışkan ilk sütun; kaldırınca odak komşu sütuna |
| `CartItemList` | — | — | `useCart`, ui, `useToast` | Sepet satırları; kaldırma / "Sepeti temizle" `ui.confirm()`; onaylı kaldırmadan sonra odak sonraki (yoksa önceki) satırın ürün bağlantısına |
| `CheckoutSummary` | `totals: CartTotals`, `showCoupon?` (false), `showItems?` (false) | slot `cta` | cart | `<aside aria-label="Sipariş özeti">`; ≥1200 yapışkan (`--checkout-summary-top`); demo kupon ipuçları (PROFILO10 / HOSGELDIN500 / KAHVE15) |
| `AddressForm` | `initial?: Partial<AddressInput>`, `submitting?` (false), `submitLabel?` ('Adresi kaydet') | `submit: [input: AddressInput]`, `cancel: []` | `useFormValidation` | Bireysel/kurumsal adres; telefon blur'da `formatPhone`; "Vazgeç" yalnız `@cancel` dinlenirse çizilir |
| `AddressFormModal` | — | — | ui, `useAddresses`, auth, `useToast` | `ui.openModal('address', { addressId: null \| id })` → "Yeni adres" / "Adresi düzenle"; başlangıç değerleri açılışta dondurulur (yeni adreste profil arka planda okunuyorsa `auth.waitForProfile()` sonrası). Aynı içerikli adres ikinci kez eklenmez (`createAddress` dedupe) |
| `PaymentForm` | `amount: number`, `submitting?` (false) | `submit: [payload: { card: CardFormInput; installments: number }]` | `useFormValidation`, `useApi`, `useAsyncData` | Kart formu (Luhn, SKT, CVV; imleç korumalı biçimleme) + önizleme + taksit (`checkout-installments`, `server: false`) + sözleşme onayları; kartı saklamaz/loglamaz |
| `OrderDetail` | `order: Order` | — | `useToast` | h2 sipariş no + h3 bölümler; durum zaman çizelgesi, ürünler, adres anlık görüntüleri, ödeme (yalnız marka + son 4) |
| `AccountSidebar` | — | — | auth, favorites, `useLogout` | Kullanıcı bloğu + menü (`aria-current`); ≥1200 dikey kart, daha darda yatay sekme şeridi; "Çıkış yap" `useLogout` (onaysız → `/` → `auth.logout()` → toast; UserMenu ile aynı) |
| `ProfileForm` | — | — | auth, `useFormValidation`, `useToast` | Ad/soyad/telefon/ticari ileti; e-posta salt okunur; değişiklik yoksa "Kaydet" devre dışı. Faz 3: `auth.profileLoading` sürerken (değişiklik varsa "Kayıtlı bilgileriniz yükleniyor…") ve `auth.profileStale` iken (uyarı kutusu) "Kaydet" kapalı; profil sonradan gelince kullanıcının değiştirdiği alanlar korunur |
| `ContactForm` | — | — | `useApi`, `useFormValidation` | `POST /api/contact`; 201 → talep no paneli, 422 → alan hataları; `?subject=<anahtar>` konuyu seçer (§17.4) |
| `StoreLocator` | `stores: DealerStore[]`, `cities: string[]`, `loading?` (false), `filters?: StoreFilters` ({ city: '', q: '' }), `total?: number` | `'update:filters': [filters: StoreFilters]` | `useDebouncedRef` | İl seçimi + gecikmeli arama, `role="status"` özet, `StoreCard` ızgarası (önünde görünmez h2 "Yetkili satıcı listesi" → H1'den kartların h3'üne atlama yok; Faz 3 KAL-13); `StoreFilters` tipi `types/catalog.ts`'tedir (SFC eski içe aktarmalar için yeniden dışa aktarır) |
| `FaqAccordion` | `groups: FaqGroup[]` | — | `useDebouncedRef` | Türkçe duyarsız arama + `<mark>`, konu çipleri, `AccordionItem` (h3); `/faq#<soru-id>` derin bağlantısı soruyu açar ve odaklar |
| `InfoSidebar` | — | — | — | 3 grup bilgi bağlantısı (`aria-current`) "Bu bölümde: …" açılır listesinde; `layouts/info.vue` onu yalnız <1200'de, içeriğin üstünde gösterir (Faz 3 GS-02: ≥1200 Profilo gibi tek sütun, kenar menü yok). Faz 4: Müşteri Hizmetleri grubuna `/services`, `/repair`, `/buying-guides`, `/after-sales-terms`; Kurumsal'a `/member-benefits`, `/customer-satisfaction`, `/product-security`. Etkinlik ön ek eşleşmesiyle: tam eşleşme `aria-current="page"`, alt sayfa `aria-current="true"` (şimdilik kullanılmıyor: `/buying-guides/<slug>` `infoHero` sayfası olduğundan açılır liste orada çizilmez) |
| `InfoHero` | `title: string`, `image?: string`, `imageAlt?` (''), `imagePosition?` ('center'), `imageWidth?` (1600), `imageHeight?` (686) | — (slot `default`: görsel yoksa çizim) | — | Faz 3 GS-05: header altında tam genişlik sahne (mobil 35rem · ≥720 36rem · ≥1200 42rem) + sol altta beyaz başlık kutusu (h1; ≥1200 40px). Görsel `loading="eager"` + `fetchpriority="high"` (LCP); görsel yoksa slot çizimi `aria-hidden` gösterilir. Sayfa `definePageMeta({ layout: 'info', infoHero: true })` ile kullanır (/about, /contact) |
| `ServiceRequestForm` | — | — | `useApi`, `useFormValidation`, auth, `useRoute`, `useState('service-request:last-reference')` | Faz 4 `/services#servis-talebi`. `POST /api/service-requests`; 3 `<fieldset>` (Talep bilgileri: talep türü radyo kartları, ürün grubu, model/seri no, açıklama · Randevu tercihi: `BaseInput type="date"` — `min`/`max` ve "En erken: …" ipucu yalnız `onMounted` sonrası (İstanbul günü, yarın … +30 gün, pazar hariç) + saat aralığı · İletişim ve adres: ad soyad, cep telefonu (blur'da `formatPhone`), e-posta, il (`TURKISH_CITIES`), ilçe, açık adres) + KVKK onayı. İstemci kuralları sunucuyla aynı (`utils/service-request.ts`); boş gönderimde DOM sırasıyla ilk hatalı alana odak; 422 → alan hataları, ağ hatası → `AlertBox`. 201 → onay paneli (`role="region"`, h3 ile adlandırılır; kayıt no + "Kopyala" (44px dokunma hedefi) — `navigator.clipboard` yalnız tıklamada; desteklenmezse numara seçilir + Ctrl+C ipucu, `role="status"` duyurusu), son 4 hane hatırlatması, özet `<dl>`, sonraki adımlar, "Onarım takibine git" / "Yeni talep oluştur". Panel ve hata kutusu önce üst kenarı hizalanarak görünür alana getirilir (`scrollIntoView` + `preventScroll` odak; reduced motion → `auto`). `?type=installation\|repair\|maintenance` talep türünü seçer (onay paneli açıkken kart bağlantısıyla gelinirse panel kapanır, form yeniden görünür); oturum açık kullanıcıda boş ad/e-posta/telefon alanları profilden doldurulur (ilk açılışta, "Yeni talep oluştur"da ve `?type=` ile panel kapandığında) |
| `RepairStatusLookup` | — | — | `useApi`, `useFormValidation`, `useState('service-request:last-reference')` | Faz 4 `/repair`. Kayıt no (yazarken büyük harf, blur'da `SR-YYYY-NNNNNN` normalize) + son 4 hane (yalnız rakam; `maxlength` yok — yapıştırılan "12 34" önce süzülür) → `POST /api/service-requests/lookup`. Durumlar: boş yer tutucu (biçim örneği) · yükleniyor iskeleti (`aria-busy`) · bulunamadı (`AlertBox` warning + ipuçları + "Yeni sorgu" / "Yeni servis talebi oluşturun") · hata (`ErrorState` @retry) · sonuç `<article tabindex="-1">` (h2 kayıt no, `BaseBadge` durum, özet cümle, `<dl>` ürün grubu / talep türü / tarih / randevu, h3 "Durum geçmişi" + `StatusTimeline`, h3 "Teknisyen notu"). Sonuç ve "bulunamadı" uyarısı kalıcı `role="status"` bölgesiyle duyurulur (bulunamadı → API mesajı) ve odaklanır; bağlantı hatası `ErrorState` `role="alert"` ile (gerekirse önce üst kenar hizalanır; ≥1200 iki sütunda sonuç formun yanında görünürken sayfa kaydırılmaz). "Yeni servis talebi oluşturun" link görünümlü düğmesi ve demo "Sorgula" düğmeleri 44px dokunma hedefi. `<details>` "Demo kayıtlarıyla deneyin" → `SERVICE_DEMO_LOOKUPS` (her düğme `aria-label="<no> kaydını sorgula"`). `/services`'te yeni talep oluşturulduysa kayıt no doldurulur ve odak son 4 haneye geçer. ≥1200 `5fr/7fr`, form paneli yapışkan |

## 14. Layout'lar (5; templates — veri çekmez)

| Layout | Yapı | Sayfaya düşen |
|---|---|---|
| `default` | `.skip-link` → `#main`, `<AppHeader>`, `<main id="main" tabindex="-1">` + slot, `<AppFooter>` | Kapsayıcı (`.container` / `.container-wide`) ve bölüm boşlukları sayfadan |
| `auth` | Bölünmüş ekran: sol beyaz panel (üstte `BaseLogo` → /, ortada slot, altta "Ana sayfaya dön" + Gizlilik/Koşullar + eğitim notu); ≥1200 sağda `/images/lifestyle/camasir-1.webp` (sticky, `object-fit: cover`) | Slot en fazla **26.5rem** genişlikte ortalanır; sayfa kendi H1'ini ve formunu verir, kapsayıcı sınıfı kullanmaz |
| `checkout` | Sade header (logo, "Güvenli Alışveriş" kilit, destek telefonu `CUSTOMER_SERVICE_PHONE`; <720 yalnız ikon), `<main id="main">` + slot, sade footer (yasal linkler + Visa/Mastercard + eğitim notu); zemin `--color-surface-alt` | Sayfa kendi `.container-wide` kapsayıcısını ve dikey boşluğunu verir |
| `account` | `<AppHeader>`, `.bg-alt` bant içinde `.container-wide` iki sütun: ≥1200 `17.5rem` sticky `<AccountSidebar>` + `<main id="main">` slot; daha darda tek sütun (sidebar üstte, yatay sekme şeridi); `<AppFooter>` | Slot sütununun zemini yok (açık gri bant) → içerik kartlarını beyaz (`--color-surface`) çizin; kapsayıcı sınıfı kullanmayın |
| `info` | Faz 3 GS-02 — Profilo gibi **tek sütun**: `<AppHeader>`; yalnız <1200'de içeriğin üstünde `<InfoSidebar>` ("Bu bölümde" açılır listesi); `<main id="main" tabindex="-1">` içinde `.container-wide.prose` slot + sonda `.container-wide` `<InfoCardsSection>` (≥1200 4 sütun); `<AppFooter>`. `definePageMeta({ infoHero: true })` olan sayfada üst menü ve içerik üst boşluğu kalkar (sayfa en üste `<InfoHero>` koyar). `main` `overflow-x: clip` (tam genişlik hero yatay kaydırma açmaz, yapışkanlığı bozmaz) | `.prose` kuralları (ul/ol madde işareti, alt çizgili mavi `a`, h2/h3 üst boşluk) **alt bileşenlere sızar** → organizmalar kendi `list-style`/`padding`/`text-decoration` değerlerini verir (`:deep()` sıfırlama). Sayfa H1'i ≥1200 `clamp(var(--fs-5xl), 4.5vw, 4rem)` (1440'ta 64px); sayfa `InfoCardsSection` eklemez |

- Tüm layout'larda tek `<main id="main" tabindex="-1">` vardır; sayfalar `<main>` kullanmaz ve tek H1'i kendileri verir.
- `app.vue`: `<NuxtLoadingIndicator color="var(--color-primary)" :height="3" />`, `<NuxtRouteAnnouncer />` (istemci gezinmesinde sayfa başlığını
  ekran okuyuculara duyurur), `<NuxtLayout><NuxtPage /></NuxtLayout>`, 12 global organizma (`NavDrawer`, `SearchOverlay`, `MiniCartDrawer`,
  `LoginModal`, `QuickViewModal`, `AddressFormModal`, `InstallmentsModal`, `ConfirmDialog`, `ToastContainer`, `CookieBanner`, `CompareBar`, `BackToTop`)
  ve `await callOnce('catalog-bootstrap', () => useCatalogStore().bootstrap())`. Faz 3 KAL-01: `CookieBanner` DOM'da `<NuxtLayout>`'tan **önce**
  durur (klavye kullanıcısı karara ilk Tab'larda ulaşır; görsel konumu `position: fixed` ile yine alttadır), diğerleri sayfadan sonra.
- `error.vue`: `defineProps<{ error: NuxtError }>()`; `NuxtLayout name="default"` içinde 404 → `<NotFoundView home-mode="clear-error" />`, diğer kodlar →
  "Bir şeyler ters gitti" (`error.message || error.statusMessage`, geliştirmede ayrıntı) + "Ana sayfaya dön" (`clearError`) + "Sayfayı yenile".
  Nuxt hata durumunda `app.vue` yerine yalnız `error.vue`'yu çizdiği için **global katmanlar, katalog önyüklemesi, `NuxtLoadingIndicator` ve
  `NuxtRouteAnnouncer` error.vue'da da vardır** — `app.vue`'daki liste değişirse ikisi birlikte güncellenir.
- `<div id="teleports">` Nuxt tarafından otomatik eklenir; modal/çekmeceler `<Teleport to="#teleports">` kullanır.

## 15. Sayfa envanteri (46 sayfa dosyası) ve render modları

| Rota | Dosya | Layout | Render | Middleware | Veri / not |
|---|---|---|---|---|---|
| `/` | `pages/index.vue` | default | **SSR** | — | `home-banners-hero/feature/promo`, `home-campaigns-active` (`/campaigns?active=true&limit=12`), `home-categories` (`/categories?home=true`), `useProducts({ sort: 'recommended', limit: 10 }, { key: 'home-recommended', lazy: true })`; görünmez H1; WebSite JSON-LD; bölüm bazında hata toleransı |
| `/category/:slug` | `pages/category/[slug].vue` | default | **SSR** | — | `categories/:slug` + `useProducts` (route.query ile filtre/sıralama/sayfa); API 404 → `createError` 404; BreadcrumbList JSON-LD; canonical taban yol |
| `/product/:id` | `pages/product/[id].vue` | default | **SSR** | — | `useProduct(id)`, `/products/:id/similar` ve tamamlayıcı ürünler (`?category=temizlik-bakim&limit=9`, kendisi elenir) `lazy`; yorumlar ve son bakılanlar istemcide; Product + BreadcrumbList JSON-LD |
| `/products` | `pages/products/index.vue` | default | **SSR** | — | Tüm ürünler (filtre/sıralama/sayfa); `CategoryHeader`'a "Tüm Ürünler" sentetik `CategoryDetail` |
| `/search` | `pages/search.vue` | default | **SSR** | — | `search?q=`; <2 karakterde istek yok; eşleşen kategoriler; boşta popüler aramalar; **noindex** (ince/sınırsız sorgu sayfaları) |
| `/brand/:slug` | `pages/brand/[slug].vue` | default | **SSR** | — | `brands/:slug` + `products?brand=`; `brand.features` varsa BrandHero altında dönüşümlü `MediaTextRow` satırları; "Diğer seriler"; 404 → `createError` |
| `/campaigns` | `pages/campaigns/index.vue` | default | **SSR** | — | `campaigns-hero` (`/banners?placement=campaigns-hero`), `campaigns-list` (`/campaigns?limit=48`); kanal filtresi `?channel=online\|store` (SSR'da süzülü) |
| `/campaigns/:slug` | `pages/campaigns/[slug].vue` | default | **SSR** | — | `campaign-<slug>`; sona erdiyse AlertBox; katılım koşulları akordeonu; `ProductGrid` 4 sütun; BreadcrumbList JSON-LD; 404 → `createError` |
| `/stores` | `pages/stores.vue` | default | **SSR** | — | `stores?city=&q=&page=&limit=6`; filtre → `replace`, sayfa → `push` |
| `/about` | `pages/about.vue` | info | **SSG** | — | statik (Profilo Dünyası); `infoHero: true` → `InfoHero` (görsel) + dönüşümlü 1fr/1fr metin–görsel satırları (Faz 3 GS-05) |
| `/faq` | `pages/faq.vue` | info | **SSG** | — | `/faq` (build anında) + FAQPage JSON-LD |
| `/contact` | `pages/contact.vue` | info | **SSG** | — | statik + `ContactForm` (istemcide POST); `infoHero: true` → `InfoHero` (CSS çizimi: turuncu küpler + mavi kapsül) + dönüşümlü satırlar (çağrı merkezi, KVKK, satıcı başvurusu; ikon panelleri) + `#iletisim-formu` / çalışma saatleri (Faz 3 GS-05); aynı sayfaya giden 3 bağlantı ("Bize yazın" CTA'sı, KVKK başvurusu, satıcı başvurusu) `aria-current="false"` (Faz 4 sonu, §16.5) |
| `/privacy` | `pages/privacy.vue` | info | **SSG** | — | statik (KVKK + çerez; "Çerez tercihlerimi değiştir") |
| `/returns` | `pages/returns.vue` | info | **SSG** | — | statik |
| `/terms` | `pages/terms.vue` | info | **SSG** | — | statik |
| `/shipping` | `pages/shipping.vue` | info | **SSG** | — | `/shipping-methods` (build anında); boş yanıtta `EmptyState` "Teslimat yöntemi bulunamadı" → `/contact?subject=orders` (Faz 3 UYUM-05) |
| `/payment-options` | `pages/payment-options.vue` | info | **SSG** | — | statik + `/installments?amount=20000` örnek tablo; boş yanıtta `EmptyState` "Taksit seçeneği bulunamadı" → `/products` (Faz 3 UYUM-05) |
| `/warranty` | `pages/warranty.vue` | info | **SSG** | — | statik; servis talebi → `/services`, `/repair`, `/after-sales-terms` (Faz 4) |
| `/customer-service` | `pages/customer-service.vue` | info | **SSG** | — | statik hub + `/faq` ilk 4 soru; Faz 4: "Servis ve onarım" kartları (`/services`, `/repair`, `/buying-guides`, `/after-sales-terms`; ≥1200 4 sütun) + Kurumsal 6 kart (`/member-benefits`, `/customer-satisfaction`, `/product-security` eklendi) |
| `/member-benefits` | `pages/member-benefits.vue` | info | **SSG** | — | statik (Faz 4); `infoHero: true` → `InfoHero` CSS çizimi (çerçeveli `features/benimprofilom.webp` 616×462, eager + `fetchpriority="high"` + mavi kapsül + turuncu küpler); 8 avantaj kartı (çoklu bağlantı), misafir/üye tablosu, 3 adım. CTA: SSG HTML'i misafir ("Üye ol" `/register` + "Giriş yap" `/login`); hidrasyondan sonra `useHydrated() && auth.isLoggedIn` → "Hesabıma git" `/account` |
| `/after-sales-terms` | `pages/after-sales-terms.vue` | info | **SSG** | — | statik (Faz 4); "Bu sayfada" çapa listesi + 12 numaralı bölüm (`#kapsam` … `#ucretlendirme`, `#uyusmazlik`, `#yururluk`), tanımlar `dl` |
| `/customer-satisfaction` | `pages/customer-satisfaction.vue` | info | **SSG** | — | statik (Faz 4); 6 ilke kartı, 5 adımlı talep süreci, taahhüt tablosu (süreler `/contact`, `/warranty`, `/returns`, `/privacy` ile tutarlı), iletişim kanalları |
| `/product-security` | `pages/product-security.vue` | info | **SSG** | — | statik (Faz 4); sorumlu açıklama politikası: "Bu sayfada" + 7 numaralı bölüm, süreç/hedef süre tablosu; e-posta `guvenlik@profiloklon.example` (kurgusal) |
| `/buying-guides` | `pages/buying-guides/index.vue` | info | **SSG** | — | Faz 4; `infoHero: true` → `InfoHero` (`banners/hero-camasir.webp`); `buying-guides` → `/guides`; yükleniyor iskeleti / `ErrorState` + yeniden dene (hata görünümü `noindex`) / `EmptyState`; `GuideCard` ızgarası 1/2/4 sütun (<720 / ≥720 / ≥1200; 4 rehber tek satır, iskelet de 4 kart), "Her rehberde neler var?" 4 kart, karşılaştır/mağaza yardım kutusu, eğitim amaçlı içerik notu |
| `/buying-guides/:slug` | `pages/buying-guides/[slug].vue` | info | **SSG** | — | Faz 4; `buying-guide-<slug>` → `/guides/:slug` (API 404 → fatal `createError` 404 "Rehber bulunamadı"; diğer hatada `ErrorState` + yeniden dene, `noindex`, kırıntıda liste bağlantılı); `InfoHero` (rehber görseli) + Breadcrumb + okuma süresi / güncelleme tarihi (veriden, `utils/guide.ts` — Date/Intl yok) + `GuideToc` (<1200 satır içi, ≥1200 yapışkan yan sütun; okunan bölüm yalnız istemcide IntersectionObserver ile) + h2 bölümler (`scroll-margin-top`), ipucu kutuları, kendi kabında yatay kayan tablolar (`caption` + `th scope`, başlık metni yapışkan), kontrol listesi (`#kontrol-listesi`); "Bu rehberle ilgili ürünler" `ProductCarousel` (`/products?category=<categorySlug>&limit=8`, `server: false`; `immediate` açık — kategori yokken istek atmaz, yeniden deneme sonrası anahtar değişince çeker), "Diğer rehberler" (`buying-guide-others`, lazy, `GuideCard`); Article + BreadcrumbList JSON-LD (`guide-article-jsonld`, `guide-breadcrumb-jsonld`). Prerender rotaları `guides.json` slug'larından (`nuxt.config`) |
| `/services` | `pages/services.vue` | info | **SSG** | — | Faz 4 Servis Hizmetlerimiz; statik kabuk + `ServiceRequestForm` (istemcide `POST /api/service-requests`). `infoHero: true` → `InfoHero` CSS çizimi (turuncu halka, mavi kapsül, anahtar/takvim/kalkan/dişli kutucukları). Breadcrumb Ana Sayfa → Müşteri Hizmetleri → Servis Hizmetlerimiz; h2 bölümler: giriş + CTA (`#servis-talebi` — `aria-current="false"`, `/repair`), "Hizmetlerimiz" 6 `InfoCard` (1 / 2 / 3 sütun; kurulum/onarım/bakım kartları `?type=…#servis-talebi` (`:same-page` → `aria-current="false"`, Faz 4 sonu), yedek parça → `/contact?subject=product`, uzatılmış garanti → `/warranty`, Home Connect → `/brand/home-connect`), "Nasıl işler?" 4 adım, talep formu (≥1200 `3fr/2fr`, yanında yapışkan "Takip ve destek": `/repair`, `CUSTOMER_SERVICE_PHONE`, `/warranty`), "Sık sorulanlar" (`AccordionItem` h3) + demo bilgilendirmesi. Tarihe bağlı her şey (`min`/`max`, "En erken") `onMounted` sonrası → SSG çıktısı deterministik |
| `/repair` | `pages/repair.vue` | info | **SSG** | — | Faz 4 Onarım Takibi; h1 + giriş, `RepairStatusLookup` (istemcide `POST /api/service-requests/lookup`; kişisel veri URL'ye yazılmaz, `/services`'te oluşturulan numara `useState` ile taşınır), "Durumlar ne anlama geliyor?" 5 kart (1 / 2 / 5 sütun), "Kayıt numaranız yok mu?" (telefon + `/services#servis-talebi`, `/warranty`), demo bilgilendirmesi. Breadcrumb Ana Sayfa → Servis Hizmetlerimiz → Onarım Takibi |
| `/cart` | `pages/cart.vue` | default | **CSR** | — | cart store + "Size önerilenler" (`/products?sort=recommended&limit=10`, sepettekiler hariç). Ekmek kırıntısı yok; H1 "N ürün alışveriş sepetinizde"; uyarı kutusu beyaz zemin + turuncu şerit + `alert-circle` + "Önemli Uyarı:"; boş sepet `EmptyState variant="plain"` (Faz 3 GS-15) |
| `/checkout` | `pages/checkout.vue` (+ `<NuxtPage>`) | checkout | **CSR** | auth, cart-not-empty (alt rotalara da) | Tek H1 "Siparişinizi tamamlayın" + StepIndicator + `CheckoutSummary show-items` |
| `/checkout` (index) | `pages/checkout/index.vue` | ↑ | CSR | ↑ | `definePageMeta({ redirect: '/checkout/address' })`; yalnız yönlendirdiği için `useSeo` çağırmaz (tek istisna; CSR kuralı `X-Robots-Tag: noindex, nofollow` gönderir) |
| `/checkout/address` | `pages/checkout/address.vue` | ↑ | CSR | + checkout-step | `useAddresses` (yükleme engellemez); adres yoksa satır içi `AddressForm` (değerleri `auth.waitForProfile()` sonrası; kaydetme hatası formda kalır, yalnız LİSTE hatası ErrorState); fatura adresi aynı/ayrı. Başlık "Teslimat adresi (1/3) – Güvenli Ödeme" |
| `/checkout/shipping` | `pages/checkout/shipping.vue` | ↑ | CSR | + checkout-step | `/shipping-methods` → `ShippingOptionCard`. Başlık "Teslimat seçenekleri (2/3) – Güvenli Ödeme" |
| `/checkout/payment` | `pages/checkout/payment.vue` | ↑ | CSR | + checkout-step | `PaymentForm` → `checkout.placeOrder` → `/order-confirmation/<id>`. Başlık "Ödeme bilgileri (3/3) – Güvenli Ödeme" |
| `/order-confirmation/:id` | `pages/order-confirmation/[id].vue` | checkout | **CSR** | auth | Ödeme sonrası `checkout.lastOrder` (bellek, aynı id + uid); yenilemede `useOrders().getById`; başkasının/olmayan sipariş → EmptyState. İskelet ≥ ekran yüksekliği (alt bilgi kaymaz, CLS) |
| `/login` | `pages/login.vue` | auth | **CSR** | guest | `LoginForm` (+ `?redirect=` → `resolveSafeRedirect`) |
| `/register` | `pages/register.vue` | auth | **CSR** | guest | `RegisterForm` |
| `/forgot-password` | `pages/forgot-password.vue` | auth | **CSR** | guest | `ForgotPasswordForm` |
| `/account` | `pages/account.vue` (+ `<NuxtPage>`) | account | **CSR** | auth (alt rotalara da) | Breadcrumb + `<NuxtPage />` |
| `/account` (index) | `pages/account/index.vue` | ↑ | CSR | ↑ | Profilim: 3 özet kartı + `ProfileForm` + şifre sıfırlama |
| `/account/orders` | `pages/account/orders/index.vue` | ↑ | CSR | ↑ | `useOrders` + durum sekmeleri (Tümü / Devam eden / Tamamlanan / İptal) |
| `/account/orders/:id` | `pages/account/orders/[id].vue` | ↑ | CSR | ↑ | `getById` → `OrderDetail` |
| `/account/addresses` | `pages/account/addresses.vue` | ↑ | CSR | ↑ | `useAddresses` + `AddressFormModal` |
| `/account/favorites` | `pages/account/favorites.vue` | ↑ | CSR | ↑ | `account-favorites-<ids>` → `/products?ids=…&limit=48`; `ProductGrid heading-level=2` |
| `/account/reviews` | `pages/account/reviews.vue` | ↑ | CSR | ↑ | `useReviews().loadMine()`; `ReviewItem can-edit :show-helpful="false"` + satır içi `ReviewForm` |
| `/compare` | `pages/compare.vue` | default | **CSR** | — | compare store + `/products/:id` (her biri, 404 olan çıkarılır); noindex |
| `/*` (404) | `pages/[...slug].vue` | default | SSR | — | `NotFoundView` + `setResponseStatus(event, 404)` + noindex |
| hata | `error.vue` | (NuxtLayout default) | — | — | 404 → `NotFoundView home-mode="clear-error"`, diğerleri genel hata görünümü |

Render modları `nuxt.config.ts` `routeRules`'tadır: varsayılan `'/**': { ssr: true }` (ayrıca beyan edilmeyen her yol SSR — ör. `[...slug]`
404 yakalayıcı; Nitro kuralları özelden genele birleştirir, SSG/CSR kuralları bu varsayılanı ezer), **SSR** 9 açık kural (`/`, `/products`,
`/category/**`, `/product/**`, `/search`, `/brand/**`, `/campaigns`, `/campaigns/**`, `/stores`), **SSG 17 sayfa + 4 rehber detayı** (`STATIC_PAGES` → `prerender: true`: `/about`, `/faq`,
`/contact`, `/privacy`, `/returns`, `/terms`, `/shipping`, `/payment-options`, `/warranty`, `/customer-service`, `/services`, `/repair`,
`/member-benefits`, `/after-sales-terms`, `/customer-satisfaction`, `/product-security`, `/buying-guides`; ayrıca `'/buying-guides/**': { prerender: true }`
— detay adresleri `guideRoutes()` ile `server-api/data/guides.json`'dan okunur), **CSR** 10 kural (`privateCsr()` = `ssr: false` + yanıt başlığı
`X-Robots-Tag: noindex, nofollow`: `/cart`, `/checkout`, `/checkout/**`, `/order-confirmation/**`, `/account`, `/account/**`, `/login`, `/register`,
`/forgot-password`, `/compare`). robots.txt ve site haritası bu kurallardan türetilir (§12).

**Prerender yapılandırması — `nitro.prerender` (Faz 4 sonu düzeltmesi):** `routes: [...guideRoutes(), '/robots.txt', '/sitemap.xml']`
(bağlantıyla bulunamayan statik çıktılar) ve `ignore: [(path) => path.includes('?')]` (sorgulu bağlantılar aynı yolun kopyasıdır: statik dosya
sunucusu sorguyu yok sayar, sayfalar sorguyu istemcide uygular; atlanmazsa aynı yolun varyantları eşzamanlı işlenir ve Windows'ta Nitro'nun
`.nuxt/cache/nitro/prerender` yük önbelleğine aynı anahtarla yazım EPERM rename hatası verir). **Neden `nitro.prerender`:** ayarlar önceden üst
düzey `prerender` anahtarındaydı. Nuxt 3.21'in kendi şeması (`node_modules/nuxt/node_modules/@nuxt/schema` 3.21.11) bu anahtarı tanımaz — anahtar
Nuxt 4 / `@nuxt/schema` 4.x'e aittir ve `@nuxt/test-utils` ile `@nuxt/cli`'nin `node_modules`'a kaldırdığı `@nuxt/schema` 4.7.1 yüzünden geçerli
görünüyordu — ve sessizce yok sayılıyordu: `?` kuralı hiç uygulanmamış, önceki başarılı `generate` şans eseri olmuştu. Faz 4'ün sorgulu
bağlantılarıyla (`/services?type=…`, rehberlerdeki `/category/…?…` filtre bağlantıları, `/search?q=…`, `/contact?subject=…`) `nuxt generate`
9 × 500 ile düşüyordu. Taşımadan sonra: `npm run build` **44 rota** prerender eder (21 sayfa — 17 statik + 4 rehber detayı — × HTML +
`_payload.json`, artı `/robots.txt` ve `/sitemap.xml`; rehber detayları ve bu iki dosya artık `nuxt build`'de de gerçekten üretilir);
`npm run generate` **398 rota**, 0 hata, işlenen sorgulu rota 0.

Faz 4'te 8 sayfa dosyası eklendi (38 → 46): `/buying-guides` + `/buying-guides/:slug` (4 rehber), `/services`, `/repair`, `/member-benefits`,
`/after-sales-terms`, `/customer-satisfaction`, `/product-security` — hedef sitenin önceden klonlanmamış sayfaları (Satın alma rehberleri, Servis
hizmetleri, Onarım takibi, Üyelik avantajları, Satış sonrası hizmetler hüküm ve koşulları, Müşteri memnuniyeti politikası, Ürün güvenlik açığı
bildirimi); hedefteki "Garanti" mevcut `/warranty`'ye eşlenir. Bilinçli olarak klonlanmayanlar: "Sorumlu firma bilgileri" (yasal şirket kimliği
verisi) ve "Katalog ve broşürler" (PDF kataloglar).

Dinamik/iç içe rotalar: `category/[slug]`, `product/[id]`, `brand/[slug]`, `campaigns/[slug]`, `buying-guides/[slug]`, `order-confirmation/[id]`,
`account/orders/[id]`, `[...slug]`; iç içe: `checkout/*` (4 alt sayfa), `account/*` (6 alt sayfa).

## 16. Kalite kuralları

1. **SEO:** Her herkese açık sayfa `useSeo({ title, description, image?, path })` çağırır (title kalıbı `"<Başlık> | Profilo"`).
   CSR/hesap sayfaları `noindex: true`. Ürün sayfası ek olarak `application/ld+json` Product şeması ekler.
2. **Durumlar:** Veri çeken her sayfa/bölüm üç durumu da gösterir: yükleniyor (skeleton/spinner), hata (`ErrorState` + yeniden dene),
   boş (`EmptyState`). Bulunamayan kaynak → `throw createError({ statusCode: 404, statusMessage: 'Not Found', message: '<Türkçe açıklama>', fatal: true })`.
   `statusMessage` HTTP durum satırına yazıldığı için **yalnız ASCII** olmalıdır (Türkçe karakter h3'te temizlenir ve her 404'te
   "[h3] Please prefer using `message`…" uyarısı basılır);
   kullanıcıya gösterilen Türkçe metin `message` alanındadır (`error.vue` önce `message`'ı gösterir).
3. **Hidrasyon:** SSR sayfalarında yalnız istemcide bilinen durum (auth, sepet sayısı, favori/karşılaştırma seçimi, localStorage, `window`)
   ilk render'da sunucu ile aynı olmalıdır → `<ClientOnly>` (fallback ile) veya `useHydrated()`; `Date.now()`/`Math.random()` şablonda kullanılmaz.
   Konsol temiz olmalı (hydration mismatch uyarısı yok).
4. **Veri çekme:** Sayfalar `useAsyncData('<benzersiz-anahtar>', () => api<...>(...), { watch: [...] })` kullanır; anahtar rota parametresini içerir.
   Ham `fetch` kullanılmaz. API hataları `getApiErrorMessage` ile Türkçe gösterilir.
5. **Erişilebilirlik:** anlamlı `alt`, ikon butonlarda `aria-label`, form alanlarında `<label for>` + `aria-invalid` + `aria-describedby`,
   modal/çekmecede odak tuzağı + ESC, klavye ile gezinme, `:focus-visible` halkası, renk kontrastı.
   Odak göstergesi (Faz 3): global `:focus-visible { outline: 2px solid transparent; outline-offset: 2px; box-shadow: var(--focus-ring) }`;
   `--focus-ring` = 2px beyaz ayraç + 2px `--color-brand` (beyazda 8.75:1, `#eff3f9`'da 7.85:1; turuncu dolgulu düğmede de görünür).
   `@media (forced-colors: active)` içinde etkileşimli öğelere (`a[href]`, `button`, form alanları, `summary`, `[tabindex]:not([tabindex='-1'])`,
   menuitem/option/radio/tab rolleri) `outline: 2px solid Highlight !important` verilir — bileşenlerdeki `outline: none` bu modda halkayı yok etmez.
   Girdisi `.visually-hidden` olan atomlarda (BaseCheckbox / BaseRadio / BaseSwitch) kırpılan girdinin çerçevesi görünmediğinden aynı
   `outline: 2px solid Highlight` forced-colors modunda görünen kutu / daire / raya verilir (Faz 3 doğrulayıcı, KAL-02 kalanı).
   Kaydırma kabı kırpan yerlerde (TabNav) halka içe çizilir (`inset` gölge + `outline-offset: -2px`). Metin kontrastı ≥ 4.5:1
   (büyük metin ≥ 3:1): beyaz metinli turuncu zeminler `--color-primary-fill`, turuncu metin `--color-primary-strong` kullanır (§6).
   Canlı bölge yalnız sonradan beliren/değişen içerik içindir: sayfayla birlikte gelen sabit bilgi notları `AlertBox :live="false"`
   (`role="note"`) ile çizilir (Faz 4 sonu, §13.2). Bulunulan sayfanın bir çapasına/sorgusuna giden bağlantılar `aria-current="false"`
   taşır — vue-router tam eşleşmesi sorguyu ve çapayı yok saydığı için aksi hâlde "geçerli sayfa" duyurulur (`InfoCard :same-page`,
   `/services` giriş CTA'sı, `/contact`'taki 3 bağlantı).
6. **Duyarlı tasarım:** mobil/tablet/masaüstü üç kırılımda düzgün; dokunma hedefleri ≥ 44px; satır içi küçük hedefler (logo, enerji etiketi
   bilgi düğmesi) en az 24px (WCAG 2.5.8, §13.1).
7. **Tipler:** `any` yok; `unknown` + daraltma. Bileşen props'ları tip tabanlı. API yanıtları `ApiResponse<T>`/`PaginatedResponse<T>` ile tiplenir.
8. **Formlar (≥4 doğrulamalı):** giriş, kayıt, adres, ödeme (+ iletişim, profil, yorum, şifre sıfırlama, servis talebi, onarım sorgusu;
   kupon alanı boş/geçersiz kodu ayrıca denetler). Hata mesajları alan altında, Türkçe,
   blur'da ve submit'te gösterilir.
9. **Güvenlik:** Kart numarası hiçbir yerde saklanmaz (yalnız son 4 hane + marka). Gizli anahtarlar repoda yok.
10. **Performans:** Firebase SDK'sı tembel yüklenir (§9.2); LCP görseli `loading="eager"` + `fetchpriority="high"` (BaseImage eager'da
   `decoding="auto"`), diğer görseller `lazy`; hero'nun ilk slaytı dışındaki görseller boşta eklenir. Izgara ilk ekrandaysa
   (arama sonuçları) ilk kart görseli öncelikli: `ProductGrid :eager-count="1"` → `ProductCard priority` (Faz 3 KAL-17); kategori/
   tüm ürünler/seri ızgaraları başlık + kutucukların altında kaldığından `lazy` kalır. Web yazı tipi gelene kadar ölçüleri
   uydurulmuş `'Source Sans 3 Fallback'` (yerel Arial, `size-adjust`/`ascent-override`) kullanılır → yazı tipi değişiminde
   kayma olmaz (Faz 3 KAL-09). Dinamik yanıtlar sıkıştırılır (§12; Nuxt'ın iç hata çizimi hariç → sayfa düzeyindeki hata sayfaları
   sıkıştırmasız gider).
   Ölçüm üretim derlemesinde yapılır (`npm run build && npm run preview`), geliştirme sunucusunda değil. Faz 4 sonu ölçümü ve mobil açığı: §17.5 madde 9.

## 17. Faz 2 notları (organizma + sayfa fazı)

Faz 2'de 8 alan ajanının (kabuk-ust, kabuk-katmanlar, ana-sayfa, listeleme, urun-detay, sepet-odeme, kimlik-hesap, bilgi) notları ve
entegrasyon incelemesinin bulguları buraya birleştirildi; `docs/notes/` klasörü kaldırıldı. Gerçek props/emits §13.3'te, layout'lar §14'te,
sayfalar §15'tedir.

### 17.1 Kararlar ve bilinçli sapmalar

| Alan | Karar / sapma |
|---|---|
| Kabuk | Mobil header **2 satır** (referans `home__mobile__01`), tablet tek satır; yatay menü yalnız ≥1200. Footer ≥720'de 4 sütun (referans masaüstünde de akordeon kullanır), zemin `--color-surface-alt`. Arama yer tutucusu "Ürün veya model kodu arayın" (uzun metin 390px'te kesiliyordu). Gerçek sitedeki SSO'lu /login yerine bölünmüş ekran `auth` layout'u. Hamburger Profilo'daki gibi kademeli çizgili (Faz 3 GS-12): masaüstünde sola yaslı `menu-start` (24px, 16/11/12px çizgi), mobil/tablette sağa yaslı `menu-end` (20px, ≈12/8/9px), çizgi kalınlığı 1.5; header ikonları <1200'de 20px, ≥1200'de 22px (`--app-header-icon`), dokunma alanları 44px. `app.vue`'ya `<NuxtRouteAnnouncer />` eklendi. |
| Katmanlar | İkincil düğmeler ("Sepete Git", "Vazgeç", çerez bandı) `BaseButton variant="outline"` (turuncu çerçeve = Profilo ikincil CTA'sı; `secondary` mavi). CompareBar `/checkout*` ve `/order-confirmation*`'da da gizli. Mini sepet başlığı hidrasyona kadar sayısız "Sepetim" + spinner. Çerez özelleştirme penceresinde "Seçimi kaydet"in yanında "Tümünü kabul et". ConfirmDialog'a odak güvenlik ağı ve pencere içi hata kutusu eklendi. |
| Ana sayfa / kampanyalar | Tek H1 görünmez ("Profilo Dayanıklı Ev Aletleri"), hero başlıkları h2; WebSite + SearchAction JSON-LD. Bölüm bazında hata toleransı (kampanya/kategori/ürün → yerinde `ErrorState`; hero/özellik/promo → bölüm gizlenir; hepsi başarısızsa tek sayfa hatası). Hero'da slayt kontrolleri var, **otomatik geçiş yok**. `CarouselControls` / `SliderTrack` okları Profilo gibi kare (mobil 32px, ≥720px 48px; etkin turuncu, sınırda mavi-gri — Faz 3 GS-07), dokunma hedefleri ≥44px. İkincil CTA'lar (kampanya/özellik kartı, promo, mobil hero) kompakt 32px (Faz 3 GS-08). "Sizin için seçtiklerimiz" görev gereği var (referansta yok). Kampanya kartında rozet + "Son gün" satırı görünür. Organizmalar molekül iç sınıflarını `:deep()` + **organizma kök sınıfı önekiyle** ayarlar (özgüllük stil sırasından bağımsız). |
| Listeleme | `FilterDropdown` odak düzeltmesi (§13.2). Liste bölümüne yalnız sayfa değişiminde geçici `tabindex="-1"` (`focusListing`, blur'da kalkar). `ProductGrid` kart görseli `width: min(100%, 13.5rem)` (yalnız ızgara). Aralık dışı sayfa → `#empty` "Bu sayfada ürün bulunmuyor" + "İlk sayfaya dön". `/products` başlığı sentetik `CategoryDetail` ("Tüm Ürünler"). Arama: <2 karakterde istek yok, **noindex**, yeni arama `push`, filtre/sıralama `replace`; tüm listelerde sayfa geçişi `push` (Faz 3 ISLEV-07). Canonical her listede taban yol (sorgu eklenmez). |
| Ürün detayı | Yeni `utils/product-detail.ts` (+17 test): `PRODUCT_SECTION_IDS`, `buildProductSections`, `toProductSummary`, `buildProductBreadcrumb`, JSON-LD yardımcıları (`serializeJsonLd` `</script>` kaçışlı), Türkçe duyarsız bilgi araması, karşılaştırma ve yorum sıralama yardımcıları. "Benzer Ürünler" bandı `ProductInfoSections #after-specs` slotunda; "Tamamlayıcı ürünler" bölümlerden sonra (`limit=9`, ürünün kendisi elenir). `ReviewSection`/`RecentlyViewed` `<ClientOnly>`'siz; istemci-yalnız davranış kendi içlerinde (iskelet / mounted bayrağı). Faz 3: bant sarmalayıcıları `aria-label`'sız `<div>` (bölge adı ProductCarousel'de; iç içe aynı adlı 3 bölge giderildi); üst bölüm `ProductHeading` + galeri + satın alma (§17.2). Bilinçli sapmalar: adet seçici "Sepete Ekle" ile aynı satırda kalır (referansta yok; görev gereği), varyantlar düğmenin altında; Özet Teknik Bilgi mobilde 2 sütun (referans 1); bölüm aralığı 40/48px dikey boşluk (referans ≈103px bölüm arası; çizgi yok). |
| Sepet / ödeme | Siparişe yalnız `cardBrand` + `cardLast4` + `installments` yazılır (Firestore'da doğrulandı); `PaymentForm` kartı yalnız emit eder. Vade farkı yalnız notta (sipariş `totals` değişmez). Kart no / SKT / CVV `reformat()` ile imleç korunarak biçimlenir. Başlık hiyerarşisi: checkout kabuğu h1, adımlar h2, PaymentForm bölümleri h3; onay sayfası h1, OrderDetail h2/h3. Ödeme başarısında toast yok (onay sayfası duyurur). |
| Kimlik / hesap | Yeni `utils/redirect.ts` (+7 test). `auth.sendPasswordReset`: emülatörün `auth/user-not-found` hatası **başarı sayılır** (e-posta numaralandırma koruması; metin nötr). `formatPhone` `+90…` / `0090…` / `90…` girişlerini düzeltir (+test). Hesap sayfaları beyaz kartlar; silmeden sonra odak H1'e. |
| Bilgi | Yeni `utils/faq.ts` (+17 test; adlar SSS'ye özgü — `serializeJsonLd`/`foldSearchText` adları `utils/product-detail.ts` ile auto-import "Duplicated imports" çakışması veriyordu). `/stores` sayfa boyutu 6 (12 kurgusal satıcıyla sayfalama görünsün). İçerik özgün/kurgusal (gerçek adres yok, e-posta `destek@profiloklon.example`); çerez kategorileri CookieBanner ile aynı; kargo eşiği metni `stores/checkout.ts` ile tutarlı (kupon öncesi ara toplam). |
| Entegrasyon | `plugins/persistence.client.ts` → `app:suspense:resolve` (§12). 404'lerde `statusMessage: 'Not Found'` + Türkçe `message` (§16.2). `--header-height` token'ları ölçülen header'a eşitlendi (§6). `middleware/guest.ts` → `resolveSafeRedirect` (tek kaynak). `services/user.service.ts` `ensureUserProfile` aynı uid için **sıraya alındı** (kayıtta `onAuthStateChanged` dinleyicisi ile `signUp` aynı anda `users/<uid>` oluşturmaya çalışıp Firestore 409 `already-exists` veriyordu). `ReviewItem` `showHelpful` prop'u (`account/reviews`'taki `:deep(.review-item__helpful)` gizleme hilesi kaldırıldı; ReviewSection kendi yorumunda da oylamayı gizler). `CartItemList` onaylı kaldırmadan sonra odağı sonraki satıra taşır. Tohum betiği `TKP2061` → `TKP1001` (§9.3). |

### 17.2 Organizmalar arası sözleşmeler (modal, çekmece, onay)

| Akış | Çağrı | Karşılayan | Not |
|---|---|---|---|
| Giriş modalı | `ui.openModal('login', { reason?, redirectTo? })` | `LoginModal` → `LoginForm compact` | `reason` → info AlertBox; `redirectTo` güvenliyse girişten sonra oraya, yoksa sayfada kalınır. "Üye olun" → `/register?redirect=…`. ReviewSection bekleyen "Değerlendirme yaz"ı **modal kapandıktan sonra** açar. |
| Hızlı bakış | `ui.openModal('quickView', { productId })` | `QuickViewModal` | ProductGrid / ProductCarousel "Hızlı Bak". "Sepete Ekle" önce modalı kapatır, sonra `useCart().add` (mini sepet açılır). |
| Adres | `ui.openModal('address', { addressId: null \| id })` | `AddressFormModal` → `AddressForm` | `/checkout/address` ve `/account/addresses` kullanır; liste `useAddresses` paylaşımlı state'iyle kendiliğinden güncellenir; checkout'ta eklenen adres otomatik seçilir. |
| Taksit | `ui.openModal('installments', { amount })` | `InstallmentsModal` | ProductBuyBox "Taksit Seçenekleri"; `/installments?amount=` (tutara göre önbellek). |
| Onay | `await ui.confirm({ title, message, confirmLabel? })` → `boolean` | `ConfirmDialog` | Sepetten kaldır / sepeti temizle, adres ve yorum silme. Çıkış (UserMenu ve AccountSidebar, `useLogout`) onaysızdır. |
| Çekmeceler | `ui.openDrawer('miniCart' \| 'filter' \| 'search')`, `ui.openNav(section?)` | `MiniCartDrawer`, `FilterPanel`, `SearchOverlay`, `NavDrawer` | Aynı anda tek çekmece. `useCart().add` mini sepeti açar. FilterBar'ın "Tüm filtreler"i yalnız `openDrawer('filter')` çağırır → **aynı sayfada `<FilterPanel>` de çizilmelidir**. |

- **FilterBar** kökü `display: contents`: FilterBar'ı ızgara + sayfalama ile **aynı kapsayıcıya** koyun (liste sayfalarında `<section id="urunler">`); ayrı sarmalayıcıda yapışkanlık sarmalayıcıyla biter. Satıra sığan facet sayısı istemcide ölçülür (1440'ta 4, 768'de 1).
- **Ürün detayı üst bölümü** (Faz 3, KAL-07): DOM sırası = görsel sıra → `ProductHeading` → `ProductGallery` → `ProductBuyBox`
  (`display: contents` / CSS `order` yok; odak ve okuma sırası başlık → galeri → satın alma). <1200 tek sütun flex; ≥1200 sayfa ızgarası
  `grid-template-columns: minmax(0, 1fr) 1px 25.5rem`, alanlar `'gallery divider heading' / 'gallery divider buy'` (ayırıcı `::before`,
  galeri yapışkan). Puan özeti: `ReviewSection @summary-change` → sayfa `reviewSummary` → `ProductHeading :rating-summary`.
  Ürün sayfası kimlikleri: `#product-buy-box-cta` (StickyProductBar tetikleyicisi), `#yorumlar`, `PRODUCT_SECTION_IDS` (`ozet-teknik-bilgi`, `one-cikanlar`,
  `sertifikalar`, `ek-urun-bilgileri`, `benzer-urunler`, `kilavuz-ve-dokumanlar`, `yorumlar`); bölüm başlıkları `[data-section-heading]`. Sayfa kökündeki
  `--product-bar-offset` (mobil 0, ≥720 7.75rem) bölümlerin `scroll-margin-top`'udur.
- **CheckoutSummary** ≥1200'de yapışkandır → üst ızgara `align-items: start` olmalı; `cta` slotu kupon bloğunun üstündedir.
- **OrderDetail** başlıkları h2/h3'tür → kullanan sayfa kendi H1'ini verir.
- **Layout kuralları:** `account` slot sütununun zemini yoktur → içerik kartları beyaz (`--color-surface`). `info` layout'unun `.prose` sınıfı
  (liste madde işareti, alt çizgili mavi bağlantı, h2/h3 boşlukları) içine konan organizmalara sızar → `:deep()` ile sıfırlayın.
  `InfoCardsSection`'ın kendi kapsayıcısı yoktur (kullanan `.container-wide` içine alır; bilgi sayfalarında bunu `layouts/info.vue` yapar, sayfa eklemez;
  boş sepet ve 404'te `variant="compact"`).
- **Derin bağlantılar:** `/faq#<soru-id>` (id sorudan `createFaqItemId` ile türetilir) soruyu açar, kaydırır ve odaklar; konu çipleri `#sss-<grup-slug>`.
  `/contact?subject=<anahtar>` konuyu seçer — anahtarlar: `orders`, `payment`, `returns`, `warranty`, `product`, `account`, `privacy`, `feedback`, `other`
  (ör. `/contact?subject=privacy#iletisim-formu`). `BaseButton` `to` yalnız string kabul eder → sorgu/hash'li hedefler dize olarak verilir.
- **StoreLocator** `StoreFilters` tipi Faz 3'te (UYUM-06) `types/catalog.ts`'e taşındı: `import type { StoreFilters } from '~/types'`
  (SFC'nin `<script lang="ts">` bloğu eski içe aktarmalar için yeniden dışa aktarır). Aynı turda `ReviewSort` → `types/user.ts`,
  `FaqEntry`/`FaqSection`/`FaqTextSegment` → `types/catalog.ts`, `ProductSectionLink`/`SpecGroupMatch`/`SpecSearchResult`/`HighlightPart`/
  `CompareRow`/`CompareSection` → `types/product.ts` taşındı; `utils/faq.ts` ve `utils/product-detail.ts` bunları aynı adla yeniden dışa aktarır.
- **Yönlendirme:** `/login?redirect=<yol>` güvenle kullanılabilir (dış adres ve misafir sayfaları yok sayılır → `/account`); giriş ↔ üyelik bağlantıları
  `redirect`'i korur. UserMenu "Giriş yap" `/login?redirect=<fullPath>` açar (`/` ve auth sayfalarında eklenmez).

### 17.3 Alt sabit katmanlar ve çerez izni

Görünür olan katman kendi yüksekliğini `<html>` üzerinde CSS değişkeni olarak yayınlar (ResizeObserver ile güncel, gizlenince kaldırılır):

| Değişken | Yayınlayan | Değer |
|---|---|---|
| `--cookie-banner-height` | `CookieBanner` (bant görünürken) | px |
| `--compare-bar-height` | `CompareBar` (çubuk görünürken) | px |
| `--back-to-top-offset` | `BackToTop` (düğme görünürken) | `calc(3rem + var(--space-3))` |

Aşağıdan yukarı yığın: (1) **CookieBanner** `bottom: 0`, `z-index: calc(var(--z-header) + 3)` → (2) **CompareBar** `bottom: var(--cookie-banner-height, 0px)`,
`z-index: calc(var(--z-header) + 1)` → (3) **BackToTop** `bottom: calc(boşluk + safe-area + var(--cookie-banner-height, 0px) + var(--compare-bar-height, 0px))`,
`z-index: calc(var(--z-header) + 2)` → (4) **toast yığını** yukarıdakilerin hepsi + `--back-to-top-offset`, `z-index: var(--z-toast)`. Çekmece/modal (`--z-drawer` /
`--z-modal`) hepsinin üstündedir.

- Yeni bir alt sabit öğe `bottom: calc(var(--cookie-banner-height, 0px) + var(--compare-bar-height, 0px))` kullanır; sağda yer ayıracaksa
  `var(--back-to-top-offset, 0px)`. Örnek: StickyProductBar mobil çubuğu bandın üstünde durur, BackToTop'a sağdan pay bırakır ve
  **karşılaştırma listesi doluyken gizlenir** (alttaki yer CompareBar'ındır).
- CookieBanner ve CompareBar akışa kendi yükseklikleri kadar boşluk öğesi ekler → footer bantların altında kalmaz. CookieBanner DOM'da sayfadan
  önce durduğu için (Faz 3 KAL-01, §14) boşluğunu `<Teleport to="#teleports">` ile belge sonuna çizer.
- **Odak örtülmesi (WCAG 2.4.11, Faz 3 KAL-01):** `html { scroll-padding-bottom: calc(--cookie-banner-height + --compare-bar-height +
  --back-to-top-offset + var(--space-4)) }` → klavyeyle odaklanan öğe alt bantların arkasında kalmaz (üstte `scroll-padding-top` header için).
- **Çerez izni:** tip `types/consent.ts` → `CookieConsent = { necessary: true; functional: boolean; performance: boolean; marketing: boolean; decidedAt: string }`
  (ISO tarih). Anahtar `STORAGE_KEYS.cookieConsent` = `profilo:cookie-consent`; okuma/yazma `useLocalStorage(key, null, { validate })`, geçersiz kayıt
  `null` sayılır. Bant yalnız mount + kayıt okunduktan sonra karar verir (SSR/hidrasyon çıktısında bant yok → uyumsuzluk yok). "Tümünü kabul et" hepsini
  `true`, "Tümünü reddet" hepsini `false` yapar; özelleştirmede zorunlu kategori kilitli, diğer üçü varsayılan kapalı. Karar sonrası odak banttan önceki
  öğeye (yoksa `#main`). Footer "Çerez Ayarları" ve /privacy "Çerez tercihlerimi değiştir" kaydı `null` yapar → bant yeniden açılır. İzin başka yerde
  uygulanmaz (gerçek izleme yok); ileride işlevsel kayıtlar (ör. son aramalar) `functional`'a bağlanabilir.
- **CompareBar** yalnız istemcide (`useHydrated`); ürün bilgisi `GET /products?ids=…&limit=48` (yalnız önbellekte olmayanlar); N<2 iken "Karşılaştır"
  devre dışı + `aria-describedby` ipucu; `/compare`, `/checkout*`, `/order-confirmation*`'da gizli.
- **ToastContainer:** masaüstü/tablet sağ alt 25rem, mobil tam genişlik; mini sepet açıkken (≥720) çekmecenin soluna geçer; mobilde çekmece/modal
  açıkken `top: 4rem`. Hatalar `aria-live="assertive"`, diğerleri `polite`.
- **BackToTop:** 600px'ten sonra; `scrollTo` (reduced motion → `auto`); klavyeyle → odak `.skip-link`, fareyle → `#main`. Kaydırma dinleyicisi rAF'siz.

### 17.4 Test ortamı ve geliştirme notları

- **Gizli yerleşik tarayıcı paneli** kare üretmez: `requestAnimationFrame`, CSS geçişleri (`page-leave-active`, modal/çekmece çıkışı), yumuşak kaydırma,
  `scroll` olayları ve IntersectionObserver geri çağrıları bekler — ürün hatası değildir. Testte kendi sekmede her tam yüklemeden sonra
  `requestAnimationFrame` `setTimeout` ile taklit edildi; pagecheck (headless Edge) ve görünür panelde sorun yoktur.
- **Geçiş ve uçtan uca denetimleri (Faz 4 sonu; repo dışındaki CDP betikleri, Edge headless):** bir geçiş denetimi koşusunda headless tarayıcı
  `requestAnimationFrame`'i duraklattığı için adımlar takıldı (ortam kaynaklı; yeniden koşu 19/19 temiz) → araç Edge'i pencere örtülme ve arka plan
  kısıtlaması kapalı başlatır. Uçtan uca duman testinde betik sayfa başlatılırken erken gezinirse, başlatma ortasında sökülen belgenin konsol
  hataları görülür (test zamanlaması, uygulama hatası değil; üretimdeki ilk koşuda 1 adım bu yüzden düştü, sonraki 5 koşu temiz — 10/10).
- Yerleşik tarayıcı sekmeleri aynı origin'i (localStorage) paylaşır: bir sekmede çerez kaydını silmek diğer sekmelerde de bandı açar (`storage` olayı).
- pagecheck `--shots full` görüntüleri dikilerek oluşur: sabit header / yapışkan çubuklar görüntünün ortasında görünebilir; `html { scroll-behavior: smooth }`
  yüzünden uzun sayfalar kaydırma sürerken yakalanabilir. Gerçek hizalama tarayıcıda ölçüldü.
- Geliştirme modunda 404 belgelerinde "An iframe which has both allow-scripts and allow-same-origin…" uyarısı (Nuxt geliştirme hata katmanı) ve
  paylaşılan dev günlüğünde `/category/yok` gibi beklenen fatal 404 kayıtları görülür; üretimde yoktur.
- Auth emülatörü e-posta göndermez: şifre sıfırlama bağlantısı Emulator UI → Authentication'da veya
  `GET http://127.0.0.1:9099/emulator/v1/projects/demo-profilo/oobCodes` (`requestType: PASSWORD_RESET`) yanıtında görünür. "Google ile devam et"
  emülatörün IDP widget'ını açılır pencerede açar; yerleşik tarayıcı paneli açılır pencere desteklemediği için orada tamamlanamaz (normal tarayıcıda çalışır).
  Faz 3 (ISLEV-04): LoginForm'da Google düğmesinin altında bu durumu anlatan kısa not var (uygulama içi tarayıcıda e-posta ile giriş / normal
  tarayıcı). `signInWithRedirect` yedeği bilinçli olarak eklenmedi: yönlendirme sonucunu almak her dönüşte açılır pencere/yönlendirme
  çözümleyicisini (apis.google.com gapi) yükletir ve misafir sayfasında ek durum makinesi gerektirir; gerçek kullanıcı tarayıcılarında açılır pencere çalışır.
- Oturum yaşam döngüsü ölçümü (Faz 3, UYUM-02): Firestore emülatörüne giden istekler engellenince `/account/orders` H1'i önceden 7,5-8,5 sn
  sonra görünüyordu (profil transaction'ı 8 sn zaman aşımı); şimdi oturum Auth bilgileriyle hemen açılır, profil arka planda okunur.
- Faz 2 deneme kullanıcıları emülatörde kayıt akışıyla oluşturuldu (`faz2-<alan>-N@profiloklon.dev`; şifreler rastgele üretildi, hiçbir yere yazılmadı).
  Tohum kullanıcısının bilgileri `.env.example`'daki kurgusal demo değerlerdir (`SEED_USER_EMAIL` / `SEED_USER_PASSWORD`; kurulumda
  `.env`'ye kopyalanır, yalnız emülatörde geçerlidir) ve belgelere/günlüklere yazılmaz; oturumlu taramalar için geçici giriş betiği
  `.env`'den üretilip iş bitince silindi.

### 17.5 Açık konular (sonraki faz)

1. ✅ **Çözüldü (Faz 3 hazırlığı):** `app/router.options.ts` sayfa değişiminde `behavior: 'instant'` kullanır. — Eski not: `assets/css/main.css` `html { scroll-behavior: smooth }` → istemci gezinmesinde sayfa başına dönüş de yumuşak (animasyonlu) olur. Çözüm önerisi:
   `app/router.options.ts` içinde `scrollBehavior`'ın hash'siz gezinmede `{ top: 0, left: 0, behavior: 'instant' }` döndürmesi. Yeni yönlendirici
   seçenek dosyası dev sunucusunun yeniden başlamasına yol açabileceği (Faz 2'de yasaktı) için yapılmadı.
2. ✅ **Çözüldü (Faz 3 ISLEV-06):** UserMenu ve AccountSidebar aynı `useLogout()` akışını kullanır — onaysız (Profilo'daki gibi tek tık),
   önce `/`, sonra `auth.logout()`, tek başarı toast'ı. — Eski not: `AccountSidebar` `ui.confirm` istiyor, `UserMenu` onaysız çıkıyordu;
   sıra (çıkış ↔ yönlendirme) ve toast metni/türü de farklıydı.
3. ✅ **Çözüldü (Faz 3):** ürün sayfasının üst puan özeti (`ProductHeading`) yorumlar istemcide yüklenince Firestore özetini (ortalama + sayı)
   gösterir — en az 1 yorum varsa; yorum yoksa, yükleme hatasında, Firebase yokken ve SSR/hidrasyonda katalog `rating`/`reviewCount` kalır
   (ilk çizim hep katalog → hidrasyon uyuşmazlığı yok). Listeler (`ProductCard`, karşılaştırma, hızlı bakış) bilinçli olarak katalog puanını
   kullanır (veri tasarımı). — Eski not: CGK264Y0TR katalogda 0 puan / 0 yorum iken emülatörde 3 tohum yorumu vardı; üst özet "0.0 (0)" kalıyordu.
4. Erişilebilir ad kozmetiği: ProductCard düğmesinin adı tarayıcıda "Sepete Ekle : <ad>" olarak hesaplanıyor (mutlak konumlu `.visually-hidden`
   span iki noktadan önce boşluk doğuruyor). ✅ **Çözüldü (Faz 3):** −/+ düğmeleri ürün adını içerir — `CartLineItem` "Adedi azalt: <ad>",
   `QuantitySelector` `itemLabel` prop'u (ProductBuyBox / QuickViewModal ürün adını verir; verilmezse eski "Adedi azalt/artır").
   ✅ **Çözüldü (Faz 3):** `ProductCard` kontrolleri `aria-label` taşır — "Sepete Ekle: <ad> (<model kodu>)", "Hızlı Bak: …",
   "Karşılaştırın: …", "Favorilere ekle: …" (gizli span kaldırıldı; model kodu, aynı adlı farklı modelleri ayırt eder).
5. ✅ **Çözüldü (Faz 3 GS-07):** `CarouselControls` ve `SliderTrack` okları Profilo kare biçiminde (mobil 32px / ≥720px 48px, 4px köşe;
   etkin turuncu çerçeve + ok, sınırda mavi-gri çerçeve + gri ok). — Eski not: 40px yuvarlaktı.
6. ✅ **Çözüldü:** `npm run seed:firebase` sıkılaştırılmış kurallarla yeniden çalıştırıldı (idempotent, hatasız). — Eski not: `scripts/seed-firebase.ts` düzeltildi ama yeniden çalıştırılmadı (çalışan emülatör verisi REST ile aynı duruma getirildi).
7. ✅ **Çözüldü:** AI-LOG kayıt 9 ana ajan tarafından dolduruldu. — Eski not: `AI-LOG.md` Faz 2 alan ajanlarınca güncellenmedi; Faz 2 istemleri/düzeltmeleri ana ajan tarafından işlenmeli.
8. ✅ **Çözüldü (Faz 4 sonu): sayfa geçişleri yeniden açık ve istemci gezinmesinde head kayıtları sızmıyor.**
   `app.pageTransition: { name: 'page', mode: 'out-in' }` (180 ms opaklık, §6) + `plugins/page-transition.client.ts` (`page-transition-guard`, §12).
   İki ayrı neden vardı:
   (1) **Asılı geçiş sözü:** NuxtPage'in Suspense'i `onPending`'de `nuxtApp['~transitionPromise']`'i kurar ve yalnız **aynı** NuxtPage'in çıkış
   geçişi `onAfterLeave`'inde çözer. Çıkan eski sayfa olmayan gezinmelerde — layout değişimi (default ↔ info / account / checkout / auth), hata
   sayfasından dönüş, CSR sayfanın ilk açılışı — söz hiç çözülmez; unhead'in eski sayfa head kayıtlarını silmesi ve `app/router.options.ts`'teki
   başa kaydırma onu bekler. Eklenti `page:loading:end` ve `app:error`'da `.page-leave-active, .layout-leave-active` öğesi yoksa sözü hemen çözer,
   varsa 1000 ms güvenlik süresinin sonunda.
   (2) **unhead 2.1.19 yarışı:** `renderDOMHead` `.finally(() => { _domUpdatePromise = undefined; dirty = false })` ile biter; DOM çizimi
   sürerken (ertelenen silmelerden) gelen `invalidate()` kaybolur → layout değişen gezinmelerden sonra eski sayfanın JSON-LD'si (FAQPage, Product,
   BreadcrumbList) sonraki sayfalarda kalıyordu. Eklenti head `entries:updated`'da çizim sürüyorsa çizim bitince `head.invalidate()`'i yeniden çağırır.
   Doğrulama: repo dışındaki CDP betiği tam sayfa yüklemesini (doğru kabul edilen durum) istemci gezinmesiyle 19 adımda karşılaştırır — title,
   canonical, robots, JSON-LD türleri, kaydırma konumu, asılı söz, geçiş sınıfları ve konsol (layout değişim zinciri, geri tuşuyla konum geri
   yükleme, hata sayfası ve dönüş, CSR `/cart` ilk açılışı, aynı sayfa çapası); geliştirmede ve üretim derlemesinde tümü geçer, konsolda 0 uyarı,
   0 hidrasyon sorunu, 0 Vue uyarısı. Ara çözüm `app.pageTransition: false` (AI-LOG kayıt 15) bununla geçersizdir.
   — Eski not: Nuxt, `pageTransition` açıkken eski sayfanın `useHead` kayıtlarını söz çözülünce siler; layout değişen gezinmede söz beklediği için
   yerleşik tarayıcıda /brand → /faq → /search → … → /olmayan-sayfa zincirinde `faq-jsonld` FAQPage betiği tüm sonraki sayfalarda kalıyor, head
   kayıt sayısı sayfa başına büyüyordu (SSR çıktısı ve tam sayfa yüklemeleri doğruydu; anahtarlı title/description/robots/og/canonical son
   sayfanınkiydi).
9. **Açık (Faz 4 sonu, bilinen eksikler):**
   - Onarım sorgusunda (`POST /api/service-requests/lookup`) hız sınırı yok: 4 haneli kod gerçek bir sistemde deneme-yanılmayla bulunabilir.
   - Randevu tarihi resmî tatilleri denetlemez (yalnız pazar reddedilir); servis talepleri yalnız bellekte tutulur, API yeniden başlayınca silinir (§8.2).
   - `/api/health` `counts` rehber sayısını içermez (`getDataCounts()` yalnız `lib/data.ts` kataloğunu sayar; rehberler `lib/guides.ts`'tedir).
   - Bilinmeyen bir rehber slug'ına istemci gezinmesi, 404 sayfasından önce konsola Nuxt'ın "Cannot load payload" uyarısını basar.
   - Sayfa düzeyindeki hata sayfaları sıkıştırmasız gider (~190 KB, §12); Firebase SDK parçası Vite'ın "> 500 kB chunk" uyarısını verir (§9.2).
   - **Mobil Lighthouse performansı görsel ağırlıklı sayfalarda 80'in altında.** Ölçüm: Lighthouse 12.8.2, Microsoft Edge 159 headless, üretim önizlemesi (`npm run build` +
     `nuxt preview`, API 3001, Firebase emülatörleri); mobil = Lighthouse varsayılanı (Moto G Power öykünmesi, benzetilmiş yavaş 4G, 4× CPU
     yavaşlatma), masaüstü = `--preset=desktop`. Performans / erişilebilirlik / en iyi uygulamalar / SEO: `/` mobil 68/100/100/100, masaüstü
     96/100/100/100; `/category/camasir-makinesi` 75 ve 97; `/product/CGK264Y0TR` 77 ve 97;
     `/buying-guides/camasir-makinesi-secimi` 77 ve 98; `/services` ve `/repair` 85 ve 99 (diğer üç puan her yerde 100). CLS 0 (yalnız `/repair`
     mobilde 0,007); masaüstü LCP 0,8–1,3 sn; mobil FCP 3,1–3,7 sn ve LCP 3,5–6,0 sn benzetimdir (kısıtsız gözlemde ana sayfa FCP 0,24 sn, LCP 0,37 sn).
     Nedenler: (a) Chrome'un yerel tembel yükleme eşiği (görünüm çevresinde ~1250 px) ana sayfada 31 görselden ~29'unun (~670 KB) ilk boyamadan önce
     başlamasına izin verir, Lighthouse benzetimi bunu FCP/LCP'ye yansıtır; (b) paylaşılan parçaların 9 render engelleyen CSS bağlantısı
     (AppFooter, CampaignCard, SliderTrack …) kalır, oysa kuralları Nuxt'ın `inlineStyles`'ı zaten satır içine almıştır (Nuxt bağlantıyı yalnız
     CSS dosya adı bileşenle eşleşince düşürür). 9'un 7'si tamamen yinelenmiştir; 2'si yalnız istemcide çizilen bileşenlerin (kullanıcı menüsü,
     ürün kartı iskeleti) stillerini içerdiğinden stilsiz yanıp sönmeyi önlemek için bağlantılar kaldırılmadı.
   - `/after-sales-terms` 768 px'te CLS 0,067 (yazı tipi değişimi; 0,1 eşiğinin altında). Hero görselleri hedef sitenin görsellerinin büyütülmüş
     hâlidir (hafif yumuşak görünür).
