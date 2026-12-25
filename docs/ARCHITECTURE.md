# Profilo Klon — Mimari Sözleşme

> Bu belge projedeki **tek doğruluk kaynağıdır** (single source of truth). Kod yazan her geliştirici / yapay zekâ ajanı
> işe başlamadan önce bu belgeyi ve kökteki `AGENTS.md` dosyasını okur. Buradaki isimler, imzalar ve dosya yolları
> sözleşmedir: değiştirmek gerekirse önce bu belge güncellenir, sonra tüm kullanım yerleri düzeltilir.

Hedef site: **https://www.profilo.com/tr/tr** (BSH grubunun Profilo markası; beyaz eşya / ankastre / küçük ev aletleri e-ticaret sitesi).
Amaç: Web Programlama dönem projesi gereksinimlerini (ders belgesi `proje_gereksinimleri.pdf`; depoda yok) eksiksiz karşılayan, görünüm ve akış olarak
Profilo'ya benzeyen, **yalnızca eğitim amaçlı** bir ön yüz klonu. Gerçek ödeme / kargo / stok entegrasyonu yoktur (simülasyon).

---

## 1. Teknoloji yığını

| Katman | Teknoloji | Not |
|---|---|---|
| UI | Vue 3.5 Composition API | Her SFC `<script setup lang="ts">`. Options API **yasak**. |
| Framework | Nuxt 3.21 (`nuxt ~3.21.11`) | Dosya tabanlı rota, layout, auto-import, `routeRules` ile sayfa bazlı render modu. **Nuxt 4 değil.** |
| Dil | TypeScript 5.9, `strict: true` | Açık `any` yasak (`npm run check:any`). Paylaşılan alan ve API tipleri `types/` altında (`types/index.ts`); yalnız tek bir modülün iç/dönüş tipleri (ör. `UseBreakpointReturn`, `server-api/lib/*` iç tipleri, `utils/compression.ts` → `CompressionContext`, `utils/persistence.ts` → `WebStorageKind` / `RemoteChangeAction`, `utils/scroll-anchoring.ts` → `ScrollAnchoringRoot` / `FrameScheduler`) kendi dosyasında kalır. |
| Durum | Pinia 3 + `@pinia/nuxt` 0.11 | **Setup store** sözdizimi: `defineStore('x', () => { ... })` |
| Katalog API | Express 5 + cors (TypeScript, `tsx` ile çalışır) | `server-api/` — port 3001, veriler `server-api/data/*.json` |
| Kullanıcı verisi | Firebase Auth (e-posta/şifre + Google) + Cloud Firestore | `firebase` 13 modüler SDK; yalnızca istemci, **tembel yüklenir** (§9.2) |
| Stil | Saf CSS + CSS custom properties (token'lar `assets/css/main.css`) + bileşen içi `<style scoped>` | UI kütüphanesi yok. Font: Source Sans 3 (`@fontsource/source-sans-3`) |
| Test | Vitest 4 (Node ortamı: saf `utils/` testleri + supertest ile API testleri) | `npm test` |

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
| `npm run build` / `npm run generate` | `nuxt build` / `nuxt generate`. API kapalıysa `modules/build-api.ts` derleme süresince başlatır, bitince kapatır (`npx nuxt build` de aynı çalışır); çıktı sayıları §15 |
| `npm run preview` | Üretim derlemesini önizler: API (`npm run api:start`) + `nuxt preview` — sıkıştırma eklentisi (§12) yalnız üretim sunucusunda çalışır |
| `npm run typecheck` | `nuxt typecheck` + `tsc -p server-api` |
| `npm run check:any` | Kaynak kodda açık `any` kullanımını arar |
| `npm test` | Vitest (birim + API testleri; emülatör açıksa `tests/rules/` Firestore kural testleri de çalışır) |
| `npm run docs:usage` | `docs/USAGE-MAP.md`'yi üretir: hangi store/organizma/molekül/atom hangi sayfada kullanılıyor |

## 3. Klasör yapısı

```
profilowebsite/
├─ app.vue                    # Kök: <NuxtLayout><NuxtPage/></NuxtLayout> + global overlay organizmaları + katalog bootstrap
├─ app/router.options.ts      # Kaydırma davranışı: sayfa değişiminde anında başa dön, sayfa içi çapalarda yumuşak kaydır, geri / ileride kayıtlı konum, yenilemede okunan yer
├─ app/spa-loading-template.html # CSR sayfaların kabuğu: JavaScript yüklenene kadar boş ekran yerine dönen gösterge (Nuxt kendiliğinden kullanır)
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
├─ modules/                   # build-api.ts — derlemede API kapalıysa aynı süreçte başlatan yerel Nuxt modülü (kendiliğinden yüklenir, §8)
├─ plugins/                   # firebase.client.ts, persistence.client.ts, page-transition.client.ts (3 istemci eklentisi, §12)
├─ server/                    # Nitro (§12): plugins/compression.ts — dinamik SSR HTML/JSON yanıtlarını brotli/gzip ile sıkıştırır
│                             #   (yalnız üretim; karar utils/compression.ts), routes/robots.txt.ts + routes/sitemap.xml.ts
│                             #   (routeRules'tan türetilir), utils/site-config.ts (ikisinin ortak yapılandırma okuması)
├─ types/                     # Merkezi tipler (api, product, catalog, commerce, user, ui, consent, service, guide, spotlight, press,
│                             #   application, btu → types/index.ts)
├─ utils/                     # Saf yardımcılar (format, validators, constants, icons, cart, errors, price, order-status,
│                             #   product-detail, faq, redirect, guards, address, seo, site-map, guide, service-request,
│                             #   compression, persistence, scroll-anchoring, dom, abort, spotlight, application, btu, model-code,
│                             #   registered-product — constants ve icons dışında hepsinin Vitest testi var)
├─ public/images/             # Gerçek görseller (ders yürütücüsünün izniyle): products, categories, subcategories, campaigns,
│                             #   banners, lifestyle, features, guides, services, customer-service, teasers, info, badges
│                             #   (CE işareti), payment (Visa/Mastercard) + profilo-logo.svg
├─ server-api/                # Express API (index.ts, app.ts, routes/, lib/, data/*.json)
├─ scripts/                   # check-no-any.mjs, seed-firebase.ts, seed-when-ready.mjs, ensure-env.mjs, usage-map.mjs
├─ tests/                     # 48 dosya / 670 test: unit/ (27; saf modüller), api/ (20; supertest), rules/ (1; Firestore kuralları — emülatör gerekir)
├─ firestore.rules, firestore.indexes.json, firebase.json, .firebaserc
├─ .env.example, AGENTS.md, AI-LOG.md, README.md, RAPOR.md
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
  #959aa6'dan koyulaştırıldı, eski değer 2.82:1 idi). Turuncu ölçeği — Profilo'nun düğme durumlarından ölçülen gerçek değerler (Faz 5):
  marka turuncusu `--color-primary`, beyaz metinli dolgu `--color-primary-fill` (birincil düğme, turuncu rozet/sayaç, adım numarası) ve turuncu
  metin-kenarlık `--color-primary-strong` (çerçeveli düğme) üçü de **#eb6e01**; hover `--color-primary-dark` (#d36200), basılı `--color-primary-pressed`
  (#ba5700), çerçeveli düğme hover/basılı zemini `--color-primary-soft` (#fef4e1) / `--color-primary-soft-2` (#f9e3bf); ürün kartı "Sepete Ekle" dolgusu
  `--color-cta-card` (#de6805, Profilo listeleme kartı); giriş ekranı lacivert `--color-navy` (#0f1b46). **Faz 3 sapmasının geri alınması:** Faz 3'te
  WCAG 1.4.3 için koyulaştırılan tonlar (#ba5700 dolgu, #a34c00 metin/çerçeve, #964600 hover) Faz 5'te kullanıcı referansla birebir görünüm istediği
  için geri alındı (PDF'in benzerlik ölçütü rengi de sayar). Bedeli: beyaz metin + #eb6e01 dolgu ve beyaz zeminde #eb6e01 metin 3.11:1, kart
  düğmesinin #de6805 üzerindeki #f1f1f1 etiketi 3.05:1 — 12–16px düğme etiketleri WCAG AA'nın 4.5:1 eşiğinin altında kalır ve Lighthouse'un
  `color-contrast` denetimi bu sayfalarda düşer (ölçüm §17.5'te; README §15'te bilinen sapma olarak yazılıdır).
  Odak halkası `--focus-ring` = 2px beyaz ayraç + 2px marka mavisi (bkz. §16), marka mavisi `--color-brand` (#004a93), ikincil mavi `--color-accent` (#527cb4;
  beyazda 4.28:1 → yalnız metin dışı: ilerleme çubuğu, odak/aktif kenarlık), ikincil mavi **metin** `--color-accent-text` (#3e6aa6; beyazda 5.5:1,
  `#eff3f9`'da 4.9:1 — ürün kodu, metin bağlantı düğmeleri),
  açık mavi-gri zemin `--color-surface-alt` (#eff3f9), indirim moru `--color-purple` (#662d91), stok yeşili `--color-success` (#afd23f).
  Faz 5'te Profilo ölçümüyle eklenenler: ikincil metin `--color-text-secondary` (#5d6474); turuncu alt çizgi `--color-primary-underline` (#f7c599) ve
  metin bağlantısı alt çizgisi `--color-link-underline` (%40 #eb6e01); kart "Sepete Ekle" durumları `--color-cta-card-hover` (#c85d03) /
  `--color-cta-card-pressed` (#b05303) / etiket `--color-cta-card-text` (#f1f1f1); ürün kartı çizgisi `--color-card-line-hover` /
  `--color-card-line-active` (%70 mavi-gri); uyarı şeridi `--color-notice-stripe` (#ed9a46); `--color-navy-light` (#124579); açık mavi
  `--color-accent-light` (#95b0d3; slider kaydırma çubuğu) ve `--color-accent-soft` (#cddaeb). Karartmalar: genel `--color-overlay` (%40), menü çekmecesi
  `--color-overlay-light` (%10), arama katmanı `--color-overlay-search` (%30 + `--blur-overlay` 16px bulanıklık), hesap çekmecesi `--color-overlay-soft`
  (%20 + 2px bulanıklık, <1200), ödül görseli penceresi `--color-overlay-media` (%30 + 16px); 404 kutusu `--color-surface-veil` (%70 beyaz).
  Çizgiler: pasif slider oku `--color-border-blue-strong` (#bacbe1) + ikonu `--color-icon-muted` (#aaadb5), header alt çizgisi `--color-border-header`,
  ödeme logosu / arama kartı çerçevesi `--color-border-soft`, kompakt header ayracı `--color-divider`.
- Tipografi: `--font-sans` (Source Sans 3), ölçek `--fs-2xs … --fs-5xl` (11 / 12 / 14 / 16 / 20 / 24 / 28 / 32 / 36 / 42px), ağırlık 400/600/700.
- Boşluk: `--space-1 … --space-20` (4px tabanlı). Köşe: `--radius-sm` (4px), `--radius-md` (8px), `--radius-pill` (999px). Gölge: `--shadow-sm/md/lg`,
  "Başa dön" düğmesinin katmanlı gölgesi `--shadow-float` / `--shadow-float-hover`. Profilo'nun ortak geçişi: `--ease-profilo`
  (`cubic-bezier(0.25, 0.1, 0, 1)`) + `--transition-profilo` (600ms; düğme, menü bağlantısı, çekmece satırı, CampaignCard satır gövdesinin
  zemini). Eğri bileşende sabit değer olarak yazılmaz: AccordionItem'ın `--accordion-ease` değişkeni de `var(--ease-profilo)`'dur.
- **Kırılımlar (Profilo ile aynı, 4):** mobil `< 720px` · tablet `≥ 720px` · masaüstü `≥ 1200px` · geniş `≥ 1600px`. Mobile-first yazılır:
  `@media (min-width: 720px)`, `(min-width: 1200px)`, `(min-width: 1600px)` blokları bu sırayla. `≥ 1600px` düzeni Faz 5'te eklendi (önceden klon
  geniş ekranları yalnız `--container-max` ile sınırlıyordu; 2560px'lik ekranda header, hero, footer ve içerik genişlikleri Profilo'dan ayrışıyordu).
  **Ölçülmüş istisnalar:** Profilo'nun eski şablonunu kullanan sayfalar (404 içeriği `NotFoundView`, `classic` şablonlu satın alma rehberi detayları) gerçek sitedeki
  gibi ek olarak `600px` / `900px` kırılımlarını kullanabilir; bayi bulucu (`/stores`) gerçek sitedeki gibi masaüstü düzenine `1024px`'te geçer.
  Bu kırılımlar yalnız o sayfaların kendi bileşenlerinde, ölçümle gerekçelendirilerek kullanılır; ortak bileşenler 720/1200/1600 ile kalır.
- Kapsayıcılar: `.container` (50rem ≈ 742px dar sütun; 404/hata sayfası), `.container-wide` (81.5rem içerik + `--container-wide-pad` iç boşluk:
  mobil `--gutter` (16px), 720–1199 2rem, ≥1200 3rem → 1440'ta içerik x=68–1372, Profilo ölçümü; ana sayfa/kampanya kabıyla aynı kenar): ürün
  detayı bölümleri, ödeme/hesap ve sipariş onayı, bilgi sayfaları (`info` layout'u), müşteri hizmetleri ve onarım takibi, karşılaştırma (sayfa
  ve `CompareBar`), çerez bandı, kampanya detayı ve **kategori / tüm ürünler / arama / seri listeleri**
  (Faz 3'te bu sayfalardaki `container-max` + `calc(var(--gutter) + var(--space-10))` yamaları kaldırıldı; kenar tek kaynaktan gelir).
  Aynı hizayı kendi kutusunda kuran bileşenler (arama katmanı `SearchOverlay`, `InfoHero`) `calc(var(--container-wide) + 2 * var(--container-wide-pad))`
  kullanır.
  Footer `.container-wide` kullanmaz: <1600 en çok 50rem'lik (`--container-content`) ortalanmış tek sütun, ≥1600 tam genişlik satır düzeni (§6.1).
  Header satırları ve ürün detayının üst galeri/satın alma ızgarası tam genişliktir (en büyük genişlik yok; kenar 16 / 32 / 48px → 1440'ta
  x=48–1392, Profilo ile aynı); yalnız ürün galerisi (ProductGallery) ≥1600'de `--container-max` ile sınırlanır. `--container-max` token'ı
  (87.5rem, iç boşluk dahil) kendi kabını kuran ana sayfa ve kampanya listesi bölümlerinde, CampaignSlider / FeatureSlider'da, sepet ve
  mağazalar sayfasında da kullanılır (yan boşluk 1 / 2 / 3rem). Aynı adlı `.container-max` yardımcı sınıfı hiçbir şablonda kullanılmadığı için
  Faz 5 sonunda main.css'ten silindi.
  `--gutter` 1rem / ≥720 1.5rem / ≥1200 1.75rem; `--container-content` 50rem (Profilo ana içerik sütunu). Çekmece genişlikleri: `--drawer-width-nav`
  (menü çekmecesi; 21.5 / ≥720 26 / ≥1200 28rem — UserMenu'nün <1200 çekmecesi de aynı genişlikte), `--drawer-width-mobile` (21.5rem; <720 tüm yan
  çekmecelerin üst sınırı), `--drawer-width-filter` ("Tüm filtreler"; 21.5 / ≥720 23.5 / ≥1200 26rem).
- Yardımcılar: `.bg-alt`, `.visually-hidden`, `.prose`, `.skip-link` (+ yukarıdaki kapsayıcılar `.container`, `.container-wide`). Hiçbir
  şablonun kullanmadığı `.container-max`, `.section`, `.section-title`, `.page-title` ve `.text-muted` Faz 5 sonunda silindi; bölüm ve sayfa
  başlıkları ölçülerini kendi bileşenlerinden (`BaseHeading`, sayfa stilleri) alır.
- Geçiş adları: `page` (sayfa), `fade`, `slide-left`, `slide-right`, `pop`. Sayfa geçişi açıktır (Faz 4 sonunda yeniden açıldı): `nuxt.config.ts` →
  `app.pageTransition: { name: 'page', mode: 'out-in' }`, `.page-enter-active` / `.page-leave-active` 180 ms opaklık;
  `prefers-reduced-motion: reduce`'da global kural geçiş süresini ~0'a indirir. Layout geçişi tanımlı değildir; çıkan eski sayfa olmayan
  gezinmelerde asılı kalan geçiş sözünü `plugins/page-transition.client.ts` çözer (§12, §17.5 madde 8).
- z-index: `--z-sticky` 40, `--z-header` 50, `--z-overlay` 90, `--z-drawer` 100, `--z-modal` 200, `--z-toast` 300.
- Header yükseklikleri (Faz 5'te Profilo ölçümüyle güncellendi): `--header-height` = AppHeader'ın gerçek tam yüksekliği — her genişlikte 2 satır:
  mobil `6.5rem` (104px), ≥720 `9.25rem` (148px), ≥1200 `10.5rem` (168px); AppHeader kabuğu bu token'ı kullanır. `--header-height-compact`
  mobil `4rem` (64px) / ≥720 `6rem` (96px): kaydırınca yapışan tek satırlık kompakt header (200px kaydırmadan sonra açılır, yalnız sayfa başına
  — scrollY 0 — dönülünce tam header'a geri döner) — **yapışkan öğelerin `top` değeri bunu kullanır.** Yapışkan kabuk akış içindedir ve kompakt
  yüksekliğe küçülür: belge akışı mobil 40 / tablet 52 / masaüstü 72px kısalır (§11 `useStickyHeader`, §13.3 AppHeader).
  `html` `scroll-padding-top` = `--scroll-line` (kaydırma çizgisi; vars. `calc(var(--header-height-compact) + var(--space-4))`). Kendi yapışkan
  çubuğu olan sayfa çizgiyi çubuğunun altına alır: bölüm çubuklu rehber 8 / 11 / 11.25rem, ürün çubuğu görünürken çubuk + 1rem
  (`html:has(.guide-tab-bar)`, `html:has(.sticky-product-bar--visible)`) → klavyeyle odaklanan öğe çubuğun arkasında kalmaz (WCAG 2.4.11).
  Header ve rehber çubuğu bu payın içinde yapışır: düğmelerinin `scroll-margin-block` değeri kaydırma alanını payın altına taşır (AppHeader,
  GuideTabBar), yoksa tarayıcı onları örtülü sayıp her Tab'da sayfayı yukarı kaydırırdı.
  Yumuşak kaydırma `html.smooth-scroll` sınıfındadır; app.vue onu hidrasyondan sonra ekler. Baştan açık olsa, çapalı adres doğrudan açılırken
  tarayıcının süren animasyonu yönlendiricinin konumunu 12–169px kaydırırdı.
  Tam boy AppHeader görünürken pay `--header-height` − `--header-height-compact` kadar büyüktür (main.css
  `html:has(.app-header-shell:not(.app-header-shell--compact))`). Tam boy header'la başlayan çapa geçişinde header yolda küçülürse içerik de o
  kadar yukarı kayar; hedef yine çizgiye (+ kendi `scroll-margin-top` değeri) oturur. Anlık atlamalarda header atlamadan sonra
  küçülür: yeni sayfada çapa, geri/ileri ile kayıtlı konum, azaltılmış harekette (`scroll-behavior: auto`) sayfa içi çapa, çapalı bağlantıyla ya
  da yenilemeyle sayfa ortasında açılış. Tarayıcının kaydırma sabitlemesi içeriği yerinde tutsaydı hedef 40 / 52 / 72px aşağıda kalır, geri
  dönülen sayfa kaydedildiği görünümden o kadar kaymış açılırdı. `app/router.options.ts` ve AppHeader (ilk montaj) bu küçülmede sabitlemeyi
  birkaç kare kapatır (`utils/scroll-anchoring.ts` → `holdDocumentScrollAnchoring`: `<html>` ve `<body>` üzerinde `overflow-anchor: none`;
  Edge'de yalnız `<html>` bazı sayfa ve genişliklerde yetmedi); içerik küçülme kadar yukarı kayar ve sonuç yumuşak kaydırmayla aynı olur.
  Kullanıcının kendi kaydırmasında sabitleme açık kalır.
- Alt sabit katman değişkenleri (`<html>` üzerinde, görünür katman yayınlar): `--cookie-banner-height`, `--compare-bar-height`, `--back-to-top-offset`
  (bkz. §17.3). Ürün detayı ayrıca `--product-bar-height` / `--product-bar-gap` / `--product-bar-offset` (sayfa değişkenleri; StickyProductBar
  yüksekliği ve sekmelerin altındaki boşluk), CheckoutSummary `--checkout-summary-top`, scroll kilidi `--scroll-lock-gap` kullanır.

### 6.1 Profilo arayüz referansı (ölçümlerden)

- **Header:** her genişlikte 2 satır (Faz 5). Satır 1: sol `PROFiLO` logosu (mavi SVG), sağda gri küçük "Profilo Dayanıklı Ev Aletleri".
  Satır 2: ≥720 solda hamburger + yatay menü (Ürünler, Kampanyalar, Müşteri Hizmetleri, Profilo Dünyası, Öne Çıkanlar, BenimProfilom; 720–1199
  yalnız ilk 2 öğe; metin %80 opak, hover'da %65, basılıyken %40 — alt çizgi yok, aktif rota / açık bölüm ayrıca vurgulanmaz), sağda ikonlar
  (kullanıcı, arama, sepet + sayaç rozeti); <720 yalnız sağa yaslı ikonlar ve en sonda hamburger. "Satın Alma Rehberleri" yalnız
  çekmecededir. Yükseklik 104 / 148 / 168px (mobil / ≥720 / ≥1200); ikon düğmeleri 32px (16px ikon,
  44px dokunma alanı) / ≥720 48px (20px ikon), BaseIconButton `variant="action"`. Alt çizgi `--color-border-header`.
  200px kaydırınca **sticky kompakt tek satır**: mobil 64px (logo + ikonlar), ≥720 96px (hamburger · logo · ayraç · menü · ikonlar); sayfa başına
  (scrollY 0) dönülene kadar kompakt kalır. Yapışkan kabuk da kompakt yüksekliğe küçüldüğünden belge akışı 40 / 52 / 72px kısalır; histerezis
  eşikteki titreşimi önler, tarayıcının kaydırma sabitlemesi (scroll anchoring) görünen içeriği yerinde tutar. Listeleme filtre çubuğu ya da ürün çubuğu sabitlenince
  kompakt header 0.3s'de yukarı kayıp gizlenir (`ui.hideHeader`, §10).
- **Menü çekmecesi (NavDrawer):** DrawerShell `variant="menu"` (%10 karartma); mobilde sağdan, ≥720 soldan açılır; genişlik `--drawer-width-nav`.
  3 seviye: <1200 tek panel kayar (alt panelde × yerine tam genişlik "Önceki menüye geri dön"), ≥1200 28rem'lik sütunlar yan yana açılır (açık
  bölümün satırı `#eff3f9`). Ana panelin altında Yetkili Satıcılar, Yetkili Servisler, Bize Ulaşın bağlantıları; Sol ok / Backspace bir üst seviyeye döner.
- **Ana sayfa:** tam genişlik hero görsel + metin kutusu (başlık "Oh be Profilo yapmış!", turuncu dolu CTA "Hemen Keşfet!" — S/M/L duyarlı boy);
  "Öne Çıkan Yenilikler" kampanya kart slider'ı (tam genişlik, 1 / 2 / 3 kart, oklar başlık satırında, altta kaydırma çubuğu; kartta görsel + başlık +
  metin + turuncu çerçeveli düğme, rozet ve tarih yok); "Hangi ürünü arıyorsunuz?" kategori kutucukları (görsel + etiket); özellik kartları slider'ı;
  "Benim Profilom" bloğu (solda görsel, sağda metin + çerçeveli "Hemen üye ol!" → `/register`); `#eff3f9` zeminde 4 bilgi kartı
  (Müşteri Hizmetleri, Tüm Ürünler, Kampanyalar, Yetkili Satıcılar — ikon, başlık, metin, "Ayrıntılı Bilgi"). Profilo ana sayfasında ürün rafı
  olmadığından "Sizin için seçtiklerimiz" (ProductCarousel) ana sayfadan kaldırıldı.
- **Footer:** açık mavi-gri zemin `--color-surface-alt` (#eff3f9; referans piksel ölçümü — `--color-surface-footer` kullanılmadı) + üstte
  `--color-border-blue` kenarlık. <1600 tek, ortalanmış sütun (en çok 50rem): üretici/ithalatçı bilgisi + sosyal ikonlar → 4 bağlantı grubu
  akordeon (48px satırlar) → sayfa yolu (yalnız listeleme sayfaları) → Visa/Mastercard logoları → © satırı (eğitim amaçlı klon notu) + yasal
  bağlantılar. ≥1600 satır düzeni: solda 28rem üretici bilgisi, sağda 4 sütun (en çok 72.5rem, 3rem aralık). Gruplar: Ürün Kategorileri (5),
  Online Satış (7), Müşteri Hizmetleri (7), Profilo Dünyası (6). Yasal satırda Profilo'daki 7 bağlantı (Sorumlu Firma → `/privacy#veri-sorumlusu`,
  Gizlilik ve Çerez Politikaları → `/privacy#cerez-politikasi`, Yasal → `/terms#sorumluluk` …); ayrı "Çerez Ayarları" bağlantısı yoktur.
  "Başa dön" düğmesi (BackToTop `placement="footer"`) footer'ın üst kenarına oturur.
- **Kategori sayfası:** zemin `#eff3f9`; üstte breadcrumb yok (yol footer'da); H1 + açıklama ("Daha fazla göster"); "Kategoriler"
  kutucukları (her genişlikte slider; ana kategoride alt kategoriler, yaprak kategoride satın alma rehberi, SSS bölümü, hazır filtre ve
  komşu kategori); "Toplam N Ürün"; yatay **sticky filtre çubuğu** (Sıralama, sığdığı kadar filtre açılır menüsü, "Tüm filtreler"
  huni butonu); aktif filtre çipleri; ürün kartı ızgarası; sayfalama yerine "N / M ürün görüntülüyorsunuz." + "Daha fazla görüntüle" (ListingLoadMore);
  ardından beyaz zeminde görseli sırayla solda / sağda duran çerçeveli **tanıtım satırları** (14 kategoride 3–7 satır; `MediaTextRow` `card`)
  ve bilgi kartları. Klima listesinde ızgaranın dördüncü hücresi BTU tanıtım kartıdır.
- **Ürün kartı:** beyaz kart; üstte rozetler (turuncu "10 yıl motor garantisi", mavi wifi ikonu = Home Connect, mor "İndirim", turuncu "Yeni"),
  sağ üstte favori kalbi; görsel (contain); ince ayırıcı; ürün kodu (gri, küçük) + yıldız + "(n)"; mavi başlık (nameParts[0]) +
  alt satır (nameParts devamı); gri özellik çipi ("En yüksek sıkma sayısı: 1400 rpm"); enerji etiketi oku (renkli, harf) + "AB Ürün Bilgi Formu";
  fiyat "₺58.200,00" + "KDV dahil" (indirimde eski fiyat üstü çizili + mor yeni fiyat + "%10"); "Stokta mevcut" yeşil nokta;
  tam genişlik turuncu "Sepete Ekle" (sepet ikonlu); "Karşılaştırın" onay kutusu.
  Uygulamada (Faz 3 GS-01, Faz 5'te güncellendi): kartın tamamı ürün sayfasına gider (başlık bağlantısı kartı kaplar; kalp, ödül kutusu, renkler,
  "Sepete Ekle" ve "Karşılaştırın" üstte kalır); sıkma devri çipi yalnız çamaşır makinelerinde (`specRow` ile diğer kartlarda boş satır); 40×40
  ödül kutusunda CE işareti görseli (`/images/badges/ce-isareti.webp`, `ceMark` false ise yok) — tıklanınca `open-award` → AwardLightbox;
  renk satırı 32px yuvarlak renkler (`colorOptions`); enerji etiketi solda, fiyat sütunu (eski fiyat, fiyat, "KDV dahil", "Stokta mevcut ●") sağda;
  kartın dibinde 32px "Sepete Ekle" + "Karşılaştırın"; "%N" çipi yok (referansta da yok). Faz 6: fareyle üzerine gelince (ya da klavye odağı
  kartın içindeyken) görselin altında "Hızlı Bak" düğmesi belirir → `quick-view` → `QuickViewModal`; Profilo'da yoktur, ders gereksinimidir (§7 modal
  listesi), bu yüzden kartın olağan görünümünü değiştirmez ve dokunmatik ekranda çizilmez. İki düzen: `layout="grid"` (listeleme;
  düğme mobilde tam genişlik, ≥720 kartın yarısı) ve `layout="slider"` (ürün slider'ları; düğme her genişlikte tam). Düğme dolgusu Profilo'nun
  kart turuncusu `--color-cta-card` (#de6805, etiket `--color-cta-card-text` #f1f1f1; hover/basılı `-hover` / `-pressed`).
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
  Uygulamada (Faz 5): üst kısımda ≥1200 Breadcrumb, <1200 yalnız bir üst kategoriye dönüş bağlantısı; StickyProductBar her genişlikte ekranın en
  üstünde (top 0) belirir ve kompakt header'ı gizler; sekmeler veriden (`buildProductSections`): Özet Teknik Bilgi, Öne Çıkanlar, Sertifikalar,
  Ek Ürün Bilgileri, Benzer ürünler, Kılavuz ve Dokümanlar, Temizlik ve Bakım Ürünleri, Yorumlar (boş bölümün sekmesi çizilmez).
  Profilo'daki "Aksesuarlar" bölümü gösterilmez.
- **Butonlar:** birincil = turuncu dolu (beyaz metin, radius 4px, semibold); ikincil = turuncu çerçeve
  (`--color-primary-strong` kenarlık + metin, şeffaf zemin); bağlantı = mavi metin. Disabled = %40 opaklık.
  Profilo (bsh-button) boyları BaseButton `size` ile çizilir: S 32px · M 48px · L 64px; duyarlı `responsive` (S → M → L), `sm-md` (S → ≥1200 M),
  `sm-md-wide` (S → ≥1600 M) (§13.1). Dolgu Profilo'nun #eb6e01 tonudur (hover #d36200, basılı #ba5700) — Faz 3'teki koyulaştırılmış dolgu
  (#ba5700 / #964600) Faz 5'te geri alındı; kontrast bedeli §6 renkler maddesinde. Turuncu rozet/sayaç/adım numaraları da aynı dolguyu kullanır.
- **Giriş (SingleKey ID benzeri):** bölünmüş ekran — solda beyaz panel + form ("Kaydolun veya giriş yapın"), sağda büyük yaşam tarzı görseli
  (≥720; mobilde görsel yok, lacivert üst şerit).
- **Kampanyalar:** büyük hero banner + "Kampanyalar" H1 + dönüşümlü 2 sütun satırlar (görsel | başlık/metin/"Hemen Keşfet").
- **SSS:** H1 + gruplu akordeonlar (turuncu chevron).
- **Sepet (boş):** "0 ürün alışveriş sepetinizde", bilgi kutusu, "Alışveriş sepetinizde ürün bulunmamaktadır." (düğme yok), bilgi kartları.
  "Size önerilenler" ürün slider'ı yalnız dolu sepette çizilir (öneriler de ancak o zaman çekilir).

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
(SortDropdown "Sıralama" düğmesi). Faz 5'te eklenen: `messages` (iki konuşma balonu), `globe` (küre), `person` ve `location` —
bilgi kartları (`InfoCardsSection`), Profilo'daki ikonların karşılığı; `chevron-left-long` / `chevron-right-long` (slider okları:
SliderTrack, CarouselControls); `backspace` (SearchBar `variant="flyout"` temizleme düğmesi). Faz 6'da eklenen: `hexagon-check` (çerez
tercihleri düğmesi).
Tipler auto-import edilmez: `import type { IconName } from '~/types'` (Faz 3 UYUM-06: `types/ui.ts` tipi `utils/icons.ts`'ten yeniden
dışa aktarır — tek kaynak ikon verisidir; eski `from '~/utils/icons'` içe aktarmaları da geçerlidir).

**Ek dışa aktarımlar (atom katmanı, eklendi):** ek ikonlar `arrow-down`, `image`; Faz 3'te `bell` (ürün detayı "Ek Garanti Fırsatları"
satırı), `menu-start` / `menu-end` (Profilo'nun kademeli hamburger çizgileri; Faz 3 GS-12).
`iconPaths(name): readonly string[]`, `isFilledIcon(name): boolean`, `isIconName(value: unknown): value is IconName`
(ör. `ProductBadge.icon` / `NavItem.icon` string'ini daraltmak için), `ICON_STROKE_WIDTH` (1.75),
`ICON_VIEWBOX` ('0 0 24 24'), `iconSvgAttrs(name, strokeWidth?)` → `<svg v-bind>` için viewBox/fill/stroke öznitelikleri (`IconSvgAttrs` tipi).
Atom dışındaki katmanlar ikon için `<BaseIcon>` kullanır; atomlar kendi `<svg>`'lerini `iconSvgAttrs` + `iconPaths` ile çizer.

## 8. Express katalog API'si (`server-api/`)

- Taban: `http://localhost:3001/api` (`NUXT_PUBLIC_API_BASE`). Port `API_PORT` (3001). `.env` → `process.loadEnvFile()` ile okunur.
- `server-api/app.ts` → `export function createApp(options?: { delayMs?: number }): Express` (supertest ve derleme modülü için; `delayMs` verilirse
  `API_DELAY_MS` okunmaz); `server-api/index.ts` dinlemeyi başlatır.
- **Derleme (`modules/build-api.ts`, Faz 6):** SSG sayfaları verilerini derlemede API'den çeker; API kapalıyken sayfalar "yüklenemedi" görünümüyle
  donar, komut da başarıyla biterdi. Modül `build:before` kancasında `<apiBase>/health`'e bakar; yanıt yoksa ve adres bu bilgisayardaysa API'yi aynı
  süreçte açar, `close` kancasında (prerender'dan sonra) kapatır. Uzak adres yanıt vermiyorsa derleme hatayla durur. `nuxt dev`, `prepare` ve
  `preview`'da çalışmaz.
- CORS: `API_CORS_ORIGIN` listesi (varsayılan `http://localhost:*,http://127.0.0.1:*`; `:*` o adresin bütün portlarıdır — 3000 doluysa
  Nuxt başka bir porta geçer, site yine API'ye ulaşır). JSON gövde limiti 100kb.
- `API_DELAY_MS` > 0 ise her yanıta yapay gecikme (skeleton durumlarını göstermek için).
- Tüm başarılı yanıtlar `{ data }` (`ApiResponse<T>`) veya `{ data, meta }` (`PaginatedResponse<T, M>`) biçimindedir.
- Tüm hatalar `ApiErrorBody`: `{ error: { status, code, message, details? } }` — kodlar: 400 `BAD_REQUEST`, 404 `NOT_FOUND`,
  405 `METHOD_NOT_ALLOWED`, 422 `VALIDATION_ERROR`, 500 `INTERNAL_ERROR`. Bilinmeyen rota → 404 JSON. Mesajlar Türkçe.
- Veriler başlangıçta `server-api/data/*.json` dosyalarından okunur (`lib/data.ts`), tipleri `types/` (göreli `import type`).
- Filtre/sıralama/sayfalama mantığı saf fonksiyonlardır (`server-api/lib/query.ts`) → birim testlenebilir.
- `Cache-Control: public, max-age=60` (GET katalog uçları).
- Toplam **28 uç: 24 GET + 4 POST** (`/contact`, `/service-requests`, `/service-requests/lookup`, `/applications`); her yol desteklemediği yöntemlere
  405 + `Allow` döner (`methodNotAllowed`).

| # | Uç | Sorgu parametreleri | Yanıt |
|---|---|---|---|
| 1 | `GET /api/health` | — | `ApiResponse<HealthStatus>` |
| 2 | `GET /api/products` | `category, brand, campaign, q, ids (virgüllü), sort (ProductSort), page (1..), limit (1..240, vars. 12 — `lib/listing.ts` `MAX_LIMIT`; "Daha fazla görüntüle" ilk page × 12 ürünü tek istekte ister), minPrice, maxPrice, inStock=true, onSale=true` + facet filtreleri `energyClass, capacity, spinSpeed, color, size, type, feature` (virgüllü değerler) | `PaginatedResponse<ProductSummary, ProductListMeta>` — `meta.facets` seçili kategoriye göre, `meta.priceRange` |
| 3 | `GET /api/products/:id` | — | `ApiResponse<Product>` / 404 |
| 4 | `GET /api/products/:id/similar` | `limit` (vars. 8) | `ApiResponse<ProductSummary[]>` (aynı kategori, fiyatça yakın) |
| 5 | `GET /api/categories` | `tree=true` (iç içe), `home=true` (ana sayfa vitrini) | `ApiResponse<Category[] \| CategoryNode[]>` |
| 6 | `GET /api/categories/:slug` | — | `ApiResponse<CategoryDetail>` (children + breadcrumb + `links` + `features` + `promo?`; son üçü `category-content.json`'dan ve yalnız bu uçta — liste, ağaç ve ana sayfa yanıtları küçük kalır) / 404 |
| 7 | `GET /api/brands` | — | `ApiResponse<Brand[]>` |
| 8 | `GET /api/brands/:slug` | — | `ApiResponse<Brand>` / 404 |
| 9 | `GET /api/campaigns` | `active=true`, `list=home\|campaigns` (Faz 5; `Campaign.listing`), `page`, `limit` (1..48, vars. 12), `sort=endDate\|newest` | `PaginatedResponse<Campaign>` |
| 10 | `GET /api/campaigns/:slug` | — | `ApiResponse<CampaignDetail>` (products dahil) / 404 |
| 11 | `GET /api/banners` | `placement` (BannerPlacement) | `ApiResponse<Banner[]>` (order'a göre) |
| 12 | `GET /api/search` | `q` (zorunlu, kırpıldıktan sonra 1..100 karakter — Profilo gibi tek harfle de aranır; alt sınırda 400'ü yalnız boş ya da yalnız boşluktan oluşan `q` alır, 100 karakterden uzun `q` da 400), `page`, `limit`, `sort` + facet filtreleri | `PaginatedResponse<ProductSummary, ProductListMeta & SearchMeta>` |
| 13 | `GET /api/search/suggestions` | `q` (en çok 100 karakter, uzunu → 400) | `ApiResponse<SearchSuggestions>` (≤5 ürün, ≤3 kategori, ≤10 anahtar kelime — `KEYWORD_SUGGESTION_LIMIT`, Profilo "Öneriler" listesi gibi; havuz yalnız en az bir ürün listeleyen terimlerden oluşur, sorgunun kendisi listelenmez; sıra: sorguyla başlayan kategori adları → yazıldığı gibi eşleşenler → grup sırası; 2 karakterden kısa sorguda boş listeler) |
| 14 | `GET /api/navigation` | — | `ApiResponse<NavItem[]>` (3 seviyeli menü) |
| 15 | `GET /api/stores` | `service` (Faz 6; hizmetin tam adı, ör. `Teknik Servis` → `/service-centers`), `city`, `q`, `page`, `limit` | `PaginatedResponse<DealerStore, { cities: string[] }>` (`cities` hizmete göre süzülür, `city` ve `q`'dan etkilenmez) |
| 16 | `GET /api/faq` | `q` (soru/cevapta arama) | `ApiResponse<FaqGroup[]>` |
| 17 | `GET /api/shipping-methods` | — | `ApiResponse<ShippingMethod[]>` |
| 18 | `GET /api/installments` | `amount` (zorunlu, > 0) | `ApiResponse<InstallmentOption[]>` (1,2,3,6,9,12 ay; 1-3 ay vade farksız, sonrası aylık %1,5) |
| 19 | `GET /api/coupons/:code` | — | `ApiResponse<Coupon>` / 404 ("Kupon kodu geçersiz") |
| 20 | `POST /api/contact` | gövde `ContactInput` | 201 `ApiResponse<ContactResult>` / 422 `VALIDATION_ERROR` + `details` |
| 21 | `GET /api/guides` | `category` (katalog slug'ı; üst kategori alt kategorilerin rehberlerini de kapsar — `beyaz-esya` → 5, `ankastre` → 3, `klima` → 1; `categorySlug: null` rehberler yalnız filtresiz listede; rehberi olmayan kategori → 200 + `[]`; bilinmeyen/yinelenen değer → 400) | `ApiResponse<BuyingGuideSummary[]>` (`order` sırasıyla; `sections`/`checklist`/`teasers` ve yalnız detayı ilgilendiren `introTitle`/`template`/`banner`/`tocTitle`/`firstMediaSide` yok, `cardTitle`/`intro`/`cardCta` varsa eklenir) — Faz 4 satın alma rehberleri; sitemap `data[].slug` → `/buying-guides/<slug>` |
| 22 | `GET /api/guides/:slug` | — | `ApiResponse<BuyingGuide>` / 404 ("Rehber bulunamadı"); iki uçta da GET dışı yöntem → 405 (`Allow: GET`) |
| 23 | `POST /api/service-requests` | gövde `ServiceRequestInput` (Faz 4 servis talebi; `kvkkAccepted: true` zorunlu) | 201 `ApiResponse<ServiceRequestReceipt>` (`reference` `SR-<yıl>-<6 hane>`, `status: 'received'`) / 422 `VALIDATION_ERROR` + alan `details` / 400 (JSON nesnesi olmayan gövde); `no-store` |
| 24 | `POST /api/service-requests/lookup` | gövde `ServiceRequestLookupInput` (`reference` + `phoneLast4`) | 200 `ApiResponse<ServiceRequestStatusView>` (kişisel veri yok) / 404 tek tip mesaj (numara yok **veya** son 4 hane uyuşmuyor) / 422; iki uçta da POST dışı yöntem → 405 (`Allow: POST`); `no-store` |
| 25 | `GET /api/spotlights` | `area=highlights\|support\|world` (başka ya da yinelenen değer → 400) | `ApiResponse<SpotlightSummary[]>` (Faz 6; `order` sırası, bloklar listede yok) |
| 26 | `GET /api/spotlights/:slug` | — | `ApiResponse<SpotlightPage>` / 404 ("Sayfa bulunamadı") |
| 27 | `GET /api/press` | `from`, `to` (`YYYY-AA`, ikisi de dahil), `page`, `limit` (1..24, vars. 6) | `PaginatedResponse<PressRelease, PressMeta>` (Faz 6; yeniden eskiye; `meta.years` süzgeçten bağımsız) / 400 (geçersiz ay, `from` > `to`) |
| 28 | `POST /api/applications` | gövde `ApplicationInput` (Faz 6 yetkili servis / satıcı başvurusu; `kvkkAccepted: true` zorunlu) | 201 `ApiResponse<ApplicationReceipt>` (`reference` `YS-NNNNNN` / `BF-NNNNNN`) / 422 `VALIDATION_ERROR` + alan `details` / 400; `no-store` |

Arama ve filtreleme Türkçe karakter duyarsızdır (`İ/ı`, `ş`, `ğ` ... normalize). `sort=recommended` → `popularity` azalan.
`ProductSort` 9 değer: `recommended`, `price-asc`, `price-desc`, `best-selling` ("En çok satanlar"; gerçek satış verisi olmadığından sentetik
`popularity` azalan), `most-reviewed` ("En çok incelenenler"; `reviewCount` azalan, eşitlikte puan), `rating`, `newest`, `discount`, `name-asc`.
SortDropdown menüsü ilk 7'sini gösterir; `discount` / `name-asc` API'de geçerli kalır (eski bağlantılar bozulmaz).
Facet değerleri URL-dostu slug'lardır (`capacity=11-kg`, `energyClass=A`, `color=beyaz`); `meta.facets[].options[].label` görüntü metnini verir
(ör. `{ value: '11-kg', label: '11 kg', count: 4 }`). Facet etiketleri kategoriye göre değişebilir (ör. çamaşır makinesinde `capacity` →
"Maksimum kapasite (kg)", klimada "Soğutma kapasitesi (BTU/h)").

### 8.1 Veri dosyaları (`server-api/data/`)

| Dosya | İçerik | Minimum |
|---|---|---|
| `products.json` | `Product[]` (tam model) — liste uçları `toSummary()` ile `ProductSummary` döndürür; Faz 5 kart alanları da orada türetilir: `colorOptions: ProductColorOption[]` (`{ productId, label, swatch }`, ürünün 'Renk' varyant grubundan; en az iki renk yoksa boş dizi) ve `ceMark: boolean` (`temizlik-bakim` dışında true). Tipte ikisi de isteğe bağlıdır (sepet gibi başka yoldan kurulan özetlerde yok), liste yanıtlarında her zaman vardır; ürün detayında yoktur (renkler `variants` içinde) | **≥ 100** (şu an 124) |
| `categories.json` | `Category[]` (düz liste, `parentSlug` ile ağaç); isteğe bağlı `tileImage` — "Kategoriler" kutucuğu için beyaz zeminli dekupe görsel (yoksa `image`; Faz 3 GS-06) | **≥ 10** (hedef ~20) |
| `category-content.json` | `(CategoryContent & { categorySlug })[]` — kategori sayfasına özgü içerik (Faz 5, Faz 6): `links: CategoryLink[]` (`label`, `to`, `image`; "Kategoriler" kutucukları — Faz 6: Profilo'daki 8 kategoride ilk sırada "… Hakkında Bilgi" (`/spotlight/…`), ardından rehber, SSS bölümü, hazır filtre, komşu kategori; alt kategorisi olan sayfada kutucuklar alt kategorilerdir, yalnız `ankastre`'de önlerinde iki bilgi kutucuğu vardır), `features: FeatureRow[]` (ürünlerin altındaki tanıtım satırları; sayıları Profilo ile aynı, metinler özgün), `promo?: FeatureRow` (ızgaranın dördüncü hücresi; yalnız klima). Bilinmeyen / yinelenen kategori, site dışı bağlantı ve `/images/` dışı görsel sunucuyu açıklayıcı hatayla durdurur | 14 kategori (70 satır, 45 kutucuk) |
| `brands.json` | `Brand[]` — Profilo'nun öne çıkan **serileri** (tek marka olduğu için); isteğe bağlı `features: FeatureRow[]` (`title`, `text`, `image`, `imageAlt?`, `linkLabel?`, `link?`) — seri sayfasındaki görsel/metin satırları (home-connect: 4 satır; Faz 3 GS-11) | **≥ 8** |
| `campaigns.json` | `Campaign[]` (`productIds` dolu); `ctaLabel: string \| null` — 6 kampanyada `null` (kartta düğme yok, bağlantı başlıktadır), `badge: string \| null`, `channel`, `heroImage`, `listing: { home, campaigns }` (ana sayfa slider'ı ve kampanyalar sayfasındaki sıra; `null` → o listede yok — Profilo iki listeyi ayrı düzenler) | 13 |
| `banners.json` | `Banner[]` (home-hero, home-feature, home-promo, campaigns-hero); `mobileImage: string \| null` (<720), `tabletImage: string \| null` (720–1199 kırpımı; şu an 1 banner'da), `ctaLabel: string \| null` | 9 |
| `navigation.json` | `NavItem[]` — kökler: Ürünler (`/products`, 9 alt öğe), Satın Alma Rehberleri (`/buying-guides`; Profilo'daki gibi yalnız menü çekmecesinde — AppHeader `DRAWER_ONLY_PATHS`), Kampanyalar, Müşteri Hizmetleri (`/customer-service`, 16 alt öğe), Profilo Dünyası (`/spotlight/profilo-dunyasi`, 4 alt öğe), Öne Çıkanlar (`/spotlight/one-cikanlar`, 19 alt öğe), BenimProfilom (`/account`; Üye Ol / Oturum Aç, Üyelik Avantajları `/member-benefits`). Faz 6'da son üç bölümün ağacı ve adları gerçek menüyle aynı yapıldı; sayfaların çoğu `/spotlight/:slug`, öbürleri `/manuals`, `/product-label`, `/applications/:type`, `/press`, `/btu-calculator` ve servis formunun hazır bağlantılarıdır (`/services#servis-talebi`). Birden çok bölümde geçen rotalarda (`/campaigns`, `/category/temizlik-bakim`, `/spotlight/bakim-sozlesmesi`) AppHeader ilk en iyi eşleşmeyi seçer; etkin menü hep tektir | 3 seviye |
| `stores.json` | `DealerStore[]` (kurgusal yetkili satıcılar) | ~12 |
| `faq.json` | `FaqGroup[]` (`slug`, `title`, `items`) — Profilo'nun SSS gruplarıyla: iade-sartlari, garanti, site-ile-ilgili-aksakliklar, uyelik-islemleri, odeme-ve-fatura-islemleri, 3d-secure, tuketici-bilgisi, siparis-bilgisi, kargo-ve-teslimat; cevaplar özgün | 9 grup / 46 soru |
| `shipping-methods.json` | `ShippingMethod[]` (standard 99,90 TL / 2.000 TL üzeri ücretsiz; express 249,90; scheduled "Randevulu teslimat ve kurulum" 149,90 / 10.000 TL üzeri ücretsiz) | 3 |
| `coupons.json` | `Coupon[]` (`PROFILO10` %10 min 5.000; `HOSGELDIN500` 500 TL min 3.000; `KAHVE15` %15 min 1.000) | 3 |
| `guides.json` | `BuyingGuide[]` (Faz 4, Faz 5'te Profilo'nun rehber listesine göre 13'e çıktı; **JSON dizi**, her öğede string `slug` — `nuxt.config` prerender rotaları ve sitemap buna dayanır). `order` sırasıyla: `buzdolabi-secimi` (`buzdolabi`), `derin-dondurucu-secimi` (`derin-dondurucu`), `camasir-makinesi-secimi` (`camasir-makinesi`; `firstMediaSide: 'start'`), `kurutma-makinesi-secimi` (`kurutma-makinesi`), `bulasik-makinesi-secimi` (`bulasik-makinesi`), `ankastre-firin-ocak-secimi` (`ankastre-firin`), `ocak-secimi` (`ankastre-ocak`), `davlumbaz-secimi` (`null`), `su-sebili-secimi` (`null`), `klima-secimi` (`klima`), `televizyon-secimi` (`null`), `ankastre-ve-solo-farki` (`ankastre`), `sikca-sorulan-sorular` (`null`). Alanlar: `title`, `seoTitle`, `summary` (≤160), liste satırı metinleri `cardTitle?` / `intro?` / `cardCta?`, `introTitle?: string \| null` (≤60; detayın giriş başlığı — yoksa bütün rehberlerin ortak başlığı, `null` → detayda giriş ve içindekiler yok, sayfa doğrudan satırlarla başlar: ankastre / solo farkı, SSS), `categorySlug: string \| null` (katalogda olmalı; `null` = klonda kategorisi olmayan konu → ilgili ürün rafı ve kategori bağlantısı yok), `image`/`imageAlt`/`imageWidth`/`imageHeight` (`/images/guides/*.webp`), `template?: 'classic' \| 'spotlight'` (detayın Profilo şablonu; yoksa `classic`; tip `GuideTemplate`; `spotlight` 5 rehberde: buzdolabı, derin dondurucu, kurutma makinesi, ankastre / solo farkı, SSS), `banner?: GuideImage` (`src`, `alt`, `width`, `height`; `/images/guides/*-banner.webp`, `spotlight`'ta zorunlu kahraman görseli, `classic`'te başlığın altındaki banner; klima dışında her rehberde var), `tocTitle?` (≤80; varsa "Bu rehberde" listesi görünür mavi başlıkla çizilir — bulaşık makinesi, ocak), `firstMediaSide?: 'start' \| 'end'` (ilk görselli bölümün görsel tarafı; tip `GuideMediaSide`), `readingMinutes` (3–5), `updatedAt` (`YYYY-MM-DD`), `order`, `sections[]` (`id`, `title`, `level?: 'group' \| 'sub'` — tip `GuideSectionLevel`, yalnız `spotlight`: `group` altındaki satırları toplayan büyük h2, `sub` üstündeki bölümün alt satırı (h3, içindekilerde yok; ilk bölüm olamaz) —, `paragraphs[]` (yalnız `group`'ta boş olabilir), `bullets?[]`, `tips?[]`, `table?{caption, columns[], rows[][]}` — ≥2 benzersiz sütun başlığı, her satırda sütun sayısı kadar hücre, `links?[{label, to}]` — yalnız site içi yol, `images?: GuideImage[]`), `checklist[]` (boş olabilir → bölüm çizilmez), `teasers?: GuideTeaser[]` (`title`, `text`, `image`, `to` — site içi yol; yalnız `spotlight`; sayfa sonundaki üç "Keşfedin" kartı: buzdolabı, derin dondurucu, kurutma makinesi). Özgün metin; sayısal değerler `products.json` ile tutarlı. Okuyucu/doğrulayıcı: `server-api/lib/guides.ts` (`parseGuides`, `toGuideSummary`, `loadGuides`, `guideCatalog`; `lib/data.ts`'e dokunmaz) | 13 |
| `service-requests.json` | `ServiceRequestRecord[]` (Faz 4; kurgusal tohum servis kayıtları — kişisel veri **yok**, yalnız telefonun son 4 hanesi). `SR-2026-100001`/`4521` çamaşır makinesi onarımı `completed` (5 adım + teknisyen notu), `SR-2026-100002`/`7380` buzdolabı `in-repair`, `SR-2026-100003`/`1906` bulaşık makinesi kurulumu `scheduled` (randevu 2026-12-28 sabah), `SR-2026-100004`/`2468` klima bakımı `cancelled` (randevu `null`). Okuyucu/doğrulayıcı: `server-api/lib/service-requests.ts` (`loadServiceRequestSeeds` — izinli alan listesi dışındaki anahtar, ör. `fullName`/`phone`, yüklemeyi durdurur; `timeline[0]` `received`, son olay `status`; `lib/data.ts`'e dokunmaz) | 4 |
| `spotlights.json` | `SpotlightPage[]` (Faz 6; Profilo'nun menü ve footer'daki içerik sayfaları) — `slug`, `area`, `title` (h1), `seoTitle`, `summary` (meta açıklaması), isteğe bağlı `hero` + `heroPosition` (dar ekranda kırpmanın odak noktası), `intro`, `note`; `blocks` dört türdedir: `rows` (metin + görsel satırları), `cards` (dikey kartlar), `text`, `faq`. Metinler özgün, görseller repoda zaten bulunanlardır; ödül, adres, geri çağırma gibi gerçek şirket bilgisi uydurulmaz, örnek içerik `note` ile belirtilir. Adresler `nuxt.config` prerender listesine ve site haritasına kendiliğinden girer; sayfa eklemek için yalnız kayıt eklenir | 51 |
| `press.json` | `PressRelease[]` (Faz 6; `slug`, `date`, `title`, `paragraphs`, isteğe bağlı `link`) — mevsimlik kullanım ve bakım notları; sayfada örnek metin oldukları yazar | 10 |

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
`camasir-kurutma-15000`, `davlumbaz-hediye`, `tv-kahve-hediye`, `klima-btu`, `aile-genclik-fonu`, `kadin-isi-girisim`,
`ucretsiz-teslimat-iade`, `oh-be-profilo` (13 kampanya; görseller `/images/campaigns/<slug>.webp` — `ucretsiz-teslimat-iade` Profilo'daki gibi
`oh-be-profilo.webp` görselini kullanır, düğmesizdir ve yalnız `/campaigns` 9. satırında listelenir). Veri dosyasındaki `isActive` elle kapatma bayrağıdır (`false`: yalnız
`oh-be-profilo`); API yanıtındaki `isActive` tarihe de bakar: bitiş günü (Türkiye saati, dahil) geçen kampanya kendiliğinden kapanır (Faz 6, `withCampaignStatus`). Kapalı kampanyalar
`?active=true` listelerinde (ana sayfa, `/campaigns`) yer almaz, detay sayfaları açılır ve başlığın altında kısa bir "sona erdi" uyarısı gösterir.

**Görsel yolları:** ürün `/images/products/<KOD>.webp` (+ varsa `-2`, `-3`), kategori `/images/categories/*.webp` ve `/images/subcategories/*.webp`,
yaşam tarzı `/images/lifestyle/*.webp`, banner `/images/banners/*.webp`, özellik `/images/features/*.webp`, ödeme `/images/payment/{visa,mastercard}.webp`,
satın alma rehberi `/images/guides/*.webp`, servis kartları `/images/services/*.webp`, müşteri hizmetleri kutucukları `/images/customer-service/*.webp`,
404 tanıtımları `/images/teasers/*.webp`, bilgi sayfası satır görselleri `/images/info/*.webp` (/about, /contact; `cagri-merkezi.webp` /services kartında da), CE işareti
`/images/badges/ce-isareti.webp` (200×143) ve ödül penceresindeki büyük sürümü `ce-isareti-800.webp` (800×572),
logo `/images/profilo-logo.svg`. Görseller gerçek siteden ders yürütücüsünün izniyle alınmıştır (AGENTS.md §6).

**Metin kuralı:** Ürün adları, kodları, enerji sınıfları ve fiyatlar olgusal veridir. Açıklama/öne çıkan özellik metinleri Profilo'dan **birebir
kopyalanmaz**; yeniden yazılır (parafraz).

### 8.2 API davranış ayrıntıları ve veri notları (eklendi)

**Dosyalar:** `lib/data.ts` (JSON'ları bir kez okur + yapısal doğrulama + Map dizinleri; `catalog`, `loadCatalog()`, `getCategoryScope()`,
`getCategoryAncestry()`, `productInBrand()`, `getDataCounts()`), `lib/http.ts` (`ApiError`, `sendData`, `sendPaginated`, `parsePositiveInt`,
`parseList`, `parseBoolean`, `parseNumber`, `parseString`, `parseEnum`, `methodNotAllowed`, `cacheCatalog`, `noStore`), `lib/query.ts` (saf:
`normalizeText`, `tokenize`, `filterProducts`, `sortProducts`, `paginate`, `computeFacets`, `computePriceRange`, `searchProducts`, `matchCategories`,
`buildCategoryTree`, `toSummary`), `lib/facets.ts` (facet başlık/değer etiketleri, seçenek sırası), `lib/listing.ts`
(/products ve /search ortak parametre + yanıt katmanı), `lib/commerce.ts` (`calculateInstallments`, `validateContactInput`),
`lib/guides.ts` (Faz 4: `parseGuides`, `toGuideSummary`, `loadGuides`, `guideCatalog`), `lib/service-requests.ts` (Faz 4: saf doğrulama +
bellek deposu; ayrıntı aşağıda), Faz 6: `lib/spotlights.ts` (`parseSpotlights`, `toSpotlightSummary`, `spotlightCatalog`), `lib/press.ts`
(`parsePressReleases`, `filterPressReleases`, `pressYears`), `lib/applications.ts` (`validateApplicationInput`, `createApplicationReference`),
`lib/validate.ts` (JSON doğrulama yardımcıları: `record`, `nonEmpty`, `textList`, `parseLink`, `parseImage` …), `routes/*.ts` (her kaynak grubu için `xxxRouter(): Router`; `contactRouter(inbox)` ve
`serviceRequestsRouter(store)` `createApp()`'in kurduğu bellek listesini alır).

- **Facet'ler:** `category` verilmişse o kategorinin `facetKeys`'i; verilmemişse bağlamdaki ürünler tek kategorideyse onunki, aksi halde
  `type, energyClass, color`. Seçimi olan facet her zaman eklenir. Seçenekler bağlam kümesinde (kategori/seri/kampanya/q/ids uygulanmış,
  fiyat-stok-facet filtreleri uygulanmamış) geçen değerlerdir; sayılar **o facet hariç** tüm filtrelerle hesaplanır (0 olabilir); bağlamda olmayan
  seçili değer `count: 0` ile eklenir; hiç değeri olmayan facet dönmez. Sıra: enerji A→G; kapasite/sıkma/boyut sayısal artan; diğerleri sayı azalan.
  Kategoriye göre başlıklar: `capacity` → çamaşır/kurutma "Maksimum kapasite (kg)", klima "Soğutma kapasitesi (BTU/h)", derin dondurucu "Hacim",
  bulaşık "Kapasite (kişilik)", kahve/çay "Fincan kapasitesi", temizlik-bakım "Paket içeriği" (temizlik-bakımda `feature` → "Uygun cihaz").
- **`meta.priceRange`** bağlam kümesinden (fiyat/facet filtresinden bağımsız); boş kümede `{ min: 0, max: 0 }`. Boş sonuçta `totalPages: 0`.
- **/products:** bilinmeyen `category`/`brand`/`campaign` → 200 + boş liste (404 değil). `campaign` verilince doğal sıra kampanyanın
  `productIds` sırasıdır (Profilo kampanya listesindeki varsayılan sıra); `sort` verilmezse ya da `recommended` ise bu sıra korunur, başka `sort`
  verilirse o uygulanır. `ids` en fazla 100; `sort` verilmezse verilen sıra korunur,
  bilinmeyen kodlar atlanır. `q` (/products ve /search) varken `recommended` = alaka puanı (eşitlikte popülerlik). Geçersiz `sort`, `limit` ∉ 1..240,
  `page` < 1, sayı olmayan fiyat, `minPrice > maxPrice`, `true/false` dışı bayrak, tekil parametrenin tekrarı, facet başına 30'dan fazla değer → 400.
  `brand=home-connect` (ve `Brand.productCount`) `homeConnect: true` olan tüm ürünleri kapsar (klimaların `brandSlug`'ı `iklimlendirme` kalır).
  `Category.productCount` / `Brand.productCount` yüklemede ürünlerden yeniden hesaplanır. Ürün kodu araması büyük/küçük harf duyarsızdır.
- **/products/:id/similar:** `limit` 1..24 (vars. 8); aynı kategori fiyat yakınlığına göre, yetmezse aynı ana kategoriden tamamlanır.
- **/categories:** `tree=true` ve `home=true` birlikte → 400. Breadcrumb: `Ana Sayfa (/)` → üst kategoriler (`/category/<slug>`) → aktif (bağlantısız).
- **/campaigns:** `isActive` o günün tarihine göre hesaplanır (kampanya slug'ları notu, §8.1); aktifler her zaman önce; varsayılan dosya sırası, `endDate` bitişi en yakın önce, `newest` başlangıcı en yeni önce;
  `active=false` → sona erenler; `limit` vars. 12, en fazla 48. Faz 5 `list=home|campaigns`: yalnız `listing[list]` dolu kampanyalar döner ve
  varsayılan sıra o listenin sırasıdır (ana sayfa `list=home` → 11 kampanya, `/campaigns` `list=campaigns` → 9; geçersiz değer → 400; yükleyici
  aynı listede yinelenen sırayı reddeder). Detaydaki `products` `productIds` sırasıyladır.
- **/banners:** `placement` yoksa tümü (yerleşim sırası, sonra `order`); geçersiz `placement` → 400.
- **/search:** `q` kırpıldıktan sonra 1..100 karakter (Faz 5'te alt sınır 2'den 1'e indi — Profilo tek harfle de arar); boş ya da yalnız
  boşluktan oluşan `q` → 400 "Arama terimi en az 1 karakter olmalıdır.", 100 karakterden uzun → 400 (`/search/suggestions` da aynı üst sınırı
  uygular). Arama ad, ad parçaları, kod, kategori adı ve etiketlerde; tüm kelimeler eşleşmeli; Türkçe ek toleransı
  ("buzdolapları" ↔ "buzdolabı"); yalnız Türkçe harf katlanınca eşleşen kelime yarım puan alır ("çam" → önce çamaşır, sonra "cam").
  `matchedCategories`: adı sorguyla eşleşen kategoriler, yoksa sonuçların en çok bulunduğu kategoriler (en fazla 6; önerilerde 3;
  `findMatchedCategories`, `routes/search.ts`). `/search/suggestions`: 2 karakterden kısa `q` → boş listeler (200); anahtar kelimeler
  `suggestSearchKeywords` ile (`routes/search.ts`, en çok 10) üretilir.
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
`KM8612HTR`, `PSP6U630`) fiyatı kardeş modellerden **tahmin edilmiştir**. Ad düzeltmeleri: klimalarda `nameParts` = ["Klima, Ev Tipi", "{BTU}",
"{renk}"]; `PSP6U630` → "Toz torbasız Süpürge"; `ON28Q9P11D` sondaki virgül. Sona eren kampanyanın (`oh-be-profilo`) tarihleri geçmiştedir (Kasım 2026) ve
ürünlerin `campaignSlugs`'ına yalnız aktif kampanyalar yazılır (kampanyaların `productIds` listesiyle eşleşmesi `tests/api/data.test.ts`'te
denetlenir). Renk adda yoksa `color: null`. Puanı olmayan ürünlerin ~%60'ına ürün kodundan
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
| `users` | uid | `AppUser` alanları (uid hariç) + `registeredProducts?: RegisteredProduct[]` (Faz 6 ürün kaydı, en çok 20) | yalnız sahibi okur/yazar |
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
- `nuxt.config.ts` `ready` kancası (yalnız geliştirme) `.nuxt/manifest/meta/dev.json` yoksa boş bir kopyasını yazar: Vite istemci
  parçalarını ısıtırken `#app-manifest`'i bu dosyadan çözer, Nitro ise dosyayı biraz sonra yazar; temiz klondan ya da `nuxt build`'den
  sonraki ilk `npm run dev`'de terminal bu yüzden "Pre-transform error" bloklarıyla doluyordu. Nitro dosyayı hemen gerçek içerikle değiştirir.

```ts
// services/firebase-shared.ts (SDK yok)
export interface PublicFirebaseConfig { apiKey: string; authDomain: string; projectId: string; storageBucket: string; messagingSenderId: string; appId: string }
export interface FirebaseOptions { config: PublicFirebaseConfig; useEmulator: boolean; emulatorHost: string }
export function configureFirebase(options: FirebaseOptions): void      // plugins/firebase.client.ts çağırır
export function getFirebaseOptions(): FirebaseOptions | null
export function isFirebaseConfigured(): boolean                        // apiKey + projectId dolu mu (SDK yüklemeden)
export function loadAuthService(): Promise<typeof import('./auth.service')>   // + loadUserService, loadAddressService, loadCartService,
                                                                              //   loadFavoritesService, loadOrderService, loadReviewService,
                                                                              //   loadRegisteredProductService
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
export async function ensureUserProfile(user: User, extra?: Partial<AppUser>): Promise<AppUser>
export async function updateUserProfile(uid: string, input: ProfileUpdateInput): Promise<void>

// services/registered-product.service.ts (Faz 6; users/{uid}.registeredProducts alanı, yükleyici loadRegisteredProductService)
export async function listRegisteredProducts(uid: string): Promise<RegisteredProduct[]>           // getDocFromServer: çevrimdışıyken boş liste yerine hata
export async function addRegisteredProduct(uid: string, input: RegisteredProductInput): Promise<{ products: RegisteredProduct[]; added: boolean }>
export async function removeRegisteredProduct(uid: string, productId: string): Promise<RegisteredProduct[]>
// ekleme ve silme transaction'dadır (iki sekme birbirinin kaydını ezmez); kayıtlı ürün → added: false; 20 kayıt sınırı → 'app/invalid'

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
// utils/dom.ts (yalnız tarayıcıda, olay işleyicisi / onMounted sonrası; Faz 6'da bileşenlerdeki kopyalardan toplandı)
export function prefersReducedMotion(): boolean
export function scrollBehavior(): ScrollBehavior                               // azaltılmış harekette 'auto', yoksa 'smooth'
export async function focusFirstInvalid(form: ParentNode | null): Promise<void>  // ilk aria-invalid="true" alanı (7 form kullanır)
export function revealAndFocus(element: HTMLElement | null): void               // paneli üst çubuğun altına hizalar, sonra odaklar
// utils/address.ts (saf; ödeme adımı ve kalıcılık eklentisi de kullanır)
export function readAddressType(value: unknown): AddressType
export function toAddressSnapshot(address: Address): AddressSnapshot
export function readAddressSnapshot(value: unknown): AddressSnapshot | null   // sipariş belgesi / sessionStorage doğrulaması
export function normalizeAddressInput(input: AddressInput): AddressInput      // metinleri kırpar; bireysel adreste kurumsal alanları boşaltır
export function sortAddresses(list: readonly Address[]): Address[]            // varsayılan önce, sonra en yeni
// services/firebase.ts (yalnız servisler içe aktarır)
export async function createDocument(path: string, data: DocumentData): Promise<string>   // yeni belge → kimliği (sipariş, yorum)
// addDoc yerine transaction (Faz 6): addDoc çevrimdışıyken yazımı kuyrukta bekletir; "tamamlanamadı" dendikten sonra bağlantı
// dönünce sipariş kendiliğinden oluşur, yeniden denemede ikincisi açılırdı. Transaction kuyruğa alınmaz, hata verir.
// services/address.service.ts
export function toAddress(id: string, data: unknown): Address
// listAddresses, listOrders, listProductReviews, listUserReviews: getDocsFromServer (getDocs çevrimdışıyken boş önbellekten "kayıt
// yok" döndürürdü) → ulaşılamazsa 'unavailable' → mapFirestoreError → "Sunucuya ulaşılamadı…" (ErrorState + "Tekrar dene")
// createAddress: kullanıcının ilk adresi otomatik varsayılan; isDefault=true ise diğerleri batch ile false yapılır
// services/order.service.ts
export function toOrder(id: string, data: unknown): Order          // createOrder: orderNumber (createOrderNumber), status 'received', statusHistory, createdAt üretir
// getOrder: belge yoksa veya kurallar okumayı reddederse (başkasının siparişi) null
// services/review.service.ts
export function toReview(id: string, data: unknown): Review         // puan 1-5 tam sayıya sınırlanır, yorum ≤ 2000 karakter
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
getters: isLoggedIn, displayName, initials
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
actions: hasItem(id): boolean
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
getters: rootCategories, childrenOf(slug)
actions: bootstrap(): Promise<void>   // navigation + categories + brands paralel; hata yutulur → error doldurulur (site çalışmaya devam eder)
         addRecentlyViewed(id: string): void   // en fazla 12, localStorage; plugins/persistence.client.ts ürün detayına her gidişte çağırır
                                               // (page:finish, rota adı 'product-id', hata sayfası değilse); tek okuyucu SearchOverlay
                                               // "En son görüntülenen ürünler" (GET /products?ids=…)

// stores/ui.ts — useUiStore
state:   toasts: Toast[]; activeModal: ModalName | null; drawers: Record<DrawerName, boolean>; navSection: string | null
         // ModalName = 'login' | 'address' | 'installments' | 'quickView' | 'confirm';
         // DrawerName = 'miniCart' | 'nav' | 'filter' | 'search'
         headerHiders: string[]                // header'ı gizletmek isteyen sayfa çubuklarının anahtarları (iç durum)
actions: showToast(input: ToastInput): number; dismissToast(id: number)
         openModal<N extends ModalName>(name: N, payload: ModalPayloads[N]): void; closeModal(): void
         openDrawer(name: DrawerName): void; closeDrawer(name: DrawerName): void
         openNav(section?: string): void      // NavDrawer'ı belirli L1 bölümüyle açar
         hideHeader(key: string): void; showHeader(key: string): void   // Faz 5: listeleme filtre çubuğu sabitlenince / ürün sayfasının
                                              // yapışkan çubuğu görününce kompakt header yukarı kayar (Profilo); getter isHeaderHidden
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
actions: markHydrated(): void          // persistence eklentisi localStorage'ı yükleyince çağırır (tüm kalıcı durum yüklendikten sonra);
                                        // depolama engelli ya da okuma hatalı olsa da her zaman çağrılır (hydrate try/finally, §12)
         whenHydrated(): Promise<void>  // sepet yüklenene kadar bekler (cart-not-empty / checkout-step middleware'i kullanır)
         // addItem: stokta olmayan ürün eklenmez ({ added: 0, limited: true }); applyCoupon kodu trim + büyük harfe çevirir.
         // Kupon, ara toplam sonradan minAmount altına düşerse otomatik kaldırılmaz (calculateCouponDiscount indirimi 0 hesaplar).
// stores/favorites.ts → count;  stores/compare.ts → hydrated, count, isFull
// stores/catalog.ts
actions: loadRecentlyViewed(): void    // localStorage 'profilo:recent-products' (persistence eklentisi çağırır); clearRecentlyViewed(): void
         // bootstrap(): üç istekten biri başarısızsa `error` dolar, loaded false kalır (sonraki çağrı yeniden dener); başarıdan sonra istek atmaz
// stores/ui.ts
getters: isAnyDrawerOpen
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

## 11. Composable'lar (`composables/`, 30 dosya, 31 `use*`)

```ts
useApi(): $Fetch                                         // $fetch.create({ baseURL: runtimeConfig.public.apiBase }) + 10 sn süre sınırı
// Süre sınırı (Faz 6): yanıt vermeyen API sayfayı sonsuza dek bekletmez, istek iptal edilir → ErrorState. Prerender'da kapalıdır
// (yavaş derlemede sayfa hata durumuyla kaydedilmesin). Çağrının kendi `signal`'ı korunur (`utils/abort.ts` → `withTimeout`;
// `AbortSignal.timeout` olmayan eski tarayıcıda süreyi zamanlayıcı sayar).
useProducts(query: MaybeRefOrGetter<ProductQuery>, options?: { key?: string; lazy?: boolean })
  → { products: ComputedRef<ProductSummary[]>; meta: ComputedRef<(PaginationMeta & ProductListMeta) | null>; pending; error; refresh }
useProduct(id: MaybeRefOrGetter<string>) → { product: ComputedRef<Product | null>; pending; error; refresh }
useProductFilters(facets?: MaybeRefOrGetter<ProductFacet[] | null | undefined>)   // route.query ↔ ProductQuery senkronu (filtre/sıralama/loadMore: navigateTo({ query }, { replace: true }); setPage: push — Faz 3 ISLEV-07, artık yalnız geriye dönük uyum için)
  → { query: ComputedRef<ProductQuery>; activeFilters: ComputedRef<ActiveFilterChip[]>; hasActiveFilters: ComputedRef<boolean>;
      setFilter(key, values); toggleFilterValue(key, value); setSort(sort); setPage(page); setPriceRange(min?, max?); setInStock(value);
      setOnSale(value); removeFilter(chip: ActiveFilterChip); clearAll();
      pagesLoaded: ComputedRef<number>; listingQuery(pageSize: number): ProductQuery; loadMore() }   // eylemler Promise<void>; filtre/sıralama değişince sayfa 1'e döner
      // Faz 5 — Profilo "Daha fazla görüntüle": URL `page` = YÜKLENEN sayfa sayısı (page=3 → ilk 36 ürün). listingQuery(pageSize) API'ye
      // `page` yerine `limit = min(page × pageSize, max(pageSize, 240))` gönderir (sayfa 1) → derin bağlantı, yenileme ve SSR aynı listeyi çizer;
      // loadMore() page + 1'i replace ile yazar (geçmiş şişmez). Sayfa kendi bağlamını (category, brand, campaign, q) ekler.
      // SORT_VALUES 9 değer (§8): recommended, price-asc, price-desc, best-selling, most-reviewed, rating, newest, discount, name-asc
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
useRecentSearches() → { items: Ref<string[]>; add(q); remove(q); clear() }  // Profilo gibi sekmeye özgü sessionStorage ('profilo:recent-searches'), en fazla 6
useListingLoadMore(options: { pending; count; loadMore; container }) → { loadingMore: Ref<boolean>; onLoadMore(): Promise<void> }   // Faz 5, ListingLoadMore durumu
useStoreSearch(options: { service?: string; errorText: string })   // Faz 6, /stores ve /service-centers; `await` ile (içinde useAsyncData)
                → Promise<{ stores; cities; total; page; totalPages; filters; loading; errorMessage; refresh; setFilters(filters); goToPage(page) }>
                  // GET /api/stores (sayfa başına 6); süzgeç ve sayfa URL'dedir: setFilters → replace + 1. sayfa, goToPage → push.
                  // İstek hata verince `cities` son bilinen illeri korur; okunamayan ya da çok büyük `?page=` → 1
useModelLookup()  → { status: Ref<'idle' | 'loading' | 'success' | 'not-found' | 'error'>; code; product; similar; errorMessage; lookup(input): Promise<boolean>; reset() }
                  // Faz 6, /manuals ve /product-label: numarayı normalleştirir → GET /api/products/:id; yalnız son sorgunun yanıtı yazılır.
                  // 404 → GET /api/search ile aynı aileden en çok 3 model (öneri en çok 3 sn beklenir)
useBreakpoint()  → { isMobile; isTablet; isDesktop }   // yalnız davranış için; SSR'da masaüstü varsayılır, şablon farkı için CSS kullanılır
useScrollLock(active: Ref<boolean>): void
useStickyHeader(offset?: number) → { isCompact: Ref<boolean> }
useScrollSpyLock(onRelease?: () => void) → { isLocked(): boolean; lock(): void }   // sekmeye tıklanınca kaydırma bitene kadar okunan bölüm izlenmez
useFooterBreadcrumb(items: MaybeRefOrGetter<BreadcrumbItem[] | null | undefined>): void   // Faz 5: sayfa yolunu footer'a yazar (Profilo listelemesi)
useFooterBreadcrumbItems(): ComputedRef<BreadcrumbItem[]>  // AppFooter okur, <ClientOnly> içinde çizer (sunucuda footer sayfa verisinden önce çizilir)
useClickOutside(target: Ref<HTMLElement | null>, handler: () => void): void
useFocusTrap(container: Ref<HTMLElement | null>, active: Ref<boolean>): void
useLocalStorage<T>(key: string, defaultValue: T): Ref<T>   // SSR'da varsayılan döner
useHydrated(): Readonly<Ref<boolean>>                     // onMounted sonrası true
useAddresses()  → { addresses; defaultAddress; loading; error; load(); create(input); update(id, input); remove(id); setDefault(id) }
useOrders()     → { orders; loading; error; load(); getById(id): Promise<Order | null> }
useRegisteredProducts() → { products; loading; error; load(); add(input: RegisteredProductInput): Promise<boolean>; remove(productId): Promise<void> }
                  // Faz 6, /account/products: liste paylaşılır (useState), kullanıcı değişince boşalır; add → false: ürün zaten kayıtlı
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
  `suggestions` null olur. `useRecentSearches`: `useState` ile paylaşılır, sessionStorage'da tutulur (sekme kapanınca silinir; klonun eski
  sürümlerinden kalan localStorage kaydı bir kez silinir), terimi kırpar ve en çok 100 karaktere kısaltır, büyük/küçük harf duyarsız (tr-TR)
  tekilleştirir, en yeni önce en çok 6 tutar; okunan veri doğrulanır, liste hidrasyon sonrası yüklenir (SSR'da boş).
- `useListingLoadMore` (Faz 5; kategori, tüm ürünler, arama, seri ve kampanya detayı): `onLoadMore()` → `loadMore()`; liste yeniden çekilirken
  `loadingMore` true kalır — sayfa ızgarayı soluklaştırmaz (`loading && !loadingMore`), önceki ürünler yeni liste gelene kadar görünür. Odak
  düğmede kalır; son sayfa yüklenip düğme kalktıysa odak ilk yeni `.product-grid__item` kartının ilk bağlantısına/düğmesine taşınır.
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
  kapanınca önceki öğeye geri döner. İç içe tuzaklarda yalnız en son açılan etkindir; üstünde daha yeni katman varken kapanan tuzak odağı
  çekmez, dönülecek öğeyi o katmana devreder (Faz 6: hızlı önizlemeden mini sepete geçiş). Kapsayıcı `v-if` ile gelse de çalışır (`flush: 'post'`).
- `useClickOutside`: `pointerdown` (capture) + `composedPath()`; tetikleyici düğme hedef kapsayıcının içindeyse aç/kapa yarışı olmaz.
- `useScrollSpyLock`: StickyProductBar ve rehberin bölüm çubuğu kullanır. Kilit `scrollend` olayında, en geç 1,5 sn sonra kalkar; yol üstündeki
  sekmeler yanıp sönmez, şerit tıklanan sekmeden uzaklaşmaz.
- `useStickyHeader`: pasif scroll + requestAnimationFrame; `isCompact = scrollY > offset` (vars. 120). Faz 5: AppHeader iki örnekle
  histerezis kurar — `useStickyHeader(200)` kompakta geçişi, `useStickyHeader(0)` tam header'a dönüşü (yalnız scrollY 0) belirler.
  AppHeader'ın yapışkan kabuğu (`.app-header-shell`, akış içinde) kompakt yüksekliğe küçüldüğü için belge akışı kısalır (mobil 40, tablet 52,
  masaüstü 72px). Eşik çevresinde titreşimi histerezis (kompakt moddan yalnız sayfa başında çıkılır) ve tarayıcının kaydırma sabitlemesi
  (scroll anchoring: görünen içerik yerinde kalır, scrollY küçülme kadar azalır) önler; kaydırma sabitlemesi olmayan bir tarayıcıda içerik
  200px eşiğinde 40–72px sıçrar. Programla yapılan anlık atlamalarda bu telafi istenmez; router ve AppHeader sabitlemeyi birkaç kare kapatır
  (§6 Header yükseklikleri).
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
| `plugins/persistence.client.ts` | cart/favorites/compare (localStorage) ve checkout (sessionStorage) hidrasyonu; SSR sayfalarında **`app:suspense:resolve`'da** (kök + layout + sayfa Suspense'lerinin hepsi çözülünce, tek sefer), SSR'sız (CSR) rotalarda hemen; değişiklikleri kaydeder; oturum açılınca Firestore ile birleştirip senkronlar (debounce 600 ms), çıkışta yerel duruma döner. Faz 5: son görüntülenen ürünleri de kaydeder — `hydrate()` `catalog.loadRecentlyViewed()` + ilk sayfayı sayar, sonraki her gezinmede `page:finish` kancası ürün detayındaysa (rota adı `product-id`, hata sayfası değil) kodu `catalog.addRecentlyViewed()` ile başa ekler. Depolamaya her erişim `getStorage()` (→ `utils/persistence.ts` `getWebStorage`) üzerindendir: site verileri engelliyse (tüm çerezler kapalı; `window.localStorage`'ı okumak bile SecurityError fırlatır) okumalar boş, yazmalar etkisiz olur → durum yalnız bellekte tutulur, sayfa hata vermeden çizilir. `hydrate()` okumaları try/finally içindedir: `favorites.hydrated`, `compare.hydrated`, `cart.markHydrated()` ve `startSync()` (kaydetme / oturum izleyicileri + `storage` dinleyicisi, tek sefer) her durumda çalışır → mini sepet ve `/cart` "yükleniyor"da, `cart.whenHydrated()` bekleyen middleware'ler beklemede kalmaz |
| `plugins/page-transition.client.ts` | Faz 4 sonu; eklenti adı `page-transition-guard`. `app.pageTransition` açıkken iki güvenlik ağı: (1) **asılı geçiş sözü** — `page:loading:end` ve `app:error` kancalarında bekleyen `nuxtApp['~transitionPromise']` varsa ve DOM'da `.page-leave-active, .layout-leave-active` yoksa sözü Nuxt'ın `onAfterLeave`'i gibi çözer (`~transitionFinish` çağrılır, iki iç alan silinir); çıkış animasyonu sürüyorsa Nuxt'ın kendisi çözer, takılırsa 1000 ms güvenlik süresinin sonunda. Kancalar açılışta kurulduğu için `app/router.options.ts`'in her gezinmede eklediği kaydırma kancasından önce çalışır → başa kaydırma asılı sözü beklemez. (2) **kaçırılan head güncellemesi** — head `entries:updated` kancasında unhead DOM çizimi sürüyorsa (`head._domUpdatePromise`) çizim bitince bir kez daha `head.invalidate()`. Nuxt iç alanlarına yalnız `Reflect` ile erişilir (tip dönüşümü yok). Gerekçe ve doğrulama: §17.5 madde 8 |
| `server/plugins/compression.ts` | Nitro `beforeResponse`: dinamik SSR HTML / `_payload.json` yanıtlarını brotli (q5) / gzip (6) ile sıkıştırır (`Vary: Accept-Encoding`, `Content-Length` kaldırılır); geliştirme ve prerender'da kapalı. Karar saf `utils/compression.ts` → `pickResponseEncoding(context: CompressionContext): ResponseEncoding \| null` (`'br' \| 'gzip'`): Nuxt'ın iç hata çizimi (`x-nuxt-error` istek başlığı veya `/__nuxt_error` yolu) hiç sıkıştırılmaz; `COMPRESSION_MIN_BYTES` (1024) altı, zaten `Content-Encoding`'li ve `text/html` / `application/json` dışı yanıtlar atlanır; `;q=0` ile reddedilen kodlama seçilmez; br, gzip'ten önce gelir (`tests/unit/compression.test.ts`). Statik dosyalar `compressPublicAssets` ile derlemede .br/.gz üretilir (`nuxt.config.ts` → `nitro:config` kancası) |
| `server/routes/robots.txt.ts` | `GET /robots.txt` (`text/plain`): `Disallow` satırları `routeRules`'taki `ssr: false` kurallarının taban yollarıdır (`utils/site-map.ts` → `privatePathsFromRules`), sonda mutlak `Sitemap:` satırı (`renderRobots`). Kurallar ve adresler `server/utils/site-config.ts` → `readSiteConfig(event)` ile okunur (`useRuntimeConfig(event).nitro.routeRules`, `public.siteUrl`, `public.apiBase`) → robots ve site haritası render modu tablosuyla (§15) hep tutarlıdır. `nuxt build` / `generate`'te prerender edilir (`nitro.prerender.routes`) |
| `server/routes/sitemap.xml.ts` | `GET /sitemap.xml` (`application/xml`, sitemaps.org): statik kısım `staticPathsFromRules` (yıldızsız, CSR olmayan, Nuxt iç yolu olmayan kural anahtarları; `/search` hariç — `SITEMAP_EXCLUDED_PATHS`), dinamik kısım katalog API'sinden kategoriler, seriler, kampanyalar, rehberler (`/guides`), içerik sayfaları (`/spotlights`) ve ürünler (48'lik sayfalarla, en fazla 20 sayfa); başarısız grup atlanır (500 yerine kısmi harita, statik yollar hep var). Faz 4 sonunda 189 URL (21 sabit yol + 19 kategori + 9 seri + 12 kampanya + 4 rehber + 124 ürün). `nuxt build` / `generate`'te prerender edilir |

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
  `sync-state.uid` doluysa (oturum kapanmış/süresi dolmuş) yerel sepet ve favoriler temizlenir (boş listeler, kaydetme izleyicisi beklenmeden,
  senkron durumuyla aynı görevde yazılır). Çıkışta ödeme akışı da sıfırlanır; karşılaştırma yerel kalır.
  Firestore okunamazsa o oturumda yalnız yerel veriyle devam edilir.
- Sekmeler arası eşitleme (`storage` olayı): karşılaştırma listesi her zaman alınır. Sepet, kupon, favori ve senkron durumu olaylarında karar
  olay anında okunan `sync-state.uid` ile verilir — saf `resolveRemoteChange(activeUid, storedUid): 'accept' | 'reassert' | 'ignore'`
  (`utils/persistence.ts`, `tests/unit/persistence.test.ts`). Misafir sekme (girişteki birleştirme sürerken `activeUid` de null'dır) ve aynı
  hesabın sekmeleri değişikliği alır (`accept`). Oturum açık sekmede `uid` null'sa (`reassert`: misafir açılan ikinci sekme — ör. "Beni hatırla"
  kapalı oturum yalnız kendi sekmesinde sürer — çıkış temizliği yaptı) boş listeler alınmaz ve hesaba yazılmaz; sekme 50 ms sonra (`REASSERT_DELAY_MS`:
  aynı temizliğin yoldaki yazıları önce uygulansın; çağrılar birleşir, süre dolunca yeniden karar verilir) `reassertLocal(uid)` ile önce kendi senkron durumunu (dirty bayrakları: liste Firestore'da olduğu bilinen son hâlinden farklıysa true), sonra sepetini ve favorilerini
  yeniden yazar, diğer sekmeler ona uyar. `uid` başka hesapsa (`ignore`: başka sekmede başka kullanıcı giriş yaptı) değişiklik alınmaz, karşılık
  da yazılmaz → iki sekme sayfa yenilenene dek farklı liste gösterebilir. Oturum açık sekmenin kendi sepeti / favorileri değişirken yerel veri
  bu hesabın değilse (başka hesap ya da temizlenmiş) sekme önce sahipliği geri alır (`reassertLocal`); öbür hesabın sekmesi bu yazıyı da almaz →
  listeler hesaplar arasında karışmaz. Alınan liste, alan sekmede "dirty" işaretlenmez (alınan listenin imzası saklanır) ve geri yazılmaz: depoda
  zaten o ya da daha yeni değer vardır; açık kalan bir misafir sekmenin geç kalan yankısı, oturum açık sekmenin yeniden yazdığı listeyi ezip
  hesaba boş liste kaydettiremez (oturum + iki misafir sekmede ölçüldü). Yazışma döngüsü
  kurulamaz: yeniden yazmadan sonra `uid` sekmenin kendi hesabıdır, misafir sekme hiç yeniden yazmaz, farklı hesapların sekmeleri yalnız kendi
  listeleri değişince yazar, birbirinin olayına karşılık yazmaz.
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
Faz 6'da **149 bileşen** (25 atom + 56 molekül + 68 organizma; Faz 5 sonunda 130 = 25 + 53 + 52 idi). Faz 5'te kaldırılan `QuickViewModal` ders
gereksinimi (hızlı ürün önizlemesi) olduğu için Faz 6'da geri geldi; `RecentlyViewed` (son bakılanlar rafı — son görüntülenen ürünler yalnız arama
katmanında listelenir) ve `InfoSidebar` (Profilo'nun bilgi sayfalarında yoktur) kaldırılmış kaldı.
Hangi store/organizma/molekül/atomun hangi sayfada kullanıldığı `docs/USAGE-MAP.md`'dedir (`npm run docs:usage` ile koddan üretilir, elle
düzenlenmez; güncel çıktı: 54 sayfa dosyası, 5 layout, 149 bileşen, 7 store, 31 composable).

### 13.1 Atomlar (`components/atoms/`, 25)

| Bileşen | Props | Emits / Slot |
|---|---|---|
| `BaseButton` | `variant?: 'primary'\|'outline'\|'secondary'\|'ghost'\|'link'\|'danger'` (vars. primary), `size?: 'sm'\|'md'\|'lg'\|'responsive'\|'sm-md'\|'sm-md-wide'` (vars. md; Faz 5 Profilo bsh-button ölçüleri: sm = S 2rem/32px — 16px yatay boşluk, 1px çerçeve, 12/16 etiket; md = M 3rem/48px — 24px, 1.5px, 14/20; lg = L 4rem/64px — 32px, 2px, 16/24; duyarlı: `responsive` S → M (≥720) → L (≥1200) hero düğmesi, `sm-md` S → M (≥1200) iletişim/bilgi satırları, servis girişi, müşteri hizmetleri tanıtımları, `sm-md-wide` S → M (≥1600) kampanya/özellik/tanıtım ve servis kartları; hepsi 4px köşe, 600 etiket, 600ms `--ease-profilo` geçiş; uzun etiket alt satıra geçer; basılıyken %98'e küçülür — bağlantısı `::after` ile kartı kaplayan düğmede kart `--btn-press: none` verir, yoksa tıklama alanı basılıyken düğmeye küçülür ve kart tıklaması kaybolur), `type?: 'button'\|'submit'\|'reset'`, `to?: string` (NuxtLink), `href?: string`, `block?: boolean`, `loading?: boolean`, `disabled?: boolean`, `iconLeft?: IconName`, `iconRight?: IconName`, `ariaLabel?: string` | `click(e: MouseEvent)`; slot default |
| `BaseIconButton` | `icon: IconName`, `label: string` (aria-label, zorunlu), `size?: 'sm'\|'md'\|'lg'`, `variant?: 'ghost'\|'solid'\|'outline'\|'action'` (Faz 5 `action`: Profilo header ikonları ve çekmece × düğmesi — 4px köşe, saydam kenarlık, hover #fef4e1, basılı #f9e3bf + %98 ölçek; düğme küçükse `::after` 44px dokunma alanı), `to?: string`, `disabled?: boolean`, `pressed?: boolean`; öznitelik olarak `aria-disabled="true"` (sınırdaki denetimler, prop değil — kök `<button>`'a geçer) | `click` |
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
| `BaseEnergyLabel` | `energyClass: EnergyClass`, `size?: 'sm'\|'md'\|'lg'`, `infoTo?: string` ("AB Ürün Bilgi Formu" bağlantısı; ürün kartı ürün sayfasının belgeler bölümüne götürür), `showInfoLink?: boolean` (aynı metin düğme olarak, `info-click`) — Profilo biçimi: sınıf renginde ok + sağda "A–G" ölçek kutusu; bağlantı turuncu metin + açık turuncu alt çizgi (`--color-primary-underline`), her yerde aynı (Faz 3 GS-10) | `info-click` |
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
  **Sınırdaki denetimler** (kaydırıcı okları — CarouselControls, SliderTrack —, adet −/+ — CartLineItem, QuantitySelector —, sayfalama okları —
  Pagination) yerel `disabled` yerine `aria-disabled="true"` verir; öznitelik tek kök öğeye (`<button>`) geçer, etkin durumda hiç yazılmaz.
  ProductGallery'nin sahne okları BaseIconButton değil, kendi `<button>`'larıdır ve aynı kuralı izler; lightbox okları başa / sona sardığı için
  hiç pasifleşmez. Düğme sekme sırasında kalır: odaktaki düğme sınıra varınca odak `<body>`'ye
  düşmez (Chrome yerel `disabled` olan odaklı öğeyi odaktan çıkarır). Görünüm `disabled` ile aynıdır (%40 soluk, `not-allowed` imleç, hover /
  basılı etkisi yok); soluklaşan öğenin kendisi değil boyasıdır (ikon `opacity: 0.4`; `outline` kenarlığı ve zemini, kaydırıcı / galeri
  oklarının kenarlığı `color-mix(… 40%, transparent)`) → odak halkası tam renkte kalır (öğe opaklığı halkayı beyazda ~2:1'e düşürüyordu). `click` yine yayılır → sınırda tıklamayı çağıran yok sayar. Yerel `disabled` yalnız bileşenin tamamını kapatan `disabled`
  prop'larında ve bir tıklamanın sonucu olamayan "kullanılamaz" durumda (CarouselControls: iki yönde de kaydırılacak içerik yok) kalır.
- `BasePrice`: `default`/`discount` yazı boyutunu kapsayıcıdan devralır; `old` (--fs-sm, üstü çizili), `small` (--fs-sm), `large` (--fs-2xl) sabittir.
- `BaseRating`: gösterimde değer en yakın 0,5'e yuvarlanır (aria-label bir ondalıklı gerçek değeri söyler); `interactive` → radiogroup
  (ok tuşları/Home/End seçer, Enter/Boşluk seçer). `BaseEnergyLabel` `info-click` `MouseEvent` taşır.
- `BaseSkeleton` `width`/`height`/`radius`: sayı (px) veya CSS uzunluğu. `BaseDivider` `orientation?: 'horizontal'|'vertical'`.
- Hedef boyutu (Faz 4 sonu, WCAG 2.5.8 ≥ 24px): `BaseLogo` bağlantısı ve `BaseEnergyLabel`'ın "AB Ürün Bilgi Formu" bilgi düğmesi
  `min-block-size: 1.5rem` taşır (küçük mobil logoda SVG ~15px; enerji etiketinde `::after` dokunma alanını ayrıca büyütür).

### 13.2 Moleküller (`components/molecules/`, 56: Faz 1 sonunda 48; Faz 3'te + `MediaTextRow`; Faz 4'te + `GuideCard`, `GuideToc`, `StatusTimeline`; Faz 5'te + `ListingLoadMore`; Faz 6'da + `SpotlightCard`, `RegisteredProductCard`, `GuideImageSlider`)

| Bileşen | Props | Emits / Slot |
|---|---|---|
| `FormField` | `label: string`, `id: string`, `error?: string`, `hint?: string`, `required?: boolean` | slot default (giriş alanı); hata `role="alert"`, id `${id}-error` |
| `SearchBar` | `v-model` (string, zorunlu; `defineModel`), `placeholder?` ('Ürün, kategori veya model kodu arayın'), `loading?`, `autofocus?`, `size?: 'md'\|'lg'` (md), `variant?: 'default'\|'flyout'` (default; Faz 5 `flyout` = Profilo arama katmanı: büyüteç düğmesi yok — gönderim Enter ile —, sağda her zaman görünen 24px turuncu `backspace` temizleme düğmesi, boş ve odaksızken "Ara" etiketi; erişilebilir ad iki varyantta da "Sitede ara"); kutu en çok 100 karakter alır (`maxlength`, `GET /api/search` üst sınırı — yerel `MAX_QUERY_LENGTH` sabiti `server-api/routes/search.ts` ile birlikte güncellenir) | `update:modelValue`, `submit(q: string)`, `clear`, `focus(e: FocusEvent)`; slot `leading` (alanın solu: katmanda geri oku / büyüteç); `defineExpose({ focus })` |
| `QuantitySelector` | `modelValue: number`, `min?` (1), `max?` (5), `disabled?` (tüm denetimler yerel `disabled`), `size?: 'sm'\|'md'`, `itemLabel?: string` (ürün adı → "Adedi artır: {ad}", grup "Adet seçimi: {ad}") — sınırdaki −/+ `aria-disabled="true"` (odakta kalır, etkinleştirilince bir şey yapmaz; ↑/↓ da sınırda etkisiz); `max < min` (stok yok) → iki düğme de sınırda | `update:modelValue` |
| `Breadcrumb` | `items: BreadcrumbItem[]` (ilk öğe ev ikonu), `variant?: 'default'\|'footer'\|'compact'` (default; Faz 5 footer yolu — `footer` ≥1200 tam yol: 14/20 koyu bağlantılar + %40 turuncu alt çizgi, 16px ayraçlar; `compact` <1200 yalnız bir üst seviyeye dönüş bağlantısı) | — |
| `ProductPrice` | `price: number`, `oldPrice?: number \| null`, `discountRate?: number \| null`, `size?: 'sm'\|'md'\|'lg'`, `showVatNote?: boolean` (`lg`: 20px fiyat, "KDV dahil" alt satırda — ürün detayı) | — |
| `ProductCard` | `product: ProductSummary`, `isFavorite?`, `isCompared?`, `compareDisabled?`, `adding?: boolean`, `headingLevel?: 2\|3` (3), `priority?: boolean` (görsel `eager` + `fetchpriority="high"`), `layout?: 'grid'\|'slider'` ('slider'; Faz 5 — `grid` listeleme kartı: "Sepete Ekle" mobilde tam genişlik, ≥720 kartın yarısı; `slider` ürün slider kartı: düğme her genişlikte tam), `comparable?` (true; `false` → "Karşılaştırın" çizilmez), `specRow?` (false; ızgarada çamaşır makinesi varsa diğer kartlarda boş sıkma devri satırı — satırlar hizalı kalır) — Profilo kartı: kartın tamamı ürün sayfasına gider (başlık bağlantısı kartı kaplar); rozetler + kalp, görsel, kod \| yıldız puanı (yorumlara bağlantı), mavi ad (en çok 2 satır), sıkma devri çipi (20px gri; yalnız listeleme kartında ve yalnız çamaşır makinesinde — `spinSpeed`), 40×40 CE ödül kutusu (`ceMark` false → kutu yok; slider kartında boş satır kabı korunur; görsel düğmesi kart bağlantısı katmanının üstünde), 32px renk seçenekleri (`colorOptions`; her renk o rengin ürün sayfasına, kartın kendi rengi `aria-current="true"`, turuncu halka yalnız `grid` düzeninde; `slider`'da fiyattan önce Profilo'nun 24px boş ara öğesi), solda enerji etiketi / sağda fiyat sütunu (eski fiyat 16/24 üstü çizili %80 metin — indirimli blok 96px, indirimsiz 72px; fiyat, "KDV dahil", stok), dipte 32px "Sepete Ekle" (BaseButton `sm`, `--color-cta-card`) + turuncu "Karşılaştırın". Düğme/karşılaştır ürün adını içeren erişilebilir ad taşır. `compareDisabled` iken kutu `aria-disabled` + soluk + açıklama; tıklama yine `toggle-compare` yayar (useCompare sınır uyarısını gösterir) — Faz 3 GS-01, ISLEV-08 | `add-to-cart`, `toggle-favorite`, `toggle-compare`, `open-award` (Faz 5; ödül kutusu → kartı çizen organizma AwardLightbox'ı açar, ürün sayfasına gidilmez), `quick-view` (Faz 6; "Hızlı Bak" → QuickViewModal) (payload: product) |
| `ProductCardSkeleton` | `layout?: 'grid'\|'slider'` ('slider'), `comparable?` (true) — kartla aynı düzende iskelet (Faz 5) | — |
| `ProductMiniCard` | `product: Pick<ProductSummary,'id'\|'name'\|'image'\|'price'>`, `to?: string`, `meta?: string` | slot `actions` |
| `CategoryTile` | `name: string`, `image: string`, `to: string`, `count?: number`, `fit?: 'cover'\|'contain'` (eklendi; `contain`: beyaz zeminde dekupe görsel) | — |
| `CampaignCard` | `campaign: Campaign`, `layout?: 'card'\|'row'\|'row-reverse'`, `showBadges?` (true), `showDate?` (true; ana sayfa slider'ı ikisini de kapatır — Profilo kartında etiket ve "Son gün" yok, Faz 5) — CTA BaseButton `size="sm-md-wide"` (S 32px → ≥1600 M 48px); `campaign.ctaLabel === null` → düğme çizilmez, bağlantı başlıktadır (görünmez katmanı metin alanını kaplar); satır düzenlerinde metin alanının tamamı bağlantıdır; `isActive === false` → "Sona erdi" rozeti + "İncele" | — |
| `FeatureCard` | `title: string`, `text: string`, `image: string`, `to?: string`, `ctaLabel?: string`, `size?: 'md'\|'lg'` ('md') — Profilo tanıtım kartı: ince mavi-gri çerçeve, 4:3 görsel, başlık 24/32 → ≥1200 28/36 → ≥1600 32/40 (`lg` büyük ölçülere ≥1200'de geçer). `to` ve `ctaLabel` birlikte verilirse çerçeveli CTA düğmesi (BaseButton `sm-md-wide`, `lg`'de `sm-md`); yalnız `to` → bağlantı başlıktadır (Faz 5: FeatureSlider verideki genel "Keşfet" etiketini düğme olarak çizmez). Kullanım: FeatureSlider, ProductGrid `promo` | — |
| `InfoCard` | `icon: IconName`, `title: string`, `text: string`, `to: string`, `linkLabel?: string` ("Ayrıntılı Bilgi"), `iconStrokeWidth?: number` (1.5; Faz 5 — InfoCardsSection 2 verir), `samePage?: boolean` (false; Faz 4 sonu — bağlantı bulunulan sayfanın bir çapasına/sorgusuna gidiyorsa `aria-current="false"` yazılır: vue-router tam eşleşmesi sorguyu ve çapayı yok saydığı için ekran okuyucu aksi hâlde "geçerli sayfa" der; `/services` kartları kaldırıldığından şu an hiçbir çağrı vermez — InfoCard yalnız InfoCardsSection'da kullanılır) | — |
| `SectionHeader` | `title: string`, `subtitle?`, `level?: 2\|3`, `linkLabel?`, `linkTo?`, `align?: 'left'\|'center'`, `focusable?` (false; başlık `tabindex="-1"` + `data-section-heading` — ürün detayı sekmesi bölüme geçince odağı başlığa taşır) | slot `actions` |
| `SliderTrack` | `ariaLabel: string`, `perView?: SliderPerView` (`{ mobile, tablet, desktop }`, vars. 2.2/4.2/5), `gap?: string` ('var(--space-4)'), `showControls?` (true), `showProgress?` (true), `progressVariant?: 'bar'\|'thumb'` ('bar'; `thumb` = Profilo kaydırma çubuğu: açık iz üzerinde görünen oran genişliğinde ilerleyen mavi tutamaç), `bleed?` (false; kaydırma alanı sayfa kenarına uzanır, kartlar içerik kabı hizasından başlar — ana sayfa slider'ları), `step?: 'slide'\|'page'` ('slide'; ok başına bir slayt / kırılımdaki tam görünen slayt sayısı — kategori kutucukları), `sizing?: 'swiper'\|'legacy'` ('legacy'; `swiper` = Profilo Swiper formülü (genişlik − (perView − 1) × gap) / perView, Profilo değerleri doğrudan verilir) — scroll-snap; oklar Profilo eylem düğmesi (<1200 32px / ≥1200 48px, `chevron-*-long`, etkin turuncu, sınırda `aria-disabled="true"` — odaklanabilir kalır — + mavi kenarlık %40; sınırda `prev()` / `next()` hiçbir şey yapmaz, dışa açık API'den çağrılsa da); ok durakları Swiper `snapGrid`'i gibi: adım başına slayt konumları + son konum (son kart sağ kenara hizalı; son adım sona kırpılır, geri ok sondan bir önceki durağa döner), kaydırma sürerken art arda tıklamalar bekleyen hedeften devam eder; bütün slaytlar sığıyorsa alt satır (çubuk + oklar) çizilmez (Swiper `watchOverflow`) | slot default (her çocuk bir slayt); `defineExpose({ prev, next, scrollToIndex, canPrev, canNext, progress, scrollable })` |
| `CarouselControls` | `canPrev: boolean`, `canNext: boolean`, `progress?: number` (0-1; verilmezse yalnız oklar), `label?: string` ('Kaydırma kontrolleri'), `controls?: string` (okların `aria-controls` id'si), `size?: 'sm'\|'sm-md'\|'sm-md-wide'` ('sm-md'; 32px/16px ok → `sm-md` ≥1200, `sm-md-wide` ≥1600 48px/20px ok; `sm` hep 32px) — Profilo eylem düğmesi: uzun ince chevron, 4px köşe, saydam zemin, aralarında 16px; etkin turuncu kenarlık + ok, hover/odak #fef4e1 + #d36200, basılı #f9e3bf + #ba5700 + %98 ölçek; sınırda (`canPrev` / `canNext` false) yerel `disabled` değil `aria-disabled="true"` — ok odaklanabilir kalır, tıklaması olay yaymaz —, mavi kenarlık, koyu ok, %40 soluk (öğe değil boya → odak halkası tam renkte); ikisi birden false ise (kaydırılacak içerik yok — sınır değil, kullanılamaz durum; ör. CategoryHeader okları yine çizer) iki ok da yerel `disabled` alır (sekme sırasına girmez, görünüm aynı; bir ok tıklamasının sonucu olamayacağından odaktaki ok düşmez) | `prev`, `next` (yalnız etkin oktan) |
| `SortDropdown` | `modelValue: ProductSort`, `options?: SortOption[]` (vars. `DEFAULT_SORT_OPTIONS` — Profilo menüsündeki 7 seçenek, aynı sırayla: "Sıralama" (`recommended`), "Fiyata göre artan", "Fiyata göre azalan", "En çok satanlar", "En çok incelenenler", "En yüksek puanlılar", "En yeni ürünler") — düğmede her genişlikte yalnız "Sıralama" + `chevron-up-down` (mobil 86×32, 10/12 etiket, 6px etiket–ikon aralığı, 16px chevron, görünmez genişletmeyle 44px dokunma alanı; ≥720 48px, 14px, 24px; seçili değer ekran okuyucuya okunur); liste düğmenin 24px altında 400px panel, 48px satırlar, solda 24px turuncu radyo; etkin seçenek açık gri zemin, klavye odağında ayrıca mavi çerçeve; ≥720'de alta sığmazsa (ve üstte daha çok yer varsa) yukarı açılır — panelin alt kenarı düğmenin üst kenarından 8px aşağıda (Profilo 1440×900 ölçümü) (Faz 3 GS-13, KAL-08; Faz 5) | `update:modelValue` |
| `FilterGroup` | `facet: ProductFacet`, `selected: string[]`, `variant?: 'drawer'\|'panel'` ('drawer') — tek özelliğin seçenekleri; "Tüm filtreler" çekmecesi (`drawer`) ve `FilterDropdown` (`panel`) kullanır: üstte açık mavi-gri arama kutusu (64px; panelde 48px; seçenekleri adına göre süzer), 48px onay kutusu satırları (24px turuncu kutu + yarı kalın etiket, sağda soluk adet); sayısı 0 olan seçili olmayan seçenek devre dışı; seçim anında uygulanır, görünüm açık kalır (Faz 5) | `update:selected(values: string[])` |
| `FilterDropdown` | `facet: ProductFacet`, `selected: string[]` (filtre çubuğundaki açılır menü) — beyaz kenarlıksız 48px düğme, 14px yarı kalın etiket + 24px chevron; seçim varken 1px turuncu kenarlık (sayı yalnız ekran okuyucuya); panel düğmenin 24px altında 400px, içeriği `FilterGroup` (`panel`). Profilo gibi "Temizle/Uygula" yok: kutu işaretlenince seçim HEMEN uygulanır, panel kapanır, odak düğmeye döner; ekranın sağından taşacaksa sağa hizalanır; ≥720'de alta sığmazsa (ve üstte daha çok yer varsa) yukarı açılır — alt kenar düğmenin üst kenarından 8px aşağıda (Faz 3 GS-13; Faz 5) | `update:selected` |
| `PriceRangeFilter` | `min: number`, `max: number`, `modelValue: PriceRangeValue` (`{ min?: number; max?: number }`) — "En Az" / "En Fazla" alanları (48px; Türkçe tutar biçimi, change/Enter'da doğrulama, `role="alert"` hata) + çift tutamaçlı kaydırıcı (iki yerel `range`, 32px tutamaçlar, turuncu dolgu); kök `<fieldset>`; katalog sınırına eşit uç filtre sayılmaz — yalnız sınırdan farklı uçlar yayılır (Faz 5) | `update:modelValue` |
| `FilterChips` | `chips: ActiveFilterChip[]` — Profilo görünümü: üstte 1px açık mavi ayraç + 24px boşluk; çipler filtre düğmeleriyle aynı beyaz kutu (mobil 32px, ≥720 48px), "Başlık: Değer" + "×"; çipin tamamı düğme ("Filtreyi kaldır: …"); en az 2 çip varken sonda "Tüm filtreleri kaldır" (Faz 5) | `remove(chip)`, `clear-all` |
| `Pagination` | `page: number`, `totalPages: number`, `siblingCount?: number` — `/stores`, `/service-centers` ve `/press` kullanır (ürün listelemeleri `ListingLoadMore`); ilk / son sayfada önceki / sonraki oku `aria-disabled="true"` (odakta kalır; aralık dışı sayfa yayılmaz) | `update:page(page: number)` |
| `ListingLoadMore` | `shown: number`, `total: number`, `loading?: boolean` (false) — Faz 5, Profilo listeleme sonu: "N / M ürün görüntülüyorsunuz." (`aria-live="polite"`) + 4px ilerleme çubuğu (gösterilen / toplam) + 48px turuncu çerçeveli "Daha fazla görüntüle" (yalnız gösterilecek ürün kaldıysa; yüklenirken `loading`) — kategori, tüm ürünler, arama, seri ve kampanya detayı | `load-more` |
| `MediaTextRow` | `title: string`, `text: string`, `image: string`, `imageAlt?` (''), `linkLabel?` + `link?`, `mediaPosition?: 'start'\|'end'` ('end'), `variant?: 'plain'\|'card'` ('plain'), `headingLevel?: 2\|3` (2) — yeni (Faz 3 GS-11): <720 görsel üstte tek sütun; ≥720 iki eşit sütun, görsel sağda/solda (yalnız CSS `order`); `lazy` görsel; turuncu bağlantı açık turuncu alt çizgili. `plain` seri sayfası: çerçevesiz, 16:9 görsel. `card` kategori sayfası (Faz 5): çerçeveli beyaz kart, kenara dayalı 4:3 görsel (metin uzunsa kart boyunca uzar), metin dikeyde ortalı, başlık 24/32 → ≥720 32/40 → ≥1200 36/44 | — |
| `AccordionItem` | `title: string`, `id?: string`, `headingLevel?: 2\|3\|4` (3); açık durumu `v-model:open` (`defineModel('open')`, vars. false; bağlanmazsa yerel durum) — Profilo BSH akordeonu: başlık 16/24 → 20/28 → 24/32, sağda turuncu chevron, kapalı içerik `inert` (DOM'da kalır) | `update:open`; slot default |
| `TabNav` | `tabs: TabNavItem[]` (`{ id, label, href? }`; `href` → gerçek bağlantı ve etkin olanda `aria-current="location"`, yoksa düğme), `active: string`, `variant?: 'segment'\|'pill'` ('segment'), `ariaLabel?: string` (eklendi; vars. "Sayfa bölümleri") — Faz 5: `segment` Profilo'nun sayfa içi bölüm çubuğudur (yeni rehber şablonu ve `StickyProductBar`: ortalı 32px, ≥1200 44px kutu sekmeler; sığmayınca uçlarda 48 / 63 / 84px'lik oklar, her tıklama bir sekme ilerler), `pill` sipariş süzgeci (`/account/orders`); eski `underline` görünümü kaldırıldı. Etkin sekme `pill`'de ortaya, `segment`'te Profilo'daki gibi şeridin başına kaydırılır; şerit daralınca da görünür kalır | `select(id: string)` |
| `SpecGrid` | `specs: ProductSpec[]`, `columns?: 2\|3\|4` (4) — Profilo "Özet Teknik Bilgi": `<dl>`, her hücrede yarı kalın etiket + altında değer (ikisi de koyu); mobil tek sütun, 720–1199 2 sütun, ≥1200 `columns`; satırlar arası 1px yatay, ≥720 sütunlar arası 1px dikey çizgi. Atom içermez ama atom da değildir: ProductSpec listesini bilen, birden çok etiket–değer çiftini düzenleyen bir birleşimdir | — |
| `HighlightCard` | `highlight: ProductHighlight` (çerçevesiz `#eff3f9`; yalnız büyük başlık + sağ altta 24px turuncu "+"; kutucuğun tamamı tek düğme — açıklama ve ayrıntı ProductInfoSections'ın açtığı ModalShell penceresinde, Faz 5) | `open(highlight: ProductHighlight)` |
| `DocumentCard` | `document: ProductDocument` (çerçevesiz `#eff3f9`; başlık + sağ altta turuncu indir/bağlantı ikonu; tür yalnız ekran okuyucuya) | `open` |
| `VariantSelector` | `group: ProductVariantGroup`, `currentId: string` — atom içermez ama atom da değildir: ürün varyant grubunu bilir, seçenek bağlantılarını ve seçili durumu birlikte yönetir | — (NuxtLink ile diğer ürüne gider) |
| `RatingSummary` | `breakdown: RatingBreakdown` | slot `actions` |
| `ReviewItem` | `review: Review`, `canEdit?: boolean`, `showHelpful?: boolean` (Faz 2'de eklendi, vars. `true`; `false` → "faydalı mıydı?" oylaması çizilmez — kullanıcının kendi yorumu) — oy simülasyondur, kaydedilmez | `edit`, `delete` |
| `CartLineItem` | `item: CartItem`, `compact?: boolean`, `disabled?: boolean` (tüm denetimler yerel `disabled`) — adet 1 / `item.maxQuantity` sınırındaki −/+ `aria-disabled="true"` (odakta kalır, tıklaması bir şey yaymaz) | `update-quantity(qty: number)`, `remove` |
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
| `AlertBox` | `variant: 'info'\|'success'\|'warning'\|'error'`, `title?`, `dismissible?`, `icon?: IconName` (türün ikonunu değiştirir), `live?: boolean` (true; Faz 4 sonu — `false` → `role="note"`: sayfayla birlikte gelen sabit not, canlı bölge değil) | `dismiss`; slot. CSS: `--alert-accent`, `--alert-bg`, `--alert-icon-color`, `--alert-icon-size` (Faz 5; vars. 1.25rem), `--alert-title-weight`, `--alert-title-color` |
| `EmptyState` | `icon?: IconName`, `title: string`, `description?`, `actionLabel?`, `actionTo?`, `variant?: 'default'\|'plain'` (plain: ikonsuz, sola hizalı, normal metin başlık, küçük çerçeveli düğme) | slot |
| `ErrorState` | `title?`, `message?`, `loading?` (yeniden deneme sürüyor → düğme meşgul, tıklanamaz) | `retry`. Odak kutudayken kutu kalkarsa (deneme başarılı) odak onu saran en yakın `tabindex="-1"` bölüme geçer (Faz 6) |
| `ModalShell` | `open: boolean`, `title: string`, `size?: 'sm'\|'md'\|'lg'\|'xl'` (md), `hideTitle?: boolean`, `variant?: 'dialog'\|'media'` ('dialog'; Faz 5 `media` = Profilo görsel (ödül) penceresi — köşesiz/gölgesiz, ≥1200 960px, 720–1199 672px, <720 tam ekran, %30 karartma + 16px bulanıklık; `size` yok sayılır — AwardLightbox) — `<Teleport to="#teleports">`, ESC/overlay ile kapanır, odak tuzağı, scroll kilidi; mobilde alttan kayan sayfa; başlık ve alt bölüm `<div>` (diyalog içinde banner/contentinfo bölgesi yok — DrawerShell ile aynı, Faz 3 KAL-11) | `close`; slot default, `footer` |
| `DrawerShell` | `open: boolean`, `title?: string`, `side?: 'left'\|'right'\|'bottom'` (right), `width?: string` (tablet ve üstünde yan çekmece genişliği), `variant?: 'default'\|'menu'` (Faz 5 `menu` = Profilo menü çekmecesi: %10 karartma, gölgesiz panel, çizgisiz başlık) — <720 her yan çekmece en çok `--drawer-width-mobile` (21.5rem; daha dar `width` verilirse o), görünür alanı aşmaz | `close`; slot `header` (props: `close`, `titleId`), default, `footer` |
| `ToastItem` | `toast: Toast` | `dismiss(id: number)` |
| `PasswordStrength` | `password: string` | — |
| `SocialLinks` | `variant?: 'default'\|'muted'` (`muted`: footer — 24px ikonlar, 1.5rem aralık) — Profilo footer'ındaki 3 platform (Facebook, Instagram, YouTube), platformların genel ana sayfalarına bağlanır | — |
| `GuideCard` | `guide: BuyingGuideSummary`, `headingLevel?: 2\|3` (3), `reverse?: boolean` (false; ≥1200 görsel solda — liste satırları dönüşümlü), `ctaLabel?: string` ("Rehberi oku"; `guide.cardCta` yoksa) — Faz 5: Profilo "Satın Alma Rehberleri" metin / görsel satırı; başlık `cardTitle` (yoksa `title`), metin `intro` (yoksa `summary`), turuncu altı çizili bağlantı `cardCta`; erişilebilir ad görünen metin + rehberin tam başlığı; <1200 alt alta (16:9 görsel üstte), ≥1200 iki eşit sütun; görsel bağlantısı `tabindex="-1"` + `aria-hidden` (kategori etiketi ve okuma süresi çizilmez) | — |
| `GuideToc` | `items: GuideTocItem[]` (`{ id, title }`), `title?: string` ("Bu rehberde"; `<nav>` erişilebilir adı), `showTitle?: boolean` (false; true → görünür mavi başlık) — Faz 5: yalnız Profilo'nun eski rehber şablonu (yeni şablonda içindekiler `TabNav` `segment` çubuğudur; `activeId` ve `layout` kaldırıldı) — açık gri zeminli, düğme görünümlü çapa bağlantıları (kalın mavi 16/24 metin, solda aşağı ok); <900 tek sütun, ≥900 iki sütun (izinli ek kırılım, §6); `placement` kaldırıldı. Yumuşak kaydırma payı global CSS'ten: html `scroll-padding-top` (header'ın o anki yüksekliği + 1rem, §6) + bölümün `scroll-margin-top` değeri — tam boy header'la başlayan geçişte header yolda küçülse de bölüm başlığı kompakt header'ın altına oturur | — |
| `StatusTimeline` | `steps: StatusTimelineStep[]` (`{ key, label, state: 'done'\|'current'\|'upcoming', icon: IconName, dateTime: string \| null, dateLabel: string \| null, note?, tone?: 'default'\|'success'\|'cancelled' }`), `label?: string` ("Durum adımları", `<ol aria-label>`), `orientation?: 'vertical'\|'responsive'` (vertical; `responsive` ≥720 yatay), `pendingLabel?: string` ("Bekleniyor") — Faz 4 onarım takibi; adımlar `utils/service-request.ts` → `buildServiceTimelineSteps(view)` ile kurulur. Etkin adım `aria-current="step"`, tamamlanan adıma ekran okuyucu için "(tamamlandı)", tarih `<time datetime>`; görünüm `OrderDetail` zaman çizelgesiyle aynı (2rem işaret, tamamlanan marka mavisi, etkin turuncu halka, `success` yeşil, `cancelled` gri) | — |
| `SpotlightCard` | `title: string`, `image: GuideImage`, `to: string`, `imagePosition?: string` ('50% 50%'; dikey kırpmanın odak noktası), `ctaLabel?: string` ("Ayrıntılı Bilgi") — Faz 6: Profilo "Öne Çıkanlar" kartı; 4:5 görsel, koyulaşan geçişin üstünde beyaz başlık + turuncu düğme. Kartın tamamı tıklanır, klavye sırasında tek bağlantı vardır | — |
| `RegisteredProductCard` | `product: RegisteredProduct`, `today: string` (YYYY-MM-DD) — Faz 6 "Ürünlerim" kartı: görsel, ad, kod, satın alma tarihi, "Garanti bitişi (yaklaşık)" (satın alma + 3 yıl) ve garanti durumu; bağlantılar `/manuals?model=…`, `/services?model=…#servis-talebi`, ürün sayfası | `remove: [product: RegisteredProduct]` |
| `GuideImageSlider` | `images: GuideImage[]`, `label: string`, `sizes?: string` — Faz 6 (rehber sayfasından ayrıldı): tek görsel düz 16:9 resim; birden çok görsel döngülü kaydırıcı (oklar görselin üstünde, nokta göstergesi yok). 1.3–1.95 dışındaki oranlar kırpılmadan sığdırılır | — |

**Molekül notları (Grup B — ürün, ticaret ve içerik kartları, eklendi):**

- Olay yükleri (sözleşmede yükü yazılmayanlar; dinleyici yükü yok sayabilir): `DocumentCard` `open(document: ProductDocument)`,
  `ReviewItem` `edit(review: Review)` / `delete(review: Review)`, `CartLineItem` `remove(productId: string)`,
  `ShippingOptionCard` `select(method: ShippingMethod)`, `AddressCard` `select|edit|delete|set-default(address: Address)`.
- Molekül → molekül kullanımı **yoktur** (Faz 1 incelemesinde düzeltildi; önceden `ProductCard` → `ProductPrice`, `OrderCard` → `OrderStatusBadge` idi):
  `ProductCard` fiyatı `BasePrice` + `BaseBadge` ile çizer (karar `utils/price.ts` → `resolvePriceDisplay`, görünüm `ProductPrice size="md"` ile aynı);
  `OrderCard` durumu `BaseBadge` ile çizer (etiket/renk/ikon `utils/order-status.ts` → `getOrderStatusMeta`, `OrderStatusBadge` ile aynı).
  `CartLineItem` `QuantitySelector` kullanmaz; kendi −/+ düğmeleri vardır (üst sınır `item.maxQuantity`, sınırda "En fazla N adet";
  düğme adları ürün adını içerir: "Adedi azalt: {ad}" / "Adedi artır: {ad}"; sınırdaki düğme `aria-disabled` — §13.1 BaseIconButton notu —,
  adet sınırı aşmışsa (ör. stok düştü) "+" adedi kırpıp azaltmaz). `QuantitySelector`'ı `ProductBuyBox` ve
  `QuickViewModal` kullanır; ikisi de `item-label` olarak ürün adını verir.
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
- `StoreCard`: Faz 5'te Profilo bayi listesi satırı (kutu, gölge ve ikon dairesi yok; StoreLocator satırları ince çizgiyle ayırır); telefon `tel:`
  (yalnız rakam/+), "Yol tarifi" 32px küçük çerçeveli düğme — Google Haritalar arama bağlantısı (yeni sekme, `noopener noreferrer`).

**Molekül notları (Grup A — form, gezinme, geri bildirim, kabuklar, eklendi):**

- Sözleşmeye eklenen isteğe bağlı prop'lar: `SliderTrack` `showProgress?` (vars. true), `CarouselControls` `controls?`, `TabNav` `ariaLabel?`;
  Faz 5'te `MediaTextRow` `variant?`, `FeatureCard` `size?`, `SliderTrack` `progressVariant?` / `bleed?` / `step?` / `sizing?`, `CarouselControls` `size?` (Faz 5'teki `variant?` tek görünüm kalınca kaldırıldı), `SearchBar` `variant?`,
  `Breadcrumb` `variant?`, `DrawerShell` `variant?`, `ModalShell` `variant?`, `InfoCard` `iconStrokeWidth?`, `ProductCard` `layout?` /
  `comparable?` / `specRow?`, `ProductCardSkeleton` `layout?` / `comparable?`, `GuideCard` `reverse?`, `GuideToc` `showTitle?`, `FeatureSlider` `label?` (tablo yukarıda).
  SFC `<script>` bloğundan dışa aktarılan sabit: `DEFAULT_SORT_OPTIONS`. Tipler (`SliderPerView`, `SortOption`, `PriceRangeValue`,
  `TabNavItem`) Faz 3'te (UYUM-06) `types/ui.ts`'e taşındı → `import type { … } from '~/types'`.
- `SliderTrack` her slot çocuğunu (v-for/Fragment düzleştirilir) `role="group"` slayta sarar; klavye odağı yarım görünen slayta gelince
  slaytın tamamını görünür yapar (yalnız yatayda); `defineExpose({ prev, next, scrollToIndex, canPrev, canNext,
  progress, scrollable })` → okları başlık satırında isteyen organizma `:show-controls="false"` verip ref ile `CarouselControls`'ü `SectionHeader #actions` slotuna koyar.
- `FormField` slot props `{ id, describedby, invalid }` (→ `BaseInput :id :describedby :invalid`); ipucu id'si `${id}-hint`.
- `SearchBar`: `<form role="search" action="/search" method="get">` + `name="q"` (JS'siz de çalışır); boş gönderim yalnız odaklar; `defineExpose({ focus })`.
- `QuantitySelector`: alan `role="spinbutton"` (↑/↓/Home/End); yazılan değer blur/Enter'da sınırlara kırpılır; değer değişmezse emit yok.
  Sınırda −/+ (`aria-disabled`) ve ↑/↓ hiçbir şey yapmaz: aralık dışı `modelValue` ters yönde kırpılıp yayılmaz.
- `Breadcrumb`: ev ikonu her zaman çizilir, `items` başındaki `to: '/'` öğesi atlanır; mobilde tek satır yatay kaydırma (son öğe görünür alana kaydırılır).
- `SortDropdown` listbox: ↑/↓/Home/End/PageUp/PageDown, Enter/Boşluk seçer, Esc kapatır (odak düğmeye döner), harfle arama.
- `FilterGroup`: arama kutusu seçenekleri süzer ("Daha fazla göster" yok); adedi 0 olan (seçili olmayan) seçenek devre dışı. `FilterDropdown` (Faz 5):
  taslak / "Uygula" / "Temizle" kaldırıldı — kutu işaretlenince `update:selected` hemen yayılır (facet sırasıyla), panel kapanır ve odak düğmeye döner.
  Faz 2 düzeltmesi korunur: `onFocusOut`'ta odak bileşeni **içeren** bir üst öğeye (ör. `<main tabindex="-1">`) geçiyorsa çıkış sayılmaz
  (`if (root.value && nextTarget.contains(root.value)) return`) — seçenek etiketine fareyle tıklayınca panelin kapanması giderildi.
- `PriceRangeFilter`: kök `<fieldset>` (bir formun içine konabilir); "15.000" / "1.299,90" kabul edilir; boş sınır anahtarsız yayılır (`{}` = fiyat filtresi yok).
- `Pagination`: öğe sayısı sabit (ilk/son sayfa + komşular + "…"); mobilde (`useBreakpoint().isMobile`) komşu sayısı 0.
- `AccordionItem`: `defineModel('open')` — `v-model:open` bağlanmazsa yerel durum; `id` kök öğeye yazılır (çapa bağlantısı). Faz 5: içerik başlık
  düğmesiyle aynı hizada (iç girinti yok); taşma kırpması yalnız kapalıyken ve açılma geçişi sürerken uygulanır, açılış bitince
  `accordion-item--settled` ile kalkar (azaltılmış harekette hemen) → panel içindeki odak halkaları kesilmez.
- `AlertBox` `dismissible` → `dismiss` yayar ve kendini gizler; `error` → `role="alert"`, diğerleri `role="status"`; `live: false` → `role="note"`
  (Faz 4 sonu; canlı bölge yalnız sonradan beliren/değişen içerik içindir). `:live="false"` kullanan sabit notlar (Faz 5'te bilgi
  sayfalarındaki not / uyarı kutuları Profilo'da olmadığı için kaldırıldı): cart ("Önemli Uyarı:"), campaigns/[slug] ("Bu kampanya sona erdi") ve
  `PaymentForm` ("Bu bir demo ödemedir"). `ErrorState` "Tekrar dene" düğmesi
  yalnız `@retry` dinleniyorsa çizilir. `EmptyState` düğmesi `actionLabel` + `actionTo` birlikte verilince çizilir (vars. ikon `package`).
- `ModalShell` / `DrawerShell`: Esc'yi içerideki bir bileşen `preventDefault` ettiyse (ör. açık açılır menü) kabuk kapanmaz; içerikte `[data-autofocus]` varsa
  ilk odak oraya. `ModalShell` mobilde alttan açılan sayfadır. `DrawerShell` slot props: `header` `{ close, titleId }`, `footer` `{ close }`; özel başlıkta
  ad `aria-label` (`title ?? 'Yan panel'`); `width` ≥720px'te uygulanır, <720 yan çekmece en çok `--drawer-width-mobile` (21.5rem) genişliğindedir
  (Faz 5; Profilo 375px'te 344px çekmece, solda karartma görünür).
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
- `.env.example` `API_CORS_ORIGIN` §8'deki varsayılana eşitlendi: `http://localhost:*,http://127.0.0.1:*`.
- Çalışma zamanı doğrulaması (geçici `pages/sandbox-check.vue`, silindi): 25 atom + 48 molekül canlı API verisiyle SSR'da çizildi; 375px ve masaüstünde
  hidrasyon uyarısı / Vue uyarısı / konsol hatası yok, yatay taşma yok; modal/çekmece odak tuzağı, Esc, odak iadesi ve scroll kilidi
  (`<html>` `overflow: hidden` + `--scroll-lock-gap`) çalışıyor. Sayfalar eklenene kadar `NuxtLink` hedefleri için "No match found" router uyarısı beklenir.
- Gizli (arka plan) sekmede `requestAnimationFrame` durur → `<Transition>` ile kapanan modal/çekmece sekme görünür olunca DOM'dan kalkar; bu hata değildir.

### 13.3 Organizmalar (`components/organisms/`, 68: Faz 2 sonunda 50; Faz 3'te + `ProductHeading`, `InfoHero`; Faz 4'te + `ServiceRequestForm`, `RepairStatusLookup`; Faz 5'te + `AwardLightbox`, − `QuickViewModal`, `RecentlyViewed`, `InfoSidebar`; Faz 6'da + `QuickViewModal` ve aşağıda "Faz 6" yazan satırlar)

Faz 2 sonundaki **gerçek** dış arayüz (props varsayılanları parantez içinde; Faz 3–4 eklemeleri satırlarda işaretli). Emits/slot sütunu boşsa organizma emit etmez; kart, sepet,
favori ve karşılaştırma olaylarını kendi içinde store/composable ile işler. Organizma → organizma kullanımı yalnız şunlardır:
`AppHeader` → `UserMenu`, `AppFooter` → `BackToTop` (`placement="footer"`), `LoginModal` → `LoginForm`, `AddressFormModal` → `AddressForm`,
`ReviewSection` → `ReviewForm`, `ProductGrid` / `ProductCarousel` → `AwardLightbox`, `SpotlightContent` → `SpotlightCardSlider`. Organizmalar sayfa/layout import etmez.

| Bileşen | Props (varsayılan) | Emits / slot | Store / composable | Görev |
|---|---|---|---|---|
| `AppHeader` | — | — | catalog, cart, ui, `useStickyHeader`, `useHydrated`, `useRoute` | Faz 5: her genişlikte 2 satır (104 / 148 / 168px; 1. satır logo + "Profilo Dayanıklı Ev Aletleri"; 2. satır ≥720 hamburger + yatay menü — 720–1199 yalnız ilk 2 öğe — + kullanıcı · arama · sepet, <720 sağa yaslı ikonlar + en sonda hamburger); ikonlar BaseIconButton `action` (32px → ≥720 48px). 200px kaydırınca kompakt tek satır (mobil 64px: logo + ikonlar; ≥720 96px: hamburger · logo · ayraç · menü · ikonlar), yalnız scrollY 0'da tam header'a döner (iki `useStickyHeader` örneğiyle histerezis). Yapışkan kabuk (`.app-header-shell`, akış içinde) `--header-height`'tan `--header-height-compact`'a küçülür → belge akışı 40 / 52 / 72px kısalır; titreşimi histerezis + tarayıcının kaydırma sabitlemesi önler (§11); sayfa ortasında açılınca (ilk montajda scrollY > 200) montajdaki küçülmede sabitleme birkaç kare kapatılır (`holdDocumentScrollAnchoring`, §6). html `scroll-padding-top` kabuk kompakt değilken tam yüksekliği izler (§6). Kompaktken `ui.isHeaderHidden` (filtre çubuğu / ürün çubuğu sabitlenince) 0.3s'de yukarı kayar; içine odak gelirse geri görünür. Menü `catalog.navigation`: alt öğeli → `ui.openNav(label)` (`aria-haspopup="dialog"`), değilse link; `DRAWER_ONLY_PATHS` (`/buying-guides`) yatay menüde çizilmez; menü metni %80 opak, hover %65, basılı %40 (600ms Profilo eğrisi), alt çizgi yok — aktif rota (en uzun eşleşme) ve açık bölüm `--active` / `--open` sınıflarını yalnız durum bilgisi olarak taşır, ayrıca vurgulanmaz (Profilo referansı). `UserMenu` + sepet rozeti `<ClientOnly>` |
| `UserMenu` | — | — | auth, `useBreakpoint`, `useClickOutside`, `useFocusTrap`, `useScrollLock`, `useLogout`, `useRoute` | Faz 5 "Benim Profilom" penceresi (`role="dialog"`): ≥1200 tetikleyicinin 16px altında 266px açılır pencere (karartma yok); <1200 sağdan çekmece (`--drawer-width-nav`; %20 karartma + 2px bulanıklık, turuncu ×, odak tuzağı + kaydırma kilidi). Misafir: "Ürününüzü kaydedin" (`/account/products`) + turuncu "Oturum aç/Hesap oluştur" (`/login?redirect=<fullPath>`); oturum açık: "Merhaba, {ad}" + Profilim, Siparişlerim, Ürünlerim, Adreslerim, Favorilerim, Değerlendirmelerim, "Çıkış yap" (`useLogout`: onaysız → `/` → `auth.logout()` → toast; AccountSidebar ile aynı). Açılınca odak ilk satıra, ↑/↓ satırlar arası, Esc → odak düğmeye |
| `NavDrawer` | — | — | catalog, ui, `useBreakpoint` | DrawerShell `variant="menu"`; <720 sağdan, ≥720 soldan; genişlik `--drawer-width-nav`. <1200 tek panel kayar (L1 → L2 → L3; alt panelde × yerine "Önceki menüye geri dön"), ≥1200 paneller 28rem'lik sütunlar hâlinde yan yana (açık bölüm satırı `#eff3f9`); Sol ok / Backspace bir üst seviyeye döner ve odağı açan öğeye verir; `ui.navSection` ile bölümden açılma; link tıklanınca kapanır; ana panelin altında ikonlu Yetkili Satıcılar, Yetkili Servisler, Bize Ulaşın |
| `SearchOverlay` | — | — | ui, catalog, `useApi`, `useSearchSuggestions`, `useRecentSearches`, `useFocusTrap`, `useScrollLock`, `useRoute` | Üstten katman (kendi Teleport'u; %30 karartma + 16px bulanıklık); `SearchBar variant="flyout"` (autofocus). Faz 5 Profilo gövdesi iki sütun (<720 alt alta): sorgu kısayken solda "Geçmiş aramalarınız" (sessionStorage, en çok 6; varsa "En çok arananlar"ın yerine; "Temizle" + satır başına sil) ya da "En çok arananlar" (`utils/constants.ts` `POPULAR_SEARCHES` — `PopularSearch { label, query }`, `types/ui.ts`; 10 bağlantı, /search boş durumuyla ortak), 1 karakterde "En az 2 karakter girin..." notu; sağda "En son görüntülenen ürünler" (`catalog.recentlyViewed` → `GET /products?ids=`, "Temizle"). Sorgu ≥2: solda "Öneriler" (→ `/search?q=`) + "Kategoriler" (→ `/category/:slug`), sağda "Aramanızla eşleşen ürünler" (en çok 3) + "tüm sonuçları göster"; yükleniyor / hata / boş. <720 kapatma alanın solundaki geri okudur; ≥720 büyüteç simgesi + 48px ×; ≥1200 3 sütunlu başlık (logo · form · ×), gövde en çok 76.5rem. Ölçüler (Profilo): terim satırları 14/20, 36px (yalnız sil düğmeli geçmiş satırları ≥720 38px); ≥720 iki sütun birlikte daralır (sol `flex: 0 1 auto`, en çok 21.5rem; sağ `flex: 0 1 calc(100% + 0.5rem)`; aralarında 2rem); ürün kartı <1200 48×60, ≥1200 64×80 görsel. ↓/↑ dolaşım; gönder → `recent.add` + `/search?q=`; `/search`'te mevcut sorguyla açılır. Faz 3 ISLEV-03: geçmişten silince odak aynı sıradaki (yoksa önceki) silme düğmesine, liste boşalınca / "Temizle"den sonra arama kutusuna geçer; açıkken belge düzeyinde Esc dinleyicisi |
| `AppFooter` | — | — | `useFooterBreadcrumbItems` | `--color-surface-alt` zemin. Faz 5 Profilo düzeni: <1600 ortalı tek sütun (en çok 50rem) — üretici/ithalatçı bilgisi (genel ifade) + `SocialLinks muted` → 4 grup `AccordionItem` (h2, 48px satırlar) → sayfa yolu → ödeme logoları → © (eğitim amaçlı klon notu) + 7 yasal bağlantı; ≥1600 satır düzeni (28rem bilgi + 4 sütun, en çok 72.5rem). Bağlantılar sabit `COLUMNS` / `LEGAL_LINKS` dizilerindedir (katalog store'u okunmaz): Ürün Kategorileri 5, Online Satış 7, Müşteri Hizmetleri 7, Profilo Dünyası 6; yasal satır Profilo sırasıyla (Sorumlu Firma → `/privacy#veri-sorumlusu`, Kullanım Koşulları ve İletişim → `/terms`, KVKK → `/privacy`, Müşteri Memnuniyeti → `/customer-satisfaction`, Gizlilik ve Çerez Politikaları → `/privacy#cerez-politikasi`, Yasal → `/terms#sorumluluk`, Satış Sonrası Hizmetler → `/after-sales-terms`); ayrı "Çerez Ayarları" yok (çerez tercihi /privacy'deki düğmeyle sıfırlanır). Sayfa yolu `useFooterBreadcrumb()` ile bildirilir, `<ClientOnly>` içinde ≥1200 `Breadcrumb variant="footer"`, daha darda `variant="compact"`. `BackToTop placement="footer"` üst kenarda. Tüm bağlantılar `prefetch-on="interaction"` |
| `NotFoundView` | `homeMode?: 'link' \| 'clear-error'` ('link') | — | — | Faz 5 Profilo "Hata Sayfası": header'ın 72px altında tam genişlik sahne görseli (1200×465, kırpılmaz) + yarı saydam beyaz kutu (`--color-surface-veil`; tek H1 "Sayfa Bulunamadı.", kısa açıklama, tam genişlik turuncu "Anasayfaya git" — `clear-error` → `clearError({ redirect: '/' })`); <900 kutu görselin altında (600–899'da başlık 22px), ≥900 sahnenin üzerinde (üstten/sağdan %10, 480px). 3 yönlendirme kutusu (`/images/teasers/`): Müşteri Hizmetleri, Tüm Ürünler, Kampanyalar — <900 alt alta, ≥900 en çok 1080px'lik satırda 3 sütun; metin görselden uzunsa görselin altına akar. Kırılımlar Profilo'nun eski şablonundaki gibi 600 / 900px (§6 ölçülmüş istisna). Arama kutusu ve popüler kategoriler yok. `pages/[...slug].vue` ve `error.vue` kullanır |
| `MiniCartDrawer` | — | — | `useCart`, ui | Sağ `DrawerShell`; "Sepetim (N ürün)", ücretsiz kargo çubuğu, kompakt `CartLineItem`, boş durum (EmptyState "Alışverişe başla" → `/products`); "Sepete Git" / "Alışverişi Tamamla"; içerideki bağlantı tıklanınca kapanır; kaldırınca odak sonraki satıra |
| `ToastContainer` | — | — | ui | İki kalıcı canlı bölge (polite / hatalar assertive); sağ alt 25rem, mobilde tam genişlik; mini sepet açıkken (≥720) çekmecenin soluna; mobilde çekmece/modal açıkken `top: 4rem` |
| `CookieBanner` | — | — | `useLocalStorage` (+ `ModalShell`, `BaseSwitch`) | Alt sabit bant: "Tümünü kabul et" / "Seçiminizi özelleştirin" / "Tümünü reddet"; karar yalnız mount + kayıt okunduktan sonra verilir (SSR'da bant yok); biçim §17.3. Karardan sonra her sayfanın sol altında Profilo'daki 32px beyaz daire düğme (`#cookie-preferences`, Faz 6) durur ve bandı yeniden açar. Odak: ilk ziyarette taşınmaz; sayfa açıkken karar `null`'a dönüp bant yeniden açılınca (sol alttaki düğme ya da /privacy "Çerez tercihlerimi değiştir") odak bandın kendisine (`tabindex="-1"` bölge, `preventScroll`; içe çizilen odak halkası) taşınır; karar verilince banda gelmeden önceki öğeye (DOM'dan kalktıysa aynı sayfadaki aynı `id`'li yeni öğeye; id başka sayfada aranmaz), o da yoksa `#main`'e döner; karar başka sekmede sıfırlanınca (belge odakta değil) bant görünür ama odak taşınmaz, dönüş hedefi değişmez |
| `CompareBar` | — | — | compare, `useApi`, `useHydrated`, `useToast` | `compare.count > 0` iken alt sabit çubuk; ürün bilgisi `/products?ids=…&limit=48`; "Karşılaştır (N/3)" (N<2 devre dışı + ipucu), "Temizle"; `/compare`, `/checkout*`, `/order-confirmation*`'da gizli |
| `PageLoading` | — | — | — | Faz 6: yeni sayfanın verisi 400 ms'den uzun sürerse eski sayfayı soluklaştırıp ortada `BaseSpinner lg` gösterir (`page:loading:start` / `page:loading:end`; header'ın altında, `pointer-events: none`). `app.vue` ve `error.vue`'dadır. Sayfalar `await useAsyncData` ile beklemeye devam eder: yeni sayfa tam yüksekliğiyle açılır, geri dönüşte okunan yere kaydırılabilir |
| `BackToTop` | `placement?: 'floating' \| 'footer'` ('floating') | — | — | Profilo'nun 48px açık mavi-gri, katmanlı gölgeli (`--shadow-float`) "başa dön" dairesi. `footer` (Faz 5; AppFooter içinde): footer'ın üst kenarına oturur (sağ boşluk 1 / ≥720 2 / ≥1600 3rem), her zaman görünür, SSR'da da çizilir. `floating` (app.vue / error.vue'daki global örnek): 600px'ten sonra sağ altta belirir, sayfada footer düğmesi varken kendini gizler (yalnız ödeme / giriş şablonlarında görünür), görünürken `--back-to-top-offset` yayınlar. `scrollTo` (reduced motion → `auto`); klavyeyle → odak `.skip-link`, fareyle → `#main` |
| `ConfirmDialog` | — | — | ui | `ui.confirm()` modalı (ModalShell sm); "Vazgeç" ilk odak; onay `await payload.onConfirm()` → `ui.resolveConfirm(true)`; hata → pencere içi AlertBox; odak güvenlik ağı (açan öğe, yoksa `#main`) |
| `LoginForm` | `redirectTo?: string`, `compact?: boolean` (false) | `success: []` | auth, `useFormValidation`, `useToast` | E-posta + şifre (göster/gizle) + "Beni hatırla" + "Şifremi unuttum" + Google (altında `aria-describedby` notu: açılır pencere desteklemeyen uygulama içi tarayıcılarda e-posta ile giriş / normal tarayıcı); hata AlertBox; başarı toast; güvenli `redirectTo` verilirse kendisi yönlendirir |
| `RegisterForm` | `redirectTo?: string` | `success: []` | auth, `useFormValidation`, `useToast` | Ad, soyad, e-posta, cep telefonu (blur'da `formatPhone`), şifre + `PasswordStrength`, şifre tekrar, KVKK (zorunlu), ticari ileti |
| `ForgotPasswordForm` | — | — | auth, `useFormValidation` | `auth.sendPasswordReset`; başarıda nötr bilgi (kayıtsız e-posta da başarı sayılır — e-posta numaralandırma koruması) |
| `LoginModal` | — | — | ui | `ui.openModal('login', { reason?, redirectTo? })` → ModalShell md + `LoginForm compact`; `reason` → info AlertBox; "Üye olun" → `/register?redirect=` |
| `HeroBanner` | `banners: Banner[]`, `headingLevel?: 1 \| 2 \| 'none'` (2), `contentAlign?: 'left' \| 'right'` ('left'), `ariaLabel?` ('Öne çıkanlar') | — | — | Tam genişlik `<picture>`: <720 `mobileImage`, 720–1199 `tabletImage` (Faz 5; yoksa masaüstü görseli kırpılır); beyaz metin kutusu. Profilo ölçüleri: mobil 4:5 (en az 35rem), CTA 32px; tablet 4:5 (en az 50rem), kutu en fazla 44.5rem, CTA 48px; ≥1200 7:3 (en az 42rem), 720px kutu, CTA 64px (BaseButton `responsive`). Çoklu banner → oklar + noktalar + klavye, görünmeyen slaytlar `inert`; **otomatik geçiş yok**; ilk görsel `eager` + `fetchpriority="high"`, diğer slaytların görselleri `onNuxtReady`'de ya da o slayda geçince eklenir. Ana sayfa yalnız ilk `home-hero` banner'ını verir (Profilo'da tek sabit görsel) |
| `CampaignSlider` | `campaigns: Campaign[]`, `title?` ('Öne Çıkan Yenilikler') | — | — | Faz 5: bölüm tam genişlik; başlık satırı (`SectionHeader` + sağda `CarouselControls`) içerik kabı hizasında; `SliderTrack` `bleed` + `progress-variant="thumb"` + `:show-controls="false"`, 1 / 2 / 3 `CampaignCard` (aralık 16 / ≥1200 24px); `:show-badges="false"` `:show-date="false"` (Profilo kartında etiket ve "Son gün" yok); başlık en çok 3, açıklama en çok 8 (≥720 7) satır; kaydırılacak içerik yoksa oklar gizlenir; boşsa çizilmez. Yer işaretleri (ProductCarousel gibi): dış `<section aria-label="title">`, içteki SliderTrack bölgesi "`title` kaydırıcısı" (iç içe aynı adlı iki bölge yok) |
| `CategoryShowcase` | `categories: Category[]`, `title?` ('Hangi ürünü arıyorsunuz?'), `showCampaignsTile?` (true) | — | — | 2 / 3 / 4 sütun `CategoryTile` ızgarası (aralık 16 / ≥1200 24px) + "Kampanyalar" kutucuğu (`/images/categories/kampanyalar.webp` → `/campaigns`) |
| `FeatureSlider` | `banners: FeatureSlide[]` (`Banner`'ın kartta çizilen alanları), `title?`, `label?` ("Öne çıkan özellikler"; başlıksız bölümün adı) | — | — | Ana sayfa özellik kartları ve yeni şablonlu rehberin sonundaki yönlendirme kartları. Görünmez h2 (`title` verilirse `SectionHeader`); CampaignSlider ile aynı tam genişlik yerleşim (oklar başlık satırında, `bleed`, `thumb` kaydırma çubuğu), 1 / 2 / 3 `FeatureCard`; kartların hepsinin sığdığı kırılımda oklar çizilmez (karar kart sayısından, CSS ile); verideki genel "Keşfet" etiketi düğme olarak çizilmez (bağlantı başlıkta; Faz 5). Yer işaretleri: dış `<section>` adı `title` (yoksa `label`), içteki SliderTrack bölgesi "{ad} kaydırıcısı" |
| `PromoBlock` | `banner: Banner` | — | auth, `useHydrated` | "Benim Profilom" editorial teaser'ı: mobilde görsel üstte; ≥720 iki eşit yarı — solda görsel (4:3 yalnız en küçük yüksekliği belirler; metin alanı uzunsa görsel yarısını tam yükseklikte `cover` ile doldurur), sağda dikey ortalı metin alanı (alanın tamamı tek bağlantı; başlık ve metin `text-wrap: balance`; iç boşluk / en az yükseklik 720 / 1200 / 1600'de büyür); CTA çerçeveli BaseButton `sm-md-wide` (32px → ≥1600 48px). Misafir → banner CTA'sı ("Hemen üye ol!" → `/register`), üye (hidrasyondan sonra) → "Hesabıma git" (`/account`) |
| `InfoCardsSection` | `title?`, `padded?` (false) | — | — | 4 statik bilgi kartı (Müşteri Hizmetleri, Tüm Ürünler, Kampanyalar, Yetkili Satıcılar; 1 / 2 / 4 sütun, aralık 16 / ≥1200 24px): `--color-surface-alt` zemin, ortalı içerik, 48px çerçeveli "Ayrıntılı Bilgi"; ikonlar `messages`, `globe`, `person`, `location` (32px, çizgi 2). `padded` (Faz 5): bölüm kendi şeridi olarak üstte/altta 48 / 64 / 80px boşluk (ana sayfa, kampanyalar, sepet, mağazalar); genişlik sınırını sayfa kendi kapsayıcı sınıfıyla verir. Başlık yoksa görünmez h2. Bilgi sayfalarında `layouts/info.vue` içeriğin sonunda kendisi çizer (sayfalar eklemez; `infoCards: false` ile kapanır — rehber detayı; orada yalnız `spotlight` şablonlu rehberde sayfa kendisi çizer) |
| `ProductGrid` | `products: ProductSummary[]`, `loading?` (false), `skeletonCount?` (6), `columns?: 3 \| 4` (3), `emptyTitle?`, `emptyDescription?`, `emptyIcon?: IconName` ('package'), `emptyActionLabel?` + `emptyActionTo?`, `headingLevel?: 2 \| 3` (3), `ariaLabel?` ('Ürün listesi'), `eagerCount?: number` (0; eklendi — ilk N kart görseli `eager` + `fetchpriority="high"`, en fazla 4; arama sayfası 1 verir — Faz 3 KAL-17), `promo?: FeatureRow` (Faz 5 — dördüncü hücrede `FeatureCard` `lg`; dörtten az ürün varken çizilmez, ürün sayısına katılmaz) | slot `#empty` | `useCart`, `useFavorites`, `useCompare`, ui | Mobil 1 / ≥720 2 (`columns=4` → 3) / ≥1200 `columns`; aralık 16 / ≥1200 24px; kartlar `layout="grid"`, listede çamaşır makinesi varsa hepsine `spec-row`; iskelet (`aria-busy`), yenilenirken soluk liste, `role="status"` duyuru; `open-award` → `AwardLightbox` (Faz 5); `quick-view` → `ui.openModal('quickView')` (Faz 6) |
| `ProductCarousel` | `products: ProductSummary[]`, `title: string`, `loading?` (false), `linkTo?`, `linkLabel?` ('Tümünü gör'), `skeletonCount?` (4), `perView?: SliderPerView` (1.25 / 2.5 / 4), `sizing?: 'swiper' \| 'legacy'` ('legacy'), `comparable?` (true), `controlsSize?: 'sm' \| 'sm-md' \| 'sm-md-wide'` ('sm-md'), `focusableTitle?` (false; SectionHeader `focusable` — ürün detayı bantları) | — | `useCart`, `useFavorites`, `useCompare`, ui, `useHydrated` | `SectionHeader` + başlıkta `CarouselControls` + `SliderTrack` `ProductCard`'lar (`layout="slider"`, kartlar arası 16px; `swiper`'da ≥1600 24px); altta kaydırma çubuğu (kartların 24px altında, #95b0d3 tutamaç); hepsi sığıyorsa oklar ve çubuk çizilmez; olaylar ProductGrid ile aynı (`open-award`, `quick-view`); boş + yüklenmiyor → çizilmez. Kullanım: ürün detayı "Benzer ürünler" / "Temizlik ve Bakım Ürünleri" (`comparable=false`), sepet "Size önerilenler", rehber "Bu rehberle ilgili ürünler". Yer işaretleri: `<section aria-label="title">` + kaydırıcı bölgesi "`title` kaydırıcısı" (sarmalayan sayfa aynı adı vermez) |
| `AwardLightbox` | `product: ProductSummary \| null` (null → kapalı) | `close` | — | Faz 5: ürün kartındaki ödül kutusuna (CE işareti) tıklanınca açılan büyük görsel penceresi — ModalShell `variant="media"` (başlık yalnız ekran okuyucuya), 48px "Kapat" ilk odak, ortalanmış `contain` görsel (`/images/badges/ce-isareti-800.webp`, 800×572); ≥1200 960px pencere / 80px kapatma şeridi / 864×486 görsel alanı, 720–1199 672px / 72px / 608×342, <720 tam ekran. Hangi kartın açık olduğunu ProductGrid / ProductCarousel tutar; kapanınca odak ödül düğmesine döner |
| `CategoryHeader` | `category: CategoryDetail`, `total?: number`, `related?: Category[]` ([]) | — | — | Faz 5: üstte breadcrumb yok (yol footer'da; JSON-LD sayfada). H1 28/36 → ≥720 32/40 → ≥1600 36/44; ~3 satır kısaltılmış açıklama (tam metin SSR'da; "Daha fazla göster" turuncu altı çizili metin düğmesi, yeri SSR'da karakter sayısıyla ayrılır, taşma yoksa yalnız gizlenir → CLS yok); "Kategoriler" kutucukları (8px köşeli beyaz kart, 16:9 görsel): önce `category.links` ("… Hakkında Bilgi", rehber, SSS, hazır filtre, komşu kategori; fotoğraf alanı doldurur; ilk kutucuklar bunlardır — Faz 6), ardından alt kategoriler (`tileImage ?? image`, sığdırılmış); ikisi de yoksa `related` (kardeş kategoriler) → hiçbiri yoksa bölüm çizilmez; her genişlikte SliderTrack (2.2 / 4.2 / 5, `sizing="swiper"`, `step="page"`, kaydırma çubuğu), ≥720 başlık satırında CarouselControls, 720–1199 aralığında kutucuk arası alt kategorili sayfada 24px, öbürlerinde 16px; kutucuk bölümünün adını h2 "Kategoriler" verir, içteki SliderTrack bölgesi "Kategoriler kaydırıcısı"; h2 "Toplam N Ürün" |
| `FilterBar` | `facets: ProductFacet[]`, `total: number` (geriye dönük uyum; çubukta sayı yok), `loading?` (false), `maxInline?` (5) | — | `useProductFilters`, ui | Faz 5: Sıralama + tek satıra sığan kadar `FilterDropdown` (ResizeObserver ile ölçülür; SSR varsayılanı tablet 1, masaüstü 3, ≥1600 5; mobilde yok; denetim aralığı ve satır sonundaki pay 720–1199'da 16px, ≥1200'de 24px, sabit çubuğun kenar boşluğu 720–1199'da 8px) + "Tüm filtreler" (`ui.openDrawer('filter')`; beyaz kenarlıksız düğme, huni ikonu sağda, mobil 101×32, 10/12 etiket, 6px etiket–ikon aralığı); çubukta ürün sayısı/rozet yok. Yuva kompakt header'ın 16px üstüne gelince çubuk `position: fixed; top: 0` sabitlenir (beyaz şerit, masaüstü 81 / mobil 65px) ve `ui.hideHeader('filter-bar')`; FilterBar'ı içeren liste bölümünün altı geçilince yerine döner (bileşen kalkarken de header serbest). Filtre/sıralama değişince sabitken liste başı çubuğun altına getirilir; çipler (FilterChips) yuvanın 24px altında |
| `FilterPanel` | `facets: ProductFacet[]`, `priceRange: PriceRange`, `total: number`, `loading?` (false) | — | `useProductFilters`, ui (`drawers.filter`) | Faz 5: DrawerShell `variant="menu"`, sağdan, `--drawer-width-filter`. Ana görünüm "Filtreler" + "Tüm filtreleri kaldır"; her facet için satır düğmesi (seçili değer özeti + chevron) → alt görünüm (geri oku + `FilterGroup`); "Fiyat" (`PriceRangeFilter`), "Online stok durumu" / "Promosyon" ("Stokta olanlar" / "İndirimli ürünler"); değişiklik anında URL'ye (sayfa 1, replace); içeriğin sonunda "Sonuçları göster (N ürün)" yalnız çekmeceyi kapatır; sonuç sayısı `aria-live`. Ölçüler (Profilo): <1200 (tablette 376px çekmecede de) başlık 20/28, satırlar 44px, düğme 48px; ≥1200 başlık 24/32, satırlar 48px, düğme 64px |
| `BrandHero` | `brand: Brand`, `productsAnchor?` ('urunler') | — | — | Tam genişlik `heroImage` + beyaz panel (H1 seri adı, slogan, açıklama, "Ürünleri incele" → `#urunler`) + öne çıkanlar |
| `ProductGallery` | `images: ProductImage[]`, `productName: string` | — | — | Faz 5 Profilo: sağa yaslı "1 / 3" sayacı, scroll-snap sahne (görsel yüksekliği mobil 382px, 720–1199 432px, ≥1200 görünür yüksekliği doldurur; `contain`, rozet yok), mobilde çizgi göstergesi, ≥720 küçük resim şeridi (104×80), ≥1200 görselin iki yanında 32px oklar (ilk / son görselde `aria-disabled="true"`: odakta kalır, `prev()` / `next()` sınırda bir şey yapmaz); tıklayınca lightbox (`ModalShell xl`); sahnede **ve lightbox'ta** ←/→/Home/End (sahnede ←/→ sınırda durur, Home/End ilk / son görsele gider; lightbox'ta ←/→ başa / sona sarar). Slayt izi `<div>`, her slayt `<div role="group" aria-roledescription="slayt" aria-label="N / toplam">` (Faz 4 sonu; axe `list` / `aria-allowed-role`) |
| `ProductHeading` | `product: Pick<Product, 'id' \| 'name' \| 'rating' \| 'reviewCount'>`, `breadcrumb: BreadcrumbItem[]`, `ratingSummary?: RatingBreakdown \| null` (null) | — | — | **Sayfanın tek H1'i**; <1200 "‹ üst kategori" / ≥1200 Breadcrumb (Faz 5), yıldızlar + "N Değerlendirme" (→ `#yorumlar`, başlığa odak), ürün kodu (`--color-accent-text`). Puan: `ratingSummary.count > 0` ise Firestore özeti, yoksa katalog (ilk çizim hep katalog → hidrasyon güvenli) |
| `ProductBuyBox` | `product: Product` | — | `useCart`, `useFavorites`, `useCompare`, `useToast`, ui | Faz 5 Profilo sırası (bloklar arası 24px): fiyat (`ProductPrice lg`) + stok → enerji etiketi + "AB Ürün Bilgi Formu" → `#product-buy-box-cta` tam genişlik 48px "Sepete Ekle" → "Karşılaştırın" satırı (`BaseCheckbox tone="primary"`; sağında ders gereği adet seçici `sm` + favori kalbi) → bilgi satırları (Teslimat Süresi / Bakım Fırsatları / Ek Garanti Fırsatları — ⓘ düğmesi `aria-expanded` ile kısa bilgiyi açar, tek açık, Esc kapatır; garanti süresi burada) → ikonsuz "Taksit Seçenekleri" kartı (`ui.openModal('installments', { amount })`) → varyantlar en altta. Normal akışta tek blok (`display: contents` / `order` yok) |
| `StickyProductBar` | `product: Product`, `sections: { id: string; label: string }[]`, `triggerId?` ('product-buy-box-cta') | — | `useCart`, ui | Faz 5: `triggerId` ekranın üstünden çıkınca her genişlikte ekranın en üstünde (top 0) belirir ve `ui.hideHeader('product-bar')` ile kompakt header'ı gizler. Yükseklik 106 (<720) / 134 (720–1199) / 142 (≥1200) / 150px (≥1600). Ürün satırı: ≥720 ürün adı + fiyat; <1200 kare turuncu sepet düğmesi (ekran okuyucuya "Sepete Ekle"), ≥1200 "Sepete Ekle" metinli düğme; altında `TabNav` `segment` bölüm sekmeleri (44px, mobilde 32px yatay kayan; 720–1199'da sığmayınca uçlarda 68×60px oklar; kaydır + başlığa odak, etkin sekme IntersectionObserver ile). Görünürken `--scroll-line`'ı büyütür → klavyeyle odaklanan öğe çubuğun altında kalmaz (§6). Karşılaştırma listesi doluyken gizlenmez |
| `ProductInfoSections` | `product: Product` | slot `#after-specs` | `useToast` | Özet Teknik Bilgi (ilk 4 özellik + "Tüm ürün bilgileri"), Öne Çıkanlar (ilk 6 `HighlightCard` + "Tüm öne çıkanları göster"; kutucuk ayrıntısı ModalShell penceresinde), Sertifikalar (tek CE kartı, `/images/badges/ce-isareti.webp` 200×143), Ek Ürün Bilgileri (1px ayırıcılı akordeon + Türkçe duyarsız "Ürün bilgisi ara", eşleşme vurgusu), [`#after-specs`: sayfanın "Benzer ürünler" bandı], Kılavuz ve Dokümanlar (demo toast); bölüm id'leri `PRODUCT_SECTION_IDS` |
| `ReviewSection` | `product: Pick<Product, 'id' \| 'name' \| 'image' \| 'rating' \| 'reviewCount'>` | `summary-change(summary: RatingBreakdown \| null)` | `useReviews`, auth, ui, `useToast` | `#yorumlar`; yalnız istemcide yüklenir. Yorum yoksa (Faz 5 Profilo boş durumu) açık mavi-gri kutuda "İlk yorumu yazan siz olun!" + "Değerlendirme yaz", "Yardım için bize ulaşın" (→ `/services`), "Yorumlarla ilgili önemli bilgi" penceresi (ModalShell); yorum varsa özet, yıldız filtresi, sıralama (En yeni / En yüksek puan / En düşük puan), 5'er artan "Daha fazla değerlendirme göster" (≥1200 özet sütunu yapışkan: `top: calc(var(--product-bar-height, var(--header-height-compact)) + 1rem)` — ürün çubuğunun 1rem altında); misafir "Değerlendirme yaz" → login modalı; kendi yorumu düzenle/sil, oylama yok (`ReviewItem :show-helpful="false"`). Başarılı yüklemeden sonra (ve yorum ekle/sil ile) güncel özeti, ürün değişince / hata / Firebase yokken `null` yayar. Firestore'a ulaşılamazsa "henüz yorum yok" değil ErrorState + "Tekrar dene" (servis `getDocsFromServer`, §9.2) |
| `ReviewForm` | `initial?: ReviewInput`, `submitting?` (false) | `submit: [input: ReviewInput]`, `cancel: []` | `useFormValidation` | Puan 1–5 (radyo yıldızlar), başlık 3–100, yorum 10–2000, tavsiye; ilk hatalı alana odak |
| `InstallmentsModal` | — | — | ui, `useApi` | `ui.openModal('installments', { amount })` → `/installments?amount=`; `InstallmentTable selectable=false` |
| `QuickViewModal` | — | — | ui, `useApi`, `useCart` | Faz 6 (ders gereksinimi, Profilo'da yok): `ui.openModal('quickView', { productId })` → `GET /products/:id` (istemcide; iskelet, ErrorState + "Tekrar dene", hızlı art arda açılışta geç gelen yanıt yok sayılır). ModalShell `lg`: solda görsel + rozetler, sağda kod, puan, ad, fiyat, enerji etiketi, stok, `summarySpecs`'in ilk 4 satırı, `QuantitySelector` + "Sepete Ekle", "Ürün detayına git"; <720 tek sütun. Sepete eklerken önce kapanır, mini sepet çekmecesi açılır |
| `CompareTable` | `products: Product[]` | — | compare, `useCart`, `useToast` | Ürün başına sütun; genel bakış + `specGroups` birleşimi; "Yalnız farkları göster"; yapışkan ilk sütun; kaldırınca odak komşu sütuna. Faz 5: kaydırılan tablo kabı kart çerçeveli (`--color-border-soft` kenarlık, `--radius-md`), "Sepete Ekle" ürün kartındaki gibi 32px kart turuncusu (`--color-cta-card`, BaseButton `sm`) |
| `CartItemList` | — | — | `useCart`, ui, `useToast` | Sepet satırları; kaldırma / "Sepeti temizle" `ui.confirm()`; onaylı kaldırmadan sonra odak sonraki (yoksa önceki) satırın ürün bağlantısına |
| `CheckoutSummary` | `totals: CartTotals`, `showCoupon?` (false), `showItems?` (false) | slot `cta` | cart | `<aside aria-label="Sipariş özeti">`; ≥1200 yapışkan (`--checkout-summary-top`); demo kupon ipuçları (PROFILO10 / HOSGELDIN500 / KAHVE15) |
| `AddressForm` | `initial?: Partial<AddressInput>`, `submitting?` (false), `submitLabel?` ('Adresi kaydet') | `submit: [input: AddressInput]`, `cancel: []` | `useFormValidation` | Bireysel/kurumsal adres; telefon blur'da `formatPhone`; "Vazgeç" yalnız `@cancel` dinlenirse çizilir |
| `AddressFormModal` | — | — | ui, `useAddresses`, auth, `useToast` | `ui.openModal('address', { addressId: null \| id })` → "Yeni adres" / "Adresi düzenle"; başlangıç değerleri açılışta dondurulur (yeni adreste profil arka planda okunuyorsa `auth.waitForProfile()` sonrası). Aynı içerikli adres ikinci kez eklenmez (`createAddress` dedupe) |
| `PaymentForm` | `amount: number`, `submitting?` (false) | `submit: [payload: { card: CardFormInput; installments: number }]` | `useFormValidation`, `useApi`, `useAsyncData` | Kart formu (Luhn, SKT, CVV; imleç korumalı biçimleme) + önizleme + taksit (`checkout-installments`, `server: false`) + sözleşme onayları; kartı saklamaz/loglamaz |
| `OrderDetail` | `order: Order` | — | `useToast` | h2 sipariş no + h3 bölümler; durum zaman çizelgesi, ürünler, adres anlık görüntüleri, ödeme (yalnız marka + son 4) |
| `AccountSidebar` | — | — | auth, favorites, `useLogout` | Kullanıcı bloğu + menü (`aria-current`; Faz 6'da + "Ürünlerim"); ≥1200 dikey kart, daha darda yatay sekme şeridi; "Çıkış yap" `useLogout` (onaysız → `/` → `auth.logout()` → toast; UserMenu ile aynı) |
| `ProfileForm` | — | — | auth, `useFormValidation`, `useToast` | Ad/soyad/telefon/ticari ileti; e-posta salt okunur; değişiklik yoksa "Kaydet" devre dışı. Faz 3: `auth.profileLoading` sürerken (değişiklik varsa "Kayıtlı bilgileriniz yükleniyor…") ve `auth.profileStale` iken (uyarı kutusu) "Kaydet" kapalı; profil sonradan gelince kullanıcının değiştirdiği alanlar korunur |
| `ContactForm` | — | — | `useApi`, `useFormValidation` | `POST /api/contact`; 201 → talep no paneli, 422 → alan hataları; `?subject=<anahtar>` konuyu seçer (§17.4). Faz 5: metin bağlantıları (KVKK onayı) Profilo gibi turuncu, altı çizili |
| `StoreLocator` | `stores: DealerStore[]`, `cities: string[]`, `loading?` (false), `filters?: StoreFilters` ({ city: '', q: '' }), `total?: number`, `page?` (1), `totalPages?` (1), `errorMessage?` (''), `kind?: 'dealer' \| 'service-center'` ('dealer'; Faz 6 — yalnız metinler değişir) | `'update:filters': [filters: StoreFilters]`, `'update:page': [page: number]`, `retry: []` | `useDebouncedRef` | Faz 5 Profilo "Konum" paneli: 64px gri "Konum ara" alanı (yüzen etiket, turuncu konum simgeli gönder; 300 ms gecikmeli arama), "İl" alanı ("Tüm iller"), "N Konum", tek sütun satıcı listesi (satırlar ince çizgiyle); kapsayıcı yükseklik verirse liste kendi içinde kayar; mobilde alanlar kenardan kenara. 150 ms'yi aşan yüklemede iskelet; boş sonuçta sade EmptyState. Faz 6: sayfalama, "İlk sayfaya dön" ve hata (ErrorState + "Tekrar dene") listenin yerindedir, arama alanları her durumda ekranda kalır; kendi yaydığı arama adresten geri gelince alana yazılmaz (yazılan harf silinmez). Görünmez h2 "Yetkili satıcı listesi" (Faz 3 KAL-13); `StoreFilters` tipi `types/catalog.ts`'tedir. Odak: "Aramayı temizle" ve iki "Filtreleri temizle" düğmesi (sonuç satırı / boş sonuç) işlemden sonra DOM'dan kalktığı için odak çizimden sonra (`nextTick`) her zaman yerinde kalan "Konum ara" alanına taşınır |
| `FaqAccordion` | `groups: FaqGroup[]` | — | `useDebouncedRef`, `useRoute` | Türkçe duyarsız arama + `<mark>` (≤ 3 sonuçta eşleşenler kendiliğinden açılır); grup başlıkları h2 (24/32 → 28/36 → 32/40) + `AccordionItem` (h3); konu çipleri yok (Profilo'da kısayol yok, Faz 5); `/faq#<soru-id>` derin bağlantısı (ör. `/faq#siparislerimi-nasil-takip-edebilirim`) soruyu açar ve odaklar; ↑/↓/Home/End; SSR'da tüm cevaplar DOM'da (`inert`) |
| `InfoHero` | `title: string`, `image?: string`, `imageAlt?` (''), `imagePosition?` ('center'), `imageWidth?` (1600), `imageHeight?` (686), `mobileImage?` + `mobileImageWidth?` / `mobileImageHeight?` / `mobileImagePosition?` ('center'), `capped?` (false), `boxPosition?: 'start' \| 'end'` ('start'), `boxAlign?: 'end' \| 'center'` ('end'), `titleTag?: 'h1' \| 'h2'` ('h1') | — (slot `default`: görsel yoksa dekoratif çizim; slot `content`: başlığın altında metin + düğme) | — | Faz 3 GS-05, Faz 5'te Profilo "stage" ölçüleri: header altında tam genişlik sahne — <1200 0.8 oranı (en az 35rem, ≥720 50rem), ≥1200 2.333 oranı (en az 42rem); `capped` görünür yüksekliğin %73'ünü aşmaz (üyelik bannerı). Görsel `eager` + `fetchpriority="high"` (LCP); `mobileImage` <720'de `<picture>` ile. Sol altta (ya da `boxPosition="end"` sağda) beyaz başlık kutusu, h1 32/40 → 36/44 → 42/56 (≥1200 en çok 42rem, satırları dengeli). Kullananlar: /contact, /about, /buying-guides, /services, /member-benefits (ikincisi `titleTag="h2"`); sayfa `definePageMeta({ layout: 'info', infoHero: true })` verir. Ayrıca `spotlight` şablonlu rehber detayları: meta dosya için sabit olduğundan sayfa layout'un üst boşluğunu kendi negatif kenarıyla geri alır |
| `ServiceRequestForm` | — | — | `useApi`, `useFormValidation`, auth, `useRoute`, `useState('service-request:last-reference')` | Faz 4 `/services#servis-talebi`. `POST /api/service-requests`; 3 `<fieldset>` (Faz 5: Profilo kartı gibi `--color-border-soft` ince çerçeve, 4px köşe, iç boşluk 24/16 → ≥720 32/24; Talep bilgileri: talep türü radyo kartları, ürün grubu, model/seri no, açıklama · Randevu tercihi: `BaseInput type="date"` — `min`/`max` ve "En erken: …" ipucu yalnız `onMounted` sonrası (İstanbul günü, yarın … +30 gün, pazar hariç) + saat aralığı · İletişim ve adres: ad soyad, cep telefonu (blur'da `formatPhone`), e-posta, il (`TURKISH_CITIES`), ilçe, açık adres) + KVKK onayı. İstemci kuralları sunucuyla aynı (`utils/service-request.ts`); boş gönderimde DOM sırasıyla ilk hatalı alana odak; 422 → alan hataları, ağ hatası → `AlertBox`. 201 → onay paneli (`role="region"`, h3 ile adlandırılır; kayıt no + "Kopyala" (44px dokunma hedefi) — `navigator.clipboard` yalnız tıklamada; desteklenmezse numara seçilir + Ctrl+C ipucu, `role="status"` duyurusu), son 4 hane hatırlatması, özet `<dl>`, sonraki adımlar, "Onarım takibine git" / "Yeni talep oluştur". Panel ve hata kutusu önce üst kenarı hizalanarak görünür alana getirilir (`scrollIntoView` + `preventScroll` odak; reduced motion → `auto`). `?type=installation\|repair\|maintenance` talep türünü seçer, `?model=KOD` ürün modelini yazar (Faz 6) (onay paneli açıkken kart bağlantısıyla gelinirse panel kapanır, form yeniden görünür); oturum açık kullanıcıda boş ad/e-posta/telefon alanları profilden doldurulur (ilk açılışta, "Yeni talep oluştur"da ve `?type=` ile panel kapandığında) |
| `RepairStatusLookup` | `headingLevel?: 2 \| 3` (2; panel ve sonuç kartı başlıklarının düzeyi, alt başlıklar bir düzey aşağıda — `/repair` 3 verir) | — | `useApi`, `useFormValidation`, `useState('service-request:last-reference')` | Faz 4 `/repair` (Faz 5: panel ve sonuç kartı beyaz, `--color-border-soft` ince çerçeve, 4px köşe). Kayıt no (yazarken büyük harf, blur'da `SR-YYYY-NNNNNN` normalize) + son 4 hane (yalnız rakam; `maxlength` yok — yapıştırılan "12 34" önce süzülür) → `POST /api/service-requests/lookup`. Durumlar: boş yer tutucu (biçim örneği) · yükleniyor iskeleti (`aria-busy`) · bulunamadı (`AlertBox` warning + ipuçları + "Yeni sorgu" / "Yeni servis talebi oluşturun") · hata (`ErrorState` @retry) · sonuç `<article tabindex="-1">` (`headingLevel` düzeyinde kayıt no, `BaseBadge` durum, özet cümle, `<dl>` ürün grubu / talep türü / tarih / randevu, bir alt düzeyde "Durum geçmişi" + `StatusTimeline` ve "Teknisyen notu"). Sonuç ve "bulunamadı" uyarısı kalıcı `role="status"` bölgesiyle duyurulur (bulunamadı → API mesajı) ve odaklanır; bağlantı hatası `ErrorState` `role="alert"` ile (gerekirse önce üst kenar hizalanır; ≥1200 iki sütunda sonuç formun yanında görünürken sayfa kaydırılmaz). "Yeni servis talebi oluşturun" link görünümlü düğmesi ve demo "Sorgula" düğmeleri 44px dokunma hedefi. `<details>` "Demo kayıtlarıyla deneyin" → `SERVICE_DEMO_LOOKUPS` (her düğme `aria-label="<no> kaydını sorgula"`). `/services`'te yeni talep oluşturulduysa kayıt no doldurulur ve odak son 4 haneye geçer. ≥1200 `5fr/7fr`, form paneli yapışkan |
| `SpotlightContent` | `blocks: SpotlightBlock[]` | — | — | Faz 6 `/spotlight/:slug` blokları: `rows` (info layout'unun `.info-rows` / `.info-row` düzeni; görselli satırlarda görsel dönüşümlü sağda / solda, `/images/badges/` rozetleri ve 1.3–1.95 dışındaki oranlar `contain`), `cards` (SpotlightCardSlider), `text`, `faq` (AccordionItem) |
| `SpotlightCardSlider` | `title: string`, `cards: SpotlightCard[]` | — | — | Faz 6: başlık + oklar + dikey kartlar (mobil 1, tablet 2, masaüstü 3) + ince kaydırma çubuğu (`SliderTrack`); kartların hepsi sığıyorsa oklar ve çubuk o kırılımda çizilmez (CSS) |
| `PressList` | `releases: PressRelease[]`, `years: number[]`, `filters?: PressFilters` ({ from: '', to: '' }), `total?`, `page?` (1), `totalPages?` (1), `loading?` (false), `errorMessage?` ('') | `'update:filters': [filters: PressFilters]`, `'update:page': [page: number]`, `retry: []` | — | Faz 6 `/press`: başlangıç / bitiş ay + yıl seçimi (yalnız "Ara" ile yayar; yılı seçilmemiş ay ve ters aralık alan hatasıdır), tarih + başlık akordeonu, sonuç satırı (`role="status"`), Pagination. Hata listenin yerinde gösterilir, form ekranda kalır. Veri çekmez |
| `ApplicationForm` | `type: ApplicationType` ('service-center' \| 'dealer') | — | `useApi`, `useFormValidation` | Faz 6 `/applications/:type`: `POST /api/applications` (simülasyon); iletişim, işletme ve deneyim bölümleri + KVKK onayı. Kurallar `utils/application.ts`'te (API ile aynı; eşliği birim testi denetler). 201 → başvuru no paneli, 422 → alan hataları. Doğum tarihi, vergi numarası ve referans kişiler bilinçli olarak sorulmaz (gereksiz kişisel veri) |
| `BtuCalculator` | — | — | `utils/btu.ts` | Faz 6 `/btu-calculator` sihirbazı: dört soru (oda büyüklüğü, güneş, yalıtım, kişi sayısı) + sonuç adımı. Her soru `<fieldset>` içinde kart görünümlü `BaseRadio`; seçim kendiliğinden ilerletmez (ok tuşları), Enter ya da "Devam" ilerletir, yanıtsız basılınca uyarı duyurulur; "Geri" yanıtları korur. Adım ve yanıtlar `useState('btu-calculator:…')`'tedir: sonuçtaki klima listesinden geri dönünce sonuç yerinde durur. İlerleme `BaseProgressBar`; adım değişince odak yeni başlığa taşınır. Sonuç: önerilen kapasite, hesaplanan ihtiyaç, `/category/klima?capacity=…` bağlantısı, yanıt özeti; ihtiyaç 24.000 BTU/h'yi aşarsa keşif uyarısı |
| `ModelLookup` | `title: string`, `description: string`, `fieldLabel?` ("Model numarası"), `hint?`, `examples?: readonly string[]` ([]), `helpLinks?: readonly GuideLink[]` ([]), `image: string` | — (slot `result({ product })`: sayfaya özgü ayrıntılar) | `useModelLookup`, `useFormValidation`, `useRoute` | Faz 6 `/manuals` ve `/product-label`: h1 + model numarası alanı + görsel ve sonuç bölgesi. Durumlar: boş / kısa giriş (alan hatası), yükleniyor (iskelet), bulundu, bulunamadı (kontrol ipuçları + benzer modeller), hata. `?model=KOD` ile paylaşılabilir; adres yalnız `onMounted` sonrası okunur (SSG'de hidrasyon farkı yok). Sonuç `role="status"` ile duyurulur, odak sonuç kartına gider; yanıt beklenirken yeni numara yazılırsa odak alanda kalır ve yeni sorgu öncekini iptal eder |
| `ProductRegistrationForm` | — | `registered: [product: RegisteredProductInput]` | `useRegisteredProducts`, `useModelLookup`, `useFormValidation` | Faz 6 `/account/products`: model numarası + satın alma tarihi (bugünden ileri olamaz). Model gönderimde katalogda aranır; yoksa benzer modeller önerilir, zaten kayıtlıysa alan hatası verilir |
| `GuideSectionBlock` | `section: GuideSection`, `template?: GuideTemplate` ('classic'), `mediaSide?: GuideMediaSide` ('end') | — | — | Faz 6 (rehber sayfasından ayrıldı): rehberin tek bölümü — başlık (h2 / `sub` h3), paragraflar, maddeler, `GuideImageSlider`, tablo (dar ekranda kendi kabında kayar), ipuçları, ilgili sayfalar. Kimlikler bölümün `id`'sinden türer |
| `GuideTabBar` | `tabs: TabNavItem[]` | — | `useScrollSpyLock` | Faz 6: `spotlight` şablonunun yapışkan bölüm çubuğu (`TabNav` `segment`); okunan bölümü izler, `--scroll-line`'ı çubuğun altına alır (§6) |
| `GuideChecklist` | `items: string[]`, `template?: GuideTemplate` ('classic') | — | — | Faz 6: rehberin sonundaki "Satın almadan önce kontrol listesi" (çapası `GUIDE_CHECKLIST_ID`) |
| `GuideRelated` | `guides: BuyingGuideSummary[]` | — | — | Faz 6: `classic` şablonun sonundaki üç "diğer rehber" kartı (600 / 900px kırılımları Profilo eski şablonundan) |
| `GuideServiceStrip` | — | — | — | Faz 6: `classic` şablonun sonundaki 3'lü servis yönlendirme şeridi (müşteri hizmetleri, tüm ürünler, kampanyalar) |
| `ServiceTileGrid` | `title: string`, `tiles: readonly ServiceTile[]`, `listId: string`, `visibleCount?: number` (8) | — | — | Faz 6 (`/customer-service`'ten ayrıldı): 2 / 3 / 4 sütun görselli karolar + "Daha fazla göster" (`aria-expanded`, `aria-controls`) |
| `TeaserRows` | `rows: readonly TeaserRow[]`, `label: string` | — | — | Faz 6 (`/customer-service`'ten ayrıldı): tamamı tıklanan yatay tanıtım satırları (görsel yarısı + metin yarısı), görsel dönüşümlü sağda / solda |

## 14. Layout'lar (5; templates — veri çekmez)

| Layout | Yapı | Sayfaya düşen |
|---|---|---|
| `default` | `.skip-link` → `#main`, `<AppHeader>`, `<main id="main" tabindex="-1">` + slot, `<AppFooter>` | Kapsayıcı (`.container` / `.container-wide`) ve bölüm boşlukları sayfadan |
| `auth` | Faz 5 Profilo giriş sayfası (SingleKey ID) düzeni, tek kırılım 720: <720 üstte 64px lacivert degrade şerit (beyaz logo + Profilo sekmesi), altında 18px kenar boşluklu form sütunu, en altta lacivert alt bilgi bloğu (bağlantılar alt alta + eğitim notu), **görsel yok**; ≥720 solda 520px beyaz panel (−3° eğik kenar, ortalı `BaseLogo`, 448px form sütunu), sağda yapışkan yaşam tarzı görseli `/images/banners/giris-arka-plan.webp` (`<picture>` ile yalnız ≥720'de indirilir, `fetchpriority="high"` — LCP), görselin sağ üstünde Profilo sekmesi, en altta 33px lacivert şerit. Alt bağlantılar: "Ana sayfaya dön", Gizlilik, Koşullar | Slot form sütununda (≥720 en çok 28rem) durur; sayfa kendi H1'ini ve formunu verir, kapsayıcı sınıfı kullanmaz |
| `checkout` | Sade header — Profilo kompakt header'ı gibi tek satır, tam genişlik (`--header-height-compact` 64 / 96px, kenar `--container-wide-pad`): `BaseLogo`, "Güvenli Alışveriş" kilidi, "Yardım mı lazım?" + destek telefonu (`CUSTOMER_SERVICE_PHONE`, `tel:` bağlantısı; <720 yalnız ikon); header alt çizgisi `--color-border-header` (AppHeader ile aynı); `<main id="main">` + slot; sade footer (ana footer'ın alt bölümü gibi: `--color-surface-alt` zemin + 1px `--color-border-blue` üst çizgi, 52×34 Visa / Mastercard çipleri, © eğitim notu, 4 bağlantı — Gizlilik ve KVKK, Kullanım Koşulları, İade Koşulları, Bize Ulaşın; <1600 ortalı 50rem sütun, ≥1600 sola yaslı); zemin `--color-surface-alt`; menü / arama yok | Sayfa kendi `.container-wide` kapsayıcısını ve dikey boşluğunu verir |
| `account` | `<AppHeader>`, `.bg-alt` bant içinde `.container-wide` iki sütun: ≥1200 `17.5rem` sticky `<AccountSidebar>` + `<main id="main">` slot; daha darda tek sütun (sidebar üstte, yatay sekme şeridi); `<AppFooter>` | Slot sütununun zemini yok (açık gri bant) → içerik kartlarını beyaz (`--color-surface`) çizin; kapsayıcı sınıfı kullanmayın |
| `info` | Faz 3 GS-02, Faz 5'te Profilo spotlight / yasal sayfaları gibi **tek sütun**: `<AppHeader>` → `<main id="main" tabindex="-1">` içinde `.container-wide.prose` slot + sonda `.container-wide` `<InfoCardsSection>` → `<AppFooter>`; kırıntı ve "Bu bölümde" listesi yok (Faz 5'te `InfoSidebar` kaldırıldı — Profilo'da yoktur). Dikey ritim `--info-section-space` (X = 3rem / ≥720 4rem / ≥1200 5rem): içerik üstü X, son metin → kartlar 2X, kartlar → footer X. Sayfa meta'sı: `infoHero: true` → üst boşluk kalkar, sayfa en üste `<InfoHero>` koyar (`layout-info__main--hero`); `infoHeroEnd: true` → kahramanla biten sayfada kartlara tek X (`--hero-end`; /member-benefits); `infoCards: false` → kart bandı ve alt boşluk çizilmez (`--no-cards`; rehber detayı — `spotlight` şablonunda kartları sayfa çizer). `main` `overflow-x: clip` (tam genişlik hero yatay kaydırma açmaz, yapışkanlığı bozmaz) | `.prose` kuralları (ul/ol madde işareti, alt çizgili mavi `a`, h2/h3 üst boşluk) **alt bileşenlere sızar** → organizmalar kendi `list-style`/`padding`/`text-decoration` değerlerini verir (`:deep()` sıfırlama). Ortak başlık ve zengin metin stilleri layout'tadır (sayfalar yalnız yapı kurar): `.info-page__header` / `.info-page__title` 36/44 → ≥720 42/56 → ≥1200 64/72 (4rem), `.info-page__section` h2 24/32 → ≥1200 32/40, `.info-page--plain` (garanti / yasal metin) h2'leri kalın paragraf; kahramanlı sayfaların metin / görsel satırları `.info-rows` > `.info-row` (`--reverse`, `--text-first`; <1200 alt alta 16:9 görsel, ≥1200 iki eşit sütun; satır CTA'sı BaseButton `sm-md`). Sayfa `InfoCardsSection` eklemez (tek istisna yukarıdaki `spotlight` rehberler) |

- Tüm layout'larda tek `<main id="main" tabindex="-1">` vardır; sayfalar `<main>` kullanmaz ve tek H1'i kendileri verir.
- `app.vue`: `<NuxtLoadingIndicator color="var(--color-primary)" :height="3" />` + `<PageLoading />` (veri bekleyen sayfa geçişinde spinner), `<NuxtRouteAnnouncer />` (istemci gezinmesinde sayfa başlığını
  ekran okuyuculara duyurur), `<NuxtLayout><NuxtPage /></NuxtLayout>`, 12 global organizma (`NavDrawer`, `SearchOverlay`, `MiniCartDrawer`,
  `LoginModal`, `AddressFormModal`, `InstallmentsModal`, `QuickViewModal`, `ConfirmDialog`, `ToastContainer`, `CookieBanner`, `CompareBar`,
  `BackToTop`) ve `await callOnce('catalog-bootstrap', () => useCatalogStore().bootstrap())`. Faz 5: kök yazı boyutu için
  `useHead({ htmlAttrs: { class: { 'root-fluid': route.meta.fluidRoot === true, 'smooth-scroll': <bağlandıktan sonra> } } })` — sayfa `definePageMeta({ fluidRoot: true })` ile
  akışkan köke (main.css `html.root-fluid`) geçer; sınıf `page:finish`'te güncellenen kök rotadan okunur, SSR HTML'ine yazılır (hidrasyonda sıçrama yok). Faz 3 KAL-01: `CookieBanner` DOM'da `<NuxtLayout>`'tan **önce**
  durur (klavye kullanıcısı karara ilk Tab'larda ulaşır; görsel konumu `position: fixed` ile yine alttadır), diğerleri sayfadan sonra.
- `error.vue`: `defineProps<{ error: NuxtError }>()`; `NuxtLayout name="default"` içinde 404 → `<NotFoundView home-mode="clear-error" />`, diğer kodlar →
  "Bir şeyler ters gitti" (`error.message || error.statusMessage`, geliştirmede ayrıntı) + "Ana sayfaya dön" (`clearError`) + "Sayfayı yenile".
  Nuxt hata durumunda `app.vue` yerine yalnız `error.vue`'yu çizdiği için **global katmanlar, katalog önyüklemesi, `NuxtLoadingIndicator` ve
  `NuxtRouteAnnouncer` error.vue'da da vardır** — `app.vue`'daki liste değişirse ikisi birlikte güncellenir.
- `<div id="teleports">` Nuxt tarafından otomatik eklenir; modal/çekmeceler `<Teleport to="#teleports">` kullanır.

## 15. Sayfa envanteri (54 sayfa dosyası) ve render modları

| Rota | Dosya | Layout | Render | Middleware | Veri / not |
|---|---|---|---|---|---|
| `/` | `pages/index.vue` | default | **SSR** | — | `home-banners-hero/feature/promo` (hero'da yalnız ilk `home-hero` banner'ı — Profilo'da tek sabit görsel), `home-campaigns-active` (`/campaigns?active=true&list=home&limit=12`), `home-categories` (`/categories?home=true`); bölüm sırası HeroBanner → CampaignSlider → CategoryShowcase → FeatureSlider → PromoBlock → `InfoCardsSection padded`. Faz 5'te "Sizin için seçtiklerimiz" ürün rafı (`home-recommended`) kaldırıldı (Profilo ana sayfasında ürün rafı yok); görünmez H1; WebSite JSON-LD; bölüm bazında hata toleransı |
| `/category/:slug` | `pages/category/[slug].vue` | default | **SSR** | — | `category-<slug>` → `categories/:slug` + `useProducts` (`category-products`, lazy; filtre/sıralama/yüklenen sayfa URL'den — `listingQuery(12)`); API 404 → `createError` 404. Faz 5 yerleşim: CategoryHeader → FilterBar (sabitlenen çubuk) → ProductGrid → `ListingLoadMore` ("N / M ürün görüntülüyorsunuz." + "Daha fazla görüntüle") → `category.features` varsa dönüşümlü `MediaTextRow` `card` satırları (kartlar arası 48 / 64 / 80px; <1200 sayfa kabından bir pay daha içeride) → bilgi kartları; `category.promo` ProductGrid'e geçer; üstte breadcrumb yok — yol `useFooterBreadcrumb` ile footer'da (Ana Sayfa / Ürünler / …); BreadcrumbList JSON-LD (`category-breadcrumb-jsonld`) sayfada kalır; canonical taban yol |
| `/product/:id` | `pages/product/[id].vue` | default | **SSR** | — | `useProduct(id)`; `product-similar-<id>` (`/products/:id/similar?limit=8`) ve `product-care-products` (`/products?category=temizlik-bakim&limit=24` — `CARE_FETCH_LIMIT`; istemcide ürünün kategorisine uygun olanlar `CARE_FEATURES_BY_CATEGORY` ile seçilir, taze saklama kitleri elenir, en çok 8) `lazy`. Sıra: ProductHeading → ProductGallery → ProductBuyBox, StickyProductBar, ProductInfoSections (`#after-specs` yuvasında "Benzer ürünler"), "Temizlik ve Bakım Ürünleri" (`comparable=false`), ReviewSection; kaydırıcılar `sizing="swiper"`, kart sayısına göre: sığmıyorsa sonrakinin ucu görünür (1.1 / 2.15), sığıyorsa 1 / 2; ≥1200 3. Profilo'daki "Aksesuarlar" ve eski "son bakılanlar" rafı yok (ziyaret `catalog.addRecentlyViewed` ile kaydedilir, arama katmanında listelenir); yorumlar istemcide; Product + BreadcrumbList JSON-LD |
| `/products` | `pages/products/index.vue` | default | **SSR** | — | Tüm ürünler (`all-products`; filtre/sıralama/yüklenen sayfa URL'den); `CategoryHeader`'a "Tüm Ürünler" sentetik `CategoryDetail`; FilterBar + ProductGrid + `ListingLoadMore`; yol footer'da (Ana Sayfa / Tüm Ürünler) |
| `/search` | `pages/search.vue` | default | **SSR** | — | `search?q=` (+ filtreler, yüklenen sayfa); terim 1–100 karakter (tek harfle de aranır) — boş ya da yalnız boşluktan oluşan `q`'da istek yok (boş durum: "Aramak istediğiniz ürünü yazın" + "En çok arananlar"); API 400'ü (ör. doğrudan URL'den gelen 100 karakterden uzun terim) "Bu terimle arama yapılamıyor" + API mesajı ile gösterilir. Boş ya da reddedilen terimde H1 ve sayfa başlığı nötr "Ürün arama"dır (sonuç sayısı yazılmaz; açıklama "Profilo ürünleri arasında arama yapın."). Arama kutuları 100 karakterle sınırlıdır (`SearchBar` `maxlength`). Faz 5 Profilo görünümü: beyaz başlık bandı (H1 "N sonuç {terim}" + tek "Ürünler (N)" sekmesi), açık mavi-gri bantta h2 "N eşleşen ürün" + FilterBar + ProductGrid + `ListingLoadMore`; sonuç varken sayfa içi arama kutusu ve kategori çipleri gizli (sayfa içi kutudan aranınca kutu gizlenir → sonuç sayısı belli olunca odak H1'e — `tabindex="-1"` — taşınır; yeni terim yüklenirken H1 önceki terimin sayısını değil "“q” aranıyor…" gösterir: yanıtın `meta.query` değeri terimle karşılaştırılır); boş terimde "En çok arananlar" (`POPULAR_SEARCHES`); sonuç yoksa yalnız H1 "Sonuç bulunamadı: {terim}" + tek satır ipucu, ardından bilgi kartları; breadcrumb yok (footer'da da); **noindex** (ince/sınırsız sorgu sayfaları) |
| `/brand/:slug` | `pages/brand/[slug].vue` | default | **SSR** | — | `brands/:slug` + `products?brand=` (`brand-products`); BrandHero → `brand.features` varsa dönüşümlü `MediaTextRow` satırları → FilterBar + ProductGrid + `ListingLoadMore` → "Diğer seriler" → bilgi kartları; yol footer'da (Ana Sayfa / Seriler / seri adı); 404 → `createError` |
| `/campaigns` | `pages/campaigns/index.vue` | default | **SSR** | — | `campaigns-hero` (`/banners?placement=campaigns-hero`; HeroBanner `heading-level="none"` `content-align="right"`), `campaigns-list` (`/campaigns?active=true&list=campaigns&limit=48`; satır sırası `listing.campaigns`); H1 "Kampanyalar" + dönüşümlü `CampaignCard` satırları (row / row-reverse) + `InfoCardsSection padded`. Faz 5'te kanal filtresi, açıklama paragrafı, kırıntı ve "sona eren kampanyalar" bölümü kaldırıldı (Profilo'da yok); BreadcrumbList JSON-LD kalır |
| `/campaigns/:slug` | `pages/campaigns/[slug].vue` | default | **SSR** | — | `campaign-<slug>` + `useProducts` (`campaign-products`; filtre/sıralama/yüklenen sayfa URL'den). Faz 5 (Profilo kampanya listeleme düzeni, açık mavi-gri sayfa): H1 → sona erdiyse AlertBox "Bu kampanya sona erdi" → "Toplam N Ürün" → FilterBar → `ProductGrid` 3 sütun → `ListingLoadMore` → kampanya koşulları satırı (`/images/campaigns/kampanya-kosullari.webp` dekoratif megafon görseli, 651×448, mobilde 4:3 `cover` + "Kampanya koşulları" başlığı + koşullar tek paragrafta 16/24, en çok 30 satır) → bilgi kartları; yol footer'da (Ana Sayfa / Ürünler / Kampanyalar / başlık); BreadcrumbList JSON-LD; SEO başlığı " \| Profilo" ekiyle 65 karakteri aşmayacak biçimde kısaltılır (`utils/seo.ts` `pickSeoTitle` + `truncateAtWord`); 404 → `createError` |
| `/stores` | `pages/stores.vue` | default | **SSR** | — | `useStoreSearch` (`stores?city=&q=&page=&limit=6`). Faz 5 Profilo bayi bulucu: <720 kenardan kenara alanlar (H1 "Konum" görünmez) + liste + sayfalama; ≥720 ekran yüksekliğinde iki sütun — solda 448px panel (H1 "Konum", `StoreLocator`; tablette 416px, ≥1024 448px — §6 "Kırılımlar" istisnası), sağda harita notu alanı (gerçek harita yok); filtre → `replace` (sayfa 1), sayfa → `push`; `InfoCardsSection padded` |
| `/service-centers` | `pages/service-centers.vue` | info | **SSR** | — | Faz 6 Yetkili Servisler: `infoHero: true` → `InfoHero` (`hero-servis-hizmetleri.webp`) → giriş + servis talebi / çağrı merkezi düğmeleri → `useStoreSearch({ service: 'Teknik Servis' })` + `StoreLocator kind="service-center"` (sayfa genişliğinde; liste 1 / 2 / 3 sütun kart); kurgusal bilgi notu |
| `/press` | `pages/press.vue` | info | **SSR** | — | Faz 6 Basın Bültenleri: `press?from=&to=&page=&limit=6`; aralık ve sayfa URL'de (`push`), bozuk değerler yok sayılır (400 dönecek istek atılmaz); canonical hep `/press`; H1 altında metinlerin örnek olduğu yazar |
| `/about` | `pages/about.vue` | info | **SSG** | — | statik (Tarihçemiz); `infoHero: true` → `InfoHero` (`/images/banners/hero-hakkimizda.webp`, 1600×620, alt "Tarihçe") + 3 dönüşümlü `.info-row` metin–görsel satırı (`/images/info/hakkimizda-profilo.webp`, `hakkimizda-uretim.webp`, `hakkimizda-dayanikli.webp`; 700×394, 16:9 kutuda `cover`, tembel). Faz 5'te kırıntı, zaman çizelgesi, değer kartları ve not kutusu kaldırıldı |
| `/faq` | `pages/faq.vue` | info | **SSG** | — | `info-faq` → `/faq` (build anında) + FAQPage JSON-LD; H1 + arama + gruplar (`FaqAccordion`); kırıntı, giriş ve iletişim kutusu yok (Faz 5) |
| `/contact` | `pages/contact.vue` | info | **SSG** | — | statik + `ContactForm` (istemcide POST); `infoHero: true` → `InfoHero` (`/images/banners/hero-iletisim.webp`, 1600×620, dekoratif `alt=""`) + 3 `.info-row` satırı (çağrı merkezi — "Onarım randevusu alın" → `/services#servis-talebi`; kişisel veri başvuruları → `?subject=privacy#iletisim-formu`; yetkili satıcılık → `/applications/dealer`; satır CTA'ları BaseButton `sm-md`; görseller açık gri ikon panelleri — `info/cagri-merkezi.webp` (1–2), `info/yetkili-satici-basvuru.webp` (3)) + "Bize yazın" formu (`#iletisim-formu`). Aynı sayfaya giden KVKK başvurusu bağlantısı `aria-current="false"` (§16.5). Faz 5'te kırıntı ve çalışma saatleri tablosu kaldırıldı |
| `/privacy` | `pages/privacy.vue` | info | **SSG** | — | statik (KVKK + çerez; "Çerez tercihlerimi değiştir" — sabit `id="privacy-consent-change"`: kararı sıfırlar, CookieBanner yeniden açılıp odağı alır; düğme `v-if` ile kalkar ve karar verilince yeniden oluşur, bant odağı bu id'yle yeni düğmeye döndürür; arada görünen "henüz tercih yok" metni `role="status"` ile duyurulur, §17.3) |
| `/returns` | `pages/returns.vue` | info | **SSG** | — | statik |
| `/terms` | `pages/terms.vue` | info | **SSG** | — | statik |
| `/shipping` | `pages/shipping.vue` | info | **SSG** | — | `/shipping-methods` (build anında); boş yanıtta `EmptyState` "Teslimat yöntemi bulunamadı" → `/contact?subject=orders` (Faz 3 UYUM-05) |
| `/payment-options` | `pages/payment-options.vue` | info | **SSG** | — | statik; H1 + "Ödeme" ve "3D Secure" zengin metin bölümleri. Faz 5'te kart logoları, yöntem kartları, örnek taksit tablosu (`/installments?amount=20000`) ve uyarı kutusu kaldırıldı (taksitler ürün sayfasındaki taksit penceresinde ve `PaymentForm`'da) |
| `/warranty` | `pages/warranty.vue` | info | **SSG** | — | statik; H1 + tek zengin metin akışı (`info-page--plain`; bağlantılar `/buying-guides`, `/services`, `/contact?subject=warranty`). Faz 5'te kırıntı, kartlar, süre tablosu ve düğme satırı kaldırıldı |
| `/customer-service` | `pages/customer-service.vue` | default | **SSG** | — | statik; Faz 5 Profilo "services" düzeni (kahraman, kırıntı ve bilgi kartları yok): H1 + `ServiceTileGrid` "Kategoriler" 12 görselli karo (2 / 3 / 4 sütun; ilk 8 görünür, "Daha fazla göster" / "Daha az göster" `aria-expanded`; `/contact`, `/services`, `/manuals`, `/faq`, `/product-label`, `/services#servis-talebi`, `/applications/service-center`, `/spotlight/ek-garanti` …) + `TeaserRows` 3 yatay tanıtım satırı (satırın tamamı bağlantı, "Ayrıntılı Bilgi" `sm-md`; `/contact`, `/products`, `/campaigns`) |
| `/member-benefits` | `pages/member-benefits.vue` | info | **SSG** | — | statik (Faz 4; Faz 5 Profilo "mybenefits" düzeni); `infoHero` + `infoHeroEnd` → iki `InfoHero capped` (ikisi de `/images/banners/hero-benim-profilom.webp`; ilki sol altta "Üye ol" kutusu + turuncu "Oturum açın veya hesap oluşturun" → `/login`, BaseButton `responsive`; ikincisi `title-tag="h2"`, kutu dikeyde ortada); arada açık mavi-gri bant: ürün kaydı kartı ("Yeni bir ürün ekle" → `/account/products`, 5 onay maddesi) + 6 avantaj kartı (1 / 2 / 3 sütun). SSG HTML'i misafir; hidrasyondan sonra `useHydrated() && auth.isLoggedIn` → "Hesabıma git" `/account` |
| `/after-sales-terms` | `pages/after-sales-terms.vue` | info | **SSG** | — | statik (Faz 4); H1 + 12 bölüm (`info-page--plain`, ara başlıklar kalın paragraf; kimlikler korunur — ör. `#uyusmazlik`), tanımlar `dl`. Faz 5'te "Bu sayfada" listesi, kartlar ve uyarı kutuları kaldırıldı |
| `/customer-satisfaction` | `pages/customer-satisfaction.vue` | info | **SSG** | — | statik (Faz 4); H1 "B/S/H Müşteri Memnuniyeti Politikası" + ilkeler listesi, numaralı talep süreci, taahhüt tablosu (`info-table--stack`; süreler `/contact`, `/warranty`, `/returns`, `/privacy` ile tutarlı), iletişim kanalları. Faz 5'te kartlar ve "Bu sayfada" listesi kaldırıldı |
| `/product-security` | `pages/product-security.vue` | info | **SSG** | — | statik (Faz 4); sorumlu açıklama politikası: H1 + 7 bölüm, süreç/hedef süre tablosu; e-posta `guvenlik@profiloklon.example` (kurgusal). Faz 5'te "Bu sayfada" listesi kaldırıldı |
| `/buying-guides` | `pages/buying-guides/index.vue` | info | **SSG** | — | Faz 4; Faz 5 Profilo listesi: `infoHero: true` → `InfoHero` (`/images/banners/hero-satin-alma-rehberleri.webp`; kırpım `--guides-hero-x`) → giriş (H1 ölçeğinde h2 + kısa açıklama) → 13 `GuideCard` satırı (veriden `cardTitle` / `intro` / `cardCta`; <1200 alt alta, ≥1200 dönüşümlü iki sütun); `buying-guides` → `/guides`; yükleniyor iskeleti / `ErrorState` + yeniden dene (hata görünümü `noindex`) / `EmptyState`. Kırıntı, rehber sayısı, "Her rehberde neler var?" kartları, yardım ve not kutuları kaldırıldı |
| `/buying-guides/:slug` | `pages/buying-guides/[slug].vue` | info | **SSG** | — | Faz 4; Faz 6'da bölümleri organizmalara ayrıldı (GuideSectionBlock, GuideTabBar, GuideChecklist, GuideRelated, GuideServiceStrip; sayfa veri, SEO ve sıralamayı tutar). Faz 5 Profilo'nun iki rehber şablonu, seçim veriden (`guide.template`). **`spotlight`** (5 rehber): `InfoHero` (rehberin `banner`'ı, sol altta beyaz h1 kutusu) → giriş → bölüm çubuğu (GuideTabBar: `TabNav` `segment`; tam genişlik, kompakt header'ın altına yapışır — `top: var(--header-height-compact)`, `--z-sticky` — ve kartların sonunda bırakır; okunan bölüm yalnız istemcide kaydırmayla: üst kenarı, sekmeye tıklanınca oturacağı çizgiyi geçmiş son bölüm) → 1304px genişlikte bölümler (`.info-row` ölçüleri: koyu 24/32 → ≥1200 32/40 başlık, bölümler arası 32 / 64 / 80px, ≥1200 616 + 640px satır; tablosuz ve ipuçsuz satırda bağlantılar metin sütununda; `level: 'group'` 36/44 → 42/56 → 64/72 h2, `sub` h3; `bullets` turuncu noktalı) → kontrol listesi → ilgili ürünler → `teasers` (`FeatureSlider`, "Keşfedin" düğmeli üç kart) → `InfoCardsSection` (sayfa çizer); `introTitle: null` olan iki rehberde (ankastre / solo farkı, SSS) giriş ve çubuk yoktur; akışkan kök (`useHead` → `root-fluid`). **`classic`** (öbür 8; `infoCards: false`; akışkan kök yok — her genişlikte 16px): 1050px ortalı sütun, mavi h1 → doğal oranında tam genişlik banner (klima rehberinde liste bannerı) → giriş (h2 + `intro`) → `GuideToc` (gri düğme görünümlü bağlantı listesi; erişilebilir adı "Bu rehberde", `tocTitle` olan rehberde görünür başlık; Profilo'daki gibi okunan bölüm vurgulanmaz) → mavi h2 bölümler (görselli bölüm metin + görsel satırı, ilk görsel `firstMediaSide` tarafında; çok görselde kaydırıcı — slaytları `role="group"` + `aria-roledescription="slayt"` taşıyan `div`'ler, liste öğesi değil; tablolar kendi kabında yatay kayar; ipuçları, ilgili sayfa bağlantıları) → kontrol listesi → "Bu rehberle ilgili ürünler" `ProductCarousel` (`buying-guide-products-<kategori>` → `/products?category=<categorySlug>&limit=8`, `server: false`; `categorySlug: null` rehberlerde istek ve bölüm yok) → 3 "diğer rehber" kartı (`buying-guide-others`, lazy, yalnız `classic`'te istenir, `pickOtherGuides`) → 3'lü servis yönlendirme şeridi. `buying-guide-<slug>` → `/guides/:slug` (API 404 → fatal `createError` 404 "Rehber bulunamadı"; diğer hatada `ErrorState` + yeniden dene, `noindex`). İki şablonda da görünür Breadcrumb, okuma süresi / tarih satırı ve yapışkan yan içindekiler yok (bu satırı biçimlendiren `formatGuideDate` / `formatGuideReadingTime` ve ay adları dizisi Faz 5 sonunda `utils/guide.ts`'ten ve testlerinden silindi; `readingMinutes` / `updatedAt` veride ve API yanıtında kalır, `updatedAt` Article JSON-LD'nin `dateModified` değeridir); Article + BreadcrumbList JSON-LD (`guide-article-jsonld`, `guide-breadcrumb-jsonld`). Prerender rotaları `guides.json` slug'larından (`nuxt.config`) |
| `/services` | `pages/services.vue` | info | **SSG** | — | Faz 4 Servis Hizmetlerimiz; Faz 5 Profilo spotlight düzeni: `infoHero: true` → `InfoHero` (`/images/banners/hero-servis-hizmetleri.webp`, Profilo "Yetkili Servis" bannerı 2800×1085, `box-position="end"`) → giriş (h2 + 5 madde + "Size en yakın yetkili servis" → `/stores`, `sm-md`) → 11 servis ayrıcalığı kartı (SliderTrack 1 / 2 / 3 + kaydırma çubuğu; oklar sağ üstte `CarouselControls`; üç kartta `sm-md-wide` CTA; bölümün adı görünmez h2 "Servis ayrıcalıklarımız", kaydırıcı bölgesi "Servis ayrıcalıklarımız kaydırıcısı") → `#servis-talebi` "Servis talebi oluşturun" + `ServiceRequestForm` (istemcide `POST /api/service-requests`; `?type=installation\|repair\|maintenance` talep türünü seçer, `?model=` ürün modelini yazar). Faz 5'te kırıntı, "Hizmetlerimiz" InfoCard ızgarası, "Nasıl işler?" adımları ve "Sık sorulanlar" kaldırıldı. Tarihe bağlı her şey (`min`/`max`, "En erken") `onMounted` sonrası → SSG çıktısı deterministik |
| `/repair` | `pages/repair.vue` | default | **SSG** | — | Faz 4 Onarım Takibi; Faz 5 Profilo "repair" düzeni (kahraman, kırıntı ve bilgi kartları yok): H1 + açıklama → "Hangi ev aletiniz…" + "Ev Aletleri" karosu (→ `/services?type=repair#servis-talebi`) → `RepairStatusLookup` (`heading-level` 3; istemcide `POST /api/service-requests/lookup`; kişisel veri URL'ye yazılmaz, `/services`'te oluşturulan numara `useState` ile taşınır) → "Sıkça Sorulan Sorular" (`AccordionItem`) → "Yararlı bağlantılar" karoları (1 / 2 / ≥1600 4 sütun) |
| `/spotlight/:slug` | `pages/spotlight/[slug].vue` | info | **SSG** | — | Faz 6: Profilo'nun menü ve footer'daki 56 içerik sayfası (Öne Çıkanlar, Profilo Dünyası, teknik destek, bakım ipuçları, ürün grupları) tek şablonda; `spotlight-<slug>` → `/spotlights/:slug`. `hero` varsa InfoHero (h1 beyaz kutuda; <1200 kırpma `heroPosition`'a göre), yoksa düz h1; giriş → `SpotlightContent` → not. Bilinmeyen slug → 404. Görünür kırıntı yok, BreadcrumbList JSON-LD var |
| `/applications/:type` | `pages/applications/[type].vue` | default | **SSG** | — | Faz 6 başvuru formları: `service-center` ve `dealer`; başlık ve meta `utils/application.ts` → `APPLICATION_META`; `ApplicationForm`. Bilinmeyen tür → 404 |
| `/btu-calculator` | `pages/btu-calculator.vue` | info | **SSG** | — | Faz 6 BTU Hesaplama Asistanı; veri çekmez: H1 + giriş → `BtuCalculator` → "BTU nedir?", "Doğru kapasite neden önemli?", "Hesabı neler etkiler?", "Sırada ne var?". Hesap `utils/btu.ts`: m² × 450 BTU/h (klima rehberindeki tabloyla uyumlu) × güneş × yalıtım ± kişi, yüzlüğe yuvarlanır; karşılayan en küçük kapasite önerilir |
| `/manuals` | `pages/manuals.vue` | info | **SSG** | — | Faz 6 Kullanım Kılavuzları (`infoHeroEnd`): `ModelLookup` → bulunan ürünün `DocumentCard` listesi (belgeler demo: ürün sayfasındaki bilgilendirme toast'ı) + etiket bağlantısı → tam genişlik "Yararlı bağlantılar" bandı |
| `/product-label` | `pages/product-label.vue` | info | **SSG** | — | Faz 6 Ürün Etiketi Sorgulama: `ModelLookup` → `BaseEnergyLabel lg` + etiketteki teknik değerler (`pickLabelSpecs` → `SpecGrid`) + kılavuz bağlantısı; enerji sınıfı olmayan üründe bilgi kutusu |
| `/cart` | `pages/cart.vue` | default | **CSR** | — | cart store. Boş sepet (Faz 5 Profilo): bilgi kutusu + "Alışveriş sepetinizde ürün bulunmamaktadır." (düğme yok; kendi işaretlemesi) + `InfoCardsSection padded`; "Size önerilenler" yalnız dolu sepette (`cart-recommended` → `/products?sort=recommended&limit=10`, `server: false`, sepet dolu yüklendiğinde bir kez; sepettekiler hariç). Ekmek kırıntısı yok; H1 "N ürün alışveriş sepetinizde"; uyarı kutusu beyaz zemin + turuncu şerit + `alert-circle` + "Önemli Uyarı:" (Faz 3 GS-15) |
| `/checkout` | `pages/checkout.vue` (+ `<NuxtPage>`) | checkout | **CSR** | auth, cart-not-empty (alt rotalara da) | Tek H1 "Siparişinizi tamamlayın" (sağında "Sepete dön"; dar ekranda altında) + StepIndicator + `CheckoutSummary show-items`. Faz 5 (`fluidRoot`): Profilo sepet sayfasıyla aynı ritim — üst/alt iç boşluk 3 / 4 / 5rem, bölümler arası 1 / 1.25 / 1.5rem, başlık 24/32 → 28/36 → 32/40; ≥1200 `minmax(0, 1fr) 28rem` ızgara |
| `/checkout` (index) | `pages/checkout/index.vue` | ↑ | CSR | ↑ | `definePageMeta({ redirect: '/checkout/address' })`; yalnız yönlendirdiği için `useSeo` çağırmaz (tek istisna; CSR kuralı `X-Robots-Tag: noindex, nofollow` gönderir) |
| `/checkout/address` | `pages/checkout/address.vue` | ↑ | CSR | + checkout-step | `useAddresses` (yükleme engellemez); adres yoksa satır içi `AddressForm` (değerleri `auth.waitForProfile()` sonrası; kaydetme hatası formda kalır, yalnız LİSTE hatası ErrorState); fatura adresi aynı/ayrı. Başlık "Teslimat adresi (1/3) – Güvenli Ödeme" |
| `/checkout/shipping` | `pages/checkout/shipping.vue` | ↑ | CSR | + checkout-step | `/shipping-methods` → `ShippingOptionCard`. Başlık "Teslimat seçenekleri (2/3) – Güvenli Ödeme" |
| `/checkout/payment` | `pages/checkout/payment.vue` | ↑ | CSR | + checkout-step | `PaymentForm` → `checkout.placeOrder` → `/order-confirmation/<id>`. Başlık "Ödeme bilgileri (3/3) – Güvenli Ödeme" |
| `/order-confirmation/:id` | `pages/order-confirmation/[id].vue` | checkout | **CSR** | auth | Ödeme sonrası `checkout.lastOrder` (bellek, aynı id + uid); yenilemede `useOrders().getById`; başkasının/olmayan sipariş → EmptyState. İskelet ≥ ekran yüksekliği (alt bilgi kaymaz, CLS). Faz 5: `fluidRoot`, ödeme sayfasıyla aynı dikey ritim |
| `/login` | `pages/login.vue` | auth | **CSR** | guest | H1 "Kaydolun veya giriş yapın" (Faz 5) + `LoginForm` (+ `?redirect=` → `resolveSafeRedirect`) |
| `/register` | `pages/register.vue` | auth | **CSR** | guest | `RegisterForm` |
| `/forgot-password` | `pages/forgot-password.vue` | auth | **CSR** | guest | `ForgotPasswordForm` |
| `/account` | `pages/account.vue` (+ `<NuxtPage>`) | account | **CSR** | auth (alt rotalara da) | `<NuxtPage />`; Faz 5'te Breadcrumb kaldırıldı (Profilo'da hesap sayfalarında yol yok; konumu AccountSidebar'daki etkin öğe gösterir) |
| `/account` (index) | `pages/account/index.vue` | ↑ | CSR | ↑ | Profilim: 3 özet kartı + `ProfileForm` + şifre sıfırlama |
| `/account/orders` | `pages/account/orders/index.vue` | ↑ | CSR | ↑ | `useOrders` + durum sekmeleri (Tümü / Devam eden / Tamamlanan / İptal) |
| `/account/orders/:id` | `pages/account/orders/[id].vue` | ↑ | CSR | ↑ | `getById` → `OrderDetail` |
| `/account/products` | `pages/account/products.vue` | ↑ | CSR | ↑ | Faz 6 Ürünlerim (Profilo "ürün kaydı"): `useRegisteredProducts` + `ProductRegistrationForm` + `RegisteredProductCard` listesi; silme `ui.confirm()` ile. Kayıt kullanıcı belgesinde tutulur (§9.1) |
| `/account/addresses` | `pages/account/addresses.vue` | ↑ | CSR | ↑ | `useAddresses` + `AddressFormModal` |
| `/account/favorites` | `pages/account/favorites.vue` | ↑ | CSR | ↑ | `account-favorites-<ids>` → `/products?ids=…&limit=48`; `ProductGrid heading-level=2` |
| `/account/reviews` | `pages/account/reviews.vue` | ↑ | CSR | ↑ | `useReviews().loadMine()`; `ReviewItem can-edit :show-helpful="false"` + satır içi `ReviewForm` |
| `/compare` | `pages/compare.vue` | default | **CSR** | — | compare store + `/products/:id` (her biri, 404 olan çıkarılır); noindex |
| `/*` (404) | `pages/[...slug].vue` | default | SSR | — | `NotFoundView` + `setResponseStatus(event, 404)` + noindex |
| hata | `error.vue` | (NuxtLayout default) | — | — | 404 → `NotFoundView home-mode="clear-error"`, diğerleri genel hata görünümü |

**Sayfa meta'sı:** `fluidRoot: true` (akışkan kök, §14 `app.vue`) — `/`, `/campaigns`, `/cart`, `/checkout` (alt rotaları dahil),
`/order-confirmation/:id`, `/customer-service`, `/repair`, `/about`, `/contact`, `/services`, `/buying-guides` ve metin sayfaları (`/faq`, `/privacy`,
`/returns`, `/terms`, `/shipping`, `/payment-options`, `/warranty`, `/after-sales-terms`, `/customer-satisfaction`, `/product-security`), Faz 6'da
`/service-centers`, `/press`, `/spotlight/:slug`, `/applications/:type`, `/btu-calculator`, `/manuals`, `/product-label`; listeleme ve
ürün sayfaları, `/member-benefits` ve `classic` rehber detayı sabit kökte kalır (`spotlight` rehber aynı sınıfı `useHead` ile ekler). info layout bayrakları: `infoHero` (/about, /contact, /services,
/service-centers, /buying-guides, /member-benefits), `infoHeroEnd` (/member-benefits, /manuals), `infoCards: false` (rehber detayı).

Render modları `nuxt.config.ts` `routeRules`'tadır: varsayılan `'/**': { ssr: true }` (ayrıca beyan edilmeyen her yol SSR — ör. `[...slug]`
404 yakalayıcı; Nitro kuralları özelden genele birleştirir, SSG/CSR kuralları bu varsayılanı ezer), **SSR** 11 açık kural (`/`, `/products`,
`/category/**`, `/product/**`, `/search`, `/brand/**`, `/campaigns`, `/campaigns/**`, `/stores`, `/service-centers`, `/press`), **SSG 22 sayfa + 13 rehber
detayı + 56 içerik sayfası** (`STATIC_PAGES` → `prerender: true`: `/about`, `/faq`,
`/contact`, `/privacy`, `/returns`, `/terms`, `/shipping`, `/payment-options`, `/warranty`, `/customer-service`, `/services`, `/repair`,
`/member-benefits`, `/after-sales-terms`, `/customer-satisfaction`, `/product-security`, `/buying-guides`, `/manuals`, `/product-label`, `/btu-calculator`,
`/applications/service-center`, `/applications/dealer`; ayrıca `'/buying-guides/**'` ve `'/spotlight/**'` → `prerender: true` — adresleri `slugRoutes()`
`server-api/data/guides.json` ve `spotlights.json`'daki `slug` alanlarından okur), **CSR** 10 kural (`privateCsr()` = `ssr: false` + yanıt başlığı
`X-Robots-Tag: noindex, nofollow`: `/cart`, `/checkout`, `/checkout/**`, `/order-confirmation/**`, `/account`, `/account/**`, `/login`, `/register`,
`/forgot-password`, `/compare`). robots.txt ve site haritası bu kurallardan türetilir (§12).

**Prerender yapılandırması — `nitro.prerender` (Faz 4 sonu düzeltmesi):** `routes: [...slugRoutes(rehberler), ...slugRoutes(içerik sayfaları), '/robots.txt', '/sitemap.xml']`
(bağlantıyla bulunamayan statik çıktılar) ve `ignore: [(path) => path.includes('?')]` (sorgulu bağlantılar aynı yolun kopyasıdır: statik dosya
sunucusu sorguyu yok sayar, sayfalar sorguyu istemcide uygular; atlanmazsa aynı yolun varyantları eşzamanlı işlenir ve Windows'ta Nitro'nun
`.nuxt/cache/nitro/prerender` yük önbelleğine aynı anahtarla yazım EPERM rename hatası verir). **Neden `nitro.prerender`:** ayarlar önceden üst
düzey `prerender` anahtarındaydı. Nuxt 3.21'in kendi şeması (`node_modules/nuxt/node_modules/@nuxt/schema` 3.21.11) bu anahtarı tanımaz — anahtar
Nuxt 4 / `@nuxt/schema` 4.x'e aittir ve o sırada kurulu `@nuxt/test-utils` (kullanılmadığı için Faz 6'da kaldırıldı) ile `@nuxt/cli`'nin
`node_modules`'a kaldırdığı `@nuxt/schema` 4.7.1 yüzünden geçerli görünüyordu — ve sessizce yok sayılıyordu: `?` kuralı hiç uygulanmamış, önceki başarılı `generate` şans eseri olmuştu. Faz 4'ün sorgulu
bağlantılarıyla (`/services?type=…`, rehberlerdeki `/category/…?…` filtre bağlantıları, `/search?q=…`, `/contact?subject=…`) `nuxt generate`
9 × 500 ile düşüyordu. Taşımadan sonra: `npm run build` **184 rota** prerender eder (91 sayfa — 22 statik + 13 rehber detayı + 56 içerik sayfası — ×
HTML + `_payload.json`, artı `/robots.txt` ve `/sitemap.xml`; Faz 4 sonunda 44, Faz 5 sonunda 62 idi; rehber detayları ve bu iki dosya artık
`nuxt build`'de de gerçekten üretilir);
`npm run generate` **543 rota** (Faz 4 sonunda 398, Faz 5 sonunda 416), 0 hata, işlenen sorgulu rota 0.

Faz 4'te 8 sayfa dosyası eklendi (38 → 46): `/buying-guides` + `/buying-guides/:slug` (Faz 4'te 4 rehber; Faz 5'te Profilo'daki gibi 13), `/services`, `/repair`, `/member-benefits`,
`/after-sales-terms`, `/customer-satisfaction`, `/product-security` — hedef sitenin önceden klonlanmamış sayfaları (Satın alma rehberleri, Servis
hizmetleri, Onarım takibi, Üyelik avantajları, Satış sonrası hizmetler hüküm ve koşulları, Müşteri memnuniyeti politikası, Ürün güvenlik açığı
bildirimi); hedefteki "Garanti" mevcut `/warranty`'ye eşlenir.

Faz 6'da 8 sayfa dosyası daha eklendi (46 → 54): `/spotlight/:slug` (56 içerik sayfası: öne çıkanlar, destek ve Profilo Dünyası yazıları, ürün grubu
tanıtımları), `/press`, `/service-centers`, `/applications/:type` (yetkili servis / yetkili satıcı başvurusu), `/btu-calculator`, `/manuals`,
`/product-label`, `/account/products` (ürün kaydı). Böylece ürün kategorileri dışında, hedef sitenin üst menüsündeki ve altbilgisindeki her bağlantının klonda bir
karşılığı vardır (katalogda olmayan ürün grupları: README §15).
Faz 4'te bilinçli olarak yapılmayan iki sayfa da içerik sayfası olarak eklendi: `/spotlight/sorumlu-firma` (gerçek künye yerine projenin niteliğini
anlatır) ve `/spotlight/katalog-ve-brosurler` (PDF yok; belgelerin nerede bulunduğunu anlatır).

Dinamik/iç içe rotalar: `category/[slug]`, `product/[id]`, `brand/[slug]`, `campaigns/[slug]`, `buying-guides/[slug]`, `spotlight/[slug]`,
`applications/[type]`, `order-confirmation/[id]`, `account/orders/[id]`, `[...slug]`; iç içe: `checkout/*` (4 alt sayfa), `account/*` (7 alt sayfa).

## 16. Kalite kuralları

1. **SEO:** Her herkese açık sayfa `useSeo({ title, description, image?, path })` çağırır (title kalıbı `"<Başlık> | Profilo"`).
   CSR/hesap sayfaları `noindex: true`. Ürün sayfası ek olarak `application/ld+json` Product şeması ekler.
2. **Durumlar:** Veri çeken her sayfa/bölüm üç durumu da gösterir: yükleniyor (skeleton/spinner), hata (`ErrorState` + yeniden dene;
   deneme sürerken `loading` ile düğme meşgul), boş (`EmptyState`). Bulunamayan kaynak → `throw createError({ statusCode: 404, statusMessage: 'Not Found', message: '<Türkçe açıklama>', fatal: true })`.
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
   taşır — vue-router tam eşleşmesi sorguyu ve çapayı yok saydığı için aksi hâlde "geçerli sayfa" duyurulur. Faz 5'te bu bağlantılar
   `/contact`'taki KVKK başvurusu bağlantısıdır (`?subject=privacy#iletisim-formu`);
   `/services` giriş CTA'sı ve "Hizmetlerimiz" kartları kaldırıldı. `InfoCard :same-page` mekanizması korunur (şu an kullanan sayfa yok).
   **Sınırdaki denetimler odakta kalır (Faz 5 sonu):** kullanıcı etkinleştirirken sınıra varan düğmeler — kaydırıcı / galeri okları
   (CarouselControls, SliderTrack, ProductGallery), adet −/+ (CartLineItem, QuantitySelector), sayfalama okları (Pagination) — yerel
   `disabled` yerine `aria-disabled="true"` alır ve sınırda tıklamayı yok sayar; Chrome odaktaki öğe `disabled` olunca odağı `<body>`'ye
   düşürüyordu. Yerel `disabled` yalnız bileşenin tamamını kilitleyen `disabled` prop'larında ve CarouselControls'ün iki yönde de
   kaydırılacak içerik olmayan kullanılamaz durumunda kalır (§13.1 BaseIconButton notu).
   Kaydırıcılar tek ada sahip bölge taşır: dış `<section>` başlığın adını, içteki SliderTrack bölgesi "<başlık> kaydırıcısı" adını alır
   (ProductCarousel, CampaignSlider, FeatureSlider, CategoryHeader, `/services`) — iç içe aynı adlı iki bölge oluşmaz (axe `landmark-unique`).
   Kendini DOM'dan kaldıran düğmeden sonra odak kalıcı bir öğeye taşınır (StoreLocator temizleme düğmeleri → "Konum ara"; çerez bandı §17.3).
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
| Kabuk | Mobil header **2 satır** (referans `home__mobile__01`), tablet tek satır; yatay menü yalnız ≥1200. Footer ≥720'de 4 sütun (referans masaüstünde de akordeon kullanır), zemin `--color-surface-alt`. Arama yer tutucusu "Ürün veya model kodu arayın" (uzun metin 390px'te kesiliyordu). Gerçek sitedeki SSO'lu /login yerine bölünmüş ekran `auth` layout'u. Hamburger Profilo'daki gibi kademeli çizgili (Faz 3 GS-12): masaüstünde sola yaslı `menu-start` (24px, 16/11/12px çizgi), mobil/tablette sağa yaslı `menu-end` (20px, ≈12/8/9px), çizgi kalınlığı 1.5; header ikonları <1200'de 20px, ≥1200'de 22px (`--app-header-icon`), dokunma alanları 44px. `app.vue`'ya `<NuxtRouteAnnouncer />` eklendi. **Faz 5 (geçerli durum):** header Profilo gibi her genişlikte 2 satır (≥720 yatay menü, 720–1199 yalnız ilk 2 öğe; 200px sonra kompakt tek satır), ikonlar BaseIconButton `action` (32px / ≥720 48px; `--app-header-icon` 16 → ≥720 20px); footer <1600 akordeonlu ortalı tek sütun, ≥1600 satır düzeni (§6.1, §13.3). |
| Katmanlar | İkincil düğmeler ("Sepete Git", "Vazgeç", çerez bandı) `BaseButton variant="outline"` (turuncu çerçeve = Profilo ikincil CTA'sı; `secondary` mavi). CompareBar `/checkout*` ve `/order-confirmation*`'da da gizli. Mini sepet başlığı hidrasyona kadar sayısız "Sepetim" + spinner. Çerez özelleştirme penceresinde "Seçimi kaydet"in yanında "Tümünü kabul et". ConfirmDialog'a odak güvenlik ağı ve pencere içi hata kutusu eklendi. |
| Ana sayfa / kampanyalar | Tek H1 görünmez ("Profilo Dayanıklı Ev Aletleri"), hero başlıkları h2; WebSite + SearchAction JSON-LD. Bölüm bazında hata toleransı (kampanya/kategori/ürün → yerinde `ErrorState`; hero/özellik/promo → bölüm gizlenir; hepsi başarısızsa tek sayfa hatası). Hero'da slayt kontrolleri var, **otomatik geçiş yok**. `CarouselControls` / `SliderTrack` okları Profilo gibi kare (mobil 32px, ≥720px 48px; etkin turuncu, sınırda mavi-gri — Faz 3 GS-07), dokunma hedefleri ≥44px. İkincil CTA'lar (kampanya/özellik kartı, promo, mobil hero) kompakt 32px (Faz 3 GS-08). "Sizin için seçtiklerimiz" görev gereği var (referansta yok). Kampanya kartında rozet + "Son gün" satırı görünür. **Faz 5:** ana sayfa ürün rafı ("Sizin için seçtiklerimiz") kaldırıldı; hero yalnız ilk `home-hero` banner'ı (Profilo'da tek görsel); ana sayfa slider'larında rozet ve "Son gün" çizilmez (kampanya detayı korur); oklar CarouselControls `transparent` eylem düğmesi (32px → ≥1200 48px; Faz 5 sonu: sınırda yerel `disabled` değil `aria-disabled`, odakta kalır — §16.5); ikincil CTA'lar artık her genişlikte kompakt değil — kampanya/özellik kartı ve promo BaseButton `sm-md-wide` (32px → ≥1600 48px), hero CTA'sı `responsive`; `/campaigns` dönüşümlü satır düzeni, kanal filtresi yok. Organizmalar molekül iç sınıflarını `:deep()` + **organizma kök sınıfı önekiyle** ayarlar (özgüllük stil sırasından bağımsız). |
| Listeleme | `FilterDropdown` odak düzeltmesi (§13.2). Liste bölümüne yalnız sayfa değişiminde geçici `tabindex="-1"` (`focusListing`, blur'da kalkar). `ProductGrid` kart görseli `width: min(100%, 13.5rem)` (yalnız ızgara). Aralık dışı sayfa → `#empty` "Bu sayfada ürün bulunmuyor" + "İlk sayfaya dön". `/products` başlığı sentetik `CategoryDetail` ("Tüm Ürünler"). Arama: boş terimde istek yok (Faz 5'ten beri tek harfle de aranır; Faz 2'de alt sınır 2 karakterdi), **noindex**, yeni arama `push`, filtre/sıralama `replace`; tüm listelerde sayfa geçişi `push` (Faz 3 ISLEV-07). Canonical her listede taban yol (sorgu eklenmez). **Faz 5:** kategori / tüm ürünler / arama / seri / kampanya listelerinde `Pagination` yerine `ListingLoadMore` ("Daha fazla görüntüle"; URL `page` = yüklenen sayfa sayısı, `replace` — §11 `useProductFilters`); `focusListing` ve aralık dışı sayfa boş durumu bu sayfalardan kalktı ("İlk sayfaya dön" yalnız `/stores`'ta, sayfa geçişi `push` yalnız orada); üstte breadcrumb yok (yol footer'da); ızgara kart görselindeki `min(100%, 13.5rem)` sınırı kalktı (görsel Profilo kartı gibi 16:9 başlık alanında `contain`). |
| Ürün detayı | Yeni `utils/product-detail.ts` (+17 test): `PRODUCT_SECTION_IDS`, `buildProductSections`, `toProductSummary`, `buildProductBreadcrumb`, JSON-LD yardımcıları (`serializeJsonLd` `</script>` kaçışlı), Türkçe duyarsız bilgi araması, karşılaştırma ve yorum sıralama yardımcıları. "Benzer Ürünler" bandı `ProductInfoSections #after-specs` slotunda; "Tamamlayıcı ürünler" bölümlerden sonra (`limit=9`, ürünün kendisi elenir). `ReviewSection`/`RecentlyViewed` `<ClientOnly>`'siz; istemci-yalnız davranış kendi içlerinde (iskelet / mounted bayrağı). Faz 3: bant sarmalayıcıları `aria-label`'sız `<div>` (bölge adı ProductCarousel'de; iç içe aynı adlı 3 bölge giderildi); üst bölüm `ProductHeading` + galeri + satın alma (§17.2). Bilinçli sapmalar: adet seçici "Sepete Ekle" ile aynı satırda kalır (referansta yok; görev gereği), varyantlar düğmenin altında; Özet Teknik Bilgi mobilde 2 sütun (referans 1); bölüm aralığı 40/48px dikey boşluk (referans ≈103px bölüm arası; çizgi yok). **Faz 5 (geçerli durum):** "Benzer ürünler" aynı yuvada; "Tamamlayıcı ürünler" yerine "Temizlik ve Bakım Ürünleri" (`limit=24`, istemcide kategoriye uygun olanlar, en çok 8); `RecentlyViewed` rafı kaldırıldı; satın alma kutusu Profilo sırasında (tam genişlik "Sepete Ekle", adet seçici + favori "Karşılaştırın" satırının sağında, varyantlar en altta); bölümler arası 48 / 64 / 80px. |
| Sepet / ödeme | Siparişe yalnız `cardBrand` + `cardLast4` + `installments` yazılır (Firestore'da doğrulandı); `PaymentForm` kartı yalnız emit eder. Vade farkı yalnız notta (sipariş `totals` değişmez). Kart no / SKT / CVV `reformat()` ile imleç korunarak biçimlenir. Başlık hiyerarşisi: checkout kabuğu h1, adımlar h2, PaymentForm bölümleri h3; onay sayfası h1, OrderDetail h2/h3. Ödeme başarısında toast yok (onay sayfası duyurur). |
| Kimlik / hesap | Yeni `utils/redirect.ts` (+7 test). `auth.sendPasswordReset`: emülatörün `auth/user-not-found` hatası **başarı sayılır** (e-posta numaralandırma koruması; metin nötr). `formatPhone` `+90…` / `0090…` / `90…` girişlerini düzeltir (+test). Hesap sayfaları beyaz kartlar; silmeden sonra odak H1'e. |
| Bilgi | Yeni `utils/faq.ts` (+17 test; adlar SSS'ye özgü — `serializeJsonLd`/`foldSearchText` adları `utils/product-detail.ts` ile auto-import "Duplicated imports" çakışması veriyordu). `/stores` sayfa boyutu 6 (12 kurgusal satıcıyla sayfalama görünsün). İçerik özgün/kurgusal (gerçek adres yok, e-posta `destek@profiloklon.example`); çerez kategorileri CookieBanner ile aynı; kargo eşiği metni `stores/checkout.ts` ile tutarlı (kupon öncesi ara toplam). |
| Entegrasyon | `plugins/persistence.client.ts` → `app:suspense:resolve` (§12). 404'lerde `statusMessage: 'Not Found'` + Türkçe `message` (§16.2). `--header-height` token'ları ölçülen header'a eşitlendi (§6). `middleware/guest.ts` → `resolveSafeRedirect` (tek kaynak). `services/user.service.ts` `ensureUserProfile` aynı uid için **sıraya alındı** (kayıtta `onAuthStateChanged` dinleyicisi ile `signUp` aynı anda `users/<uid>` oluşturmaya çalışıp Firestore 409 `already-exists` veriyordu). `ReviewItem` `showHelpful` prop'u (`account/reviews`'taki `:deep(.review-item__helpful)` gizleme hilesi kaldırıldı; ReviewSection kendi yorumunda da oylamayı gizler). `CartItemList` onaylı kaldırmadan sonra odağı sonraki satıra taşır. Tohum betiği `TKP2061` → `TKP1001` (§9.3). |

### 17.2 Organizmalar arası sözleşmeler (modal, çekmece, onay)

| Akış | Çağrı | Karşılayan | Not |
|---|---|---|---|
| Giriş modalı | `ui.openModal('login', { reason?, redirectTo? })` | `LoginModal` → `LoginForm compact` | `reason` → info AlertBox; `redirectTo` güvenliyse girişten sonra oraya, yoksa sayfada kalınır. "Üye olun" → `/register?redirect=…`. ReviewSection bekleyen "Değerlendirme yaz"ı **modal kapandıktan sonra** açar. |
| Adres | `ui.openModal('address', { addressId: null \| id })` | `AddressFormModal` → `AddressForm` | `/checkout/address` ve `/account/addresses` kullanır; liste `useAddresses` paylaşımlı state'iyle kendiliğinden güncellenir; checkout'ta eklenen adres otomatik seçilir. |
| Taksit | `ui.openModal('installments', { amount })` | `InstallmentsModal` | ProductBuyBox "Taksit Seçenekleri"; `/installments?amount=` (tutara göre önbellek). |
| Hızlı önizleme | `ui.openModal('quickView', { productId })` | `QuickViewModal` | Faz 6: kartın `quick-view` olayı → ProductGrid / ProductCarousel. "Sepete Ekle" pencereyi kapatıp mini sepeti açar; odak çekmecede kalır, çekmece kapanınca "Hızlı Bak" düğmesine döner (`useFocusTrap` devri). |
| Onay | `await ui.confirm({ title, message, confirmLabel? })` → `boolean` | `ConfirmDialog` | Sepetten kaldır / sepeti temizle, adres ve yorum silme. Çıkış (UserMenu ve AccountSidebar, `useLogout`) onaysızdır. |
| Çekmeceler | `ui.openDrawer('miniCart' \| 'filter' \| 'search')`, `ui.openNav(section?)` | `MiniCartDrawer`, `FilterPanel`, `SearchOverlay`, `NavDrawer` | Aynı anda tek çekmece. `useCart().add` mini sepeti açar. FilterBar'ın "Tüm filtreler"i yalnız `openDrawer('filter')` çağırır → **aynı sayfada `<FilterPanel>` de çizilmelidir**. (Ödül görseli `AwardLightbox` ui store'u kullanmaz, kartın `open-award` olayıyla ProductGrid / ProductCarousel içinde açılır.) |
| Header gizleme | `ui.hideHeader(key)` / `ui.showHeader(key)` | `AppHeader` (`ui.isHeaderHidden`) | Faz 5: kompakt header'ı sabitlenen sayfa çubukları gizler — `'filter-bar'` (FilterBar `position: fixed` olunca), `'product-bar'` (StickyProductBar görününce); anahtar listesi boşalınca header döner, bileşen kalkarken kendi anahtarını bırakır. |

- **FilterBar** (Faz 5): kök artık `display: contents` değildir; akıştaki yuva yüksekliği korur, çubuk kompakt header'ın 16px üstüne gelince `position: fixed; top: 0` sabitlenir. FilterBar'ı ızgara + "Daha fazla görüntüle" ile **aynı liste bölümüne** koyun (liste sayfalarında `<section id="urunler">`): çubuk bu bölümün altı geçilince yerine döner. Satıra sığan açılır menü sayısı ResizeObserver ile ölçülür (`maxInline` 5; SSR varsayılanı tablet 1, masaüstü 3, ≥1600 5).
- **Ürün detayı üst bölümü** (Faz 3, KAL-07): DOM sırası = görsel sıra → `ProductHeading` → `ProductGallery` → `ProductBuyBox`
  (`display: contents` / CSS `order` yok; odak ve okuma sırası başlık → galeri → satın alma). <720 tek sütun; Faz 5'te 720–1199 iki sütun (solda yapışkan galeri,
  1px dikey ayırıcı, sağda başlık + satın alma), ≥1200 sağ sütun `clamp(26rem, 35vw, 42rem)` + 3rem iç boşluk (sayfa başlığı yorumu, §15). Puan özeti: `ReviewSection @summary-change` → sayfa `reviewSummary` → `ProductHeading :rating-summary`.
  Ürün sayfası kimlikleri: `#product-buy-box-cta` (StickyProductBar tetikleyicisi), `#yorumlar`, `PRODUCT_SECTION_IDS` (`ozet-teknik-bilgi`, `one-cikanlar`,
  `sertifikalar`, `ek-urun-bilgileri`, `benzer-urunler`, `kilavuz-ve-dokumanlar`, `temizlik-ve-bakim-urunleri`, `yorumlar`); bölüm başlıkları
  `[data-section-heading]` (iki ürün bandında ProductCarousel `focusableTitle` → SectionHeader `focusable`). Sayfa kökündeki `--product-bar-offset` = `--product-bar-height` (6.625 / 8.375 / 8.875 / 9.375rem) + `--product-bar-gap`
  (24 / 32 / 40px) − `--scroll-line` bölümlerin `scroll-margin-top`'udur (html `scroll-padding-top` zaten eklendiği için düşülür; çizgi çubuk
  görünürken çubuk + 1rem, değilken kompakt header + 1rem'dir, toplam iki durumda da aynıdır, §6; Faz 5'te çubuk her genişlikte üstte).
- **CheckoutSummary** ≥1200'de yapışkandır → üst ızgara `align-items: start` olmalı; `cta` slotu kupon bloğunun üstündedir.
- **OrderDetail** başlıkları h2/h3'tür → kullanan sayfa kendi H1'ini verir.
- **Layout kuralları:** `account` slot sütununun zemini yoktur → içerik kartları beyaz (`--color-surface`). `info` layout'unun `.prose` sınıfı
  (liste madde işareti, alt çizgili mavi bağlantı, h2/h3 boşlukları) içine konan organizmalara sızar → `:deep()` ile sıfırlayın.
  `InfoCardsSection`'ın kendi kapsayıcısı yoktur (kullanan kendi kapsayıcı sınıfını verir; bilgi sayfalarında bunu `layouts/info.vue` yapar, sayfa eklemez; tek istisna `spotlight` şablonlu rehber — kartları sayfa çizer).
  Faz 5'te `variant` yerine `padded` (kendi şeridi olarak 48 / 64 / 80px dikey boşluk: ana sayfa, kampanyalar, sepet, mağazalar); 404 sayfası kart
  bandı yerine NotFoundView'in 3 yönlendirme kutusunu kullanır.
- **Derin bağlantılar:** `/faq#<soru-id>` (id sorudan `createFaqItemId` ile türetilir) soruyu açar, kaydırır ve odaklar; grup bölümleri `#sss-<grup-slug>` kimliğini taşır (Faz 5'te konu çipleri kaldırıldı).
  `/contact?subject=<anahtar>` konuyu seçer — anahtarlar: `orders`, `payment`, `returns`, `warranty`, `product`, `account`, `privacy`, `feedback`, `other`
  (ör. `/contact?subject=privacy#iletisim-formu`). `BaseButton` `to` yalnız string kabul eder → sorgu/hash'li hedefler dize olarak verilir.
- **StoreLocator** `StoreFilters` tipi Faz 3'te (UYUM-06) `types/catalog.ts`'e taşındı: `import type { StoreFilters } from '~/types'`
  (Faz 6'da SFC'den yeniden dışa aktarma kaldırıldı). Aynı turda `ReviewSort` → `types/user.ts`,
  `FaqEntry`/`FaqSection`/`FaqTextSegment` → `types/catalog.ts`, `ProductSectionLink`/`SpecGroupMatch`/`SpecSearchResult`/`HighlightPart`/
  `CompareRow`/`CompareSection` → `types/product.ts` taşındı; `utils/faq.ts` ve `utils/product-detail.ts` bunları aynı adla yeniden dışa aktarır.
- **Yönlendirme:** `/login?redirect=<yol>` güvenle kullanılabilir (dış adres ve misafir sayfaları yok sayılır → `/account`); giriş ↔ üyelik bağlantıları
  `redirect`'i korur. UserMenu "Oturum aç/Hesap oluştur" (Faz 5) `/login?redirect=<fullPath>` açar (`/` ve auth sayfalarında `redirect` eklenmez).

### 17.3 Alt sabit katmanlar ve çerez izni

Görünür olan katman kendi yüksekliğini `<html>` üzerinde CSS değişkeni olarak yayınlar (ResizeObserver ile güncel, gizlenince kaldırılır):

| Değişken | Yayınlayan | Değer |
|---|---|---|
| `--cookie-banner-height` | `CookieBanner` (bant görünürken) | px |
| `--compare-bar-height` | `CompareBar` (çubuk görünürken) | px |
| `--back-to-top-offset` | `BackToTop` (düğme görünürken) | `calc(3rem + var(--space-3))` |

Aşağıdan yukarı yığın: (1) **CookieBanner** `bottom: 0`, `z-index: calc(var(--z-header) + 3)` → (2) **CompareBar** `bottom: var(--cookie-banner-height, 0px)`,
`z-index: calc(var(--z-header) + 1)` → (3) **BackToTop** (yalnız `placement="floating"`) `bottom: calc(boşluk + safe-area + var(--cookie-banner-height, 0px) + var(--compare-bar-height, 0px))`,
`z-index: calc(var(--z-header) + 2)` → (4) **toast yığını** yukarıdakilerin hepsi + `--back-to-top-offset`, `z-index: var(--z-toast)`. Çekmece/modal (`--z-drawer` /
`--z-modal`) hepsinin üstündedir.

- **Çerez tercihleri düğmesi (Faz 6, `.cookie-button`)** sol altta, `bottom: calc(var(--space-3) + safe-area + var(--compare-bar-height, 0px))`, `z-index: var(--z-sticky)`:
  sayfanın üstünde, header ve çekmecelerin altında. Yalnız bant kapalıyken çizilir; belge sonunda (`#teleports`) olduğu için sekme sırasında sayfadan
  sonra gelir. Varken `html:has(.cookie-button)` `--cookie-button-offset`'i tanımlar (aşağıdaki odak payı). Kâğıtta gizlidir.
- Yeni bir alt sabit öğe `bottom: calc(var(--cookie-banner-height, 0px) + var(--compare-bar-height, 0px))` kullanır; sağda yer ayıracaksa
  `var(--back-to-top-offset, 0px)`. (Faz 2–4'te StickyProductBar'ın mobil alt çubuğu böyleydi; Faz 5'te çubuk her genişlikte üstte durur ve
  karşılaştırma listesi doluyken gizlenmez — şu an bu kuralı kullanan ek öğe yok.)
- CookieBanner ve CompareBar akışa kendi yükseklikleri kadar boşluk öğesi ekler → footer bantların altında kalmaz. CookieBanner DOM'da sayfadan
  önce durduğu için (Faz 3 KAL-01, §14) boşluğunu `<Teleport to="#teleports">` ile belge sonuna çizer.
- **Odak örtülmesi (WCAG 2.4.11, Faz 3 KAL-01):** `html { scroll-padding-bottom: calc(--cookie-banner-height + --compare-bar-height +
  max(--back-to-top-offset, --cookie-button-offset) + var(--space-4)) }` → klavyeyle odaklanan öğe alt bantların arkasında kalmaz (üstte `--scroll-line`: header ve sayfanın
  yapışkan çubuğu, §6).
- **Çerez izni:** tip `types/consent.ts` → `CookieConsent = { necessary: true; functional: boolean; performance: boolean; marketing: boolean; decidedAt: string }`
  (ISO tarih). Anahtar `STORAGE_KEYS.cookieConsent` = `profilo:cookie-consent`; okuma/yazma `useLocalStorage(key, null, { validate })`, geçersiz kayıt
  `null` sayılır. Bant yalnız mount + kayıt okunduktan sonra karar verir (SSR/hidrasyon çıktısında bant yok → uyumsuzluk yok). "Tümünü kabul et" hepsini
  `true`, "Tümünü reddet" hepsini `false` yapar; özelleştirmede zorunlu kategori kilitli, diğer üçü ilk kararda kapalı, yeniden açılışta önceki kararla gelir. İlk ziyarette bant görününce odak taşınmaz.
  Sol alttaki düğme ve /privacy'deki "Çerez tercihlerimi değiştir" kaydı `null` yapar → bant yeniden açılır (Faz 5: footer'da ayrı "Çerez Ayarları" yok; "Gizlilik ve
  Çerez Politikaları" bağlantısı `/privacy#cerez-politikasi`'ye gider). Sayfa açıkken yeniden açılmada (kayıt mount'tan sonra `null` oldu) bant
  DOM'da sayfanın önünde, kullanıcının gerisinde kaldığı için odak bandın kendisine taşınır (`tabindex="-1"` bölge, `preventScroll`; içe çizilen
  marka mavisi odak halkası) → ekran okuyucu "Çerez kullanımı" bölgesini okur, sonraki Tab bandın içinde ilerler. Tetikleyen öğe `flush: 'sync'`
  izleyicide, DOM'dan kalkmadan önce yakalanır. Karar sonrası odak banda gelmeden önceki öğeye; o öğe `v-if` ile yeniden oluşturulduysa aynı
  `id`'li yeni öğeye (düğmeler sabit `id` taşır: `cookie-preferences`, `privacy-consent-change`; id yalnız aynı sayfada aranır — başka sayfada aynı id
  ilgisiz bir öğeye ait olabilir), o da yoksa `#main`'e döner. İzin başka yerde
  uygulanmaz (gerçek izleme yok); ileride işlevsel kayıtlar (ör. son aramalar) `functional`'a bağlanabilir.
- **CompareBar** yalnız istemcide (`useHydrated`); ürün bilgisi `GET /products?ids=…&limit=48` (yalnız önbellekte olmayanlar); N<2 iken "Karşılaştır"
  devre dışı + `aria-describedby` ipucu; `/compare`, `/checkout*`, `/order-confirmation*`'da gizli.
- **ToastContainer:** masaüstü/tablet sağ alt 25rem, mobil tam genişlik; mini sepet açıkken (≥720) çekmecenin soluna geçer; mobilde çekmece/modal
  açıkken `top: 4rem`. Hatalar `aria-live="assertive"`, diğerleri `polite`.
- **BackToTop:** Faz 5'te iki yerleşim — `footer` (AppFooter'ın üst kenarında, her zaman görünür) ve `floating` (global örnek; 600px'ten sonra,
  sayfada footer düğmesi varken gizli → yalnız ödeme / giriş şablonlarında); `scrollTo` (reduced motion → `auto`); klavyeyle → odak `.skip-link`,
  fareyle → `#main`. Kaydırma dinleyicisi rAF'siz.

### 17.4 Test ortamı ve geliştirme notları

- **Gizli yerleşik tarayıcı paneli** kare üretmez: `requestAnimationFrame`, CSS geçişleri (`page-leave-active`, modal/çekmece çıkışı), yumuşak kaydırma,
  `scroll` olayları ve IntersectionObserver geri çağrıları bekler — ürün hatası değildir. Testte kendi sekmede her tam yüklemeden sonra
  `requestAnimationFrame` `setTimeout` ile taklit edildi; pagecheck (headless Edge) ve görünür panelde sorun yoktur.
- **Geçiş ve uçtan uca denetimleri (Faz 4 sonu; repo dışındaki CDP betikleri, Edge headless):** bir geçiş denetimi koşusunda headless tarayıcı
  `requestAnimationFrame`'i duraklattığı için adımlar takıldı (ortam kaynaklı; yeniden koşu 19/19 temiz) → araç Edge'i pencere örtülme ve arka plan
  kısıtlaması kapalı başlatır. Uçtan uca duman testinde betik sayfa başlatılırken erken gezinirse, başlatma ortasında sökülen belgenin konsol
  hataları görülür (test zamanlaması, uygulama hatası değil; üretimdeki ilk koşuda 1 adım bu yüzden düştü, sonraki 5 koşu temiz — 10/10).
- Yerleşik tarayıcı sekmeleri aynı origin'i (localStorage) paylaşır: bir sekmede çerez kaydını silmek diğer sekmelerde de bandı açar (`storage` olayı).
- pagecheck `--shots full` görüntüleri dikilerek oluşur: sabit header / yapışkan çubuklar görüntünün ortasında görünebilir; yumuşak kaydırma (`html.smooth-scroll`)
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
   (ilk çizim hep katalog → hidrasyon uyuşmazlığı yok). Listeler (`ProductCard`, karşılaştırma, hızlı önizleme) bilinçli olarak katalog puanını
   kullanır (veri tasarımı). — Eski not: CGK264Y0TR katalogda 0 puan / 0 yorum iken emülatörde 3 tohum yorumu vardı; üst özet "0.0 (0)" kalıyordu.
4. Erişilebilir ad kozmetiği: ProductCard düğmesinin adı tarayıcıda "Sepete Ekle : {ad}" olarak hesaplanıyor (mutlak konumlu `.visually-hidden`
   span iki noktadan önce boşluk doğuruyor). ✅ **Çözüldü (Faz 3):** −/+ düğmeleri ürün adını içerir — `CartLineItem` "Adedi azalt: {ad}",
   `QuantitySelector` `itemLabel` prop'u (ProductBuyBox ve QuickViewModal ürün adını verir; verilmezse eski "Adedi azalt/artır").
   ✅ **Çözüldü (Faz 3):** `ProductCard` kontrolleri `aria-label` taşır — "Sepete Ekle: {ad} ({model kodu})", "Hızlı Bak: …",
   "Karşılaştırın: …", "Favorilere ekle: …" (gizli span kaldırıldı; model kodu, aynı adlı farklı modelleri ayırt eder).
5. ✅ **Çözüldü (Faz 3 GS-07):** `CarouselControls` ve `SliderTrack` okları Profilo kare biçiminde (mobil 32px / ≥720px 48px, 4px köşe;
   etkin turuncu çerçeve + ok, sınırda mavi-gri çerçeve + gri ok). — Eski not: 40px yuvarlaktı. **Faz 5:** tek görünüm `transparent` (Profilo eylem
   düğmesi, uzun chevron; `surface` kaldırıldı); `size` 32px → 48px adımı: `sm-md` (vars.) ≥1200'de, `sm-md-wide` ≥1600'da büyür, `sm` hep 32px.
   **Faz 5 sonu:** sınırdaki ok yerel `disabled` değil `aria-disabled="true"` taşır (görünüm aynı; odaktaki ok sona varınca odak `<body>`'ye
   düşmez, sınırdaki tıklama yok sayılır — §16.5).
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
     yavaşlatma), masaüstü = `--preset=desktop`. 24.12.2026 ölçümü (güncel tablo: README §13; mobil 3 koşunun medyanı) — performans mobil ve masaüstü: `/` 68 ve
     97; `/category/camasir-makinesi` 59 ve 97; `/product/CGK264Y0TR` 62 ve 97; `/buying-guides/camasir-makinesi-secimi` 62 ve 98;
     `/buying-guides/buzdolabi-secimi` 57 ve 96; `/services` 75 ve 99; `/repair` 81 ve 99. Erişilebilirlik 96–97
     (yalnız `color-contrast`: turuncu etiketler, §6), en iyi uygulamalar ve SEO her yerde 100. Mobil puan makinenin o anki yüküne göre oynar:
     `benchmarkIndex` 1455–1760 idi (22–23.12'de 3400–3800; o ölçümde mobil 68–85, 24.12'deki önceki derlemede 65–82).
     CLS her ölçümde 0 (yalnız `/` mobilde 0,008); masaüstü LCP 0,8–1,2 sn; mobil FCP 2,9–3,7 sn ve LCP 3,5–5,2 sn benzetimdir (kısıtsız gözlemde ana sayfa FCP 0,24 sn, LCP 0,37 sn).
     Nedenler: (a) Chrome'un yerel tembel yükleme eşiği (görünüm çevresinde ~1250 px) ana sayfada 31 görselden ~29'unun (~670 KB) ilk boyamadan önce
     başlamasına izin verir, Lighthouse benzetimi bunu FCP/LCP'ye yansıtır; (b) paylaşılan parçaların 9 render engelleyen CSS bağlantısı
     (AppFooter, CampaignCard, SliderTrack …) kalır, oysa kuralları Nuxt'ın `inlineStyles`'ı zaten satır içine almıştır (Nuxt bağlantıyı yalnız
     CSS dosya adı bileşenle eşleşince düşürür). 9'un 7'si tamamen yinelenmiştir; 2'si yalnız istemcide çizilen bileşenlerin (kullanıcı menüsü,
     ürün kartı iskeleti) stillerini içerdiğinden stilsiz yanıp sönmeyi önlemek için bağlantılar kaldırılmadı.
   - `/after-sales-terms` 768 px'te CLS 0,067 (yazı tipi değişimi; 0,1 eşiğinin altında). Altı hero dosyası 1600 px genişliğindedir (`/`, `/about`,
     `/contact`, `/buying-guides`, `/member-benefits`, `/brand/home-connect`); 2560 px'te 1,6–1,8 kat büyütülür (hafif yumuşak görünür).
     Öbür 8 seri sayfasının (Profilo'da karşılığı yok) görseli 600–800 px'tir; 2560 px'te 3,2–4,3 kat büyütülür (belirgin yumuşak).
