# Demo Videosu Anlatım Rehberi (3–5 dakika)

Beklenti: videoda **kod + arayüz** birlikte görünsün; hangi **Pinia store'ları** ve **molekül bileşenleri** olduğu ve bunların
**hangi sayfa/template (layout) içinde kullanıldığı** "mobilyacı gibi" anlatılsın — yani her parçayı vitrindeki bir mobilya gibi tanıtıp
"bu parça evin şu odasında duruyor" diye göstermek. Gereksinim belgesi ayrıca hedef siteyle **yan yana karşılaştırma** ve ana akışı
(**arama → ürün → sepet → ödeme → sipariş**) istiyor.

Kaydın nasıl alınacağı, kesileceği ve yükleneceği adım adım 7. bölümdedir.

Kaynak: hangi store/bileşenin nerede kullanıldığı koddan otomatik üretilen [`docs/USAGE-MAP.md`](docs/USAGE-MAP.md) dosyasındadır
(`npm run docs:usage` ile güncellenir; kodda 46 sayfa dosyası, 5 layout, 130 bileşen — 25 atom, 53 molekül, 52 organizma —, 7 store
ve 28 composable var; dosya bu kodla yeniden üretildi, kod değişmedikçe yeniden üretmek gerekmez). Videoda bu dosyayı açıp göstermek,
"nerede kullanılıyor" sorusunun kanıtıdır.

---

## 1. Kayıttan önce hazırlık (videoya girmez)

1. `npm install`, sonra sitenin bağlı olduğu Firebase'e göre (bunu `.env` belirler):
   - **Gerçek Firebase projesi:** `npm run dev:all` (API 3001 + site 3000). Terminalde `Profilo katalog API'si hazır` ve
     `Local: http://localhost:3000/` satırlarını bekleyin. Provada ve kayıtta verilen siparişler gerçek projeye yazılır.
   - **Yerel emülatör** (`.env.example` değerleri; hesap gerekmez): `npm run dev:full` (+ emülatörler + örnek veri). Terminalde
     `[seed] Tamam. Test kullanıcısı ve örnek sipariş hazır` iletisini bekleyin (~45 sn).

   Tarayıcıda ilk sayfa 20 sn'ye kadar sürebilir (geliştirme sunucusu ilk açılışta derler); kayıttan önce akışı bir kez gezin, sonraki geçişler
   hızlıdır.
2. Tarayıcıda sekmeler (soldan sağa): **gerçek site** `https://www.profilo.com/tr/tr` · **klon** `http://localhost:3000` ·
   **Firestore**: gerçek projede Firebase Console → Firestore Database → Data → `orders` (Proje ayarları sayfasını açmayın, anahtarlar
   oradadır), emülatörde `http://127.0.0.1:4000/firestore`.
3. Editörde (VS Code) şu dosyaları sırayla açık tutun: `stores/cart.ts`, `components/molecules/ProductCard.vue`,
   `components/molecules/QuantitySelector.vue`, `components/molecules/TabNav.vue`, `layouts/default.vue`, `docs/USAGE-MAP.md`,
   `nuxt.config.ts` (routeRules bölümü), `server-api/routes/products.ts`.
4. Klonda çıkış yapılmış ve sepet boş olsun; çerez bandında bir kez "Tümünü reddet" seçin.
5. Ekranı kendi çözünürlüğünde bırakın; Windows ölçeği ve tarayıcı yakınlaştırması %100 olsun (yakınlaştırma farklıysa iki sitenin
   kırılımı da değişir). Klon gerçek sitenin kırılımlarını (720 / 1200 / 1600 px) izler: 2560 px gibi geniş bir ekranda tam ekran
   sekmeler ≥1600 düzenini, ekranın iki yarısına yerleştirilmiş iki pencere (her biri ~1280 px) 1200–1599 düzenini gösterir. Bildirimler kapalı;
   `.env` dosyasını ekranda açmayın.
6. Demo kart: `4111 1111 1111 1111`, son kullanma tarihi gelecekte bir ay, CVV `123`. (Reddedilen kart örneği: `4000 0000 0000 0002`.)
7. Giriş adımı için demo kullanıcının e-postası ve şifresi README'deki "Test kullanıcısı" notunda anlatıldığı gibi `.env` içindedir;
   şifreyi videoda göstermeyin, bu rehbere ya da başka bir yere yazmayın. E-posta formunu kullanın: "Google ile devam et" gerçek
   projede açık değildir, hata verir.
8. Onarım takibi için kurgusal tohum kaydı: kayıt numarası `SR-2026-100001`, telefonun son 4 hanesi `4521` (durum "Tamamlandı"). Servis
   talepleri API belleğinde tutulur: provada oluşturduğunuz talepler API yeniden başlayınca silinir, tohum kayıtları kalır.

## 2. Akış ve süre planı

| Süre | Ekran | Ne gösterilir / ne söylenir |
|---|---|---|
| 0:00–0:45 | Gerçek site ↔ klon | "Hedef site Profilo. Bir sekmede gerçek site, diğerinde Nuxt 3 ile yaptığım klon: iki satırlı header, hero, kampanya kartları, kategori kutucukları ve footer aynı düzende." Tam ekranda iki sekme arasında Ctrl+Tab ile geçin (geniş ekran düzeni) → header'ı kaydırıp kompaktlaşmasını gösterin → iki tarafta aynı kategori listesi (ör. Çamaşır Makineleri: "Kategoriler" kutucukları, filtre çubuğu, ürünlerin altında görseli sırayla solda ve sağda duran tanıtım satırları) → ürün detayı (galeri, satın alma kutusu). Ardından iki sekmede de F12 → Ctrl+Shift+M (cihaz araç çubuğu, ör. iPhone 12 Pro) ile telefon görünümü: mobil menü (3 seviye) ve mobil filtre paneli. |
| 0:45–1:45 | Klon — ana akış | Arama ikonuna tıkla → "buzdolabı" yaz (öneriler) → Enter → arama sonuçları → bir filtre seç (URL değişir) → ürün → adet (varyant seçici çok seçenekli ürünlerde görünür, ör. `/product/KSX09VW32N`) → **Sepete Ekle** (toast + mini sepet) → Sepet (adet, kupon `PROFILO10`) → **Alışverişi Tamamla** → giriş → adres → kargo → ödeme (kart doğrulaması) → **Sipariş onayı** → Firestore sekmesinde `orders` belgesi (kart için yalnız marka + son 4 hane). |
| 1:45–2:15 | Klon — yeni sayfalar (alt bilgideki bağlantılar) | Logoyla ana sayfaya dön → alt bilgide (1600 px'ten dar pencerede gruplar akordeondur; önce grubu açın) "Ürün Kategorileri" → **Satın Alma Rehberleri** → "Buzdolapları" satırındaki "Buzdolabı rehberi için tıklayın" → giriş metninin altındaki bölüm çubuğunda "Enerji sınıfı ve sessizlik" sekmesine tıkla (bölüme kayar; çubuk header'ın altında yapışık kalır ve okunan bölümün sekmesini işaretler; doğrudan adres `/buying-guides/buzdolabi-secimi#enerji-ve-sessizlik`) → alt bilgide "Müşteri Hizmetleri" → **Onarım Takibi** → "Ev Aletleri" karosu (Servis Hizmetlerimiz sayfasındaki "Servis talebi oluşturun" formuna kayar, talep türü "Arıza / onarım" seçili gelir) → tarayıcıda geri → `SR-2026-100001` + `4521` → **Sorgula** (durum "Tamamlandı" + "Durum geçmişi" zaman çizelgesi). Geçerken tek cümle: "Sayfalar arasında 180 ms'lik bir solma geçişi var; layout değişse de başlık ve yapısal veri doğru kalıyor (`plugins/page-transition.client.ts`)." |
| 2:15–3:00 | Editör + `USAGE-MAP.md` + klon | **Pinia store turu** (3. bölüm). |
| 3:00–3:55 | Editör + `USAGE-MAP.md` + klon | **Molekül turu ve template'ler** (4. ve 5. bölüm). |
| 3:55–4:20 | Editör + tarayıcı | Render modları (`routeRules`: SSR / SSG — 17 bilgi sayfası + 13 rehber detayı / CSR), Express API (24 uç; ör. `/api/products?category=camasir-makinesi&sort=price-asc&page=2`), Firebase kuralları (yalnız sahibi okur/yazar). |
| 4:20–4:55 | Terminal | `npm test` (emülatörler açıkken 37 dosya / 487 test geçiyor; kapalıysa 5 Firestore kural testi atlanır — onlar için ayrı bir terminalde `npm run emulators` açın), `npm run typecheck`, `npm run check:any`; tek cümleyle Lighthouse (masaüstü performans 96–99; erişilebilirlik 96–97 — Profilo'nun turuncusu bilerek korundu, README §15; en iyi uygulamalar ve SEO 100; mobil performans 62–80, makinenin yüküne göre oynar, nedeni README §13 ve AI-LOG madde 18). Kapanış. |

> Süre aşılırsa önce 3:55–4:20 bölümünü, sonra yeni sayfalarda servis formu adımını kısaltın (rehberdeki bölüm çubuğu ve onarım sorgusu kalsın);
> store ve molekül turu videonun ana bölümüdür.
>
> Ana akışta süreyi en çok yazı yazmak yer: giriş adımını montajda kesin (e-posta ve şifre de videoda görünmez), kart
> numarasını panodan yapıştırın.
>
> Girişten sonra sepetteki adet artabilir: hesabın kayıtlı sepetinde ürün varsa (örnek veride 1 buzdolabı, `BD3186ICFP`) misafir
> sepetiyle birleşir. Hata değildir; "misafir sepetim girişte hesabımdaki sepetle birleşti" diye söyleyin (ilk siparişten sonra hesap
> sepeti boştur).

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
- **`catalog`** — menü, kategori ağacı ve seriler; sunucuda bir kez yüklenir (`app.vue` → `callOnce`); header menüsü, menü çekmecesi,
  kategori / tüm ürünler sayfalarının kutucukları ve ürün sayfasının kırıntısı buradan okur. Son görüntülenen ürünler de buradadır
  (arama katmanındaki "En son görüntülenen ürünler").
- **`checkout`** — ödeme adımları (adres → kargo → ödeme) ve sipariş oluşturma; `/checkout/*` sayfalarında ve sipariş onayında
  (`/order-confirmation/:id`, az önce oluşturulan siparişi `checkout.lastOrder`'dan gösterir).

## 4. Molekül turu — "bu parça hangi odada?"

Moleküller yalnız atomlardan oluşur, store'a dokunmaz; veriyi props ile alır, olayı emit ile bildirir. 53 molekül var; videoda
**2–3 tanesini** gösterin:

| Molekül | Nerede kullanılıyor (USAGE-MAP'ten) | Videoda göster |
|---|---|---|
| `ProductCard` | `ProductCarousel` ve `ProductGrid` organizmaları içinde → kategori, tüm ürünler, arama, seri, kampanya detayı, favorilerim, sepet önerileri, ürün sayfası "Benzer ürünler" ve "Temizlik ve Bakım Ürünleri", satın alma rehberi "Bu rehberle ilgili ürünler" | Kategori ızgarasındaki kart ile ürün sayfasının "Benzer ürünler" rafındaki kartın **aynı parça** olduğunu gösterin (yalnız `layout` prop'u farklı: `grid` / `slider`) |
| `QuantitySelector` | yalnız `ProductBuyBox` (ürün sayfası; "Karşılaştırın" satırının sağında) | Ürün sayfasında −/+ ile adet değiştirin |
| `FormField` | 10 form organizmasında (giriş, kayıt, adres, ödeme, iletişim, profil, yorum, şifre sıfırlama, servis talebi, onarım sorgusu) | Giriş formunda boş gönderip hata mesajını gösterin |
| `DrawerShell` / `ModalShell` | mini sepet, menü çekmecesi, filtre paneli / giriş modalı, adres modalı, taksit penceresi, onay penceresi, çerez özelleştirme, ürün kartındaki ödül görseli (`AwardLightbox`), galeri büyütme, öne çıkan özellik ayrıntısı, yorum bilgisi, ödeme sözleşmeleri | Mini sepeti ve giriş modalını açıp ESC ile kapatın |
| `TabNav` | üç yerde, iki görünümle: `StickyProductBar` organizması → ürün sayfasında kaydırınca üstte beliren bölüm sekmeleri ve satın alma rehberinin yapışkan bölüm çubuğu (ikisi de `segment`); `/account/orders` sipariş süzgeci (`variant="pill"`) | Yeni sayfalar bölümünde tıklanan rehber çubuğu ile ürün sayfasındaki sekmelerin **aynı parça** olduğunu gösterin; `TabNav.vue`'da yalnız props (`tabs`, `active`, `variant`) ve `select` olayı var, etkin sekmeyi üst bileşen verir |
| `MediaTextRow` | kategori sayfalarında ürünlerin altındaki tanıtım satırları (`variant="card"`) ve seri sayfası, ör. `/brand/home-connect` (çerçevesiz `plain`) | "Aynı koltuk, iki kumaş": `/category/camasir-makinesi` sonundaki satırlarla seri sayfasındakileri art arda gösterin; fark yalnız `variant` prop'u |
| `FeatureCard` | `FeatureSlider` organizması → ana sayfadaki özellik kartları ve rehberin sonundaki kartlar; `ProductGrid` → klima listesindeki tanıtım kartı | `/category/klima` ızgarasında ürünlerin arasındaki kart (rehberdeki BTU bölümüne götürür) |
| `StatusTimeline` | `RepairStatusLookup` organizması → `/repair` | Onarım sorgusundaki "Durum geçmişi" adımları |

**Örnek anlatım (`components/molecules/ProductCard.vue` açıkken):**
> "Bu `ProductCard` — en çok satan mobilyamız. Kendi başına veri çekmiyor: ürünü props ile alıyor, 'sepete ekle'ye basılınca yalnız
> `add-to-cart` olayını yayıyor. Sepete ekleme işini onu kullanan organizma yapıyor. Aynı kartı kategori sayfasının ızgarasında,
> arama sonuçlarında, ürün sayfasındaki 'Benzer ürünler' rafında ve favorilerimde görüyorsunuz — tek parça, birçok oda."

## 5. Template'ler (layout'lar) — "evin odaları"

| Layout | İçindekiler | Kullanan sayfalar |
|---|---|---|
| `default` | `AppHeader` + `<slot />` + `AppFooter` | ana sayfa, kategori, tüm ürünler, ürün, arama, seri, kampanyalar (liste + detay), sepet, karşılaştırma, yetkili satıcılar, müşteri hizmetleri, onarım takibi, 404 |
| `info` | header/footer + tek sütun içerik + sonda `InfoCardsSection` (rehber detayında layout'unki `infoCards: false` ile kapalıdır: Profilo'nun yeni şablonundaki 5 rehberde aynı kartları sayfa kendisi çizer, öbür 8'inde kart yoktur); yan menü yok; kahraman görselli sayfalar (hakkımızda, iletişim, satın alma rehberleri, 5 rehber detayı, servis hizmetleri, üyelik avantajları) tam genişlik `InfoHero`'yu kendileri çizer — layout `InfoHero` içermez, yalnız `infoHero: true` ile üst boşluğu kaldırır (kahramanla biten üyelik avantajlarında `infoHeroEnd: true` ile kartlara kadarki boşluğu da daraltır) | hakkımızda, SSS, iletişim, gizlilik, iade, koşullar, kargo, ödeme seçenekleri, garanti, satın alma rehberleri (liste + detay), servis hizmetleri, üyelik avantajları, satış sonrası hizmet koşulları, müşteri memnuniyeti politikası, ürün güvenlik açığı bildirimi |
| `checkout` | tek satırlık sade header (logo + "Güvenli Alışveriş" + "Yardım mı lazım?" telefonu), alt bilgide Visa / Mastercard + 4 yasal bağlantı — mağaza menüsü ve arama yok, dikkat dağılmaz | `/checkout/*`, sipariş onayı |
| `account` | header/footer + `AccountSidebar` | profil, siparişler (liste + detay), adresler, favoriler, değerlendirmeler |
| `auth` | Profilo giriş sayfası düzeni: 720 px'ten genişte solda eğik kenarlı beyaz panel (logo + form), sağda büyük görsel; telefonda üstte lacivert şerit, görsel yok; altta "Ana sayfaya dön" / Gizlilik / Koşullar | giriş, kayıt, şifre sıfırlama |

Not: ödeme adım göstergesi (`StepIndicator` molekülü) `checkout` layout'unda değil, iç içe üst sayfa `pages/checkout.vue`'dadır; adım
durumu rotadan ve `checkout` store'undan gelir, layout'lar store okumaz (Atomic kuralı). Ayrıntı için bu dosyayı açın.

> "Layout'lar yalnız yerleşimdir, veri çekmez: `layouts/default.vue`'ya bakın — header, sayfanın konacağı `<slot />` ve footer.
> Sayfa ise veriyi `useAsyncData` + `useApi` ile çekip organizmaları bu odaya yerleştiriyor."

## 6. Kontrol listesi

- [ ] Video 3–5 dakika; kod ve arayüz birlikte görünüyor.
- [ ] Gerçek siteyle yan yana karşılaştırma var.
- [ ] Ana akış baştan sona: arama → ürün → sepet → ödeme → sipariş (+ Firestore'daki sipariş belgesi).
- [ ] Yeni sayfalar kısaca: rehberde yapışkan bölüm çubuğu, servis talep formu, onarım takibi (`SR-2026-100001` / `4521`).
- [ ] En az bir store (tercihen `cart`) ve en az iki molekül "nerede kullanılıyor" kanıtıyla (`USAGE-MAP.md`) gösterildi.
- [ ] Layout'ların hangi sayfalarda kullanıldığı söylendi.
- [ ] SSR/SSG/CSR, Express API ve Firebase bir cümleyle de olsa gösterildi.
- [ ] `.env`, demo kullanıcının şifresi ve kişisel bilgiler ekranda yok.
- [ ] Video yüklendi; bağlantı gizli pencerede açılıyor ve hocaya iletildi ya da README §17'ye yazıldı.

## 7. Kaydetme, kesme ve yükleme (adım adım)

**Kayıt aracı (ikisi de ücretsiz, birini seçin):**

- **En kolayı — Ekran Alıntısı Aracı (Windows 11'de yüklü):** Başlat → "Ekran Alıntısı Aracı" → üstteki kamera simgesi (Kaydet) →
  **Yeni** → bütün ekranı sürükleyerek seçin → mikrofon simgesini açın (sistem sesi kapalı kalabilir) → **Başlat** (3 sn geri sayım).
  Bitince **Durdur**; kayıt MP4 olarak `Videolar\Ekran Kayıtları` klasörüne düşer.
- **Daha çok denetim — OBS Studio:** Kaynaklar → "+" → **Ekran Yakalama**; Ses Mikseri'nde mikrofon açık, masaüstü sesi kapalı.
  Ayarlar → Video: temel çözünürlük ekranınızınki, çıktı 1920 genişlik (16:9 ekranda 1920×1080, 16:10 ekranda 1920×1200), 30 FPS;
  Ayarlar → Çıkış: kayıt biçimi **MP4**. "Kaydı Başlat" / "Kaydı Durdur" (Ayarlar → Kısayollar'dan tuş atanabilir).

**Adımlar:**

1. 1. bölümdeki hazırlığı bitirin. Windows'ta "Rahatsız etmeyin"i açın, telefonu sessize alın. Kaydı tarayıcının misafir / konuk
   penceresinde alın (profil simgesinden açılır): yer imleri, uzantılar, şifre ve kart kaydetme önerileri görünmez. Gerçek Firebase
   projesini gösterecekseniz konsola bu pencerede kayıttan önce giriş yapın ve `orders` ekranını açık bırakın. Kendi profilinizde
   çekecekseniz yer imleri çubuğunu gizleyin (Ctrl+Shift+B); ekranda e-posta, WhatsApp, kişisel sekme olmasın.
2. Yazıları büyütün: VS Code'da Ctrl+= ile iki kademe, terminalde de aynı. 10 saniyelik deneme kaydı alıp izleyin: ses net mi, kod
   okunuyor mu?
3. Bir kez **kayıtsız prova** yapın ve süreyi tutun (hedef 4:00–4:30). 2. bölümdeki tabloyu kâğıtta ya da telefonda açık tutun;
   3–5. bölümdeki örnek cümleleri kendi sözlerinizle söyleyin.
4. Kaydı **bölüm bölüm** alın: tablodaki her satır ayrı kısa bir kayıt olsun. Bir bölümde takılırsanız yalnız onu yeniden çekersiniz.
   Her kayda 1–2 saniyelik sessizlikle başlayıp bitirin; kesmek kolaylaşır.
5. **Kesme ve birleştirme — Clipchamp (Windows 11'de yüklü):** Yeni video → kayıtları sürükleyin → sırayla zaman çizelgesine dizin →
   baştaki ve sondaki fazlalıkları "Böl" ile ayırıp silin → toplam sürenin 3:00–5:00 arasında olduğuna bakın. İsterseniz başa 2–3
   saniyelik bir başlık kartı ekleyin: proje adı, ders ve ad soyad. Öğrenci numarasını yalnız teslim edilen rapora yazın; bağlantıya sahip
   olan herkes videoyu izleyebilir.
6. **Dışa aktarın:** 1080p MP4.
7. **Yükleyin ve bağlantıyı ekleyin:** YouTube'a **Liste dışı** (Unlisted) olarak ya da Google Drive'a yükleyip paylaşımı
   "Bağlantıya sahip olan herkes" yapın; bağlantının açıldığını gizli pencerede deneyin. Bağlantıyı README §17'deki "Demo videosu"
   satırına yazın; depo herkese açıksa README'yi gören herkes videoyu da izleyebilir, istemiyorsanız bağlantıyı yalnız hocaya iletin.
