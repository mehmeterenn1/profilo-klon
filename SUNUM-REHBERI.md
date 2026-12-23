# Demo Videosu Anlatım Rehberi (3–5 dakika)

Hocanın beklentisi: videoda **kod + arayüz** birlikte görünsün; hangi **Pinia store'ları** ve **molekül bileşenleri** olduğu ve bunların
**hangi sayfa/template (layout) içinde kullanıldığı** "mobilyacı gibi" anlatılsın — yani her parçayı vitrindeki bir mobilya gibi tanıtıp
"bu parça evin şu odasında duruyor" diye göstermek. Gereksinim belgesi ayrıca hedef siteyle **yan yana karşılaştırma** ve ana akışı
(**arama → ürün → sepet → ödeme → sipariş**) istiyor.

Kaynak: hangi store/bileşenin nerede kullanıldığı koddan otomatik üretilen [`docs/USAGE-MAP.md`](docs/USAGE-MAP.md) dosyasındadır
(`npm run docs:usage` ile güncellenir; son üretimde 46 sayfa dosyası, 5 layout, 131 bileşen — 25 atom, 52 molekül, 54 organizma — ve
7 store). Videoda bu dosyayı açıp göstermek, "nerede kullanılıyor" sorusunun kanıtıdır.

---

## 1. Kayıttan önce hazırlık (videoya girmez)

1. `npm install` → `npm run dev:full` (API 3001 + site 3000 + Firebase emülatörleri + örnek veri). Terminalde
   `[seed] Tamam. Test kullanıcısı ve örnek sipariş hazır` iletisini bekleyin.
2. Tarayıcıda sekmeler (soldan sağa): **gerçek site** `https://www.profilo.com/tr/tr` · **klon** `http://localhost:3000` ·
   **emülatör arayüzü** `http://127.0.0.1:4000/firestore`.
3. Editörde (VS Code) şu dosyaları sırayla açık tutun: `stores/cart.ts`, `components/molecules/ProductCard.vue`,
   `components/molecules/QuantitySelector.vue`, `components/molecules/GuideToc.vue`, `layouts/default.vue`, `docs/USAGE-MAP.md`,
   `nuxt.config.ts` (routeRules bölümü), `server-api/routes/products.ts`.
4. Klonda çıkış yapılmış ve sepet boş olsun; çerez bandında bir kez "Tümünü reddet" seçin.
5. Ekran 1920×1080, tarayıcı yakınlaştırması %100, bildirimler kapalı. `.env` dosyasını ekranda açmayın.
6. Demo kart: `4111 1111 1111 1111`, son kullanma tarihi gelecekte bir ay, CVV `123`. (Reddedilen kart örneği: `4000 0000 0000 0002`.)
7. Giriş adımı için demo kullanıcının e-postası ve şifresi README'deki "Test kullanıcısı" notunda anlatıldığı gibi `.env` içindedir;
   şifreyi videoda göstermeyin, bu rehbere ya da başka bir yere yazmayın.
8. Onarım takibi için kurgusal tohum kaydı: kayıt numarası `SR-2026-100001`, telefonun son 4 hanesi `4521` (durum "Tamamlandı"). Servis
   talepleri API belleğinde tutulur: provada oluşturduğunuz talepler API yeniden başlayınca silinir, tohum kayıtları kalır.

## 2. Akış ve süre planı

| Süre | Ekran | Ne gösterilir / ne söylenir |
|---|---|---|
| 0:00–0:45 | Gerçek site ↔ klon yan yana | "Hedef site Profilo. Solda gerçek site, sağda Nuxt 3 ile yaptığım klon: iki satırlı header, hero, kampanya ve ürün rafları aynı düzende." Header'ı kaydırıp kompaktlaşmasını gösterin → iki tarafta aynı kategori listesi (filtre, sıralama) → ürün detayı (galeri, satın alma kutusu). Ardından iki pencereyi ~390 px'e daraltın: mobil menü (3 seviye) ve mobil filtre paneli. |
| 0:45–1:45 | Klon — ana akış | Arama ikonuna tıkla → "buzdolabı" yaz (öneriler) → Enter → arama sonuçları → bir filtre seç (URL değişir) → ürün → adet (varyant seçici çok seçenekli ürünlerde görünür, ör. `/product/KSX09VW32N`) → **Sepete Ekle** (toast + mini sepet) → Sepet (adet, kupon `PROFILO10`) → Ödemeye geç → giriş → adres → kargo → ödeme (kart doğrulaması) → **Sipariş onayı** → emülatör arayüzünde `orders` belgesi (kart için yalnız marka + son 4 hane). |
| 1:45–2:15 | Klon — yeni sayfalar (alt bilgideki bağlantılar) | Logoyla ana sayfaya dön → alt bilgiden **Satın Alma Rehberleri** → "Çamaşır Makinesi Satın Alma Rehberi" → yan sütundaki "Bu rehberde" kutusundan "Enerji etiketi ve tüketim değerleri"ne tıkla (bölüme kayar, okunan bölüm vurgulanır) → **Servis Hizmetlerimiz** → "Onarım talebi oluşturun" kartı (forma kayar, talep türü "Arıza / onarım" seçili gelir) → **Onarım Takibi** → `SR-2026-100001` + `4521` → **Sorgula** (durum "Tamamlandı" + "Durum geçmişi" zaman çizelgesi). Geçerken tek cümle: "Sayfalar arasında 180 ms'lik bir solma geçişi var; layout değişse de başlık ve yapısal veri doğru kalıyor (`plugins/page-transition.client.ts`)." |
| 2:15–3:00 | Editör + `USAGE-MAP.md` + klon | **Pinia store turu** (3. bölüm). |
| 3:00–3:55 | Editör + `USAGE-MAP.md` + klon | **Molekül turu ve template'ler** (4. ve 5. bölüm). |
| 3:55–4:20 | Editör + tarayıcı | Render modları (`routeRules`: SSR / SSG — 17 bilgi sayfası + 4 rehber detayı / CSR), Express API (24 uç; ör. `/api/products?category=camasir-makinesi&sort=price-asc&page=2`), Firebase kuralları (yalnız sahibi okur/yazar). |
| 4:20–4:55 | Terminal | `npm test` (emülatörler açıkken 35 dosya / 416 test geçiyor; kapalıysa Firestore kural testleri atlanır), `npm run typecheck`, `npm run check:any`; tek cümleyle Lighthouse (masaüstü performans 96–99; erişilebilirlik, en iyi uygulamalar ve SEO 100; mobil performans 68–85, nedeni AI-LOG madde 18'de). Kapanış. |

> Süre aşılırsa önce 3:55–4:20 bölümünü, sonra yeni sayfalarda servis formu adımını kısaltın (rehber çapası ve onarım sorgusu kalsın);
> store ve molekül turu hocanın özellikle istediği kısımdır.

## 3. Pinia store turu — "mobilyacı gibi"

Projede 7 store var: `auth`, `cart`, `favorites`, `compare`, `catalog`, `ui`, `checkout`. Hepsini tek tek açmak yerine
**`cart`'ı ayrıntılı**, diğerlerini birer cümleyle tanıtın.

**Örnek anlatım (`stores/cart.ts` açıkken):**
> "Bu vitrindeki ilk parçamız `cart` store'u — evin mutfağı gibi, her şey buradan geçiyor. İçinde sepet satırları ve kupon var;
> ara toplam, kupon indirimi, kargo ve genel toplam (fiyatlar KDV dahil) `subtotal` / `totals` getter'ları olarak burada; hesabın kendisi test edilen saf fonksiyonda (`utils/cart.ts`). Peki nerede duruyor? `USAGE-MAP`'e bakalım: header'daki sepet
> sayacı (`AppHeader`), sağdan açılan mini sepet, `/cart` sayfası, ödeme adımlarındaki sipariş özeti (`CheckoutSummary`) ve iki
> middleware (`cart-not-empty`, `checkout-step`) aynı store'u kullanıyor. Şimdi klonda bir ürünü sepete ekliyorum — bakın, header'daki
> sayaç ve mini sepet aynı anda güncellendi; çünkü hepsi aynı store'a bağlı."

Diğerleri için birer cümle:
- **`auth`** — Firebase oturumu; giriş/kayıt formları, kullanıcı menüsü ve `auth` / `guest` middleware'leri kullanır; yeni servis talebi
  formu (`ServiceRequestForm`) oturum açıksa ad, e-posta ve telefonu buradan doldurur.
- **`ui`** — modal/çekmece/toast durumu; mini sepet, menü çekmecesi, filtre paneli, onay penceresi bu store'dan açılır.
- **`favorites`** / **`compare`** — favori kalbi ve karşılaştırma çubuğu; favoriler misafirken tarayıcıda tutulur, girişte Firestore'a
  eşitlenir; karşılaştırma listesi (en fazla 3 ürün) yalnız tarayıcıda (localStorage) kalır.
- **`catalog`** — menü ve kategori ağacı; sunucuda bir kez yüklenir (`app.vue` → `callOnce`); satın alma rehberleri kategori adlarını
  buradan okur.
- **`checkout`** — ödeme adımları (adres → kargo → ödeme) ve sipariş oluşturma; `/checkout/*` sayfalarında ve sipariş onayında
  (`/order-confirmation/:id`, az önce oluşturulan siparişi `checkout.lastOrder`'dan gösterir).

## 4. Molekül turu — "bu parça hangi odada?"

Moleküller yalnız atomlardan oluşur, store'a dokunmaz; veriyi props ile alır, olayı emit ile bildirir. 52 molekül var; videoda
**2–3 tanesini** gösterin:

| Molekül | Nerede kullanılıyor (USAGE-MAP'ten) | Videoda göster |
|---|---|---|
| `ProductCard` | `ProductCarousel` ve `ProductGrid` organizmaları içinde → ana sayfa, kategori, tüm ürünler, arama, seri, kampanya detayı, favorilerim, sepet önerileri, ürün sayfası "benzer ürünler", satın alma rehberi "Bu rehberle ilgili ürünler" | Ana sayfa rafındaki kart ile kategori ızgarasındaki kartın **aynı parça** olduğunu gösterin |
| `QuantitySelector` | `ProductBuyBox` (ürün sayfası) ve `QuickViewModal` (hızlı bakış) | Ürün sayfasında −/+ ile adet değiştirin |
| `FormField` | 10 form organizmasında (giriş, kayıt, adres, ödeme, iletişim, profil, yorum, şifre sıfırlama, servis talebi, onarım sorgusu) | Giriş formunda boş gönderip hata mesajını gösterin |
| `DrawerShell` / `ModalShell` | mini sepet, menü çekmecesi, filtre paneli / giriş modalı, hızlı bakış, adres modalı, onay penceresi | Mini sepeti ve giriş modalını açıp ESC ile kapatın |
| `GuideToc` | yalnız satın alma rehberi detayında (`/buying-guides/:slug`); sayfa doğrudan kullanır, okunan bölümü `activeId` prop'uyla verir | Yeni sayfalar bölümünde tıklanan "Bu rehberde" kutusu; `GuideToc.vue`'da yalnız props olduğunu gösterin |
| `StatusTimeline` | `RepairStatusLookup` organizması → `/repair` | Onarım sorgusundaki "Durum geçmişi" adımları |

**Örnek anlatım (`components/molecules/ProductCard.vue` açıkken):**
> "Bu `ProductCard` — en çok satan mobilyamız. Kendi başına veri çekmiyor: ürünü props ile alıyor, 'sepete ekle'ye basılınca yalnız
> `add-to-cart` olayını yayıyor. Sepete ekleme işini onu kullanan organizma yapıyor. Aynı kartı ana sayfadaki 'Öne Çıkan Yenilikler'
> rafında, kategori sayfasının ızgarasında, arama sonuçlarında ve favorilerimde görüyorsunuz — tek parça, birçok oda."

## 5. Template'ler (layout'lar) — "evin odaları"

| Layout | İçindekiler | Kullanan sayfalar |
|---|---|---|
| `default` | `AppHeader` + `<slot />` + `AppFooter` | ana sayfa, kategori, tüm ürünler, ürün, arama, seri, kampanyalar, sepet, karşılaştırma, yetkili satıcılar, 404 |
| `info` | header/footer + tek sütun içerik + sonda `InfoCardsSection`; `InfoSidebar` (yardım menüsü) yalnız <1200'de açılır liste; kahraman görselli sayfalarda (hakkımızda, iletişim, satın alma rehberleri, servis hizmetleri, üyelik avantajları) üstte `InfoHero`, menü yok | hakkımızda, SSS, iletişim, gizlilik, iade, koşullar, kargo, ödeme seçenekleri, garanti, müşteri hizmetleri, satın alma rehberleri (liste + detay), servis hizmetleri, onarım takibi, üyelik avantajları, satış sonrası hizmet koşulları, müşteri memnuniyeti politikası, ürün güvenlik açığı bildirimi |
| `checkout` | sade header (logo + "Güvenli Alışveriş" + yardım hattı), yasal bağlantılı alt bilgi — mağaza menüsü yok, dikkat dağılmaz | `/checkout/*`, sipariş onayı |
| `account` | header/footer + `AccountSidebar` | profil, siparişler (liste + detay), adresler, favoriler, değerlendirmeler |
| `auth` | bölünmüş ekran: solda logo + form alanı + "Ana sayfaya dön", sağda görsel | giriş, kayıt, şifre sıfırlama |

Not: ödeme adım göstergesi (`StepIndicator` molekülü) `checkout` layout'unda değil, iç içe üst sayfa `pages/checkout.vue`'dadır; adım
durumu rotadan ve `checkout` store'undan gelir, layout'lar store okumaz (Atomic kuralı). Hoca sorarsa bu dosyayı açın.

> "Layout'lar yalnız yerleşimdir, veri çekmez: `layouts/default.vue`'ya bakın — header, sayfanın konacağı `<slot />` ve footer.
> Sayfa ise veriyi `useAsyncData` + `useApi` ile çekip organizmaları bu odaya yerleştiriyor."

## 6. Kontrol listesi

- [ ] Video 3–5 dakika; kod ve arayüz birlikte görünüyor.
- [ ] Gerçek siteyle yan yana karşılaştırma var.
- [ ] Ana akış baştan sona: arama → ürün → sepet → ödeme → sipariş (+ Firestore'daki sipariş belgesi).
- [ ] Yeni sayfalar kısaca: rehberde "Bu rehberde" çapası, servis talep formu, onarım takibi (`SR-2026-100001` / `4521`).
- [ ] En az bir store (tercihen `cart`) ve en az iki molekül "nerede kullanılıyor" kanıtıyla (`USAGE-MAP.md`) gösterildi.
- [ ] Layout'ların hangi sayfalarda kullanıldığı söylendi.
- [ ] SSR/SSG/CSR, Express API ve Firebase bir cümleyle de olsa gösterildi.
- [ ] `.env`, demo kullanıcının şifresi ve kişisel bilgiler ekranda yok.
