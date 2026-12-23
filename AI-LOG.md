# AI-LOG — Yapay Zekâ Kullanım Günlüğü

Bu projede yapay zekâ araçları açıkça kullanılmıştır (gereksinim belgesi: "yapay zekâ kullanımı serbesttir, gizlenmesi ihlaldir").
Her kayıt; kullanılan aracı, amacı, verilen ana istemi, çıktının nasıl değerlendirildiğini ve elle yapılan düzeltmeleri içerir.

## Kullanılan araçlar

| Araç | Kullanım amacı |
|---|---|
| **Claude Code** (masaüstü uygulaması, model: Claude Opus 5.5) | Ana geliştirme ajanı: analiz, mimari, kod, test, dokümantasyon |
| Claude Code **iş akışları (Workflow) / alt ajanlar** | Birbirinden bağımsız katmanların (API, atomlar, moleküller, store'lar...) paralel yazımı ve bağımsız inceleme |
| **Claude in Chrome** (tarayıcı eklentisi) | Hedef sitenin (profilo.com/tr/tr) sayfa yapısının, renklerinin ve kırılımlarının incelenmesi |
| Claude yerleşik tarayıcısı | Klonun yerelde (localhost) uçtan uca test edilmesi |

## Gizlilik ve etik kuralları (uygulanan)

- Ajana hiçbir gerçek API anahtarı, Firebase gizli bilgisi veya kişisel veri verilmedi; Firebase için yalnızca yerel emülatör (`demo-profilo`) değerleri kullanıldı.
- Hedef sitenin API'lerine otomatik istek atılmadı. Ürün adı/kodu/fiyat/enerji sınıfı gibi olgusal bilgiler, sitenin herkese açık
  sayfalarının (~20 kategori/kampanya sayfası) HTML'inden **bir kez** çıkarıldı; tek seferlik çıkarma betiği teslime dahil
  edilmedi, veri yerel JSON olarak saklandı ve çalışan uygulama hedef siteye hiç istek atmaz.
- Görseller, ders yürütücüsünün ödev kapsamında verdiği izne dayanarak sitenin medya sunucusundan bir kez indirildi.
- Pazarlama metinleri birebir kopyalanmadı; ürün açıklamaları ve öne çıkan özellik metinleri yapay zekâ ile yeniden yazıldı (parafraz).

---

## Kayıtlar

### 1. Gereksinim analizi
- **Araç:** Claude Code
- **İstem (özet):** "Web programlama dersi ödevim için seçili dosyadaki (proje_gereksinimleri.pdf) gereksinimleri eksiksiz karşılayacak şekilde
  profilo.com/tr/tr sitesinin kopyasını yap; hocanın izniyle aynı fotoğrafları kullanabiliriz."
- **Çıktı:** PDF'teki tüm zorunlu teknolojiler, minimum sayılar (≥15 sayfa, ≥4 layout, ≥15 atom, ≥12 molekül, ≥8 organizma, ≥5 store,
  ≥6 composable, ≥3 middleware, ≥4 dinamik rota, ≥12 GET ucu, ≥4 Firestore koleksiyonu, SSR 6 · SSG 4 · CSR 2, ≥12 tip, 3 kırılım,
  4 doğrulamalı form) ve zorunlu sayfa/modal listesi bir kontrol listesine dönüştürüldü.
- **Değerlendirme:** Kontrol listesi PDF tablolarıyla satır satır karşılaştırıldı; ders yürütücüsünün ek açıklamaları (görseller serbest,
  videoda store/bileşenlerin kullanıldığı yerlerin gösterilmesi) ek gereksinim olarak eklendi.

### 2. Hedef site analizi
- **Araç:** Claude in Chrome
- **İstem (özet):** "Ana sayfa, kategori, ürün detayı, sepet, giriş, kampanyalar ve SSS sayfalarını incele; header/footer yapısını,
  menü çekmecesini, ürün kartı anatomisini, renkleri, fontu ve kırılımları çıkar."
- **Çıktı:** Font Source Sans 3; renkler (#2b3345 metin, #eb6e01/#d36200 turuncu, #004a93 marka mavisi, #eff3f9 zemin, #662d91 indirim moru);
  kırılımlar 720/1200/1600 px; header 2 satır → sticky kompakt; 3 seviyeli sol menü çekmecesi; ürün kartı ve ürün detayı bölüm yapısı.
- **Değerlendirme:** Değerler sayfa kaynağındaki CSS-in-JS kurallarında en sık geçen değerlerle çapraz kontrol edildi.
- **Not:** Çerez bandında "Tümünü reddet" seçildi; hiçbir forma veri girilmedi.

### 3. Katalog verisinin hazırlanması
- **Araç:** Claude Code
- **İstem (özet):** "Kategori sayfalarının herkese açık HTML'indeki ürün verisini (ad parçaları, kod, fiyat, enerji sınıfı, puan, rozet)
  bir kez çıkar; görselleri public/images altına indir."
- **Çıktı:** 140 ham ürün kaydı, 15 kategori açıklaması; 207 görsel (ürün, kategori, kampanya, banner, yaşam tarzı, ödeme logoları).
- **Değerlendirme:** Görsel sayıları ve dosya varlığı betikle doğrulandı; kategori kutucuk görsellerinin hangi kategoriye ait olduğu
  görsellere tek tek bakılarak doğrulandı ve anlamlı adlarla yeniden adlandırıldı (ör. `tile-04.webp` → `buzdolabi.webp`).
- **Elle düzeltme:** Klima iç/dış ünite kayıtları (KSI/KSO) tekrar ürettiği için veri setinden çıkarılmasına karar verildi.

### 4. Teknoloji ve sürüm seçimi
- **Araç:** Claude Code (npm registry sorguları)
- **Çıktı:** Nuxt 3.21.11 (gereksinim Nuxt 3 olduğu için Nuxt 4 seçilmedi), Vue 3.5, `@pinia/nuxt` 0.11 + Pinia 3
  (`@pinia/nuxt` 1.x Pinia 4 istediği için), TypeScript 5.9 (TS 7 yeni Go tabanlı derleyici olduğundan vue-tsc uyumluluğu riski),
  Express 5, Firebase 13, Vitest 4, tsx.
- **Değerlendirme:** Paketlerin `engines`/`peerDependencies` alanları kontrol edildi (Node 24 ile uyum); `npm install` + `nuxt prepare`
  ve `nuxt typecheck` hatasız tamamlandı.

### 5. Mimari sözleşme ve ajan kuralları
- **Araç:** Claude Code
- **İstem (özet):** "Paralel çalışacak ajanların tutarlı kod üretmesi için API uçlarını, store/composable imzalarını, bileşen
  props/emits listesini ve sayfa haritasını tek bir sözleşmede topla; AGENTS.md'de Atomic Design ve TypeScript kurallarını yaz."
- **Çıktı:** `docs/ARCHITECTURE.md` (sözleşme), `AGENTS.md` (kurallar), `types/` (merkezi tipler), `assets/css/main.css` (tasarım token'ları),
  `utils/` (biçimlendirme, doğrulama kuralları, sabitler), `nuxt.config.ts` (routeRules ile SSR/SSG/CSR dağılımı), `firestore.rules`.
- **Değerlendirme:** Sözleşme gereksinim kontrol listesiyle karşılaştırıldı (her minimum sayı için karşılığı belirlendi).

### 6. Faz 1 — Paralel katman üretimi (API, atomlar, moleküller, durum katmanı)
- **Araç:** Claude Code iş akışı (5 üretici ajan + 1 inceleme ajanı)
- **İstem (özet):** Her ajana yalnız kendi dosyaları, sözleşme bölümü ve doğrulama komutları verildi: (a) Express API + JSON veri +
  supertest testleri, (b) 25 atom + ikon seti + UI composable'ları, (c) 2 ajanla ~48 molekül, (d) servisler + 7 Pinia store +
  composable'lar + middleware + plugin'ler + birim testleri. İnceleme ajanı typecheck/test/Atomic kural denetimi yaptı.
- **Çıktı:** Express API (20 uç, 124 ürün, 19 kategori, 9 seri, 12 kampanya), 25 atom + 83 ikon, 48 molekül, 8 Firebase servisi,
  7 Pinia store, 23 composable, 5 middleware, 2 plugin, Firebase örnek veri betiği; 20 test dosyasında 219 test.
- **Değerlendirme:** Ana ajan sonuçları kendisi yeniden çalıştırdı: `vitest run` 219/219 geçti, `tsc -p server-api` ve
  `check-no-any` temiz. İnceleme ajanı Atomic kural ihlali buldu: iki molekül (`ProductCard`, `OrderCard`) başka bir molekülü
  (`ProductPrice`, `OrderStatusBadge`) kullanıyordu.
- **Düzeltmeler:** Ortak gösterim mantığı saf ve testli `utils/price.ts` ile `utils/order-status.ts` dosyalarına taşındı; iki molekül
  artık yalnız atom kullanıyor. `utils/` içindeki `~/types` importları göreli yola çevrildi (Vitest uyumu). CORS varsayılanına
  `127.0.0.1:3000` eklendi.
- **Bilinçli sapmalar (belgelendi):** Ham veride fiyatı olmayan 9 ürünün fiyatı kardeş modellerden tahmin edildi (README'de belirtilecek);
  klima adları "Klima, Ev Tipi" kalıbıyla tamamlandı.

### 7. Firebase emülatörü ve örnek verinin doğrulanması
- **Araç:** Claude Code
- **İstem (özet):** "Emülatörleri başlat, `npm run seed:firebase` ile test kullanıcısını, adresleri, örnek siparişi ve yorumları oluştur;
  servislerin gerçekten çalıştığını doğrula."
- **Sorun:** `npx firebase-tools@latest` (16.x) Java 25 istedi; makinede OpenJDK 21 vardı → emülatör açılmadı.
- **Karar ve düzeltme:** `package.json` içindeki `emulators` betiği `firebase-tools@15.40.0` sürümüne sabitlendi (Java 21 ile çalışır);
  böylece "en son sürüm" değişikliği projeyi bir gün habersizce bozamaz. README'ye Java 21+ gereksinimi yazılacak.
- **Doğrulama:** Auth (9099) ve Firestore (8080) uçları 200 döndü; seed betiği test kullanıcısı, 2 adres, 1 örnek sipariş, favoriler,
  sepet ve yorumları oluşturdu (betik ikinci kez çalıştırıldığında da hatasız — idempotent). Test hesabı yalnız yerel emülatörde geçerli, kurgusal bir
  demo hesaptır; değerleri tek komutla kurulum için `.env.example`'da bilerek verilir (`npm install` `.env`'ye kopyalar). Şifre ajan
  çıktılarına, belgelere ve günlüklere yazılmadı.

### 8. Görsel referans yakalama ve sayfa doğrulama aracı
- **Araç:** Claude Code (Node.js + Microsoft Edge'in başsız modu, Chrome DevTools Protocol)
- **İstem (özet):** "Ajanların klonu gerçek siteyle karşılaştırabilmesi için hedef sitenin 13 temsilî sayfasının masaüstü (1440 px) ve
  mobil (390 px) ekran görüntülerini bir kez al; ayrıca localhost sayfalarını üç genişlikte açıp konsol hatası, hidrasyon uyarısı,
  yatay taşma ve kırık görsel raporlayan bir denetim aracı yaz."
- **Sorun ve düzeltme:** İlk görüntülerde sitenin çerez penceresi içeriği kapattı → betik artık "Tümünü reddet" düğmesine basıyor
  (en az izinli seçenek) ve kalan sabit katmanları gizliyor. Denetim aracında Git Bash'in `/` yolunu `C:/Program Files/Git/` yapması
  ve çok satırlı konsol iletileri düzeltildi.
- **Etik not:** Ekran görüntüleri yalnızca tasarım karşılaştırması için, sayfa başına bir kez alındı; hiçbir form doldurulmadı ve siteye
  API isteği atılmadı. Görüntüler ve araçlar repoya eklenmedi (geçici çalışma klasöründe).

### 9. Faz 2 — Organizmalar, layout'lar ve sayfalar (8 alan ajanı + entegrasyon)
- **Araç:** Claude Code iş akışı (8 paralel alan ajanı + 1 entegrasyon/inceleme ajanı)
- **İstem (özet):** Ortak bağlam (sözleşme bölümleri, hazır katmanlar, paylaşılan sunucular, yasaklı komutlar, kod kuralları, görsel
  referanslar, doğrulama aracı, bitiş ölçütleri) + her ajana yalnız kendi dosyaları: kabuk-üst (layout'lar, header, footer, menü
  çekmecesi, arama katmanı, 404/hata), kabuk-katmanlar (mini sepet, toast, çerez bandı, karşılaştırma çubuğu, onay penceresi), ana sayfa +
  kampanyalar, listeleme (kategori, tüm ürünler, arama, seri), ürün detayı + karşılaştırma, sepet + 3 adımlı ödeme, kimlik + hesap,
  bilgi sayfaları + yetkili satıcılar. Paralel çalışmanın çakışmaması için ana ajan önce tüm organizma/layout dosyalarını işaretli geçici
  iskelet olarak oluşturdu; her ajan yalnız kendi iskeletini gerçek koduyla değiştirdi.
- **Çıktı:** 5 layout, 50 organizma (iskelet kalmadı), 38 sayfa dosyası, `error.vue` + 404 yakalayıcı, yeni saf yardımcılar
  (`utils/product-detail.ts`, `utils/faq.ts`, `utils/redirect.ts`) ve testleri; `docs/ARCHITECTURE.md` §13.3–§17 gerçek
  props/emits/slot bilgisiyle güncellendi. Vitest: 23 dosya / 261 test.
- **Değerlendirme:** Her alan ajanı vue-tsc, `check-no-any`, Vitest, 3 genişlikte sayfa denetimi ve tarayıcıda etkileşim testi yaptı.
  Entegrasyon ajanı 38 rota × 3 genişlik (misafir, oturumlu ve localStorage dolu üç ayrı koşu), 144 iç bağlantı ve 164 dinamik rotayı
  (124 ürün, 19 kategori, 9 seri, 12 kampanya) taradı; uçtan uca alışveriş akışını (kayıt → filtre → sepet → adres → kargo → reddedilen
  kart → başarılı sipariş → Firestore kontrolü) tarayıcıda yürüttü. Ana ajan önemli sayfaları referans görüntülerle ayrıca karşılaştırdı.
- **Bulunan ve düzeltilen hatalar:**
  - localStorage'daki favori/karşılaştırma durumu SSR sayfalarında hidrasyon uyumsuzluğu üretiyordu → `persistence.client.ts`
    yüklemeyi `app:suspense:resolve` kancasına taşıdı.
  - 404'lerde Türkçe `statusMessage` HTTP durum satırında bozuluyordu ("Kategori bulunamad") → `statusMessage: 'Not Found'`,
    Türkçe metin `message` alanında.
  - Kayıt sırasında Firestore "409 already-exists" uyarısı (kullanıcı belgesi iki kez yazılıyordu) → `ensureUserProfile` aynı uid için
    sıraya alındı.
  - `FilterDropdown` seçenek etiketine tıklanınca kapanıyordu (odak `<main tabindex=-1>`'e kaçıyordu) → odak kaybı kontrolü düzeltildi.
  - `formatPhone` +90/0090 önekli numaraları bozuyordu → düzeltildi, test eklendi.
  - Örnek veride katalogda olmayan bir ürün (TKP2061) vardı → TKP1001 ile değiştirildi.
- **Elle verilen kararlar:** Gerçek sitenin mobil header'ı 2 satır olduğu için sözleşmedeki tek satır yerine referans izlendi; pazarlama
  metinleri yeniden yazıldı; erişilebilirlik için hero slider'da otomatik geçiş kullanılmadı.

### 10. Faz 3 hazırlığı — güvenlik kuralları, geliştirici deneyimi, kaydırma davranışı
- **Araç:** Claude Code
- **İstem (özet):** "Faz 2 açık konularını kapat: Firestore kurallarını sahiplik ve veri doğrulamasıyla sıkılaştır ve emülatöre karşı test et;
  projeyi tek komutla ayağa kaldır; sayfa değişiminde kaydırma animasyonunu düzelt."
- **Çıktı:** `firestore.rules` — sahiplik kontrolleri, liste sorgularında `userId == auth.uid` zorunluluğu, yorumlarda puan 1-5 tam sayı,
  yorum ≤ 2000 / başlık ≤ 100 karakter, `userId`/`productId` değiştirilemez, siparişler yalnız oluşturulur. `tests/rules/firestore-rules.test.ts`
  iki ayrı oturum + misafir ile 5 senaryoyu emülatörde dener (emülatör kapalıysa atlanır). `npm run dev:full` (API + Nuxt + emülatörler +
  hazır olunca örnek veri), `postinstall` ile `.env` yoksa `.env.example`'dan üretimi, `app/router.options.ts` (sayfa değişiminde anında başa
  dön, sayfa içi çapada yumuşak kaydır).
- **Değerlendirme:** Kural testleri (başka kullanıcının belgesini okuma/yazma, sahipliği devretme, geçersiz puanlı yorum, siparişi
  güncelleme denemeleri reddedilmeli; sahibinin işlemleri kabul edilmeli) 5/5 geçti. Uygulamanın yazdığı alanlar `services/` dosyalarıyla
  karşılaştırılarak kuralların gerçek akışları engellemediği doğrulandı; örnek veri betiği sıkılaştırılmış kurallarla yeniden çalıştırıldı
  (idempotent, hatasız).

### 11. Performans — ölçüm, sıkıştırma ve Firebase'in tembel yüklenmesi
- **Araç:** Claude Code + Lighthouse 12 (Edge başsız, üretim derlemesi `nuxt build` + `nuxt preview` üzerinde)
- **İstem (özet):** "Bonus maddesi 'Lighthouse performans ≥ 80' için ana sayfa, kategori ve ürün sayfasını ölç; darboğazı izden (trace)
  bulup en büyük kazanımı veren değişiklikleri yap, her adımda yeniden ölç."
- **Yapılanlar ve ölçülen etki (mobil/masaüstü, ana sayfa):** başlangıç 55 / 77.
  1. Dinamik SSR yanıtları sıkıştırılmıyordu (HTML 401 KB) → `server/plugins/compression.ts` (brotli/gzip, HTML 48 KB) ve statik dosyalar için
     derlemede `.br/.gz` (`compressPublicAssets`). Nuxt 3.21'in `nitro` anahtarındaki sınırlı tip yüzünden ayar `nitro:config` kancasında,
     `satisfies` ile tip denetimli eklendi (dönüşüm/`any` yok).
  2. Firebase Auth `getAuth()` her sayfada Google'ın `apis.google.com` betiğini yüklüyordu → `initializeAuth` (yalnız kalıcılık); açılır
     pencere çözümleyicisi yalnız "Google ile giriş"te veriliyor. Sonuç 66 / 93.
  3. Firebase SDK'sı (~155 KB br) ilk pakette gereksizdi → tüm servisler `services/firebase-shared.ts` yükleyicileriyle (`await loadXxxService()`)
     dinamik yükleniyor; hata eşleme ve doğrulayıcılar SDK'sız modüllere (`firebase-shared.ts`, `utils/guards.ts`, `utils/address.ts`) taşındı ve
     test edildi (27 dosya / 292 test). Oturum dinleyicisi `onNuxtReady`'de başlıyor. Sonuç 68 / 93.
  4. `build:manifest` kancasıyla servis parçalarının `<link rel="prefetch">`'i kaldırıldı, LCP görseline `decoding="auto"`, hero'nun diğer slayt
     görselleri tarayıcı boşa çıkınca ekleniyor. Sonuç: ana sayfa **70-71 / 95-96**, kategori **76 / 97**, ürün **78 / 98**; erişilebilirlik 93-97,
     en iyi uygulamalar ve SEO 100.
- **Yapay zekânın yanıldığı yer:** Ajan, mobil FCP'nin hidrasyon yüzünden geciktiğini varsayıp "hidrasyondan önce bir kare boya" eklentisi
  yazdı; ölçümde fark çıkmadı. Lighthouse izi incelenince ilk boyamanın JS'den bağımsız olduğu (JS engellense de ~190 ms sonra), maliyetin
  stil + 60 ms'lik düzen (≈1700 DOM düğümü) ve ~400 KB kritik bayt (JS, 5 yazı tipi dosyası, HTML) olduğu görüldü; eklenti geri alındı. Tembel
  görsellerin tamamı engellenerek yapılan deneyde de mobil puan yalnız 73-74'e çıktı → görseller darboğaz değil. Mobilde 80'e ulaşmak DOM'u
  küçültmeyi, yazı tipi ağırlıklarını azaltmayı ve alt bölümlerde gecikmeli hidrasyonu gerektiriyor; kapsam dışı bırakıldı ve README'de
  dürüstçe raporlandı (masaüstü puanları ≥ 95).
- **Sonradan bulunan hata (bkz. 18):** 1. adımdaki sıkıştırma eklentisi, Nuxt'ın hata sayfasını çizen iç isteği de sıkıştırıyordu; üretimde
  sayfa düzeyi 404'ler (ör. `/product/YOK`) boş sayfada kalıyordu. Karar saf `utils/compression.ts` fonksiyonuna taşınarak düzeltildi.
- **Sonraki analiz (bkz. 18):** Son doğrulamadaki analize göre mobil puanı, tarayıcının yerel tembel yükleme eşiği yüzünden ilk boyamadan
  önce inmeye başlayan görseller ve kuralları zaten satır içinde olan engelleyici CSS bağlantıları düşürüyor; yukarıdaki "görseller darboğaz
  değil" ve DOM/yazı tipi çıkarımının yerini bu analiz aldı.

### 12. `nuxt generate` Windows hatası
- **Araç:** Claude Code
- **Sorun:** `nuxt generate` 3 sayfada 500 ile bitiyordu (`/contact?subject=other`, `/contact?subject=warranty`, `/search?q=Bulaşık makinesi`).
  Günlükteki asıl hata `EPERM: operation not permitted, rename …\.nuxt\cache\nitro\prerender\payload_contact-…`: aynı yolun sorgu
  varyantları eşzamanlı işlenince Nitro'nun prerender yük önbelleğine aynı anahtarla yazılıyor, Windows dosya kilidi yeniden adlandırmayı
  reddediyordu (sayfa kodunda hata yoktu).
- **Çözüm:** `nuxt.config.ts` → `prerender.ignore: [(path) => path.includes('?')]` (Nuxt 3.21'in üst düzey `prerender` seçeneği; `nitro.prerender`
  kullanımdan kalkıyor). Sorgu varyantları statik barındırmada zaten aynı dosyaya düşer; sayfalar sorguyu istemcide uygular (ör. iletişim
  formu konuyu `onMounted`'da seçer → hidrasyon uyuşmazlığı yok). Sonuç: 374 rota, hatasız.
- **Düzeltme (bkz. 18):** Parantez içindeki bilgi yanlıştı. Nuxt 3.21'in kendi şeması (@nuxt/schema 3.21.11) üst düzey `prerender` anahtarını
  tanımaz (o anahtar Nuxt 4 / @nuxt/schema 4.x'e aittir) ve sessizce yok sayar; `?` kuralı hiç uygulanmadı, 374 rotalık hatasız sonuç şanstı.
  Ayarlar artık `nitro.prerender` altında.

### 13. Uçtan uca duman testi aracı
- **Araç:** Claude Code (Node.js + Edge başsız + Chrome DevTools Protocol + emülatör REST API'leri)
- **İstem (özet):** "Firebase'i tembel yüklemeye geçirdikten sonra hiçbir akışın bozulmadığını kanıtlayan tekrar çalıştırılabilir bir test yaz:
  misafir ana sayfa (Google dış isteği yok), giriş, siparişler, ürün yorumları, sepete ekle → Firestore senkronu, ödeme adres adımı, çıkış,
  konsol temizliği."
- **Değerlendirme:** İlk koşu 8/9: araç emülatördeki kullanıcıyı yanlış uçtan arıyordu (kullanıcı kimliği bulunamadı) → Auth emülatörünün
  `accounts:query` ucu kullanıldı; 10/10. Test kullanıcısının şifresi `.env`'den çalışma anında okunur, ekrana/dosyaya yazılmaz; test sonunda
  demo kullanıcının sepeti eski hâline döndürülür.
- **Not:** Bu araç geliştirme sırasında doğrulama için kullanıldı ve repoya eklenmedi (Edge yoluna ve yerel emülatöre bağlı); otomatik
  testlerin repodaki karşılığı `npm test` (Vitest) ve `tests/rules/` kural testleridir.

### 14. Faz 3 — Bağımsız denetim, alan düzelticileri ve doğrulama (iş akışı, 10 ajan)
- **Araç:** Claude Code iş akışı (4 paralel denetçi → 5 alan düzelticisi → 1 bağımsız doğrulayıcı)
- **İstem (özet):** "Klonu dört bağımsız açıdan denetle: görsel sadakat (gerçek sitenin daha önce bir kez yakalanmış 1440/390 px
  referans görüntüleriyle bölüm bölüm), uçtan uca işlev (misafir gezinme, kimlik, sepet, ödeme, hesap, emülatördeki Google girişi),
  PDF gereksinim uyumu (madde madde kanıt ve sayım), kalite (erişilebilirlik, hidrasyon, duyarlılık, SEO). Her bulguya önem ve alan etiketi
  ver; alan gruplarına bölünmüş düzelticiler yalnız kendi dosyalarını değiştirsin; sonunda bağımsız bir doğrulayıcı her düzeltmeyi
  çürütmeye çalışsın." Denetçiler kod değiştirmedi; düzelticiler aynı anda çalıştığı için dosya sahipliği alanlara göre ayrıldı.
- **Çıktı:** 50 bulgu (5 yüksek, 19 orta, 26 düşük — görsel 15, işlev 9, gereksinim 7, kalite 19). Öne çıkanlar:
  - Yüksek: ürün kartının alt yarısı Profilo'dan farklıydı; bilgi sayfalarında hedefte olmayan 280 px kenar çubuğu vardı; alt sabit
    katmanlar (çerez bandı, karşılaştırma çubuğu, başa dön) klavye odağını örtüyordu (WCAG 2.4.11); odak halkası 1.78:1 kontrastlıydı ve
    Windows Yüksek Karşıtlık modunda kayboluyordu; turuncu düğmelerde beyaz metin 3.11:1'di.
  - Orta: ikinci sekmede sayfa açmak ilk sekmenin oturumunu arayüzde düşürüyordu (Auth kalıcılık göçü); ödeme adres adımında kayıt hatası
    formu silip yanlış mesaj gösteriyordu; arama katmanında son arama silinince odak kayboluyordu; kategori kutucukları ve seri sayfasının
    tanıtım satırları referanstan farklıydı; hedef sitenin çekirdek liste dışındaki sayfaları yoktu (PDF §7).
- **Değerlendirme:** Doğrulayıcı 55 maddeyi (50 bulgu + ana ajanın 5 ön düzeltmesi) yeniden denedi: 49 doğrulandı, 5 kısmen, 1 düzelmedi.
  Kendi çalıştırdıkları: vue-tsc temiz, `check-no-any` temiz, Vitest 28 dosya / 304 test, misafir taraması 31 rota × 3 genişlik temiz,
  oturumlu tarama 39/39 temiz, a11y taraması temiz, CLS ≤ 0.025, uçtan uca duman testi 10/10. Doğrulayıcının kendi düzelttikleri: onay
  kutusu/radyo/anahtar atomlarında Yüksek Karşıtlık modunda kaybolan odak göstergesi (gizli girdinin outline'ı kırpılıyordu) ve 61
  karaktere kısaltılan ana sayfa başlığı.
- **Kısmen kalanların nedeni ve kapanışı:** Kategori kutucukları ile seri tanıtım satırlarının kodu ve verisi hazırdı, ancak çalışan API
  JSON'u yalnız açılışta okuduğu için eski veriyi sunuyordu → API yeniden başlatıldı, 3 genişlikte ekran görüntüsüyle doğrulandı.
  `/products` ve 404 yakalayıcının render modu ile CSR sayfalarının sunucu tarafı `noindex`'i, dev sunucusunu yeniden başlatmamak için
  düzelticilere yasaktı → ana ajan kapattı (madde 15). Hedef sitenin eksik sayfaları Faz 4'te yapıldı (madde 17). Google ile girişin
  Claude'un yerleşik tarayıcısında tamamlanamaması tarayıcının açılır pencere kısıtı; gerçek tarayıcıda çalışıyor, düğmenin altına
  açıklama notu eklendi.

### 15. Sayfa geçişinde head sızıntısı ve kaydırma hatası; render modu ve arama motoru dosyaları
- **Araç:** Claude Code (yerleşik tarayıcıda yeniden üretme + Nuxt kaynak kodunu okuma)
- **Sorun:** İstemci tarafı gezinmede, düzeni (layout) değişen geçişlerden sonra önceki sayfanın yapısal verisi (SSS sayfasının FAQPage
  JSON-LD'si) sonraki tüm sayfalarda kalıyor, kaydırma da eski konumda kalıyordu (ör. seri sayfasında 1500 px'teyken SSS'ye geçince).
- **Kök neden:** `app.pageTransition` açıkken `<NuxtPage>`'in Suspense'i bekleme başında bir geçiş sözü (`~transitionPromise`) oluşturuyor ve
  bunu yalnız aynı NuxtPage'in çıkış animasyonu bitince çözüyor. Layout değişince eski NuxtPage animasyon ortasında söküldüğü için söz hiç
  çözülmüyor; unhead'in eski sayfa etiketlerini kaldırma işi ve `app/router.options.ts`'teki kaydırma bu söze bağlı beklediği için ikisi
  de hiç çalışmıyordu.
- **Çözüm:** `app.pageTransition: false` (opaklık geçişi kaldırıldı; gerekçe `nuxt.config.ts`'te yorum olarak). Yerleşik tarayıcıda aynı
  gezinme zinciriyle doğrulandı: her sayfada yalnız kendi JSON-LD'si var, yeni sayfa en üstten açılıyor.
- **Sonradan değişti (bkz. 16):** `app.pageTransition: false` çözümü kaldırıldı; sayfa geçişi geri açıldı, asılı söz ve head sızıntısı
  `plugins/page-transition.client.ts` ile kökünden giderildi.
- **Aynı adımda:** `routeRules`'a `/products` (SSR) ve tüm diğer yollar için varsayılan `'/**': { ssr: true }` (404 yakalayıcı dahil)
  eklendi; Nitro en özel kuralı uyguladığı için diğer kurallar etkilenmedi. CSR sayfaları (sepet, ödeme, hesap, giriş, kayıt, şifre
  sıfırlama, karşılaştırma) sunucuda `X-Robots-Tag: noindex, nofollow` başlığıyla dönüyor. Statik `public/robots.txt` yerine
  `server/routes/robots.txt.ts` ve `server/routes/sitemap.xml.ts` yazıldı: engellenen yollar ve haritanın statik kısmı doğrudan
  `routeRules`'tan türetiliyor (`utils/site-map.ts`, 7 birim testi), dinamik kısım (kategori, seri, kampanya, rehber, ürün — ürünler
  48'lik sayfalarla) katalog API'sinden okunuyor; API'ye ulaşılamazsa harita yalnız statik sayfalarla dönüyor. Nuxt'ın iç yolları
  (`/__nuxt_error`, `_payload.json`) haritaya girmesin diye test edilerek ayıklandı.
- **Küçük erişilebilirlik/performans düzeltmeleri:** renk varyantı seçicisinde Yüksek Karşıtlık modunda seçili örnek sistem vurgu
  rengiyle çerçeveleniyor; sıralama düğmesinin erişilebilir adı mobilde "Sıralama : …" yerine "Sıralama: …"; giriş/kayıt ekranının büyük
  görseli (masaüstünde LCP öğesi) artık geç değil hemen ve yüksek öncelikle yükleniyor, mobilde ise `<picture>` sayesinde hiç indirilmiyor.

### 16. Sayfa geçişi geri açıldı: geçiş sözü koruması ve unhead yarışı
- **Araç:** Claude Code (Nuxt 3.21 ve unhead 2.1.19 kaynak kodunu okuma + Edge başsız / Chrome DevTools Protocol ile karşılaştırmalı gezinme
  denetimi)
- **Amaç:** Madde 15'te sayfa geçişi tamamen kapatılarak sızıntı önlenmişti; geçiş açıkken ortaya çıkan kök neden ise çözülmemişti
  (ARCHITECTURE §17.5 madde 8). Geçiş geri açıldı — `app.pageTransition = { name: 'page', mode: 'out-in' }`, 180 ms opaklık
  (`assets/css/main.css` → `.page-enter-active` / `.page-leave-active`; `prefers-reduced-motion`'da kapanır) — ve iki ayrı kök neden giderildi.
- **Kök neden 1 — asılı geçiş sözü:** NuxtPage'in Suspense'i beklemeye girince `nuxtApp['~transitionPromise']` sözünü oluşturuyor ve onu
  yalnız aynı NuxtPage'deki çıkış geçişinin `onAfterLeave`'inde çözüyor. Çıkan bir sayfa yoksa (layout değişen gezinme, hata sayfasından
  dönüş, CSR sayfanın ilk açılışı) söz hiç çözülmüyor; unhead'in eski sayfanın head kayıtlarını silmesi ve yeni sayfada başa kaydırma bu
  sözü bekliyor.
- **Kök neden 2 — unhead 2.1.19 yarışı:** Söz çözülünce ertelenen silmeler, Nuxt'ın `page:finish`'te başlattığı DOM çizimi sürerken geliyor.
  `renderDOMHead` sonunda `.finally(() => { _domUpdatePromise = undefined; dirty = false })` çalıştığı için çizim sırasında gelen
  `invalidate()` kayboluyordu: layout değişen gezinmelerden sonra eski sayfanın JSON-LD'si (FAQPage, Product, BreadcrumbList) sonraki
  sayfalara sızıyordu.
- **Çözüm:** Yeni `plugins/page-transition.client.ts` (eklenti adı `page-transition-guard`), iki parça: (1) `page:loading:end` ve `app:error`
  kancalarında bekleyen bir söz varsa ve sayfada `.page-leave-active, .layout-leave-active` öğesi yoksa söz hemen çözülüyor; çıkış animasyonu
  sürüyorsa Nuxt'ın kendi `onAfterLeave`'i çözüyor, takılırsa 1000 ms'lik güvenlik süresinin sonunda çözülüyor. (2) head'in `entries:updated`
  kancasında bir DOM çizimi sürüyorsa, çizim bitince `head.invalidate()` bir kez daha çağrılıyor. Nuxt'ın iç alanlarına yalnız `Reflect` ile,
  tip dönüştürmeden erişiliyor.
- **Doğrulama:** Repoya eklenmeyen bir CDP betiği her sayfanın taze yüklemesini (doğru kabul edilen referans) istemci gezinmesiyle 19 adımda
  karşılaştırıyor: başlık, canonical, robots, JSON-LD türleri, kaydırma konumu, asılı söz, geçiş sınıfları ve konsol. Zincirde layout değişen
  geçişler, geri düğmesiyle kaydırma konumunun geri gelmesi, hata sayfası ve dönüş, CSR `/cart`'ın ilk açılışı ve aynı sayfada çapa var.
  Dev'de ve üretim derlemesinde tüm adımlar geçti; konsolda 0 uyarı, 0 hidrasyon sorunu, 0 Vue uyarısı. Üretimdeki ilk koşularda düşen
  `/product/YOK` adımının nedeni geçiş değil, sıkıştırma hatasıydı (madde 18).
- **Sonuç:** Madde 15'teki `app.pageTransition: false` çözümünün yerini aldı; ARCHITECTURE §17.5 madde 8'deki açık konu çözüldü.

### 17. Faz 4 — eksik sayfalar (iş akışı, 7 ajan)
- **Araç:** Claude Code iş akışı (3 paralel inşa ajanı → alan başına 1 bağımsız inceleyici [bulur ve düzeltir] → 1 son doğrulayıcı;
  toplam 7 ajan)
- **İstem (özet):** Faz 3 denetiminde eksik bulunan hedef site sayfalarını (madde 14, PDF §7) üret. İş üç alana bölündü: satın alma
  rehberleri; servis talebi ve onarım takibi; politika sayfaları + ortak gezinme bağlantıları (menü, alt bilgi, yan menü — yalnız bu alanın
  ajanı yazdı, diğerleri bu dosyalara dokunmadı). Her alanı kendi inşa ajanından bağımsız bir inceleyici denetleyip düzeltti; en sonda
  bağımsız bir son doğrulayıcı tüm projeyi sınadı.
- **Çıktı:**
  - 8 sayfa dosyası (toplam 46): `/buying-guides` ve `/buying-guides/:slug` (4 rehber: çamaşır makinesi, buzdolabı, bulaşık makinesi,
    ankastre fırın ve ocak — içindekiler, tablolar, ipuçları, ilgili ürünler), `/services` (servis talebi formu), `/repair` (onarım takibi),
    `/member-benefits`, `/after-sales-terms`, `/customer-satisfaction`, `/product-security`. Hepsi `info` layout'unda ve SSG; rehber detay
    adresleri `nuxt.config.ts` → `guideRoutes()` ile `server-api/data/guides.json`'dan okunuyor.
  - Express API'ye 4 uç (toplam 24 = 21 GET + 3 POST): `GET /api/guides` (isteğe bağlı `?category`), `GET /api/guides/:slug`,
    `POST /api/service-requests` (201; 422 doğrulama, 400 geçersiz gövde), `POST /api/service-requests/lookup` (200 / 404 / 422 / 400;
    yalnız durum ve zaman çizelgesi döner, kişisel veri dönmez; kayıt yoksa da son 4 hane yanlışsa da aynı 404; sorgu POST olduğu için
    telefon hanesi URL'ye girmez). İki servis ucunda da diğer yöntemler 405 ve `Cache-Control: no-store`. Tohum verisinde 4 kurgusal
    servis kaydı var (SR-2026-100001 … 100004: Tamamlandı, Onarımda, Randevu planlandı, İptal edildi); yeni talepler SR-2026-100005'ten
    başlar ve bellekte tutulur (API yeniden başlayınca sıfırlanır). Randevu tarihi yarından itibaren en çok 30 gün sonrası olabilir, pazar
    günleri reddedilir. Sayfalardaki e-posta adresleri kurgusaldır (`@profiloklon.dev`).
  - Bileşenler: moleküller `GuideCard`, `GuideToc`, `StatusTimeline`; organizmalar `ServiceRequestForm`, `RepairStatusLookup`; `BaseInput`'a
    `type="date"`. Tipler `types/guide.ts`, `types/service.ts`; saf yardımcılar `utils/guide.ts`, `utils/service-request.ts`; testler
    `tests/api/guides.test.ts`, `tests/api/service-requests.test.ts`, `tests/unit/guide.test.ts`, `tests/unit/service-request.test.ts`.
  - Ortak dosyalar: `AppFooter` (yeni bağlantılar, `prefetch-on="interaction"`), `InfoSidebar`, `server-api/data/navigation.json`,
    `customer-service.vue`, `warranty.vue`, `types/index.ts`, `server-api/app.ts`, `tests/api/data.test.ts` (artık ≥ 10 veri dosyası ve
    `guides.json` bekliyor).
- **Değerlendirme (son doğrulayıcı):** vue-tsc, sunucu `tsc` ve `check-no-any` temiz; Vitest o anda 33 dosya / 404 test; 133 iç bağlantı 200
  döndü; uçtan uca duman testi 10/10, gezinme testi 12/12; gerçek bir erişilebilirlik ihlali bulunmadı. Kendi düzelttiği:
  `server-api/data/faq.json`'daki servis yanıtı artık çevrim içi formu ve Onarım Takibi'ni anıyor. `pages/checkout/index.vue`'de `useSeo`
  olmaması kabul edildi (sayfa yalnız yönlendiriyor, noindex); diğer açık maddeleri madde 18'deki "Bilinen açıklar" listesinde.
- **Bilinçli kapsam kararları:** "Sorumlu firma bilgileri" (gerçek şirketin yasal kimlik bilgileri) ve "Katalog ve broşürler" (PDF
  kataloglar) bilerek klonlanmadı; hedef sitedeki "Garanti" bağlantısı mevcut `/warranty` sayfasına karşılık geliyor. İş akışından sonra ana
  ajan erişilebilirlik düzeltmelerini ekledi (madde 18).

### 18. Son doğrulama — bulunan ve düzeltilen hatalar
- **Araç:** Claude Code (üretim derlemesi `npm run build` + `nuxt preview`, API 3001, Firebase emülatörleri; Edge başsız + CDP betikleri;
  Lighthouse 12.8.2)
- **Kapsam:** Teslim öncesi son tur: tüm doğrulama komutları, `nuxt generate`, üretim derlemesinde gezinme (madde 16) ve uçtan uca testler,
  Lighthouse ölçümü.
- **Bulunan ve düzeltilen hatalar:**
  - **Prerender ayarı hiç uygulanmıyordu (madde 12'deki hata):** Ayarlar üst düzey `prerender` anahtarındaydı. Nuxt 3.21'in kendi şeması
    (`node_modules/nuxt/node_modules/@nuxt/schema` 3.21.11) bu anahtarı tanımıyor (anahtar Nuxt 4 / @nuxt/schema 4.x'e ait) ve sessizce yok
    sayıyor; `@nuxt/test-utils` ve `@nuxt/cli`'nin `node_modules` köküne çektiği @nuxt/schema 4.7.1 anahtarı geçerli gösteriyordu. `?` içeren
    yolları atlama kuralı hiç çalışmamış, önceki hatasız `generate` şanstı. Faz 4'ün yeni sorgulu bağlantılarıyla (`/services?type=…`,
    rehberlerdeki `/category/…?…` filtre bağlantıları, `/search?q=…`, `/contact?subject=…`) `nuxt generate` 9 × 500 ile bitti
    (`.nuxt/cache/nitro/prerender`'da Windows EPERM yeniden adlandırma yarışı). Ayarlar `nitro.prerender` altına taşındı: 398 rota, 0 hata,
    sorgulu rota işlenmiyor; rehber detayları, `robots.txt` ve `sitemap.xml` (189 adres) artık `nuxt build`'de de gerçekten prerender ediliyor.
  - **Üretimde sayfa düzeyi 404'ler boş sayfada kalıyordu (madde 11'deki sıkıştırma eklentisinin hatası):** `server/plugins/compression.ts`,
    Nuxt'ın hata işleyicisinin `/__nuxt_error`'a yaptığı iç isteği de sıkıştırıyordu. İşleyici istemcinin `Accept-Encoding`'ini iletiyor,
    gövdeyi `res.text()` ile metin olarak okuyor ve iç yanıtın başlıklarını kopyalıyor: ikili brotli gövde metne çevrilirken bozuluyor,
    `content-encoding: br` ve sıkıştırılmış Content-Length ise aynen kopyalanıyordu. Tarayıcı çözülemeyen gövdeyle `/product/YOK`,
    `/category/yok-kategori`, `/buying-guides/yok-rehber` gibi adreslerde "yükleniyor" durumundaki boş sayfada kalıyordu; yönlendirici
    düzeyindeki 404'ler (`/yok-boyle-sayfa`) etkilenmiyordu. Eklenti geliştirme modunda kapalı olduğu için hata yalnız üretimde vardı; madde
    16'daki denetimin üretim koşusunda `/product/YOK`'un taze yüklemesi başlık olarak yalnız "localhost" gösteriyordu. Çözüm: karar saf
    `utils/compression.ts` → `pickResponseEncoding()` fonksiyonuna taşındı — iç hata çizimleri (`x-nuxt-error` başlığı ya da `/__nuxt_error`
    yolu) hiç sıkıştırılmıyor, `;q=0` dikkate alınıyor, en az 1024 bayt, yalnız `text/html` ve `application/json`, br gzip'e tercih ediliyor.
    Regresyon testleri: `tests/unit/compression.test.ts` (4 test). Sayfa düzeyi hata sayfaları artık sıkıştırmasız (~190 KB) gidiyor.
    Doğrulama: her kodlama çözülüyor; tarayıcı 404 sayfasını "Sayfa bulunamadı | Profilo" başlığı ve `noindex, nofollow` ile gösteriyor.
  - **Ağ hatası iletisi:** Eski ileti ("Katalog servisine ulaşılamadı. API sunucusunun (npm run api) çalıştığından emin olun.") son
    kullanıcıya geliştirici komutu gösteriyordu. `utils/errors.ts` artık "Sunucuya şu anda ulaşılamıyor. Bağlantınızı kontrol edip biraz
    sonra tekrar deneyin." gösteriyor; yalnız geliştirme modunda (`import.meta.dev`) " (Geliştirici notu: Express API çalışmıyor olabilir —
    npm run api)" ekleniyor. Yeni `tests/unit/errors.test.ts` (8 test).
  - **Erişilebilirlik:** (a) `AlertBox` (molekül) yeni `live` prop'u (varsayılan `true`): `:live="false"` sabit bilgi notlarını `role="note"`
    yapıyor, canlı olanlar `role="alert"` (hata) ya da `role="status"` (diğerleri) kalıyor; 17 dosyadaki 19 sabit nota uygulandı (bilgi
    sayfaları, rehberler, sepetteki "Önemli Uyarı", `PaymentForm`'daki "Bu bir demo ödemedir"). (b) `InfoCard` (molekül) yeni `samePage`
    prop'u: aynı sayfanın çapasına/sorgusuna giden bağlantılar `aria-current="false"` taşıyor (Vue Router'ın tam eşleşmesi sorgu ve çapayı
    yok saydığı için bu bağlantılar "geçerli sayfa" diye okunuyordu); `services.vue`'de kullanıldı, aynı sayfadaki "Servis talebi oluşturun"
    düğmesine ve `contact.vue`'deki üç bağlantıya da `aria-current="false"` eklendi. (c) `BaseLogo` ve `BaseEnergyLabel`'ın bilgi düğmesi:
    `min-block-size: 1.5rem` (WCAG 2.5.8, dokunma hedefi ≥ 24 px). (d) `ProductGallery` (organizma) slayt şeridi `<ul>/<li role="group">`
    yerine `<div>/<div role="group" aria-roledescription="slayt">` (axe `list` ve `aria-allowed-role` kuralları) → ürün sayfasında
    Lighthouse erişilebilirlik 96 → 100.
- **Yapay zekânın yanıldığı yer:** İlk iki hata ajanın önceki adımlardaki kendi çıktısıydı ve ancak bu son doğrulamada bulundu. Madde 12'de
  Nuxt 3.21'de olmayan üst düzey `prerender` anahtarını kullandı ve yanlış gerekçe yazdı ("`nitro.prerender` kullanımdan kalkıyor");
  `node_modules` kökündeki 4.x şeması yanılttı. Madde 11'de yazdığı sıkıştırma eklentisi hata işleyicisinin iç isteğini hesaba katmıyordu.
  İki kayda da düzeltme notu eklendi.
- **Doğrulama (son durum; üretim = `npm run build` + `nuxt preview`, API 3001, Firebase emülatörleri):** `npm run typecheck` temiz;
  `npm run check:any` "Açık 'any' kullanımı yok"; `npm test` 35 dosya / 416 test geçti (`tests/unit` 18, `tests/api` 16, `tests/rules` 1);
  `npm run generate` 398 rota, 0 hata; `npm run build` 44 prerender rotası (21 sayfa × HTML + `_payload.json`, `robots.txt`, `sitemap.xml`).
  İki uyarı var: Vite'ın küçültme sonrası 500 kB'ı aşan parça uyarısı — tembel yüklenen Firebase SDK parçası (~600 KB küçültülmüş, ~155 KB
  brotli; bilerek bastırılmadı) — ve prerender başlarken Nitro'nun, Nuxt'ın kendi iç modülü `@nuxt/nitro-server/…/cache-driver.js` için
  verdiği "could not be resolved – treating it as an external dependency" uyarısı (proje kodundan gelmiyor; derleme ve prerender etkilenmiyor).
  Uçtan uca duman testi (repo dışı CDP betiği, madde 13) 10/10: Google isteği olmadan misafir ana sayfa, hero'nun diğer slayt görsellerinin
  boşta/geçişte yüklenmesi, e-postayla giriş → `/account`, siparişler, Firestore'dan ürün yorumları, sepete ekle → Firestore `carts/{uid}`
  senkronu, ödeme adres adımı, temizlik, çıkış, temiz konsol. Geçiş denetimi 19/19 (madde 16). `docs/USAGE-MAP.md`, `npm run docs:usage` ile yeniden üretildi (46 sayfa
  dosyası, 131 bileşen, 7 store).
- **Lighthouse 12.8.2** (Microsoft Edge 159 başsız, üretim önizlemesi; mobil = Lighthouse varsayılanı: Moto G Power öykünmesi, yavaş 4G
  simülasyonu, 4× CPU yavaşlatma; masaüstü = `--preset=desktop`): performans (mobil / masaüstü) ana sayfa **68 / 96**, kategori
  (`/category/camasir-makinesi`) **75 / 97**, ürün (`/product/CGK264Y0TR`) **77 / 97**, rehber
  (`/buying-guides/camasir-makinesi-secimi`) **77 / 98**, `/services` ve `/repair` **85 / 99**; erişilebilirlik, en iyi uygulamalar ve SEO
  altı sayfada da iki modda **100**. CLS 0 (yalnız `/repair` mobilde 0.007); masaüstü LCP 0.8–1.3 sn. Mobil FCP 3.1–3.7 sn ve LCP 3.5–6.0 sn
  simülasyon değeridir; ana sayfada kısıtlamasız gözlenen FCP 0.24 sn, LCP 0.37 sn.
- **Mobil performans neden 80'in altında (bilinen açık):** (a) Chrome'un yerel tembel yükleme eşiği (görünüm alanının ~1250 px çevresi) ana
  sayfada 31 görselden ~29'unun (~670 KB) ilk boyamadan önce inmeye başlamasına izin veriyor; Lighthouse simülasyonu bunu FCP/LCP'ye yansıtıyor.
  (b) Ortak parçalara ait 9 render engelleyen CSS bağlantısı (`AppFooter`, `CampaignCard`, `SliderTrack` …): kurallarını Nuxt'ın
  `inlineStyles` özelliği zaten sayfaya gömüyor, ama Nuxt bağlantıyı yalnız CSS dosyasının adı bileşenle eşleşince kaldırıyor. 9 dosyanın 7'si
  tümüyle yineleniyor, 2'si yalnız istemcide çizilen bileşenlerin (kullanıcı menüsü, ürün kartı iskeleti) stillerini içeriyor; stilsiz
  parlama olmaması için bağlantılar kaldırılmadı.
- **Dürüst notlar (test aracından kaynaklanan düşen koşular):** Üretimdeki ilk uçtan uca koşuda 1 adım düştü: betik erken gezindiği için
  başlatma ortasında sökülen bir belgenin konsol hataları sayıldı (uygulama değil, test zamanlaması); sonraki 5 koşu temizdi (10/10). Geçiş
  denetiminin bir koşusu, başsız tarayıcı `requestAnimationFrame`'i duraklattığı için (ortam) düştü; yeniden koşu temiz (19/19) ve araç artık
  Edge'i pencere örtülmesi (occlusion) ve arka plan kısıtlaması kapalı olarak başlatıyor.
- **Ortam notu:** Bilgisayarın belleği azdı (Windows AppX Deployment Service — AppXSvc — ~34 GB ayrılmış (committed) bellek tutuyordu);
  testler bu yüzden `--maxWorkers=3` ile koşuldu. Önceki bir denetimden kalan başsız bir Edge hata ayıklama portunda açık kalmış ve eski dev
  sunucusu (HMR) istisnalarını sonraki bir koşuya taşımıştı; işlemler listelenerek bulundu ve kapatıldı.
- **Bilinen açıklar (bilerek bırakıldı):** onarım sorgu ucunda istek sınırlaması yok (gerçek hayatta 4 haneli kod deneme yoluyla
  bulunabilir); randevu tarihleri resmî tatilleri denetlemiyor; servis talepleri bellekte (API yeniden başlayınca sıfırlanır); mobil
  Lighthouse performansı görsel ağırlıklı sayfalarda 80'in altında (yukarıda); Firebase parça boyutu uyarısı; sayfa düzeyi hata sayfaları sıkıştırmasız; `/after-sales-terms`
  sayfasında 768 px'te CLS 0.067 (yazı tipi değişimi; 0.1'in altında); hero görselleri gerçek sitenin görsellerinin büyütülmüş hâli (hafif
  yumuşak); `/api/health` rehber sayısını bildirmiyor; bilinmeyen bir rehber slug'ına istemci tarafı gezinmede 404 sayfasından önce Nuxt'ın
  "Cannot load payload" uyarısı konsola düşüyor.

### 19. Değerlendirici gözüyle denetim ve temiz kurulum denemesi
- **Araç:** Claude Code iş akışı (1 belge doğrulayıcı + 1 değerlendirici ajan); ardından Claude Code ile temiz kopyada kurulum ve testler
  (Edge başsız + CDP betikleri, repo dışı)
- **İstem (özet):** "Projeyi gereksinim PDF'i ve hocanın notlarına göre değerlendirici gözüyle puanla; karşılanan, kısmen karşılanan, eksik ve
  belirsiz maddeleri ve belgelerde koddan sapan iddiaları satır numarasıyla çıkar." Ardından: "Teslim dosyalarını boş bir klasörde sıfırdan
  kur ve bütün doğrulamaları orada tekrarla."
- **Bulgular (her biri kodla ya da komutla doğrulandıktan sonra düzeltildi):** README'de mobil filtre paneli global `app.vue` listesindeydi
  (aslında listeleme sayfalarında); sunum rehberi sepet store'unda olmayan bir "KDV getter'ı" anlatıyordu (getter'lar `subtotal` /
  `totals`); mimari belgede klonda kullanılmayan 1600 px kırılımı vardı; README §4'te "Seçenek B" "Seçenek A"dan önce geliyordu; klasör
  ağacında `.env.example`, `firebase.json`, `firestore.rules`, `vitest.config.ts` ve `package.json` yoktu; "test şifresi yalnız `.env`'de"
  ifadesi yanlıştı (aynı kurgusal demo değerler `.env.example`'da); veri üretimi cümlesi ("derleme betiği repoya eklenmedi") bir şey
  gizleniyormuş gibi okunuyordu ve madde 3 kadar açık değildi; gereksinim tablosunda örnek veri, test kullanıcısı + sipariş, AI-LOG ve git
  satırları yoktu; Lighthouse bonus satırı ✔ ile fazla iddialıydı (mobilde 6 sayfanın 2'si ≥ 80) → "kısmen"; teslim bilgileri için bölüm
  yoktu → README §17; ödeme adım göstergesinin layout'ta değil `pages/checkout.vue`'da olduğu yazmıyordu; form listesi ve tiplerin yeri
  (`types/` + modüle özgü tipler) belgelerde eksikti. Sunum planındaki yan yana karşılaştırma 20 sn'den 45 sn'ye çıkarıldı, mobil görünüm eklendi.
- **Temiz kurulum:** Yalnız teslim edilecek 572 dosya (`.gitignore` dışı) boş klasöre kopyalandı: `npm install` (Node 24.20, npm 11.19)
  `.env`'yi `.env.example`'dan oluşturdu; `npm run typecheck`, `npm run check:any` temiz; Vitest 35 dosya / 416 test; `npm run build` 44
  prerender rotası, `npm run generate` 398 rota, hata yok. Bu derlemede duman testi 10/10, geçiş denetimi 19/19, sayfa düzeyi 404'ler üç
  kodlamada da doğru. `npm run dev:full` tek komutla API, site, emülatörler ve örnek veriyi açtı; geliştirme sunucusunda duman testi 10/10.
  Üretim önizlemesindeki 230 iç bağlantının hepsi 200 döndü. `RAPOR.md` A4'e basılıp ölçüldü: 11 pt ile 2 sayfaya sığıyor (README §17).
- **Değerlendirme:** Değerlendirici ajanın önerilerinden e2e betiklerinin repoya eklenmesi uygulanmadı: betikler bu bilgisayardaki Edge
  kurulumuna bağlı ve platformlar arası değil; sonuçları README §13'te belgelendi. Onayın tarihi ve kanalı, demo videosu
  ve depo bağlantısı yalnız öğrencinin verebileceği bilgiler olduğundan öğrenciye bırakıldı (README §17); hedef sitenin tam sayfa envanteri de,
  hedef siteye otomatik erişim yapılmaması için, öğrencinin elle karşılaştırmasına bırakıldı.
- **Yapay zekânın yanıldığı yer:** Belgelerdeki bazı iddialar zamanla koddan sapmıştı (olmayan KDV getter'ı, global sanılan filtre paneli,
  kullanılmayan kırılım); bunları yazan da yapay zekâydı ve ancak bağımsız bir değerlendiricinin satır satır karşılaştırmasıyla
  fark edildi.

### 20. Git geçmişinin oluşturulması, bağımsız denetim ve yeniden oluşturma
- **Araç:** Claude Code (repo dışı yardımcı betikler: dosyaları plana göre sırayla `git add` + `git commit` eden betik ve commit planını
  kod bağımlılık grafiğine — açık ve dinamik import, bileşen etiketi, auto-import edilen composable/store/utils kullanımı,
  `definePageMeta` layout/middleware — karşı denetleyen betik); 2 ajanlı, salt okunur bağımsız depo denetimi (gizli bilgi ve depo
  temizliği / değerlendirici gözüyle commit kalitesi).
- **İstem (özet):** Öğrencinin onayıyla: "Proje klasöründe git deposu aç; dosyaları katman sırasıyla küçük, anlamlı Conventional Commits
  gruplarına ayırıp commit'le; geçmişe tarih atma, uzak depoya gönderme."
- **İlk çıktı:** `main` dalında 73 commit. Windows'ta `core.autocrlf=true` iken klonlanan dosyalar CRLF olacağı için ilk commit'e
  `.gitattributes` (`* text=auto eol=lf`, görseller ikili) eklendi: bu makinedeki Node 24'te üç `.env` okuyucusu (`process.loadEnvFile`,
  `--env-file`, dotenv) CRLF'yi de doğru okuyordu, ama desteklenen en eski sürüm (Node 20.19) burada denenemediği için satır sonu
  sabitlendi. Depo boş bir klasöre klonlanıp sıfırdan kurulum denendi; her adım geçti.
- **Değerlendirme (denetim bulguları):** README'nin iki satırı hâlâ "klasör git deposu değil" diyordu; 73 commit 12 saniye içinde
  oluşturulmuştu ve bu, AI-LOG'da yazmıyordu. Commit sırası 29 yerde bağımlılığa aykırıydı (ör. Firebase servisleri onları kullanan
  store ve composable'lardan, arayüz composable'ları onları kullanan moleküllerden sonra geliyordu). Bazı mesajlar içerikle uyuşmuyordu
  (kupon kodu içermeyen "kupon ve taksit hesapları"; ürün detayı organizmasının bilgi sayfaları commit'inde olması); birkaç commit çok
  büyük ve karışıktı (12 sayfa / 4.937 satır tek commit'te); konu satırlarının bir kısmı 72 karakter sınırını aşıyordu ve hiçbir commit'in
  açıklama gövdesi yoktu. Düşük önemde: ders PDF'i yalnız yerel `.git/info/exclude` ile dışarıdaydı, `.claude/` yoksayılmıyordu; testlerde
  ve yer tutucularda gerçek biçimli cep numaraları (0532 …) ve marka alan adlı bir e-posta vardı; 47 görselde (yeniden denetimin
  sayımıyla 49, #21) kaynak sitenin tasarım yazılımından kalma EXIF/XMP meta verisi vardı; commit'lerdeki git kimliği depo herkese açık
  yayımlanırsa görünür olur. Bu denetim gizli anahtar, kişisel veri, yerel yol ve izlenmemesi gereken dosya bulmadı (görsel meta
  verisindeki üçüncü kişi bilgileri yeniden denetimde çıktı, #21).
- **Elle düzeltme / karar:** Geçmiş henüz hiçbir yere gönderilmediği için yeniden oluşturuldu (önceki 73 commit'lik depo repo dışına
  yedeklendi). Yeni plandaki her grup kod bağımlılık grafiğine karşı denetlendi (eski planda 29 ters sıra bulan betik yenide 0 buldu;
  bu sayım yalnız koddaki bağımlılıkları kapsar — ilk commit son `nuxt.config.ts` ve `package.json`'u içerdiği için CSS, betikler ve
  sunucu rotaları gibi sonraki 13 dosyaya ileri başvurur): iskelet ve kurallar → tipler → saf yardımcılar (birim testleriyle) → görseller
  → katalog API'si ve testleri → Firebase servisleri, kuralları ve testleri → store'lar → composable'lar → eklentiler ve yönlendirme →
  tasarım token'ları → atomlar → moleküller → organizmalar → layout'lar → sayfalar → sunucu eklentileri → belgeler (bağımlılık gereği üç
  istisna: `utils/icons.ts` tiplerden önce, `utils/service-request.ts` API bloğunun içinde, sayfa geçişi eklentisi sayfalardan sonra).
  Saf modüllerin testleri kodlarıyla, API uçlarının ve güvenlik kurallarının testleri ayrı test commit'leriyle geldi. Mesajlar içerikle
  eşleştirildi (yeniden denetim birkaç konu satırında küçük adlandırma eksikleri buldu, #21), büyük commit'ler bölündü (12 kod commit'i
  yine de 1.500–2.700 satır), konu satırları en çok 72 karakter oldu, 29 commit'e açıklama gövdesi eklendi (1.000 satırı aşan 28
  commit'in yalnız 11'ine). Denetimden sonra yapılan düzeltmeler en üste ayrı commit'ler olarak eklendi: gerçek biçimli örnek numaralar
  (0532 123 45 67, 0532/0533 111 22 33) `0555 000 …` kalıbına, sabit hat örneği (0212 123 45 67) `0212 000 45 67`'ye, e-postalar
  `@example.com` ve `@profiloklon.dev`'e taşındı (kaynak kod ve testler iki ayrı commit; testlerde kalan `0532 000 …` örnekleri ve alan
  adı için #21), `.gitignore`'a ders PDF'i ve `.claude/` eklendi, AGENTS.md §6'daki commit kuralı oluşturulan geçmişe uyduruldu
  (kapsamın katman ya da alan adı olduğu yazıldı; 72 karakter ve gövde kuralı eklendi), bu kayıt ve README güncellendi. Görsellerin meta
  verisi bilerek değiştirilmedi (kaynak sitenin görselleri hocanın izniyle olduğu gibi kullanılıyor; öğrenciye ait bilgi içermiyor;
  üçüncü kişi bilgileri için #21). Commit kimliğindeki e-posta, push'tan önce öğrencinin kararına bırakıldı.
- **Dürüst not:** Geliştirme boyunca klasör git deposu değildi; AGENTS.md §7'deki "her adımda doğrula, sonra commit et" kuralının doğrulama
  kısmı uygulandı, commit kısmı uygulanamadı. Commit'ler teslimden önce 23.12.2026'da gerçek tarihleriyle oluşturuldu (geçmişe tarih
  atılmadı): yeniden oluşturulan 106 commit'in hepsi bir betikle 16:03:34–16:03:46 arasında (12 saniyede) yazıldı. İlk 101 commit
  dosyaların denetim öncesindeki son hâlini yalnızca ekler; ara sürümler yeniden üretilmedi, bu yüzden ara commit'ler tek başına kurulup
  derlenemeyebilir — eksiksiz ve doğrulanmış proje son commit'tir. `AGENTS.md` ve `docs/ARCHITECTURE.md` de ilk commit'lerde son
  hâlleriyle (Faz 3–4 eklemeleriyle) yer alır; kod yazılmadan önceki ilk sözleşme geçmişte görünmez. Son 5 commit denetimden sonra
  gerçekten yapılan değişikliklerdir, ama aynı çalıştırmada commit'lendi.
- **Doğrulama:** `main`'de 106 commit, 573 izlenen dosya, `git status` temiz; `.env` ve ders PDF'i izlenmiyor. Bu paragrafın ilk sürümü,
  106 commit'lik depo henüz klonlanmadan önceki denemelerin sonuçlarıyla yazılmıştı; deneme commit'lerden sonra yapıldı: depo boş bir
  klasöre klonlandı, metin dosyalarının hepsi LF; `npm install` → `npm run typecheck` ve `check:any` temiz → `npm run dev:full` tek
  komutla açıldı → Vitest 35 dosya / 416 test → duman testi 10/10 → API kapalıyken `npm run build` (44 rota) ve `npm run generate` (398
  rota) hatasız → `npm run emulators` + `npm run seed:firebase` + `npm run preview` ile duman testi 10/10, geçiş denetimi 19/19, 230/230
  iç bağlantı. Tek fark: `npm install` kilit dosyasındaki fazlalık bir kaydı silip çalışma ağacını değiştirdi (düzeltmesi #21).

### 21. Yeniden denetim ve düzeltme commit'leri
- **Araç:** Claude Code; 2 ajanlı, salt okunur yeniden denetim (değerlendirici gözüyle commit geçmişi; gizli bilgi, kişisel veri ve depo
  temizliği), ardından temiz klonda kurulum denemesi.
- **İstem (özet):** "Yeniden oluşturulan 106 commit'lik geçmişi bağımsız olarak denetle: mesaj–içerik uyumu, bağımlılık sırası, commit
  boyutu, belgelerin doğruluğu, bütün geçmişte gizli ve kişisel veri; ilk denetimin 24 bulgusunun durumu."
- **Çıktı / değerlendirme:** Bütün geçmişte (589 dosya sürümü, 106 mesaj) gizli anahtar, yerel yol ya da izlenmemesi gereken dosya yok;
  `.env` hiç izlenmemiş; bağımsız taramada da kod bağımlılık grafiğinde 0 ters sıra (1.879 kenar). İlk denetimin 24 bulgusundan 17'si
  çözülmüş, 5'i kısmen çözülmüş, 1'i bilinçli olarak kabul edilmiş (görsel meta verisi), 1'i açık (git kimliği). Yeni bulgular:
  (a) #20'de yanlış ya da eksik ifadeler — yeni geçmişin de 12 saniyede yazıldığı söylenmemişti; "bağımlılık sırası" ilk commit'in ileri
  başvurularını kapsamıyordu; büyük commit'lerin çoğunda gövde yoktu; testlerde 8 satır `0532 000 …` kalmıştı ve sabit hat değişikliği
  yazılmamıştı; AGENTS kuralı yalnız netleştirilmemiş, genişletilmişti; görsel sayısı 49'du ve meta veride üçüncü kişi bilgileri vardı
  (6 görselde bir tasarımcının adı, Canva ve Meta hesap/reklam kimlikleri, 3 görselde kamera seri numarası, 1 görselde ajansın dosya
  sunucusu yolları; GPS konumu yok); doğrulama paragrafı denemeden önce yazılmıştı. (b) Kod ve temizlik — temiz klonda `npm install` kilit
  dosyasını değiştiriyordu; `profiloklon.dev` herkesin alabileceği bir alan adıydı; örnek veri betiği emülatör kapalıyken
  `.env.example`'daki herkese açık şifreyle gerçek projede hesap açabiliyordu; `.gitignore`'da `.firebase/`, `desktop.ini` ve
  `*.tsbuildinfo` yoktu. (c) Commit mesajlarında küçük eksikler — birkaç konu satırı bir dosyayı adlandırmıyor (ör. `BaseDivider`,
  `useCompare`, arama composable'ları, `utils/constants.ts`), 9 commit kapsamsız, kapsam adları karışık.
- **Elle düzeltme / karar:** Geçmiş üçüncü kez yeniden yazılmadı; kronoloji gerçek kalsın diye düzeltmeler üstüne 8 commit olarak
  eklendi: kilit dosyasındaki fazlalık `@nuxt/schema` kaydı silindi (`npm prune`; dosya temiz kurulumun ürettiğiyle bayt bayt aynı),
  kalan `0532` örnekleri ve `formatPhone` yorumu düzeltildi, kurgusal e-postalar RFC 2606'nın ayrılmış `.example` uzantısına taşındı
  (yerel `.env` de aynı biçimde güncellendi), örnek veri betiği emülatör kapalıyken demo şifresiyle çalışmayı reddediyor, `.gitignore`
  tamamlandı; #20 düzeltildi, README güncellendi (kurulum notları, `npm audit`, geçmişin zamanlaması, özel depo önerisi). Commit
  mesajlarındaki küçük eksikler ve büyük commit'ler olduğu gibi kaldı (düzeltmek geçmişi yeniden yazmayı gerektirirdi); burada kayda
  geçti. Görsel meta verisi yine değiştirilmedi: dosyalar kaynak sitede yayımlanan dosyalarla aynı ve telif alanları (Artist, Copyright,
  dc:rights) silinmemeli; buna karşılık depo herkese açık değil, hocaya erişim verilen özel depo olarak paylaşılmalı (PDF de projenin
  yayımlanmayacağını söyler; README §17). `0555` gerçek bir operatör önekidir ve Türkiye'de kurgusal numara aralığı yoktur; `0555 000 …`
  kalıbı kurgusal örnek olarak kabul edildi. `RAPOR.pdf` bilerek yoksayılmadı: teslim belgesidir, öğrenci adı ve numarasını içereceği
  için commit'lenip commit'lenmeyeceğine öğrenci karar verir.
- **Dürüst not:** Bu 8 commit yeniden denetimden sonra gerçek zamanlarıyla yapıldı, ama tek tek değil: altı kod ve yapılandırma commit'i
  doğrulamalardan sonra, önceden hazırlanmış mesajlarla 16:50:23–16:50:27 arasında art arda; bu kayıt ve README güncellemesi temiz klon
  denemesinden sonra birlikte commit'lendi. İlk 106 commit'in 12 saniyelik zamanlaması değişmedi.
  Commit'lerdeki git kimliğinin e-postası kişisel bir adrestir ve push'ta yayımlanır; değiştirilip değiştirilmeyeceği öğrencinin
  kararıdır (README §17).
- **Doğrulama:** Commit'lerden önce ana projede `npm run typecheck` ve `check:any` temiz, Vitest 35 dosya / 416 test; emülatörler yeniden
  başlatılıp örnek veri yeni alan adıyla yüklendi; örnek veri betiği emülatör kapalıyken demo şifresiyle denendi ve hiçbir yere
  bağlanmadan durdu; `npm run build` (44 rota) → `preview`'da yeni adresler sayfalarda, duman testi 10/10, geçiş denetimi 19/19. Altı kod
  ve yapılandırma commit'inden sonra (`531969c`) depo boş bir klasöre klonlandı: `npm install` (43 sn) sonrası `git status` temiz (kilit
  dosyası değişmedi) ve `.env` oluştu; typecheck ve `check:any` temiz; Vitest 35 dosya / 416 test; `build` 44 ve `generate` 398 rota,
  hata yok; sonrasında da `git status` temiz. Son iki commit yalnız `AI-LOG.md` ve `README.md`'yi değiştirir; `main`'de 114 commit.
