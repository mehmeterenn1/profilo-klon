# Profilo Klon — Web Programlama Dönem Projesi

> **Yalnızca eğitim amaçlıdır; Profilo'nun resmî deposu ya da sitesi değildir** ve Profilo ya da BSH ile bir bağlantısı yoktur. Bu proje
> [profilo.com/tr/tr](https://www.profilo.com/tr/tr) sitesinin bir ders ödevi kapsamında hazırlanmış ön yüz klonudur. Depoda kaynak kod,
> örnek veri ve görseller vardır; çalışan bir kopyası internette yayımlanmaz, ticari olarak kullanılmaz. "Profilo" markası, logosu ve görseller hak
> sahiplerine (BSH) aittir; görseller ders yürütücüsünün izniyle yalnız bu ders için kullanılmıştır, bu depo onlar için bir lisans ya da
> kullanım izni vermez. Ödeme, kargo ve stok **simülasyondur** — gerçek tahsilat yapılmaz.

Nuxt 3 · Vue 3 (Composition API) · TypeScript (strict) · Pinia · Express (yerel JSON API) · Firebase Auth + Firestore · Atomic Design

---

## İçindekiler

1. [Seçilen site ve gerekçe](#1-seçilen-site-ve-gerekçe)
2. [Hızlı başlangıç](#2-hızlı-başlangıç)
3. [Komutlar](#3-komutlar)
4. [Firebase kurulumu](#4-firebase-kurulumu)
5. [Teknoloji yığını](#5-teknoloji-yığını)
6. [Klasör yapısı](#6-klasör-yapısı)
7. [Atomic Design](#7-atomic-design)
8. [Render stratejisi (SSR / SSG / CSR)](#8-render-stratejisi-ssr--ssg--csr)
9. [Sayfa listesi](#9-sayfa-listesi)
10. [Durum yönetimi, composable'lar, middleware](#10-durum-yönetimi-composablelar-middleware)
11. [Express katalog API'si](#11-express-katalog-apisi)
12. [Firebase veri modeli ve güvenlik](#12-firebase-veri-modeli-ve-güvenlik)
13. [Kalite: test, tip denetimi, erişilebilirlik](#13-kalite-test-tip-denetimi-erişilebilirlik)
14. [Gereksinim karşılama tablosu](#14-gereksinim-karşılama-tablosu)
15. [Bilinen eksikler ve bilinçli sapmalar](#15-bilinen-eksikler-ve-bilinçli-sapmalar)
16. [Yapay zekâ kullanımı](#16-yapay-zekâ-kullanımı)
17. [Teslim bilgileri](#17-teslim-bilgileri)

---

## 1. Seçilen site ve gerekçe

**Profilo** (BSH grubu) beyaz eşya, ankastre, küçük ev aletleri ve klima satan bir Türk markasıdır. Sitesi ödevin istediği her şeyi
doğal olarak barındırdığı için seçildi:

- **Zengin katalog:** iç içe kategori ağacı (Beyaz Eşya → Çamaşır Makinesi …), ürün serileri, teknik özelliklere göre filtreleme
  (kapasite, enerji sınıfı, devir, renk), sıralama, sayfalama ve arama → Express API'de filtre/sıralama/sayfalama uçları için gerçek ihtiyaç.
- **Üç render modunun gerekçesi kendiliğinden var:** kategori/ürün/kampanya sayfaları arama motoru için **SSR**; kurumsal ve yardım
  sayfaları (SSS, iade, KVKK) **SSG**; sepet, ödeme ve hesap sayfaları kullanıcıya özel olduğu için **CSR**.
- **Kullanıcıya özel veri:** sepet, favoriler, adresler, siparişler ve ürün değerlendirmeleri → Firebase Auth + Firestore.
- **Ayırt edici arayüz:** iki satırlı ve kaydırınca kompaktlaşan yapışkan header, 3 seviyeli menü çekmecesi, teknik özellik
  akordeonlu ürün detayı, kaydırınca çıkan yapışkan ürün çubuğu, kampanya slaytları — Atomic Design ile bileşenlere ayırmak için iyi
  bir örnek.

## 2. Hızlı başlangıç

Gereksinimler: **Node.js ≥ 24.15** (24.20 ile test edildi; Firebase paketleri daha eski sürümleri desteklemiyor), npm. Firebase emülatörü
için ek olarak **Java 21+** (yoksa site ve API yine çalışır; yalnız giriş/sipariş gibi Firebase özellikleri devre dışı kalır). Kurulum
Windows'ta denendi; betikler işletim sisteminden bağımsız yazıldı, ama Linux ve macOS'ta denenmedi.

```bash
git clone https://github.com/mehmeterenn1/profilo-klon.git profilowebsite
cd profilowebsite
npm install
npm run dev:full
```

`npm install` bağımlılıkları kurar, `.env` yoksa `.env.example`'dan kopyalar ve `nuxt prepare` çalıştırır;
`npm run dev:full` API'yi (3001), siteyi (3000), Firebase emülatörlerini ve örnek veri yüklemesini birlikte başlatır. PowerShell, `npm` için
betik çalıştırmanın devre dışı olduğunu yazarsa aynı komutları Komut İstemi'nde (cmd) çalıştırın.

> **Portlar:** 3000 (site), 3001 (API), 4000 (emülatör arayüzü), 8080 (Firestore) ve 9099 (Auth) boş olmalı. 3000 doluysa Nuxt başka bir
> porta geçer; terminalde yazdığı adresi açın (API bu bilgisayardaki her porttan gelen siteyi kabul eder). 3001 doluysa API "3001 portu
> kullanımda" der: o programı kapatın ya da `.env`'de `API_PORT` ile `NUXT_PUBLIC_API_BASE`'i birlikte değiştirin.

> İlk `npm run dev:full` (ya da `npm run emulators`) çalıştırmasında `npx`, Firebase CLI'yi (`firebase-tools@15.40.0`; proje bağımlılığı
> değildir) ve Firestore emülatörünü bir kez indirir; bu adım internet bağlantısı ister.
>
> npm 11.19, `npm install` sonunda üç bağımlılığın (esbuild, @firebase/util, protobufjs; macOS'ta ayrıca fsevents) kurulum betiğinin onay beklediğini yazar
> (`install-scripts` uyarısı). Bu projede gerekmezler: kurulum, testler ve derleme onlar çalışmadan geçer (temiz klonda doğrulandı, §13).
> Aynı çıktıdaki `npm audit` uyarıları için bkz. §15.

| Adres | Ne |
|---|---|
| http://localhost:3000 | Site |
| http://localhost:3001/api/health | Express katalog API'si (kök adresi `/api`; ör. `/api/products?category=camasir-makinesi&sort=price-asc`) |
| http://127.0.0.1:4000 | Firebase emülatör arayüzü (kullanıcılar, Firestore belgeleri) |

**Test kullanıcısı:** `dev:full` emülatörler açılınca örnek veriyi otomatik yükler: test kullanıcısı (e-posta ve şifre `.env` içindeki
`SEED_USER_EMAIL` / `SEED_USER_PASSWORD` — `.env.example`'dan kopyalanan, yalnız yerel emülatörde geçerli kurgusal demo değerler),
2 adres, kargodaki 1 örnek sipariş, favoriler, sepet ve ürün yorumları.
**Demo ödeme kartı:** `4111 1111 1111 1111` (onaylanır), `4000 0000 0000 0002` (reddedilir); son kullanma tarihi gelecekte herhangi bir
ay, CVV herhangi 3 hane. Kupon kodları: `PROFILO10`, `HOSGELDIN500`, `KAHVE15`.
**Onarım takibi (`/repair`) örnek kayıtları** (kayıt numarası + telefonun son 4 hanesi, kurgusal): `SR-2026-100001` / `4521`
(tamamlandı), `SR-2026-100002` / `7380` (onarımda), `SR-2026-100003` / `1906` (randevu planlandı), `SR-2026-100004` / `2468` (iptal edildi).

> Java yoksa: `npm run dev:all` yalnız API + siteyi başlatır (gezinme, filtreleme, arama, sepet, karşılaştırma, servis talebi ve onarım
> takibi çalışır; üyelik gerektiren akışlar "servise ulaşılamadı" uyarısı verir).

## 3. Komutlar

| Komut | Açıklama |
|---|---|
| `npm run dev:full` | API + Nuxt + Firebase emülatörleri + örnek veri (önerilen) |
| `npm run dev:all` | API + Nuxt (Firebase olmadan) |
| `npm run api` / `npm run dev` | Yalnız API (tsx watch; kod ya da `server-api/data/*.json` değişince kendiliğinden yeniden başlar) / yalnız Nuxt geliştirme sunucusu |
| `npm run emulators` | Firebase Auth (9099) + Firestore (8080) emülatörleri, arayüz 4000 — `firebase-tools@15.40.0` sabit sürüm |
| `npm run seed:firebase` | Örnek veriyi (yeniden) yükler — idempotent |
| `npm run build` | Üretim derlemesi: SSG sayfaları verilerini derlemede API'den alır, API kapalıysa `modules/build-api.ts` onu derleme süresince açar; 184 rota prerender edilir (§8) |
| `npm run generate` | Tüm siteyi bağlantıları izleyerek statik üretir (`.output/public`, 543 rota) |
| `npm run preview` | Üretim derlemesini API ile birlikte çalıştırır |
| `npm run typecheck` | `nuxt typecheck` (vue-tsc) + API için `tsc` |
| `npm run check:any` | Kaynak kodda açık `any` kullanımı olmadığını denetler |
| `npm test` | Vitest — birim + API testleri (+ emülatör açıksa Firestore kural testleri) |
| `npm run docs:usage` | `docs/USAGE-MAP.md` kullanım haritasını koddan yeniden üretir |

## 4. Firebase kurulumu

**Seçenek A — Yerel emülatör (varsayılan, hesap gerekmez).** Hiçbir ayar gerekmez: `npm install` `.env` dosyasını `.env.example`'dan
oluşturur, bu dosya demo proje kimliği (`demo-profilo`) ve `NUXT_PUBLIC_FIREBASE_USE_EMULATOR=true` içerir. `npm run dev:full` ya da ayrı
ayrı `npm run emulators` + `npm run seed:firebase`. Emülatör verisi bellektedir; yeniden başlatınca örnek veri tekrar yüklenir.

**Seçenek B — Gerçek Firebase projesi.**
1. Firebase Console'da proje oluşturun; *Authentication → Sign-in method* altında **E-posta/Şifre**'yi (isteğe bağlı **Google**'ı) açın;
   *Firestore Database* oluşturun.
2. `firestore.rules` içeriğini yayımlayın (`npx firebase-tools@15.40.0 deploy --only firestore:rules --project <proje-id>` ya da konsoldan).
3. *Proje ayarları → Web uygulaması* yapılandırmasındaki değerleri `.env` içindeki `NUXT_PUBLIC_FIREBASE_*` alanlarına yazın,
   `NUXT_PUBLIC_FIREBASE_USE_EMULATOR=false` yapın.
4. `npm run dev:all`, ardından örnek veri için `npm run seed:firebase`. Önce `.env`'deki `SEED_USER_PASSWORD`'ü değiştirin:
   `.env.example`'daki demo şifresi repoda herkese açıktır; emülatör kapalıyken betik bu şifreyle çalışmayı reddeder.

Gizli anahtarlar yalnızca `.env` (git'e girmez) → `runtimeConfig` yoluyla okunur; repoda gerçek anahtar yoktur. Firebase yapılandırılmamışsa
site çalışmaya devam eder, üyelik formları anlaşılır bir Türkçe uyarı gösterir.

## 5. Teknoloji yığını

| Katman | Seçim | Not |
|---|---|---|
| Framework | **Nuxt 3.21** | Dosya tabanlı rotalar, layout'lar, auto-import, `routeRules` ile sayfa bazlı render modu |
| UI | **Vue 3.5 Composition API** | Her bileşen `<script setup lang="ts">`; Options API yok |
| Dil | **TypeScript 5.9 `strict`** | Açık `any` yok (`npm run check:any`); merkezi tipler `types/` |
| Durum | **Pinia 3** setup store'ları | auth, cart, favorites, compare, catalog, ui, checkout |
| Katalog API | **Express 5** + TypeScript (`tsx`) | json-server değil; elle yazılmış filtre/sıralama/sayfalama/arama |
| Kullanıcı verisi | **Firebase 13** Auth + Firestore | Yalnız istemci; SDK ilk pakette yok, ilk ihtiyaçta yüklenir (`services/firebase-shared.ts`) |
| Stil | Saf CSS + CSS değişkenleri | UI kütüphanesi yok; token'lar `assets/css/main.css`, bileşenlerde `<style scoped>` |
| Font | Source Sans 3 (`@fontsource`) | Profilo'nun kullandığı yazı tipi |
| Test | Vitest 4 + supertest | Birim (utils, sorgu motoru, servis yardımcıları), API uçları; Firestore güvenlik kuralları emülatöre karşı gerçek Firebase SDK oturumlarıyla |

## 6. Klasör yapısı

```
├─ app.vue                 # Kök: layout + sayfa, global katmanlar (mini sepet, modallar, toast, çerez bandı), katalog önyükleme
├─ app/router.options.ts   # Kaydırma: sayfa değişiminde anında başa dön, sayfa içi çapada yumuşak kaydır
├─ app/spa-loading-template.html # CSR sayfalar açılırken (JavaScript yüklenene kadar) dönen gösterge
├─ error.vue               # Genel hata sayfası (404 / 500)
├─ nuxt.config.ts          # routeRules (SSR/SSG/CSR), runtimeConfig, modüller
├─ package.json            # Bağımlılıklar ve npm betikleri (§3)
├─ .env.example            # Örnek ortam değişkenleri (demo/emülatör değerleri; `npm install` `.env` yoksa kopyalar)
├─ .gitattributes          # Satır sonları her sistemde LF (Windows'ta core.autocrlf=true olsa da)
├─ firebase.json           # Emülatör ayarları (Auth 9099, Firestore 8080, arayüz 4000)
├─ firestore.rules         # Firestore güvenlik kuralları (tests/rules ile emülatöre karşı sınanır)
├─ vitest.config.ts        # Test yapılandırması
├─ assets/css/main.css     # Tasarım token'ları (renk, boşluk, tipografi, kırılımlar) + temel stiller
├─ components/
│  ├─ atoms/               # Base* — tek sorumluluklu en küçük parçalar (BaseButton, BaseInput, BaseIcon …)
│  ├─ molecules/           # Atom birleşimleri — yalnız props/emits (ProductCard, SearchBar, Pagination …)
│  └─ organisms/           # Bağımsız bölümler — store/composable kullanabilir (AppHeader, ProductGrid, FilterPanel …)
├─ layouts/                # Template katmanı: default, auth, checkout, account, info (veri çekmez)
├─ pages/                  # Page katmanı: rotalar; veri burada çekilir (useAsyncData + useApi)
├─ composables/            # useCart, useProducts, useProductFilters, useFormValidation, useSeo …
├─ stores/                 # Pinia store'ları
├─ services/               # Firebase erişim katmanı (auth, user, cart, favorites, address, order, review, registered-product) — SDK'lı modüller yalnız
│                          #   firebase-shared.ts yükleyicileriyle tembel yüklenir (`await loadOrderService()`)
├─ middleware/             # auth, guest, cart-not-empty, checkout-step, ui-reset.global
├─ plugins/                # firebase.client.ts, persistence.client.ts, page-transition.client.ts
├─ server/                 # Nitro: plugins/compression.ts (dinamik SSR HTML/JSON için brotli/gzip; karar utils/compression.ts),
│                          #   routes/robots.txt.ts + sitemap.xml.ts (routeRules ve katalog API'sinden), utils/site-config.ts
├─ modules/                # build-api.ts: derlemede katalog API'si kapalıysa aynı süreçte açıp bitince kapatan yerel Nuxt modülü
├─ types/                  # Merkezi TypeScript tipleri
├─ utils/                  # Saf yardımcılar (biçimlendirme, doğrulama kuralları, sepet hesabı, sıkıştırma kararı, ikon verisi …)
├─ server-api/             # Express API: index.ts, app.ts, routes/, lib/, data/*.json
├─ scripts/                # seed-firebase, seed-when-ready, ensure-env, check-no-any, usage-map
├─ tests/                  # unit/ (saf yardımcılar), api/ (supertest), rules/ (Firestore kuralları — emülatör gerekir)
├─ public/images/          # Ürün, kategori, kampanya, banner, yaşam tarzı görselleri
├─ docs/ARCHITECTURE.md    # Mimari sözleşme (API, store/composable imzaları, bileşen envanteri, sayfa haritası)
├─ docs/USAGE-MAP.md       # Hangi store/bileşen nerede kullanılıyor (otomatik)
├─ AGENTS.md / CLAUDE.md   # Yapay zekâ ajanları için proje kuralları
├─ AI-LOG.md               # Yapay zekâ kullanım günlüğü
└─ RAPOR.md                # Kısa proje raporu
```

## 7. Atomic Design

| Katman | Klasör | Kural | Sayı |
|---|---|---|---|
| Atom | `components/atoms` | Başka bileşenimize, store'a, API'ye bağımlı değil (ikonları bile `utils/icons.ts` verisiyle kendi `<svg>`'siyle çizer) | 25 |
| Molekül | `components/molecules` | Yalnız atomlar + props/emits; store veya veri composable'ı yok | 56 |
| Organizma | `components/organisms` | Store ve composable kullanabilir; bağımsız UI bölümü | 68 |
| Template | `layouts/` | Yalnız yerleşim + `<slot />`; veri çekmez | 5 |
| Page | `pages/` | Veriyi `useAsyncData` + `useApi()` ile çeker, organizmaları birleştirir, `useSeo()` çağırır | 54 |

Bağımlılık yalnız yukarı doğrudur (atom → molekül → organizma → layout/page). Tüm bileşenler `pathPrefix: false` ile kısa ve benzersiz
adlarla kayıtlıdır. Hangi bileşenin nerede kullanıldığı: [`docs/USAGE-MAP.md`](docs/USAGE-MAP.md) (`npm run docs:usage` ile koddan
üretilir; güncel çıktı 54 sayfa, 149 bileşen, 7 store).

## 8. Render stratejisi (SSR / SSG / CSR)

`nuxt.config.ts` → `routeRules` ile sayfa bazında belirlenir.

| Mod | Rotalar | Gerekçe |
|---|---|---|
| **SSR** | `/`, `/category/:slug`, `/product/:id`, `/products`, `/search`, `/brand/:slug`, `/campaigns`, `/campaigns/:slug`, `/stores`, `/service-centers`, `/press` | Arama motorlarının indekslemesi gereken, sık değişen ya da URL'deki sorguya göre çizilen içerik (fiyat, stok, kampanya; şehir ve tarih filtreleri). İlk boyamada tam HTML + meta etiketleri (OG, canonical, ürün için JSON-LD); filtre/sıralama URL'de olduğu için her kombinasyon paylaşılabilir ve sunucuda render edilir. |
| **SSG** | 22 sayfa: `/about`, `/faq`, `/contact`, `/privacy`, `/returns`, `/terms`, `/shipping`, `/payment-options`, `/warranty`, `/customer-service`, `/services`, `/repair`, `/member-benefits`, `/after-sales-terms`, `/customer-satisfaction`, `/product-security`, `/manuals`, `/product-label`, `/btu-calculator`, `/applications/service-center`, `/applications/dealer`, `/buying-guides` + `/buying-guides/:slug` (13 rehber detayı) + `/spotlight/:slug` (56 içerik sayfası) | İçeriği nadiren değişen kurumsal/yardım sayfaları, satın alma rehberleri ve tanıtım yazıları. Build sırasında bir kez üretilir (SSS, kargo yöntemleri, rehberler ve içerik sayfaları build anında API'den okunur; `:slug` adresleri `nuxt.config.ts` → `slugRoutes()` ile `server-api/data/guides.json` ve `spotlights.json`'dan alınır) → CDN'den en hızlı yanıt, sunucu yükü yok. Formlar (iletişim, servis talebi, başvurular), onarım sorgusu, model numarası araması ve BTU hesabı istemcide çalışır. |
| **CSR** | `/cart`, `/checkout/*`, `/order-confirmation/:id`, `/account/*`, `/login`, `/register`, `/forgot-password`, `/compare` | Kullanıcıya özel, oturum ve tarayıcı depolamasına (localStorage, Firebase oturumu) bağlı, arama motorunda yeri olmayan sayfalar (`noindex`; sunucu yanıtı ayrıca `X-Robots-Tag: noindex, nofollow` başlığı taşır, `robots.txt` bu yolları taramaz — `privateCsr()`). Sunucuda render etmek hem anlamsız hem hidrasyon uyuşmazlığı riskidir. |

Tabloda beyan edilmeyen her yol (ör. 404 yakalayıcı `pages/[...slug].vue`) `'/**': { ssr: true }` varsayılanıyla SSR'dır; Nitro en özel
kuralı uygular. SSR sayfalarında yalnız istemcide bilinen durum (giriş durumu, sepet sayacı, favori/karşılaştırma seçimi) `<ClientOnly>` /
`useHydrated()` ile hidrasyondan sonra gösterilir; böylece sunucu ve istemci ilk render'ı aynıdır. Tablo rotaları listeler; 54 sayfa dosyası
bazında dağılım SSR 12 (404 yakalayıcı dahil) · SSG 23 (`buying-guides/[slug].vue`, `spotlight/[slug].vue` ve
`applications/[type].vue` dahil) · CSR 19'dur (iç içe rotaların üst sayfaları
`account.vue` ve `checkout.vue` dahil; ayrıntı `docs/USAGE-MAP.md` §2).

**Derleme çıktısı:** `npm run build` yalnız SSG sayfalarını prerender eder — **184 rota** (91 sayfanın — 22 statik sayfa + 13 rehber detayı + 56 içerik sayfası — HTML'i + `_payload.json`'u, ayrıca
`/robots.txt` ve `/sitemap.xml`); diğer sayfalar SSR/CSR kalır. `npm run generate` siteyi bağlantıları izleyerek tümüyle statik üretir:
**543 rota, 0 hata**. Prerender ayarları `nitro.prerender` altındadır (`routes`: rehber detayları, içerik sayfaları, robots.txt, sitemap.xml; `ignore`: sorgu
dizgili bağlantılar). Bu ayarlar önceden üst düzey `prerender` anahtarındaydı; Nuxt 3.21 bu anahtarı tanımadığı için sessizce yok sayılıyordu (§15).

## 9. Sayfa listesi

| Rota | Sayfa | Layout | Render | Koruma |
|---|---|---|---|---|
| `/` | Ana sayfa | default | SSR | — |
| `/category/:slug` | Kategori listeleme (filtre, sıralama, sayfalama; "Kategoriler" kutucukları, 14 kategoride ürünlerin altında tanıtım satırları) | default | SSR | — |
| `/products` | Tüm ürünler | default | SSR | — |
| `/search?q=` | Arama sonuçları | default | SSR | — |
| `/product/:id` | Ürün detayı (galeri, varyant, teknik özellikler, yorumlar, benzer ürünler) | default | SSR | — |
| `/brand/:slug` | Seri / mağaza sayfası | default | SSR | — |
| `/campaigns`, `/campaigns/:slug` | Kampanyalar, kampanya detayı | default | SSR | — |
| `/stores` | Yetkili satıcılar (şehir filtresi + arama) | default | SSR | — |
| `/service-centers` | Yetkili servisler (aynı arama, yalnız teknik servisi olan noktalar) | info | SSR | — |
| `/press` | Basın bültenleri (tarih aralığı filtresi + sayfalama; örnek metinler) | info | SSR | — |
| `/compare` | Ürün karşılaştırma | default | CSR | — |
| `/cart` | Sepet | default | CSR | — |
| `/checkout/address` → `/shipping` → `/payment` | 3 adımlı ödeme (`/checkout` ilk adıma yönlendirir) | checkout | CSR | auth, cart-not-empty, checkout-step |
| `/order-confirmation/:id` | Sipariş onayı | checkout | CSR | auth |
| `/login`, `/register`, `/forgot-password` | Giriş, kayıt, şifre sıfırlama | auth | CSR | guest |
| `/account` | Profilim | account | CSR | auth |
| `/account/orders`, `/account/orders/:id` | Siparişlerim (liste + detay) | account | CSR | auth |
| `/account/addresses` | Adreslerim | account | CSR | auth |
| `/account/favorites` | Favorilerim | account | CSR | auth |
| `/account/reviews` | Değerlendirmelerim | account | CSR | auth |
| `/account/products` | Ürünlerim: model numarasıyla ürün kaydı, garanti bitiş tarihi | account | CSR | auth |
| `/about`, `/faq`, `/contact`, `/privacy`, `/returns`, `/terms` | Kurumsal / yardım sayfaları | info | SSG | — |
| `/shipping`, `/payment-options`, `/warranty` | Kargo, ödeme seçenekleri, garanti | info | SSG | — |
| `/customer-service` | Müşteri hizmetleri | default | SSG | — |
| `/buying-guides`, `/buying-guides/:slug` | Satın alma rehberleri: liste + 13 rehber detayı (Profilo'nun iki rehber şablonu: 5'i geniş üst görselli yeni düzende — üçünde yapışkan bölüm çubuğu —, 8'i içindekiler listeli eski düzende; tablolar, kontrol listesi, ilgili ürünler) | info | SSG | — |
| `/spotlight/:slug` | 56 içerik sayfası: öne çıkan ürün yazıları, ipuçları, ürün grubu tanıtımları, teknik destek, kurumsal | info | SSG | — |
| `/services` | Servis hizmetleri + servis talebi formu (kurulum / onarım / bakım; simülasyon) | info | SSG | — |
| `/repair` | Onarım takibi (kayıt numarası + telefonun son 4 hanesi → durum, randevu, durum geçmişi) | default | SSG | — |
| `/manuals`, `/product-label` | Kullanım kılavuzları ve ürün etiketi (enerji sınıfı): model numarasıyla sorgu | info | SSG | — |
| `/btu-calculator` | BTU hesaplama asistanı: 4 soru → önerilen kapasite ve katalogdaki klimalar | info | SSG | — |
| `/applications/:type` | Yetkili servis / yetkili satıcı başvuru formu (simülasyon) | default | SSG | — |
| `/member-benefits` | Üyelik avantajları (üyeye özgü özellikler, misafir / üye karşılaştırması) | info | SSG | — |
| `/after-sales-terms`, `/customer-satisfaction`, `/product-security` | Satış sonrası hizmetler hüküm ve koşulları, müşteri memnuniyeti politikası, ürün güvenlik açığı bildirimi | info | SSG | — |
| `/*` (eşleşmeyen) | 404 sayfası (HTTP 404) | default | SSR | — |
| hata | `error.vue` — 404 / 500 | default | — | — |

**Modal ve çekmeceler (global, `app.vue`):** mini sepet, menü çekmecesi (3 seviye; her genişlikte), adres ekle/düzenle modalı, giriş
modalı, hızlı ürün önizleme (karttaki "Hızlı Bak" düğmesi), taksit tablosu, onay penceresi, toast bildirimleri, arama katmanı, çerez
bandı, karşılaştırma çubuğu. **Sayfa düzeyinde:** "Tüm filtreler" çekmecesi (`FilterPanel`, her genişlikte; kategori, tüm ürünler, arama, seri ve kampanya
detayı sayfaları), ürün kartlarındaki ödül görseli penceresi (`AwardLightbox`; `ProductGrid` / `ProductCarousel` içinde) ve organizmaların
kendi `ModalShell` pencereleri (ürün galerisi büyütme, öne çıkan özellik ayrıntısı, yorum bilgisi, ödeme sözleşmeleri).

**Ödeme adım göstergesi:** `StepIndicator` (molekül) `checkout` layout'unun içinde, iç içe üst sayfa `pages/checkout.vue`'da çizilir;
adım durumu rotadan ve `checkout` store'undan gelir, layout'lar store okumaz (Atomic kuralı).

**Dinamik / iç içe rotalar:** `category/[slug]`, `product/[id]`, `brand/[slug]`, `campaigns/[slug]`, `buying-guides/[slug]`,
`spotlight/[slug]`, `applications/[type]`, `order-confirmation/[id]`, `account/orders/[id]`, `[...slug]`; iç içe: `checkout.vue` → `checkout/*`, `account.vue` → `account/*`.
Toplam 54 sayfa dosyası (iç içe üst sayfalar `account.vue` / `checkout.vue` ve yönlendiren `checkout/index.vue` dahil). Sayfa geçişleri
`page` transition'ı ile (180 ms opaklık, `prefers-reduced-motion`'da kapalı; güvenlik ağı: §10).

## 10. Durum yönetimi, composable'lar, middleware

**Pinia store'ları (`stores/`)**

| Store | Sorumluluk | Kalıcılık |
|---|---|---|
| `auth` | Firebase oturumu, profil, giriş/kayıt/çıkış, Google ile giriş, şifre sıfırlama | Firebase |
| `cart` | Sepet satırları, adet sınırları, kupon, ara toplam/indirim/kargo hesabı | localStorage (misafir) + Firestore `carts` (üye); girişte birleştirilir |
| `favorites` | Favori ürün kimlikleri | localStorage + Firestore `favorites` |
| `compare` | Karşılaştırma listesi (en fazla 3 ürün) | localStorage |
| `catalog` | Menü, kategori ağacı, seriler, son bakılan ürünler | SSR'da `callOnce` ile bir kez yüklenir |
| `ui` | Modal/çekmece durumu, toast kuyruğu, onay penceresi (Promise tabanlı) | — |
| `checkout` | Ödeme adımları, seçilen adres/kargo, sipariş oluşturma | sessionStorage |

**Composable'lar (`composables/`, 30 dosya):** veri — `useApi`, `useProducts`, `useProduct`, `useProductFilters` (filtre ⇄ URL senkronu),
`useListingLoadMore` ("Daha fazla görüntüle"), `useCart`, `useFavorites`, `useCompare`, `useAddresses`, `useOrders`, `useReviews`,
`useRegisteredProducts` (kayıtlı ürünler), `useStoreSearch` (yetkili satıcı / servis araması), `useModelLookup` (model numarası sorgusu),
`useSearchSuggestions`, `useRecentSearches`; sayfa yolu — `useFooterBreadcrumb` / `useFooterBreadcrumbItems` (aynı dosya; footer'daki yol);
oturum — `useLogout` (kullanıcı menüsü ve hesap menüsünde ortak çıkış akışı); form/SEO — `useFormValidation`, `useSeo`, `useToast`;
arayüz — `useBreakpoint`, `useScrollLock`, `useFocusTrap`, `useClickOutside`, `useStickyHeader`, `useScrollSpyLock`, `useHydrated`,
`useDebouncedRef`, `useLocalStorage`.

**Middleware:** `auth` (giriş yoksa `/login?redirect=…`), `guest` (girişliyse hesap sayfasına; yönlendirme hedefi yalnız site içi yol),
`cart-not-empty` (boş sepetle ödeme yok), `checkout-step` (adım atlamayı engeller), `ui-reset.global` (rota değişince modal/çekmeceleri kapatır).

**Plugin'ler (3, yalnız istemci):** `firebase.client.ts` (yapılandırmayı `runtimeConfig`'ten kaydeder; SDK'yı yüklemez — oturum
dinleyicisi sayfa boşa çıkınca `onNuxtReady` ile, korumalı sayfalarda middleware ile hemen başlar), `persistence.client.ts`
(sepet/favori/karşılaştırma kalıcılığı, girişte misafir sepetinin hesaba birleştirilmesi, sekmeler arası eşitleme — oturum açık sekme
sepet ve favorilerde yalnız kendi hesabına ait değişikliği alır, hesaba bağlı olmayan karşılaştırma listesi her zaman alınır; başka
sekmeden alınan liste geri yazılmaz; site verileri engelliyse durum yalnız bellekte tutulur, sayfa yine çalışır) ve
`page-transition.client.ts` (`page-transition-guard`, sayfa geçişinin güvenlik ağı). Layout değişen gezinmede, hata sayfasından
dönüşte ve CSR sayfanın ilk açılışında çıkan eski sayfa olmadığı için Nuxt'ın geçiş sözü hiç çözülmüyor; eski sayfanın head kayıtları
(ör. JSON-LD) sonraki sayfalarda kalıyor, başa kaydırma yapılmıyordu. Eklenti asılı sözü `page:loading:end` / `app:error` anında çözer
(çıkış animasyonu sürüyorsa en geç 1 sn sonra) ve unhead'in DOM çizimi sürerken kaçırdığı head güncellemesini çizim bitince yeniden
tetikler (ayrıntı: `docs/ARCHITECTURE.md` §12).
Sunucu (Nitro): `server/plugins/compression.ts` (yanıt sıkıştırma), `server/routes/robots.txt.ts` ve `sitemap.xml.ts`.

## 11. Express katalog API'si

`server-api/` — port 3001, **28 uç (24 GET + 4 POST)**, veri `server-api/data/*.json` (**124 ürün, 19 kategori, 9 seri, 13 kampanya**,
12 yetkili satıcı, 9 SSS grubu (46 soru), 3 kargo yöntemi, 3 kupon, 13 satın alma rehberi, 56 içerik sayfası, 10 örnek bülten, 14 kategorinin sayfa içeriği (45 kutucuk, 70 tanıtım satırı), 4 örnek servis kaydı). Tüm yanıtlar tipli `{ data }` /
`{ data, meta }`; hatalar tutarlı `{ error: { status, code, message, details? } }` (400 `BAD_REQUEST`, 404 `NOT_FOUND`, 405
`METHOD_NOT_ALLOWED`, 422 `VALIDATION_ERROR`, 500 `INTERNAL_ERROR`); CORS izin listesi.

| Uç | Açıklama |
|---|---|
| `GET /api/health` | Sağlık + veri sayıları |
| `GET /api/products` | **Filtre** (kategori, seri, kampanya, fiyat aralığı, stok, indirim, teknik facet'ler), **sıralama** (önerilen, fiyat, puan, yeni, indirim), **sayfalama**, arama, `ids` |
| `GET /api/products/:id` | Ürün detayı |
| `GET /api/products/:id/similar` | Benzer ürünler |
| `GET /api/categories` (`?tree=true`, `?home=true`) | Kategoriler / ağaç / ana sayfa vitrini |
| `GET /api/categories/:slug` | Kategori + alt kategoriler + breadcrumb + sayfa içeriği (kutucuklar, tanıtım satırları, klima listesinde tanıtım kartı) |
| `GET /api/brands`, `GET /api/brands/:slug` | Seriler |
| `GET /api/campaigns` (**sayfalı**, `?active=true`, `sort`), `GET /api/campaigns/:slug` | Kampanyalar |
| `GET /api/banners?placement=` | Banner'lar |
| `GET /api/search?q=` | **Sayfalı** arama (Türkçe karakter duyarsız, ek toleranslı) + facet'ler |
| `GET /api/search/suggestions?q=` | Arama önerileri |
| `GET /api/navigation` | 3 seviyeli menü |
| `GET /api/stores` (**sayfalı**, `?city=&q=&service=`) | Yetkili satıcılar ve servisler (`service=Teknik Servis` yalnız teknik servisi olanlar) |
| `GET /api/faq`, `GET /api/shipping-methods`, `GET /api/installments?amount=`, `GET /api/coupons/:code` | Yardımcı uçlar |
| `GET /api/guides` (`?category=`), `GET /api/guides/:slug` | Satın alma rehberleri: özet listesi, kategoriye göre **filtreli** (üst kategori alt kategorilerin rehberlerini de getirir; katalogda olmayan kategori 400) / rehber detayı (yoksa 404) |
| `GET /api/spotlights` (`?area=`), `GET /api/spotlights/:slug` | İçerik sayfaları: bölüme göre **filtreli** özet listesi / sayfa blokları (yoksa 404) |
| `GET /api/press` (**sayfalı**, `?from=&to=`) | Basın bültenleri: ay aralığına göre **filtreli**, yeniden eskiye |
| `POST /api/applications` | Yetkili servis / satıcı başvurusu (simülasyon): 201 + başvuru numarası; 422 alan hataları. Kayıt yalnız bellekte tutulur |
| `POST /api/contact` | İletişim formu (sunucu tarafı doğrulama, 422 alan hataları) |
| `POST /api/service-requests` | Servis talebi (simülasyon): 201 + kayıt numarası (`SR-YYYY-NNNNNN`, durum `received` — "Talep alındı"); 422 alan hataları, 400 geçersiz gövde. Randevu en erken yarın, en geç 30 gün sonrası; pazar günü reddedilir |
| `POST /api/service-requests/lookup` | Onarım takibi: kayıt numarası + telefonun son 4 hanesi → 200 durum + durum geçmişi (ad, telefon, e-posta, adres döndürmez); 404 (kayıt yoksa da hane eşleşmezse de aynı mesaj), 422 biçim hatası. GET değil POST: telefon hanesi URL'ye ve sunucu günlüklerine girmez |

Servis talepleri ve başvurular yalnız bellekte tutulur: API 4 kurgusal servis kaydıyla açılır (§2), yeni talepler sıradaki numarayı alır (`SR-2026-100005`, …)
ve API yeniden başlayınca silinir. Her uçta desteklenmeyen yöntem 405 döner.

Ayrıntılı sözleşme: [`docs/ARCHITECTURE.md` §8](docs/ARCHITECTURE.md).

## 12. Firebase veri modeli ve güvenlik

| Koleksiyon | Belge | Kural |
|---|---|---|
| `users` | `{uid}` — profil + kayıtlı ürünler (`registeredProducts`, en çok 20) | yalnız sahibi |
| `carts` | `{uid}` — sepet satırları + kupon | yalnız sahibi |
| `favorites` | `{uid}` — ürün kimlikleri | yalnız sahibi |
| `addresses` | otomatik — `userId` alanlı | yalnız sahibi |
| `orders` | otomatik — `userId` alanlı | sahibi oluşturur/okur; güncelleme/silme yok |
| `reviews` | otomatik | herkes okur; yalnız sahibi yazar/siler; puan 1–5, yorum ≤ 2000 karakter |

Kurallar: [`firestore.rules`](firestore.rules). Kart numarası **hiçbir yerde saklanmaz**; siparişe yalnız kart markası ve son 4 hane yazılır.

## 13. Kalite: test, tip denetimi, erişilebilirlik

- `npm test` — Vitest 4, **48 dosya / 670 test, tümü geçiyor** (`tests/unit` 27, `tests/api` 20, `tests/rules` 1): birim testleri
  (biçimlendirme, doğrulama kuralları, sepet/fiyat hesapları, sorgu motoru, servis yardımcıları, rehber, servis talebi, başvuru, BTU hesabı,
  model numarası ve ürün kaydı yardımcıları,
  hata mesajları, sıkıştırma kararı, engelli depolama ve sekmeler arası eşitleme kararı, kaydırma sabitlemesi), supertest ile tüm API uçları ve emülatöre karşı Firestore güvenlik kuralları (emülatör kapalıysa bu
  dosya atlanır).
- `npm run typecheck` (vue-tsc + API için `tsc`) ve `npm run check:any` ("Açık 'any' kullanımı yok") temiz — strict TypeScript.
- `npm run build` hatasız (184 prerender rotası); iki uyarı verir: Vite'ın Firebase SDK parçası için "500 kB'tan büyük parça" uyarısı
  (~600 KB küçültülmüş, ~155 KB brotli; parça tembel yüklenir, uyarı bilinçli olarak bastırılmadı) ve prerender başlarken Nitro'nun, Nuxt'ın
  kendi iç modülü `@nuxt/nitro-server/…/cache-driver.js` için verdiği "could not be resolved – treating it as an external dependency"
  uyarısı (proje kodundan gelmez; derleme ve prerender etkilenmez). `npm run generate`: 543 rota, 0 hata (aynı iki uyarı).
  API'nin önceden açık olması gerekmez; `npx nuxt build` ve `npx nuxt generate` de aynı sonucu verir. Komut hata iletisi yazmadan yarıda
  kalırsa bilgisayarın belleği yetmemiş olabilir: açık programları kapatıp yeniden deneyin.
- Her sayfa `useSeo()` ile başlık/açıklama/OG/canonical üretir (yalnız yönlendirme yapan `checkout/index.vue` hariç). JSON-LD: ürün
  sayfasında `Product` + `BreadcrumbList`, SSS'de `FAQPage`, rehber detayında `Article` + `BreadcrumbList`, kategori ve kampanya
  sayfalarında `BreadcrumbList`, ana sayfada `WebSite`. `/robots.txt` CSR yollarını taramaz; `/sitemap.xml` 262 adres içerir.
- Yükleniyor (iskelet), hata (yeniden dene) ve boş durumları; API'ye ulaşılamazsa kullanıcıya dönük bağlantı mesajı gösterilir (geliştirme
  modunda ek olarak `npm run api` ipucu — `utils/errors.ts`); konsol temiz (hidrasyon uyuşmazlığı yok).
- Uçtan uca denetimler (repoya eklenmeyen Edge + Chrome DevTools Protocol betikleri; üretim derlemesi, API ve Firebase emülatörleriyle):
  - **Duman testi 10/10 adım:** misafir ana sayfa (Google'a istek yok), tek ve sabit hero görselinin yüklenmesi (slayt denetimi yok),
    e-postayla giriş → `/account`, sipariş listesi, Firestore'dan ürün yorumları, sepete ekle → Firestore `carts/{uid}` eşitlemesi, ödeme
    adres adımı, temizlik, çıkış, temiz konsol.
  - **Sayfa geçişi denetimi 19/19 adım** (geliştirme sunucusunda ve üretim derlemesinde): istemci tarafı gezinmenin sonucu (başlık,
    canonical, robots, JSON-LD türleri, kaydırma konumu, asılı geçiş sözü, geçiş sınıfları, konsol) aynı sayfanın taze yüklenişiyle
    karşılaştırılır — layout değişen zincir, geri tuşunda kaydırmanın geri gelmesi, hata sayfası ve dönüş, `/cart`'ın ilk açılışı, sayfa
    içi çapa. Konsolda 0 uyarı, 0 hidrasyon sorunu, 0 Vue uyarısı.
  - **Videodaki akışın provası 18/18 adım** (25.12.2026; temiz klonun üretim derlemesinde 1440 ve 1920 px): gerçek
    fare tıklaması ve klavye girdisiyle arama önerileri → filtre → ürün → adet → mini sepet → `PROFILO10` → giriş → adres → kargo →
    reddedilen kart uyarısı → geçerli kart → sipariş onayı → Firestore `orders` belgesi (karttan yalnız marka ve son 4 hane) →
    siparişlerim → rehberin yapışkan bölüm çubuğu → servis formu → onarım sorgusu; konsol temiz.
  - **Kaydırma konumu** (üretim derlemesi; 375, 768 ve 1440 px): çapalı adres doğrudan açılınca, bölüm sekmesine tıklanınca, geri / ileri
    tuşunda, F5'te ve başka siteden dönüşte bölüm ya da okunan yer tam yerinde (fark 0 px).
  - Dürüst not: ilk üretim duman koşusunda 1 adım, betik sayfa kurulumu bitmeden gezindiği için (uygulama değil test zamanlaması) başarısızdı;
    sonraki 5 koşu 10/10 ve temiz. Bir geçiş koşusu başsız tarayıcının `requestAnimationFrame`'i duraklatması yüzünden (ortam) başarısız oldu; araç
    Edge'i arka plan kısıtlamaları kapalı başlatacak şekilde düzeltildi, yeniden koşu 19/19 temiz. Son doğrulamada iki araç yine ilk
    koşuda başarısız oldu (15 ve 4 adım): başsız Edge hedef listesinin başına kendi eşitleme onay penceresini koyuyordu ve araçlar sekme
    yerine onu sürüyordu; `--disable-sync` ve `--disable-extensions` bayraklarıyla 19/19 ve 10/10.
  - **Son doğrulamanın yeniden üretim betikleri** (ajanların kendi düzenekleri, yeni derlemede): çapa ve geri dönüş konumu 31 senaryonun
    29'unda tam hedefte (yeni sayfa, geri tuşu, başka sayfadan ve sayfa içi çapa, azaltılmış hareket, çapalı doğrudan açılış; 375–2560 px;
    kalan 2 senaryoda betik bağlantıya tıklayamıyor, düzeltmeden önce de); "Beni hatırla" kapalı oturum + iki misafir sekmede 18 denemede
    0 veri kaybı (düzeltmeden önce 21'de 12), oturum sekmesi kapanınca yeni misafir sekme paylaşılan listeleri yine temizliyor, hesap
    değişmiyor; sınırdaki okların odak halkası beyaz zeminde 8,75:1 (önce 2,08:1), zorunlu renklerde 14,37:1; /search'te sayfa içi
    aramadan sonra odak H1'de, "0 sonuç" ara görüntüsü yok.
- **Depodan temiz kurulum denemeleri (teslimden önce):** 106 commit'lik depo boş bir klasöre klonlandı (`main`, 573 dosya;
  Windows'ta `core.autocrlf=true` olmasına rağmen `.gitattributes` sayesinde bütün metin dosyaları LF). Orada `npm install` (Node 24.20,
  npm 11.19; 1–2 dk) `.env`'yi `.env.example`'dan oluşturdu; `npm run typecheck` ve `npm run check:any` temiz; `npm run dev:full` tek
  komutla API'yi, siteyi, emülatörleri ve örnek veriyi açtı; emülatörler açıkken Vitest 35 dosya / 416 test; geliştirme sunucusunda duman
  testi 10/10. API kapalıyken `npm run build` (44 prerender rotası) ve `npm run generate` (398 rota) API'yi kendisi açıp kapattı, hata yok
  (aynı iki uyarı). `npm run emulators` + `npm run seed:firebase` + `npm run preview` ile üretimde duman testi 10/10, geçiş denetimi 19/19,
  230 iç bağlantının (32'si sorgulu) hepsi 200 (kırık bağlantı yok), sayfa düzeyi 404'ler br / gzip / sıkıştırmasız doğru çizildi. Tek
  kusur: `npm install` kilit dosyasındaki fazlalık bir kaydı silip çalışma ağacını değiştirdi. Düzeltme commit'lerinden sonra (`531969c`)
  depo yeniden klonlandı: `npm install` sonrası `git status` temiz (kilit dosyası değişmedi); typecheck ve `check:any` temiz, Vitest 416
  test, `build` 44 ve `generate` 398 rota, hata yok (AI-LOG #20, #21). Benzerlik turları ve son denetimlerden sonra (`fe82e10`,
  169 commit) depo üçüncü kez klonlandı: `npm install` (45 sn) sonrası `git status` temiz; typecheck ve `check:any` temiz, Vitest
  37 dosya / 471 test, `build` 62 ve `generate` 416 rota, hata yok (aynı iki uyarı; AI-LOG #24). Bundan önceki bir denemede `build` ve
  `generate`, bilgisayarın belleği tükendiği için yarıda kalmıştı (proje dışı neden, AI-LOG #23). Son karşılaştırma turundan sonra
  (`b8b36a5`, 193 commit, 645 dosya) depo dördüncü kez klonlandı: `npm install` (34 sn) sonrası ve en sonda `git status` temiz; typecheck
  ve `check:any` temiz, Vitest 37 dosya / 487 test, `generate` 416 ve `build` 62 rota, hata yok. O kopyada `npm run preview` ile duman
  testi 10/10, geçiş denetimi 19/19; 14 sayfa × 4 genişlikte (375 / 768 / 1200 / 1600 px) yatay taşma, konsol hatası ve başarısız istek
  yok (AI-LOG #26). GitHub'a gönderildikten sonra depo oradan klonlandı (`b9b780d`, 207 commit): `npm install` (28 sn), typecheck, `check:any`,
  birim ve API testleri ile `build` hatasız (AI-LOG #27). Eksik sayfalar eklendikten sonra (26.12.2026) depo GitHub'dan yeniden klonlandı
  (`98cc7c3`, 307 commit, 708 dosya): `npm install` (19 sn) sonrası ve en sonda `git status` temiz; typecheck ve `check:any` temiz,
  Vitest 48 dosya / 670 test, `build` 184 ve `generate` 543 rota, hata yok; `npm run dev:full` 20 sn'de örnek veriyle hazır, duman testi
  10/10. Bu turun üretim derlemelerinde 316 iç bağlantının hepsi 200; 49 herkese açık adres ve 6 hesap sayfası 390 / 768 / 1440 px'te,
  statik çıktıdan 23 adres 390 / 1440 px'te konsol hatası, yatay taşma ve kırık görsel olmadan açıldı (AI-LOG #28). Depo oluşturulmadan
  önce aynı denetimler `.gitignore` dışı 572 dosyanın kopyasında da yapılmıştı (AI-LOG #19).
- Erişilebilirlik: atlama bağlantısı, anlamlı `alt`, ikon düğmelerinde `aria-label`, form alanlarında `label` + `aria-invalid` +
  `aria-describedby`, modal/çekmecelerde odak tuzağı ve ESC, görünür odak halkası; dokunma alanı ikon düğmelerinde ≥ 44 px, logo ve enerji
  etiketinin bilgi düğmesi gibi küçük hedeflerde ≥ 24 px (WCAG 2.5.8). Sayfayla gelen sabit bilgi notları `AlertBox` `:live="false"` ile
  `role="note"`dur (canlı bölge değil; hata/durum mesajları `alert` / `status` kalır); aynı sayfadaki çapa/sorgu bağlantıları
  `aria-current="false"` ile "geçerli sayfa" diye okunmaz (`InfoCard` `samePage`); ürün galerisinin ve rehber kaydırıcılarının slaytları
  `role="group"` + `aria-roledescription="slayt"` taşıyan `div`'lerdir, liste öğesi değil (`<li>`'ye bu rol verilemez; ürün sayfasında
  Lighthouse erişilebilirliği o ölçümde 96 → 100, rehber detayında 24.12 ölçümünde çıkan `aria-allowed-role` ve `list` hataları bununla gitti).
  Sınıra varan denetimler (kaydırıcı ve galeri
  okları, sepet / ürün adet −/+, sayfalama okları) yerel `disabled` yerine `aria-disabled="true"` alır: odaktaki düğme sona varınca klavye
  odağı sayfanın başına (`<body>`) düşmez; pasif görünüm öğenin değil boyasının soluklaşmasıyla çizilir, odak halkası tam renkte kalır.
  Kaydırıcıların dış bölümü başlığın adını, içteki kaydırıcı bölgesi ondan farklı bir ad taşır: çoğunda "<başlık> kaydırıcısı", seri
  sayfasındaki "Diğer seriler" kaydırıcısında "Diğer Profilo serileri", rehber detayındaki görsel kaydırıcılarında "<bölüm başlığı>:
  görseller" (iç içe aynı adlı iki bölge yok). Çerez bandı /privacy'den yeniden açılınca odağı alır (başka sekmede sıfırlanınca almaz),
  karar verilince odak düğmeye döner. /search'te sayfa içi kutudan aranınca kutu gizlendiği için odak H1'e taşınır; ürün detayının sekme
  çubuğu sekiz bölümün hepsinde odağı bölüm başlığına taşır.
- Duyarlı tasarım: mobil (< 720 px), tablet (720–1199 px), masaüstü (≥ 1200 px) ve geniş ekran (≥ 1600 px) kırılımları.

**Lighthouse** — Lighthouse 12.8.2, Microsoft Edge 159 (başsız), üretim önizlemesi (`npm run build` + `npm run preview`, API 3001);
mobil = Lighthouse varsayılanı (Moto G Power öykünmesi, simüle yavaş 4G, 4× CPU yavaşlatma), masaüstü = `--preset=desktop`.
Değerler **mobil / masaüstü**; mobil performans 3 koşunun medyanıdır (26.12.2026, son derleme):

| Sayfa | Performans | Erişilebilirlik | En iyi uygulamalar | SEO |
|---|---|---|---|---|
| `/` | 72 / 97 | 96 / 96 | 100 / 100 | 100 / 100 |
| `/category/camasir-makinesi` | 75 / 97 | 96 / 96 | 100 / 100 | 100 / 100 |
| `/product/CGK264Y0TR` | 76 / 97 | 97 / 97 | 100 / 100 | 100 / 100 |
| `/buying-guides/camasir-makinesi-secimi` | 73 / 97 | 96 / 96 | 100 / 100 | 100 / 100 |
| `/buying-guides/buzdolabi-secimi` | 69 / 96 | 96 / 96 | 100 / 100 | 100 / 100 |
| `/services` | 80 / 99 | 96 / 96 | 100 / 100 | 100 / 100 |
| `/repair` | 85 / 99 | 96 / 96 | 100 / 100 | 100 / 100 |

Erişilebilirlikte düşen tek denetim `color-contrast`: turuncu düğme, rozet ve kart etiketleri (3,11:1 ve 3,05:1; bilinçli sapma, §15).
Benzerlik turlarından önceki ölçümde, koyulaştırılmış turuncuyla, her sayfada 100'dü. CLS her ölçümde 0 (yalnız `/` mobilde 0,008); masaüstü LCP 0,8–1,2 sn.
Mobil FCP 2,9–4,0 sn ve LCP 3,5–5,9 sn simülasyon değerleridir — ana sayfada kısıtlamasız gözlenen FCP 0,24 sn, LCP 0,37 sn.
**Ölçüm koşulu:** bilgisayar boştayken ölçüldü (Lighthouse'un CPU göstergesi `benchmarkIndex` 2876–4460). Mobil performans ve TBT
makinenin o anki yüküne göre değişir: aynı yedi sayfa bilgisayar yüklüyken 24.12'de 57–81, 25.12'de 62–80 aldı, FCP ve LCP aralıkları
ise birbirine yakın kaldı. Masaüstü puanları her ölçümde 96–99'dur; erişilebilirlik / en iyi uygulamalar / SEO makine hızına bağlı
değildir (ürün sayfası Firebase emülatörü açıkken ölçülmelidir, yoksa bağlantı hatası konsola düşer). Görsel ağırlıklı sayfaların
mobilde 80'in altında kalmasının iki nedeni var: tarayıcının yerel tembel yükleme eşiği yüzünden ilk boyamadan önce başlayan görseller
ve kuralları zaten satır içi olan engelleyici CSS bağlantıları (ayrıntı ve neden giderilmediği: §15).

Ölçüm geliştirme sunucusunda değil, üretim derlemesinde yapılmalıdır: `npm run build` → `npm run preview` → Chrome DevTools > Lighthouse
(ya da `npx lighthouse http://localhost:3000/ --preset=desktop`). Uygulanan iyileştirmeler: dinamik HTML/JSON için brotli/gzip,
derlemede `.br/.gz` statik dosyalar, Firebase SDK'sının tembel yüklenmesi (ilk pakette yok; Google betiği yalnız Google ile girişte),
LCP görselinde (ana sayfada tek, sabit hero görseli) `fetchpriority="high"`, diğer görsellerde `loading="lazy"`.

**Üretim sunucusuna özgü sıkıştırma hatası (giderildi):** `server/plugins/compression.ts` Nuxt'ın hata sayfasını çizen iç isteği
(`/__nuxt_error`) de sıkıştırıyordu; hata işleyicisi bu ikili gövdeyi metin olarak okuyup `content-encoding: br` başlığıyla ilettiği için
sayfa düzeyindeki 404'ler (ör. `/product/YOK`, `/buying-guides/yok-rehber`) tarayıcıda boş, sürekli yüklenen bir sayfada kalıyordu
(eklenti geliştirme modunda kapalı olduğundan orada görünmüyordu). Karar artık saf `utils/compression.ts` → `pickResponseEncoding()`
fonksiyonundadır: iç hata çizimleri hiç sıkıştırılmaz, `;q=0` dikkate alınır, en az 1024 bayt, yalnız HTML/JSON, br gzip'e tercih edilir
(`tests/unit/compression.test.ts`).

## 14. Gereksinim karşılama tablosu

| Gereksinim | Minimum | Bu projede |
|---|---|---|
| Sayfa | 15 | 54 sayfa dosyası (+ `error.vue`) |
| Layout | 4 | 5 (default, auth, checkout, account, info) |
| Atom / Molekül / Organizma | 15 / 12 / 8 | 25 / 56 / 68 |
| Pinia store | 5 | 7 |
| Composable | 6 | 30 dosya (31 dışa aktarılan `use*`; `docs/USAGE-MAP.md` §6) |
| Middleware | 3 | 5 |
| Dinamik / iç içe rota | 4 | 10 dinamik + 2 iç içe grup |
| Express GET ucu | 12 (≥ 2 filtre/sıralama/sayfalama) | 24 GET (+4 POST); sayfalı: products, search, campaigns, stores, press; sıralamalı: products, search, campaigns; filtreli: products, search, campaigns, stores, guides, spotlights, press |
| Firestore koleksiyonu | 4 | 6 |
| Render modu | SSR 6 · SSG 4 · CSR 2 | rota (URL deseni) olarak SSR 11 (+ 404 yakalayıcı) · SSG 22 sayfa + 13 rehber detayı + 56 içerik sayfası · CSR 17 rota; sayfa dosyası olarak SSR 12 · SSG 23 · CSR 19 (§8, `docs/USAGE-MAP.md`) |
| TypeScript tipi | 12 | 169 dışa aktarılan tip/arayüz (+1 yeniden dışa aktarım) |
| Kırılım | 3 | 4 (mobil / 720 / 1200 / 1600 px) |
| Doğrulamalı form | giriş, kayıt, adres, ödeme | + iletişim, profil, yorum, şifre sıfırlama, kupon, servis talebi, onarım sorgusu, başvuru, model numarası, ürün kaydı |
| Örnek veri | 100 ürün · 10 kategori · 8 marka | 124 ürün · 19 kategori · 9 seri (Profilo tek marka olduğundan "marka" boyutu ürün serileriyle karşılandı: `server-api/data/brands.json`, `/api/brands`, `/brand/:slug`) |
| Test kullanıcısı + örnek sipariş | 1 + 1 | `scripts/seed-firebase.ts`: test kullanıcısı, kargodaki 1 sipariş, 2 adres, favoriler, sepet, yorumlar (`npm run dev:full` otomatik yükler) |
| AI-LOG kaydı | 10 | 29 kayıt (`AI-LOG.md`) |
| Git commit | 50 | 300'den fazla commit (`main`; Conventional Commits, katman katman bağımlılık sırasıyla: kod bağımlılık grafiğinde 0 ters sıra; ilk commit son `nuxt.config.ts` ve `package.json`'u içerdiği için sonraki dosyalara ileri başvurur). İlk 106 commit teslimden önce, 23.12.2026'da bir betikle 12 saniyede yazıldı (dosyaların son hâli; ara commit'ler tek başına derlenmeyebilir); sonraki 8 commit yeniden denetimden sonraki düzeltmeler (AI-LOG #21), 22 commit benzerlik turları (AI-LOG #22), 21 commit son kalite kontrolü ve doğrulama düzeltmeleri (AI-LOG #23), 12 commit ikinci görsel listesi ve iki rehber şablonu (AI-LOG #24; bu üç turun commit'leri 24.12.2026'da, doğrulamalardan sonra bir betikle art arda), 28 commit gerçek sayfalarla son karşılaştırma ve belgeler (AI-LOG #25, #26; 25.12.2026'da, yine bir betikle); 13 commit GitHub'a gönderme hazırlığı ve sonrası (AI-LOG #27); kalanı gereksinim denetiminin düzeltmeleri ve eksik sayfalardır (AI-LOG #28; 25–26.12.2026'da, iş ilerledikçe küçük öbekler hâlinde). Tarihler gerçektir, geçmişe tarih atılmadı; gönderilmeden önce yazar e-postası GitHub'ın noreply adresine çevrilip görsellerin meta verisi temizlendiği için yalnız commit kimlikleri değişti (AI-LOG #20–#27) |

**Bonus maddeleri:**

| Bonus | Durum |
|---|---|
| Birim testleri (Vitest) | ✔ 48 dosya / 670 test (birim + API + Firestore kuralları) |
| Lighthouse performans ≥ 80 | ◐ kısmen — masaüstü 96–99 (7/7 sayfa); mobil (Lighthouse varsayılanı, 3 koşunun medyanı) 69–85, 7 sayfanın 2'sinde ≥ 80; mobil puan makinenin yüküne göre oynuyor (gerekçe: §13, §15) |
| Erişilebilirlik iyileştirmeleri | ✔ odak tuzağı, klavye ile gezinme, `aria-*` etiketleri, içeriğe geç bağlantısı, Lighthouse erişilebilirlik 96–97 (ölçülen 7 sayfa, mobil ve masaüstü; düşen tek denetim turuncu etiketlerin karşıtlığı, §15) |
| Canlı yayın (deploy) | ✘ bilinçli olarak yapılmadı — çalışan bir kopyası internete konmadı ("yayımlanmaz" kuralı); marka ve görsellerin izni yalnız ders kapsamındadır |
| Çoklu dil (i18n) | ✘ yok (arayüz yalnız Türkçe) |
| Karanlık tema | ✘ yok (hedef sitede de yok; renkler `main.css` token'larında toplandığı için eklenebilir) |

## 15. Bilinen eksikler ve bilinçli sapmalar

- **Tahmini fiyatlar:** Kaynak sayfada fiyatı görünmeyen 9 ürünün (`BMS682V7`, 6 klima modeli, `KM8612HTR`, `PSP6U630`) fiyatı kardeş
  modellerden tahmin edildi.
- **Puan ve yorum sayıları:** Kaynak sayfalarda yalnız 24 ürünün puanı vardı; 60 ürünün puanı ve yorum sayısı örnek veridir (ürün
  kodundan üretildi). Yazılı yorumlar Firestore'dan gelir ve örnek veride yalnız birkaç üründe vardır; bu yüzden puanı görünen bir ürünün
  yorum listesi boş olabilir (bölüm bunu yazar).
- **Metinler:** Ürün açıklamaları, öne çıkan özellik metinleri ve bilgi sayfaları özgün olarak yeniden yazıldı; Profilo'nun pazarlama
  metinleri birebir kopyalanmadı. Teknik değerler (ad, kod, enerji sınıfı, kapasite vb.) olgusal veridir.
- **Simülasyon:** Ödeme, kargo takibi, stok düşümü ve e-posta gönderimi yoktur; sipariş Firestore'a "alındı" durumuyla yazılır.
  Sipariş tutarı istemciden gelir, sunucuda yeniden hesaplanmaz (Firestore kuralları yalnız sahipliği ve alanların biçimini denetler);
  gerçek bir mağazada bu hesap sunucuda yapılır. Set kampanyalarının indirimi sepette hesaplanmaz, sepet yalnız kupon ve kargoyu
  uygular. "Bu yorum faydalı mıydı?" oyu kaydedilmez.
  Servis talepleri ve onarım takibi de simülasyondur: kayıtlar Express API'nin belleğinde tutulur (API yeniden başlayınca 4 örnek kayda
  döner), e-posta/SMS gönderilmez. Şifre sıfırlama e-postası emülatörde gönderilmez (emülatör arayüzünde görünür).
- **Servis randevusu ve onarım sorgusu:** Onarım sorgu ucunda (`POST /api/service-requests/lookup`) hız sınırlaması yoktur — gerçek bir
  sistemde 4 haneli kod deneme-yanılmayla bulunabilir (oran sınırlama / geçici kilit gerekir). Randevu tarihi resmî tatilleri denetlemez;
  yalnız pazar günleri reddedilir.
- **Veri üretimi:** Ürün adı, kodu, fiyatı, enerji sınıfı gibi olgusal bilgiler geliştirme sırasında hedef sitenin herkese açık ~20
  kategori/kampanya sayfasının HTML'inden **bir kez** çıkarıldı; 207 görsel ders yürütücüsünün izniyle bir kez indirildi (AI-LOG #3);
  benzerlik turlarında ders yürütücüsünün izniyle ve her listeye öğrencinin ayrı onayıyla Profilo'nun medya sunucusundan iki listede
  74 görsel daha bir kez indirildi: 61 (57 yeni dosya + 4 değiştirilen görsel; commit `870a90b`, AI-LOG #22) ve 13 (AI-LOG #24).
  Hedef sitenin API'lerine istek atılmadı; çalışan uygulama hedef siteye hiç istek göndermez (görseller ve yazı tipleri yereldir).
  Tek seferlik yardımcı betik teslime dahil edilmedi; veri yerel JSON'dadır, elle düzenlenebilir ve API açılışta yapısal olarak doğrulanır.
- **Emülatör:** Java 21+ gerektirir; Firebase CLI sürümü bu yüzden `15.40.0`'a sabitlendi (16.x Java 25 ister).
- **Mobil performans:** Lighthouse mobil simülasyonunda (Moto G Power, simüle yavaş 4G, 4× CPU yavaşlatma) puan 69–85 (son ölçüm, 3 koşunun
  medyanı; görsel ağırlıklı ana sayfa/kategori/ürün/rehber 69–76, bilgi sayfaları `/services` ve `/repair` 80–85; makinenin o anki
  yüküne göre oynuyor, §13); masaüstü 96–99 (§13). İki neden var: (a) tarayıcının yerel tembel yükleme eşiği (görünür alanın ~1250 px çevresi) ana sayfada 31 görselden ~29'unun (~670 KB)
  ilk boyamadan önce indirilmeye başlamasına izin veriyor ve Lighthouse'un simülasyonu bunu FCP/LCP'ye yansıtıyor (kısıtlamasız gözlemde
  ana sayfa FCP 0,24 sn, LCP 0,37 sn); (b) ortak parçalara ait 9 engelleyici CSS bağlantısı (AppFooter, CampaignCard, SliderTrack …)
  yükleniyor, oysa kuralları Nuxt'ın `inlineStyles`'ı ile zaten satır içinde — Nuxt bağlantıyı yalnız CSS dosyasının adı bileşenle
  eşleştiğinde kaldırıyor. 9 bağlantının 7'si tamamen kopyadır, 2'si ise yalnız istemcide çizilen bileşenlerin (kullanıcı menüsü, ürün
  kartı iskeleti) stillerini de taşır; stilsiz görünüm anlarına yol açmamak için bağlantılar kaldırılmadı.
- **Turuncu düğmelerde metin karşıtlığı:** Birincil ve çerçeveli düğmeler, rozetler ve sayaçlar Profilo'da ölçülen turuncuyu kullanır
  (#eb6e01; ürün kartındaki "Sepete Ekle" #de6805 üzerinde #f1f1f1 etiket). Beyaz metinle ve beyaz zeminde turuncu metinle karşıtlık
  3,11:1, kart düğmesinde 3,05:1'dir: 12–16 px etiketler WCAG AA'nın 4,5:1 eşiğinin altında kalır (büyük ya da kalın metnin 3:1 eşiğini
  geçer). Faz 3'te AA için koyulaştırılan tonlar (ör. #ba5700 dolgu, 4,72:1) benzerlik turlarında referansla birebir görünüm için geri
  alındı (ders PDF'inin benzerlik ölçütü rengi de sayar). Lighthouse'un erişilebilirlik puanı bu yüzden turuncu etiketli sayfalarda
  100'ün altındadır (§13).
- **`nuxt generate` çıktısı** statik bir anlık görüntüdür: arama ve filtre gibi sorguya bağlı sayfalar ve Express API'ye bağlı
  özellikler için önerilen çalışma biçimi SSR sunucusudur (`npm run build` + `npm run preview`). Sorgu dizgili bağlantılar
  prerender'da atlanır (`nitro.prerender.ignore`; statik barındırmada zaten aynı dosyaya düşerler). Bu ayar önce üst düzey `prerender`
  anahtarına yazılmıştı; Nuxt 3.21'in şeması bu anahtarı tanımadığı için (anahtar Nuxt 4 / `@nuxt/schema` 4.x'e aittir; `@nuxt/test-utils`
  ve `@nuxt/cli`'nin isteğe bağlı eş bağımlılığı olarak geliştirme ortamının `node_modules` köküne düşmüş 4.x şeması onu geçerli
  gösteriyordu; bu fazlalık kopya sonradan kilit dosyasından da çıkarıldı, temiz kurulumda yoktur) sessizce yok sayılıyordu ve önceki
  hatasız `generate` şanstı. Son fazın (Faz 4) sorgulu bağlantılarıyla (`/services?type=…`, rehberlerdeki filtreli kategori bağlantıları,
  `/search?q=…`, `/contact?subject=…`) `nuxt generate` 9 sayfada 500 verdi (Windows'ta `.nuxt/cache/nitro/prerender` içinde `EPERM`
  yeniden adlandırma yarışı); ayar `nitro.prerender`'a taşınınca 398 rota, 0 hata — rehber detayları, `robots.txt` ve `sitemap.xml` artık
  `nuxt build`'de de gerçekten prerender ediliyor.
- **Bağımlılık güvenlik uyarıları:** `npm audit` 23.12.2026 itibarıyla 23 uyarı bildiriyor (17 orta, 6 yüksek). Çoğu yalnız Nuxt 4'te
  giderilmiştir (yığın kuralı gereği Nuxt 3.21'de kalındı); geri kalanlar için `npm audit fix` Nitro'yu 2.14.0'dan 2.13.5'e, unhead'i
  2.1.19'dan 2.1.17'ye düşürmeyi öneriyor. Doğrulanmış sürümler teslimden önce değiştirilmedi. Proje yalnız yerelde çalışan bir ders
  projesidir, canlı yayını yoktur; gerçek bir dağıtımda Nuxt 4'e geçiş ve `npm audit` temizliği gerekir.
- **Diğer küçük eksikler:** Firebase SDK parçası için Vite'ın "500 kB'tan büyük parça" uyarısı (parça tembel yüklenir; uyarı bilinçli olarak
  bastırılmadı); sayfa düzeyindeki hata sayfaları (ör. `/product/YOK`) sıkıştırma hatasının düzeltmesi gereği sıkıştırmasız gönderilir
  (~190 KB, §13); `/after-sales-terms` 768 px genişlikte CLS 0,067 (yazı tipi değişimi; 0,1 eşiğinin altında); altı sayfanın üst görseli
  (ana sayfa, hakkımızda, iletişim, rehber listesi, üyelik avantajları, Home Connect serisi) 1600 px genişliğinde dosyadır, daha geniş
  ekranda büyütüldüğü için hafif yumuşak görünür (2560 px'te 1,6–1,8 kat); Profilo'da karşılığı olmayan öbür 8 seri sayfasının görseli
  600–800 px'tir ve 2560 px'te belirgin yumuşaktır; `/api/health` rehber sayısını raporlamaz; bilinmeyen bir rehber adresine istemci
  tarafı gezinmede 404 sayfasından önce konsola Nuxt'ın "Cannot load payload" uyarısı düşer; "Öne çıkan özellik" filtresi her ürünün
  yalnız ana özelliğine bakar (ör. "Leke Uzmanı" süzgeci, ana özelliği Home Connect olan modelleri göstermez).
- **Satın alma rehberleri:** İki şablon da Profilo'nun kendi rehber sayfalarında ölçüldü. Bilinçli farklar: bölüm çubuğunda pasif sekme
  metni %65 yerine %68 koyulukta (karşıtlık 4,3 → 4,6:1); çubuk kaydırılınca etkin sekme sol okun altında kalmaz, hemen sağında durur; SSS
  rehberinin satırları ayrı soru sayfalarına bağlantı vermek yerine yanıtı özetler; her rehbere kontrol listesi ve ilgili ürünler eklendi.
  Metinler özgündür (AI-LOG #24, #26).
- **Kategori sayfaları:** Tanıtım satırlarının ve kutucukların yeri ve ölçüleri gerçek sayfalardaki gibidir; metinler özgündür, fotoğraflar
  klondaki dosyalardan seçildi ve bir kısmı gerçek sayfadakinden farklıdır (yeni görsel indirilmedi). Çamaşır makinesi filtre çubuğunun
  dördüncü filtresi farklıdır (AI-LOG #26).
- **Katalog kapsamı:** 19 kategori ve 124 ürün vardır (istenen en az 10 kategori ve 100 ürün). Profilo'nun ürün menüsündeki mikrodalga
  fırın, ankastre aspiratör / davlumbaz, elektrikli ızgara, su sebili ve arıtma cihazı, televizyon ile aksesuar kategorileri klonda
  yoktur: katalog, proje başında bir kez veri alınan sayfalarla sınırlıdır ve siteden sonradan toplu veri alınmadı. Bu gruplardan
  televizyon, su sebili ve davlumbazın yalnız yazıları vardır (ör. `/spotlight/televizyonlar`, `/buying-guides/davlumbaz-secimi`).
- **Hedef sitenin öbür sayfaları:** Ürün kategorileri dışında, Profilo'nun üst menüsündeki ve altbilgisindeki her bağlantının klonda bir
  karşılığı vardır (son eksikler Faz 6'da eklendi, AI-LOG #28). Birkaç alt sayfa tek sayfada birleşti: su sebilleri ile su arıtma,
  SingleKey ID tanıtımı ile soruları, televizyon kılavuzları ile genel kılavuz sayfası. Metinler özgündür; telefon, adres ve e-posta gibi bilgiler kurgusaldır. Gerçek içeriği bu projede
  bulunmayan ya da yayımlanması doğru olmayan sayfalar aynı konuyu genel olarak anlatır ve bunu sayfada açıkça yazar:

  | Hedef sitedeki sayfa | Klondaki karşılık | Not |
  |---|---|---|
  | Satın alma rehberleri | `/buying-guides` + 13 rehber detayı | Sayısal değerler katalogla tutarlı |
  | Öne Çıkanlar menüsü (ürün yazıları, ipuçları, merak edilenler), "… Hakkında Bilgi" sayfaları | `/spotlight/:slug` (56 sayfa) | Tek şablon, veri `spotlights.json`; görseller klondaki dosyalardan seçildi, gerçek sayfadakinden farklı olabilir. Televizyon ve su sebili sayfaları genel bilgidir (katalogda bu ürünler yok) |
  | Servis hizmetlerimiz, online servis kaydı, montaj randevusu | `/services` | Servis talebi formu (simülasyon, `POST /api/service-requests`) |
  | Yetkili servisler | `/service-centers` | Kurgusal noktalar; `/stores` ile aynı veri, `service` filtresi |
  | Yetkili servis / yetkili satıcı başvuru formu | `/applications/service-center`, `/applications/dealer` | Simülasyon (`POST /api/applications`) |
  | Kullanım kılavuzları, ürün etiketi sorgulama | `/manuals`, `/product-label` | Model numarası katalogda aranır; PDF dosyası yoktur, düğmeler bilgi mesajı gösterir |
  | BTU hesaplama asistanı | `/btu-calculator` | Yaklaşık hesap: metrekare başına 450 BTU/h klima rehberindeki tablodan gelir, öbür katsayılar kaba varsayımdır; sayfa sonucun yaklaşık olduğunu yazar |
  | Onarım takibi | `/repair` | Kayıt numarası + telefonun son 4 hanesiyle durum sorgusu (simülasyon) |
  | MyBenefits (üyelik avantajları) | `/member-benefits` | Klonda gerçekten çalışan üye özelliklerini tanıtır |
  | Ürün kaydı ("Ürününüzü kaydedin") | `/account/products` | Hesaba kaydedilir (Firestore `users`); gerçek garanti kaydı değildir |
  | Satış sonrası hizmetler hüküm ve koşulları | `/after-sales-terms` | Kurgusal özet; hukuki bağlayıcılığı yok |
  | Müşteri memnuniyeti politikası | `/customer-satisfaction` | Taahhüt süreleri diğer bilgi sayfalarıyla tutarlı |
  | Ürün güvenlik açığı bildirimi | `/product-security` | Kurgusal bildirim adresi (`@profiloklon.example`) |
  | Garanti uygulamaları | `/warranty` | Garanti koşulları ve süreç tek sayfada |
  | Ek garanti, bakım sözleşmesi, Servis Plus, Flex abonelik, SingleKey ID SSS | `/spotlight/…` | Genel anlatım; ücret, süre ve resmî koşul yazmaz, güncel bilgi için markanın sitesine yönlendirir |
  | Basın bültenleri | `/press` | 10 örnek metin (mevsimlik bakım ve kullanım notları); resmî bülten değildir |
  | Ödüller, reklamlar, insan kaynakları, güvenlik uyarısı, fiyat listeleri | `/spotlight/…` | Gerçek ödül, ilan, geri çağırma ya da fiyat listesi uydurulmadı; konu açıklanır |
  | Sorumlu firma bilgileri | `/spotlight/sorumlu-firma` | Gerçek şirketin yasal künyesi yerine projenin niteliği yazar; klon ticari bir işletmeyi temsil etmez |
  | Katalog ve broşürler | `/spotlight/katalog-ve-brosurler` | Broşür PDF'leri üreticinin belgeleridir, depoya eklenmedi; aynı konunun klondaki sayfalarına yönlendirir |

  Yeni bir içerik sayfası için `server-api/data/spotlights.json`'a kayıt eklemek yeterlidir; ayrı bir statik sayfa dosyası eklenecekse
  `nuxt.config.ts`'teki `STATIC_PAGES` listesine de yazılmalıdır (SSG + prerender; `robots.txt` ve `sitemap.xml`'in statik kısmı da
  `routeRules`'tan türetilir).

## 16. Yapay zekâ kullanımı

Proje, gereksinim belgesinin izin verdiği şekilde yapay zekâ (Claude Code) desteğiyle geliştirildi; kullanım gizlenmemiştir.

- [`AGENTS.md`](AGENTS.md) — ajanların uyduğu kurallar (teknoloji kısıtları, Atomic Design, TypeScript, yasaklar, çalışma biçimi).
- [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) — kod yazılmadan önce hazırlanan mimari sözleşme.
- [`AI-LOG.md`](AI-LOG.md) — istemler, çıktıların nasıl doğrulandığı ve yapılan düzeltmeler.
- Ajanlara hiçbir gerçek API anahtarı ya da şifre verilmedi. Geliştirme ve otomatik testler yerel emülatörle yapıldı;
  24.12.2026'da bağlanan gerçek Firebase projesinde yalnız örnek veri ve bir deneme siparişi oluşturuldu, anahtarları ve test şifresini
  öğrenci `.env` dosyasına kendisi yazdı (AI-LOG #25).

## 17. Teslim bilgileri

Boş alanlar teslimden önce öğrenci tarafından doldurulur.

| Teslim kalemi | Durum |
|---|---|
| Git deposu (GitHub/GitLab, hocaya erişim) | [github.com/mehmeterenn1/profilo-klon](https://github.com/mehmeterenn1/profilo-klon) (herkese açık, `main` dalı; gönderme hazırlığı: AI-LOG #27) |
| Demo videosu (3–5 dk) | _bağlantı eklenecek_ |
| Kısa rapor (en fazla 2 sayfa) | [`RAPOR.md`](RAPOR.md) — öğrenci adı ve numarası yalnız teslim edilen PDF'e yazılır, depoya eklenmez. A4'te ölçüldü: 11 pt yazıyla (2 cm kenar ve 1,15 satır aralığı ya da 2,5 cm ve 1,3) 2 sayfaya sığar; 12 pt ve 1,5 aralık istenirse 3. sayfaya taşar, kısaltılmalı |
| Hedef site onayı | _onay tarihi ve kanalı eklenecek_ (görsellerin kullanım izni: AI-LOG #1) |
