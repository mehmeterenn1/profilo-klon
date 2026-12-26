# AI-LOG — Yapay Zekâ Kullanım Günlüğü

Bu projede yapay zekâ araçları açıkça kullanılmıştır (gereksinim belgesi: "yapay zekâ kullanımı serbesttir, gizlenmesi ihlaldir").
Her kayıt; kullanılan aracı, amacı, verilen ana istemi, çıktının nasıl değerlendirildiğini ve yapılan düzeltmeleri içerir. "Ana ajan" diye
işaretlenen düzeltme ve kararlar Claude Code'undur; öğrencinin istekleri, kararları ve onayları ayrıca belirtilir.

## Kullanılan araçlar

| Araç | Kullanım amacı |
|---|---|
| **Claude Code** (masaüstü uygulaması, model: Claude Opus 5.5; son turlarda, #24–#28, Claude Opus 5.6) | Ana geliştirme ajanı: analiz, mimari, kod, test, dokümantasyon |
| Claude Code **iş akışları (Workflow) / alt ajanlar** | Birbirinden bağımsız katmanların (API, atomlar, moleküller, store'lar...) paralel yazımı ve bağımsız inceleme |
| **Claude in Chrome** (tarayıcı eklentisi) | Hedef sitenin (profilo.com/tr/tr) sayfa yapısının, renklerinin ve kırılımlarının incelenmesi |
| Claude yerleşik tarayıcısı | Klonun yerelde (localhost) uçtan uca test edilmesi; Firebase konsolunda projenin kurulması (#25); GitHub deposunun açılması (#27) |

## Gizlilik ve etik kuralları (uygulanan)

- Ajana hiçbir gerçek API anahtarı, şifre ya da Firebase gizli bilgisi verilmedi; Firebase konsolundaki ve GitHub'daki işlemler
  öğrencinin kendi açtığı oturumlarda yapıldı (#25, #27). #25'e kadar yalnızca yerel emülatör (`demo-profilo`) değerleri kullanıldı; gerçek projenin anahtarlarını ve test şifresini öğrenci `.env` dosyasına kendisi yazdı, ajan bu değerleri görmedi.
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
- **Düzeltme (ana ajan):** Klima iç/dış ünite kayıtları (KSI/KSO) tekrar ürettiği için veri setinden çıkarıldı.

### 4. Teknoloji ve sürüm seçimi
- **Araç:** Claude Code (npm registry sorguları)
- **İstem:** Ayrı istem yok; #1'deki isteğin bir adımı (ana ajanın planı).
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
- **Kararlar (ana ajan):** Gerçek sitenin mobil header'ı 2 satır olduğu için sözleşmedeki tek satır yerine referans izlendi; pazarlama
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
- **İstem:** Ayrı istem yok; ana ajan `nuxt generate`'i denerken ortaya çıktı.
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
- **İstem:** Ayrı istem yok; ana ajan siteyi tarayıcıda gezerken ortaya çıktı.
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
- **İstem:** Ayrı istem yok; #15'te açık kalan konunun devamı (ana ajan).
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
- **İstem:** Ayrı istem yok; ana ajanın teslim öncesi doğrulama adımı.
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
- **Düzeltme / karar (ana ajan):** Geçmiş henüz hiçbir yere gönderilmediği için yeniden oluşturuldu (önceki 73 commit'lik depo repo dışına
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
- **Düzeltme / karar (ana ajan):** Geçmiş üçüncü kez yeniden yazılmadı; kronoloji gerçek kalsın diye düzeltmeler üstüne 8 commit olarak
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
- **Sonradan değişti (bkz. 27):** Depo gönderilmeden önce geçmiş bir kez daha yazıldı: yazar e-postası GitHub'ın noreply adresine çevrildi,
  görsellerin meta verisi temizlendi (telif alanları kaldı). Teslim raporunun PDF / Word hâli artık yoksayılıyor. Yukarıdaki özel depo
  önerisinin yerine öğrenci depoyu herkese açık paylaşmayı seçti.

### 22. Hedef siteye birebir benzerlik — beş karşılaştırma turu (iş akışları, 37 ajan)
- **Araç:** Claude Code iş akışları (5 tur: 7 + 9 + 7 + 8 + 6 ajan), Claude in Chrome (gerçek site yalnız görüntülendi: ölçüm betikleri
  sayfanın kendi DOM'unda kutu, yazı tipi, renk ve boşluk değerlerini okudu; API isteği, sepete ekleme, giriş ve form doldurma
  yapılmadı, yalnız sitenin kendi arama kutusuna yazıldı; onaylanan görsel indirmesi aşağıda), klon için başsız Edge + CDP ölçüm betiği (aynı genişliklerde).
- **İstem:** "öncelikle tüm herşey birebir aynı olmamış onu düzelt sonra bana aşama aşama nasıl video çekip anlatacağımı söyle"
- **Yöntem:** Her turda sayfa aileleri (kabuk ve ana sayfa, listeleme ve arama, ürün detayı ve sepet, bilgi ve servis sayfaları, rehberler,
  kampanyalar, bayi bulucu ...) ajanlara bölündü. Her ajan aynı sayfayı gerçek sitede ve klonda 375 / 768 / 1024 / 1440 / 2560 px'te ölçtü,
  farkları düzeltip yeniden ölçtü, düzeltemediklerini gerekçesiyle yazdı; kendi alanı dışındaki istekleri ana ajana bıraktı. Tur
  sonunda ana ajan bu istekleri uyguladı, `typecheck`, `check:any` ve Vitest'i çalıştırdı, sonraki turu kalan farklara göre planladı.
- **Sonuç (ajanların kendi sayımı; fark / düzeltilen / kısmen / düzeltilmeyen):** 1. tur 120 / 74 / 19 / 27; 2. tur 192 / 140 / 25 / 27;
  3. tur 115 / 70 / 15 / 30; 4. tur 119 / 60 / 15 / 44; 5. tur 97 / 65 / 9 / 23. Turlar her seferinde daha ince farklara indi (son
  turlarda 1–2 px'lik boşluklar, kaydırıcı kart genişlikleri, kırılım bantları); aynı fark iki turda sayılmış olabilir.
- **Başlıca değişiklikler:**
  - Kırılımlar Profilo'nun 720 / 1200 / 1600 px düzenine göre; ölçülmüş istisnalar: eski şablonlu 404 ve rehber detayı 600 / 900 px,
    bayi bulucu 1024 px. `fluidRoot` sayfa meta'sı (`html.root-fluid`), yeni boşluk / katman / bulanıklık token'ları.
  - Turuncu ölçeği Profilo'da ölçülen değerlere döndü (dolgu, çerçeve ve metin #eb6e01; hover #d36200; basılı #ba5700): Faz 3'te AA
    karşıtlığı için koyulaştırılan tonlar geri alındı (bedeli: 12–16 px etiketlerde 3,11:1; README §15).
  - `BaseButton` S boyutu 32 px; `sm-md` ve `sm-md-wide` adımları. Kaydırıcılar Swiper ölçülerinde (`SliderTrack` `step` / `sizing`,
    her şey sığınca oklar ve kaydırma çubuğu gizlenir), saydam ok düğmeleri; ürün detayında "Benzer ürünler" ve "Temizlik ve Bakım
    Ürünleri" (kategoriye göre süzülür), sepette aynı düzen.
  - İçerik: satın alma rehberleri 4 → 13 (Profilo'nun listesi ve sırası), SSS 6 → 9 grup / 46 soru, kampanyalar 12 → 13; ana sayfa
    kaydırıcısı ve kampanyalar sayfası Profilo sırasıyla (`listing` alanı, `?list=home|campaigns`); kampanya detayında ürünler
    kampanyanın kendi sırasıyla (`curated`); Aralık kampanyası fiyatları gerçek eski fiyatlarla; ürün renk grupları.
  - Arama: Türkçe çoğul / iyelik ekleri ve ünsüz yumuşaması, I/ı eşlemesi, cihazlar aksesuarların önünde; öneri katmanı Profilo
    yerleşiminde (en çok 10 anahtar kelime, 3 kategori, son aramalar oturum boyunca); sonuçsuz arama sayfası Profilo gibi başlık, ipucu
    ve bilgi kartları.
  - 404 sayfası Profilo "Hata Sayfası" düzeninde (sahne görseli, yarı saydam kutu, 3 yönlendirme kutusu); ürün kartında CE ödül kutusu ve
    `AwardLightbox`; giriş sayfasında gerçek arka plan görseli; `ModalShell` `media` varyantı.
  - Profilo'da karşılığı olmayan parçalar kaldırıldı: hızlı bakış penceresi (`QuickViewModal`), son bakılan ürünler rafı
    (`RecentlyViewed`; son bakılanlar arama katmanında kaldı), bilgi sayfalarının yan menüsü (`InfoSidebar`), listelerde sayfa numaraları
    (yerine "Daha fazla görüntüle", `ListingLoadMore`), hesap sayfalarındaki üst kırıntı (yol alt bilgide, `useFooterBreadcrumb`).
  - Görseller: kullanıcının onayıyla ("Evet, indir") Profilo'nun medya sunucusundan 62 dosya bir kez indirildi, önce karantina
    klasöründe biçim ve boyutları denetlendi; 61'i yerleştirildi. Biri (çağrı merkezi görseli) Türkçe karakterli dosya adı ASCII
    yazıldığı için 700×700 bir yer tutucu PNG döndü ve atıldı; doğru adresi, 11 rehberin üst görseli ve büyük CE işaretiyle birlikte
    ikinci bir listeye yazıldı (onayı ve yerleştirilmesi: #24).
- **Düzeltme / karar (ana ajan):** Çağrı merkezi Profilo'nun "Bize ulaşın" ve "Servis hizmetlerimiz" sayfalarındaki gibi 7/24
  yazıldı (iletişim, servis hizmetleri, müşteri memnuniyeti sayfaları). Gerçek kampanyalar sayfasının 9. satırı (ücretsiz teslimat ve
  koşulsuz iade, düğmesiz) 13. kampanya olarak eklendi; görseli gerçek satırla aynı 651×488 dosya. Kampanya detayının sırası gerçek sitedeki
  gibi kampanyanın ürün listesi sırası oldu (`NaturalOrder` `curated`; başka sıralama seçilince o uygulanır). Ürünlerdeki `campaignSlugs`
  aynası metin düzeyinde bir betikle kampanyaların ürün listelerine eşitlendi (49 ürün; `products.json` yeniden yazılmadı) ve bir testle
  korunuyor. Sonuçsuz arama sayfası ajanın çip ve kategori ızgarası yerine Profilo'daki gibi bilgi kartlarını kullanıyor.
  `CarouselControls`'un tek görünüm kalınca anlamsız kalan `variant` prop'u ve kullanılmayan `suggestKeywords` silindi; arama katmanı
  bulanıklığı token'a bağlandı; üç bileşenin eskimiş üst yorumu düzeltildi.
- **Bilinçli olarak farklı kalanlar:** bayi bulucuda harita yerine liste, demo bayiler ve klona özgü şehir seçimi; 720–743 px bandı;
  beyaz eşya kategori sayfasında 7 kutucuk (Profilo 5; kategori ağacı farklı); ürün detayında "Benzer ürünler" sayısı (Profilo 2 ürün
  gösteriyor, seçim kuralı veriden çıkarılamıyor; klon 8); kampanya detayında 19 / 21 ürün; arama katmanında "k" harfi 0 sonuç (katalogda
  TV yok); 404 ve rehber detayında Profilo'nun eski şablonundaki header yerine standart header.
- **Görsel meta verisi:** 61 yeni görselin 21'inde EXIF bloğu var: çoğu boş ya da yalnız çözünürlük; ikisinde düzenleme yazılımı ve tarihi
  (Photoshop, Windows Photo Editor), birinde Canva tasarım kimliği. GPS ya da kişi adı yok. #21'deki karar gereği değiştirilmedi (gönderilmeden önce
  temizlendi, bkz. 27).
- **Dürüst not:** Turların değişiklikleri çalışma ağacında birikti; sonunda katman sırasıyla 22 commit, önceden hazırlanmış mesajlarla bir
  betikle art arda yazıldı (gerçek tarihli; geçmişe tarih atılmadı, push yok). İlk denemede dizinde önceden hazırlanmış bir silme ilk
  commit'e karıştı ve betik 14. commit'te durdu; yayımlanmamış 13 yerel commit `git reset --mixed` ile geri alındı (çalışma ağacı
  korunarak), betik dizinde hazırlanmış değişiklik varsa duracak şekilde düzeltildi ve 22 commit yeniden yazıldı. Bu makinede Windows'un
  AppX Dağıtım Hizmeti (AppXSvc) ~32 GB bellek tuttuğu için bir ara yeni işlem başlatılamadı (fork hatası); son denetimdeki ajanlar bu
  yüzden sınırlı eşzamanlılıkla çalıştırıldı.
- **Doğrulama:** Her turdan sonra `typecheck`, `check:any` ve Vitest; commit'lerden hemen önce Vitest 35 dosya / 458 test, `typecheck`
  ve `check:any` temiz; hemen sonra `build` 62 prerender rotası (44 → 62: 9 yeni rehber detayının HTML'i ve `_payload.json`'u). Geçiş
  denetimi, duman testi ve Lighthouse bu turdan sonra koşulmadı; #23'te koşulunca bu turun header değişikliğinden kalan bir kaydırma
  sapması (geri dönüşte 72 px), duman testinin artık var olmayan hero slaytını araması, geri alınan turuncu tonlar yüzünden Lighthouse
  erişilebilirliğinin 100'den 96–97'ye inmesi ve yeni rehber kaydırıcısında geçersiz `<li role="group">` işaretlemesi çıktı.

### 23. Son kalite kontrolü, düzeltmeler ve tarayıcıda doğrulama (iş akışları, 7 + 8 + 8 ajan)
- **Araç:** Claude Code iş akışları. (1) Salt okunur son denetim: 5 bulucu (kabuk ve ana sayfa, bilgi sayfaları, arama ve listeleme,
  oturum ve depolama, kurallar ve belgeler) + bulguları yeniden üreten 2 doğrulayıcı. (2) Düzeltme: ayrı dosya gruplarında 5 düzeltici,
  2 karşıt gözden geçirici, 1 belge ajanı. (3) Yeni derlemede tarayıcıda doğrulama: 3 tarayıcı alanı ve 1 belge denetçisi; başarısız
  bulunan her madde ikinci bir ajanın kendi betiğiyle yeniden üretmesine gitti (4 yeniden üretici). Tarayıcı olarak başsız Edge + CDP betikleri kullanıldı
  (yalnız localhost, gerçek siteye istek yok).
- **İstem (özet):** "Teslimden önce bütün siteyi son kez denetle: her rota 5 genişlikte, klavye ve ekran okuyucu akışları, site verisi
  engelli tarayıcı, iki sekme, belgelerin koda uygunluğu; her bulguyu ikinci bir ajan yeniden üretsin."
- **Çıktı / değerlendirme:** 21 bulgu, 21'i de doğrulandı.
  - Klavye odağı: sınıra varan kaydırıcı, galeri, adet ve sayfalama okları `disabled` olunca Chrome odağı `body`'ye düşürüyordu.
    Yeniden açılan çerez bandı ve bayi bulucudaki temizleme düğmeleri de kendilerini kaldırıp odağı kaybettiriyordu.
  - Kaydırıcılarda iç içe, aynı adlı bölge işaretleri vardı.
  - 101 karakterden uzun aramada başlık "0 sonuç" diyordu; arama kutusunda üst sınır yoktu.
  - Tam boy header'la başlayan rehber içindekiler geçişinde başlık header'ın altında kalıyordu.
  - Yüksek öncelikli iki depolama hatası vardı:
    - Site verileri engelli tarayıcıda `window.localStorage`'ı okumak bile hata verir. Bu yüzden bütün istemci rotaları hata sayfası
      gösteriyor, mini sepet yükleniyor durumunda kalıyordu.
    - "Beni hatırla" kapalı oturumun yanında açılan misafir sekme paylaşılan sepeti ve favorileri siliyordu. Oturumlu sekme de bu boş
      listeleri hesaba yazıyordu.
  - Belge hataları: menü alt çizgisi, akışın kısalması, arama alt sınırı (2 → 1), öneri kategorisi sayısı (4 → 3), rota sayısı (44 → 62),
    kapsayıcı kullanıcıları ve eskimiş kullanım haritası.
  - Ölü ve kurala aykırı kod: rehber tarih biçimlendiricileri, kullanılmayan 5 CSS yardımcısı, sabit yazılmış geçiş değeri ve gerekçesiz
    `as` dönüşümleri.
- **Düzeltmeler:**
  - Sınırdaki denetimler `aria-disabled="true"` taşıyor, odakta kalıyor ve etkinleştirilince hiçbir şey yapmıyor. Görünüm aynı kaldı;
    gerçekten kapalı denetimler `disabled` kaldı.
  - Çerez bandı yeniden açılınca odağı alıyor. Karar verilince odak aynı sayfadaki aynı kimlikli yeni düğmeye ya da `#main`'e dönüyor.
    Bayi bulucu temizlemeden sonra odağı arama kutusuna veriyor.
  - Kaydırıcı bölgeleri "<başlık> kaydırıcısı" adını aldı. Arama kutusu 100 karakterle sınırlı; 400 dönen aramada başlık nötr.
  - `scroll-padding-top` header'ın o anki yüksekliğini izliyor (`html:has(...)`).
  - Kalıcılık eklentisinde depolamaya her erişim `utils/persistence.ts` → `getWebStorage` üzerinden yapılıyor. Hidrasyon `try/finally`
    ile hep tamamlanıyor. Başka sekmeden gelen değişikliğe `resolveRemoteChange` karar veriyor: oturumlu sekme yalnız kendi hesabının
    verisini alıyor, misafirin silmesinden sonra kendi durumunu yeniden yazıyor.
  - Gözden geçiriciler düzelticilerin sürümünde 5 gerileme buldu ve düzeltti:
    - iki hesap açıkken bir hesabın listesinin öbürüne yazılması;
    - silmeden sonra kalan yanlış "dirty" bayrakları;
    - başka hesabın bayrağını temizleyen kayıt kuyruğu;
    - çerez bandında başka sayfadaki aynı kimliğe odak;
    - hiç kaydırılamayan kategori kaydırıcısında iki odaklanabilir ölü ok.
- **Düzeltme / karar (ana ajan):**
  - info-1: yalnız CSS'li yaklaşımı ana ajan seçti. Doğrulayıcı, `overflow-anchor: none`'ın tek başına yumuşak geçişi düzeltmediğini
    göstermişti.
  - auth-2: misafir sekmenin silmesi korundu. Ortak bilgisayarda "Beni hatırla" kapalı oturumun sekmesi kapandıktan sonra veriyi
    temizler. Oturumlu sekmenin silinen veriyi geri yazması onun yerine geçti.
  - Doğrulamada geçiş denetimi iki sapma buldu:
    - Geri tuşuyla dönülen sayfa 72px kaymış açılıyordu (5. turdaki header değişikliğinden beri; denetim o turdan sonra
      koşulmamıştı).
    - Başka sayfadan gelinen çapa 72px aşağıda kalıyordu (bu turun CSS düzeltmesinin yan etkisi).
    İkisinin nedeni aynıydı: anlık atlamadan sonra header küçülünce tarayıcının kaydırma sabitlemesi içeriği yerinde tutuyordu.
    `utils/scroll-anchoring.ts` → `holdScrollAnchoring` eklendi. Bu yardımcı, router'ın anlık atlamalarında ve AppHeader'ın ilk
    montajında sabitlemeyi birkaç kare kapatır (ilk sürüm yalnız `<html>`'i tutuyordu, 3 birim testi; doğrulamadan sonraki hâli
    aşağıda).
  - Duman testinin hero adımı güncellendi. Ana sayfa hero'su 5. turdan beri Profilo gibi tek, sabit görsel; slayt düğmesi
    aranmıyor.
  - Ürün sayfasındaki ve `useStickyHeader`'daki eskimiş yorumlar düzeltildi.
  - Yeni derlemedeki doğrulama 6 kod ve 9 belge bulgusunu doğruladı; düzeltmeleri ana ajan yaptı:
    - Sabitlemeyi yalnız `<html>`'de kapatmak Edge'de yetmiyordu: /services'e 720–2560 px'te, /privacy ve /contact'a 768 / 1440 px'te
      anlık atlama yine 40–72 px aşağıda bitiyordu. Sabitleme artık `<html>` ve `<body>`'de birlikte kapatılıyor
      (`holdDocumentScrollAnchoring`; olası neden: Chromium bu değeri `overflow` gibi `<body>`'den görünüm alanına aktarır). Birim
      testleri 3 → 5.
    - "Beni hatırla" kapalı oturum, önceden açık bir misafir sekme ve yeni bir misafir sekmeyle sepet ve favoriler hâlâ silinebiliyordu
      (yalın 21 denemenin 12'sinde): eski misafir sekme başka sekmeden aldığı boş listeyi depoya geri yazıyor, oturumlu sekme bu yankıyı
      kendi yeniden yazmasından sonra alıp hesaba boş liste kaydediyordu. Başka sekmeden alınan liste artık geri yazılmıyor; oturumlu
      sekmenin yeniden yazması 50 ms ertelenip birleştiriliyor (`REASSERT_DELAY_MS`); silme boş listeleri senkron durumuyla aynı
      görevde yazıyor.
    - Sınırdaki okun odak halkası öğe opaklığıyla birlikte soluyordu (beyaz zeminde 2,08:1, zorunlu renklerde 2,81:1): artık öğe değil
      boyası soluklaşıyor (ikon `opacity`, kenarlık ve zemin `color-mix`).
    - /search'te sayfa içi kutudan aranınca kutu gizlendiği için odak `body`'ye düşüyordu → sonuç sayısı belli olunca odak H1'e
      taşınıyor. Yeni terim yüklenirken H1 ~100 ms "0 sonuç" diyordu → yanıtın `meta.query` değeri terimle karşılaştırılıyor.
    - Çerez kararı başka sekmede sıfırlanınca bu sekmedeki bant odağı çalıyordu → belge odakta değilse odak taşınmıyor.
    - Ürün detayında "Benzer ürünler" ve "Temizlik ve Bakım Ürünleri" sekmeleri odağı bölüm başlığına taşımıyordu → SectionHeader
      `focusable`, ProductCarousel `focusableTitle`.
    - Belge denetçisinin 12 bulgusundan 9'u doğrulandı ve düzeltildi: kullanım haritası üreteci tip parametreli çağrıları saymıyordu
      (`useFormValidation` 1 yerine 10 organizmada, `useLocalStorage` hiç görünmüyordu); README'deki modal listesi, iki sayfanın
      layout'u, eşitleme ve kaydırıcı adı notları, görsel indirme satırı; ARCHITECTURE'da kapsayıcı kullanıcıları, bir bölüm başvurusu
      ve BaseIconButton notu; SUNUM'da `info` layout satırı. 3'ü çürütüldü (ör. site haritasındaki 198 adres doğru).
    - Bilerek değiştirilmeyenler: `#servis-talebi`, `#iletisim-formu` ve SSS maddelerinde header payı iki kez sayılıyor (hedef
      160 / 207 / 224 px'te durur; bu turdan önce de böyleydi); ürün detayının sekme çubuğu sayfa başında gizli.
  - Lighthouse yeniden ölçüldü (6 sayfa, mobil ve masaüstü):
    - Lighthouse süreci raporu yazdıktan sonra çıkmıyordu: Edge'i kapatan `taskkill` bu makinede takılıyordu. Ölçüm betiği raporu
      görünce Edge'i DevTools protokolüyle kapatıp süreci sonlandıracak şekilde değiştirildi; ölçümün kendisi etkilenmedi (her rapor
      12–18 sn'de tamamlanıyordu).
    - Erişilebilirlik 100'den 96–97'ye inmişti. Düşen tek ortak denetim `color-contrast`: 5. turda Profilo'nun turuncusuna dönülmesinin
      bedeli (12–16 px etiketler 3,11:1, kart düğmesinin #f1f1f1 etiketi 3,05:1). Bu, bilinçli benzerlik tercihi olarak kaldı.
      ARCHITECTURE bu sapmanın README §15'te yazılı olduğunu söylüyordu ama madde yoktu → eklendi; kart oranı 3,45'ten 3,05'e düzeltildi.
    - Rehber detayında ayrıca `aria-allowed-role` ve `list` hataları vardı: 5. turda gelen görsel kaydırıcısında `<li role="group">`
      (son denetim kaydırıcıların bölge adlarına bakmış, işaretlemeyi kaçırmıştı). Slaytlar SliderTrack gibi `div` oldu, rol açıklaması
      Türkçe "slayt"; yeniden ölçümde rehber sayfası 92 → 96, oklar ve görünür slayt tarayıcıda yeniden denendi.
    - RAPOR.md'deki eskimiş bileşen / composable sayıları (52 / 54, 24 → 53 / 52, 26) ve artık slaytı olmayan hero'ya dayanan
      "insan kararları" satırı düzeltildi.
- **Dürüst not:** Düzeltme iş akışı sırasında makinenin bellek sızıntısı (Windows AppX Dağıtım Hizmeti ~36 GB) yeni işlem başlatmayı
  zaman zaman engelledi. Düzelticiler bu yüzden yalnız hedefli testleri, depo dışında kurulan bileşen ve iki sekme deneme düzeneklerini
  çalıştırabildi. Gerçek tarayıcı denetimini yeni derlemeden sonra doğrulama iş akışı yaptı. Ajanların düzenekleri depoya eklenmedi.
  Bu turun commit'leri de doğrulamalardan sonra önceden hazırlanmış mesajlarla bir betikle art arda yazıldı (gerçek tarihli; push yok):
  21 kod ve sözleşme commit'i temiz klon denemesinden önce, belge commit'leri (README, SUNUM, RAPOR, AI-LOG) #24'ün commit'leriyle
  birlikte, ondan sonra.
  Mobil performans makine bellek baskısı altındayken ölçüldü (AppX Dağıtım Hizmeti ~41 GB özel bellek, ~29 GB takas; Lighthouse
  `benchmarkIndex` 980–2200, 22–23.12'de 3400–3800): mobil puanlar 3 koşunun (rehberde 5) medyanıdır, koşudan koşuya 10 puana kadar
  oynadı ve önceki ölçümle doğrudan karşılaştırılamaz; masaüstü puanları önceki aralıkta kaldı.
- **Doğrulama:** Yeni derlemede typecheck ve `check:any` temiz; Vitest 37 dosya / 468 test (emülatörler açık); `build` 62 ve `generate`
  416 rota, hata yok (rehber düzeltmesinden sonra yeniden). Geçiş denetimi 19/19 ve duman testi 10/10; ikisi de ilk koşuda başarısızdı
  (15 ve 4 adım): başsız Edge hedef listesinin başına kendi eşitleme onay penceresini koyuyordu ve betikler sekme yerine onu
  sürüyordu; `--disable-sync` ve `--disable-extensions` bayraklarıyla temiz. Ajanların kendi betikleri yeni derlemede: çapa ve geri
  dönüş 31 senaryonun 29'unda tam hedefte (kalan 2'sinde betik bağlantıya tıklayamıyor, düzeltmeden önce de); "Beni hatırla" kapalı
  oturum + iki misafir sekmede 18 denemede 0 kayıp (önce 21'de 12); oturum sekmesi kapanınca yeni misafir sekme paylaşılan listeleri
  yine siliyor, hesap değişmiyor; sınırdaki okların odak halkası 2,08:1 → 8,75:1 (zorunlu renklerde 2,81 → 14,37; sayfalamada da
  8,75); /search'te sayfa içi aramadan sonra odak H1'de (klavye, fare, sonuçsuz arama, 375 px), "0 sonuç" ara görüntüsü yok.
  Lighthouse (6 sayfa; mobil medyan / masaüstü): performans 65–82 / 96–99, erişilebilirlik 96–97, en iyi uygulamalar ve SEO 100.
  Temiz klon (kod commit'lerinden sonra, `4224abb`): kurulum, `git status`, typecheck, `check:any` ve Vitest (37 / 468) temiz; `build` ve
  `generate` ise hata iletisi yazmadan yarıda kesildi. Windows olay günlüğü tam o iki anda "sanal bellek yetersiz" kaydı tutmuştu (AppX
  Dağıtım Hizmeti tek başına 43,8 GB ayırmıştı); proje hatası değildi. Bellek boşaldıktan sonraki deneme #24'te.

### 24. İkinci görsel listesi, iki rehber şablonu ve son teslim denetimi (iş akışı, 6 ajan)
- **Araç:** Claude Code; yalnız listedeki adresleri bir kez GET ile indirip karantina klasörüne yazan küçük bir betik; başsız Edge + CDP ölçüm
  betikleri (yalnız localhost); salt okunur bir denetim iş akışı (kod, görünüm, belge ve veri için birer gözden geçirici; her birinin
  bulgularını çürütmeye çalışan ayrı bir doğrulayıcı). Gerçek site bu turda açılmadı; ölçüler #22'deki kayıtlardan alındı.
- **İstem:** "Evet, indir" — 13 dosyanın adını, kaynağını, boyutunu ve sayfadaki yerini yazan ikinci listeye verilen onay (24.12.2026).
- **Çıktı / değerlendirme:**
  - 13 dosya (toplam 1,04 MB) biçim, boyut ve meta veri denetiminden sonra yerleştirildi: 11 rehberin üst görseli, ödül penceresinin 800×572 CE
    işareti (önceden küçük rozet büyütülüyordu) ve çağrı merkezi görseli (iletişim sayfasının ilk iki satırı, servis sayfasındaki kart).
  - Üst görselleri yerleştirirken Profilo'nun iki ayrı rehber şablonu kullandığı ortaya çıktı: 5 rehber (buzdolabı, derin dondurucu, kurutma
    makinesi, ankastre / solo farkı, SSS) hakkımızda ve iletişim sayfalarıyla aynı yeni düzendedir (geniş görselin üstünde başlık kutusu, ortalı
    içindekiler, 616 + 640 px'lik metin + görsel satırları, sonda bilgi kartları); öbür 8'i eski düzendedir. Klon hepsini eski düzende çiziyordu.
    Şablon artık veriden gelir (`guides.json` → `template`), tek sayfa dosyası ikisini de çizer.
- **Düzeltme / karar (ana ajan):**
  - Yeni şablonda görsel kaydırıcısı yoktur: çok görselli iki bölüm (buzdolabında dondurucu konumu, ankastre / solo farkı) Profilo'daki gibi
    ayrı satırlara bölündü; metinleri özgün yazıldı. Bir test yeni şablondaki bölümlerde birden çok görsel olmasını engeller.
  - Ankastre / solo rehberinin girişi başlıksızdır, SSS rehberinin kendi giriş başlığı vardır → `introTitle` alanı (`null`: başlık yok).
  - Temiz klonda ya da derlemeden sonraki ilk `npm run dev`'de terminal kırmızı "Pre-transform error … #app-manifest" bloklarıyla doluyordu
    (site etkilenmiyordu): Vite, Nitro'nun henüz yazmadığı bir dosyayı arıyordu. `nuxt.config.ts`'e yalnız geliştirmede çalışan bir kanca
    eklendi; dosya silinip yeniden başlatılınca 0 hata.
  - Sayfa denetimlerinde görünen `localStorage` hatası siteden değil, başsız Edge'in geçici profilde kendi oturumunu açmasından geliyordu;
    ölçüm betikleri `--disable-sync` ile düzeltildi.
  - Denetim iş akışı 21 bulgu yazdı; doğrulayıcılar 19'unu doğruladı (üçü iki alandan birden geldi: 16 ayrı kusur), 2'sini çürüttü.
    Düzeltilenler:
    - Görselli satırlarda bağlantılar metnin değil görselin altına düşüyordu; satır adımı 532 px'ti, kayıtlı gerçek sayfadaki gibi 440 oldu.
    - 414–416 px'lik üç fotoğraf büyütülünce bulanıklaşıyordu → aynı tip cihazların ürün çekimleri. Boşluklu çizilen iki sahne
      fotoğrafından biri artık kutuyu dolduruyor, öbürünün yerine 16:9 bir mutfak sahnesi geldi.
    - Uzun başlığın kutusu 800 → 720 px ve satırları dengeli; içindekiler satırının komşularına uzaklığı 80 → 92 px; telefonda bölüm arası
      48 → 32 px; tablo, ipucu ve bağlantı aralıkları her bölümde aynı.
    - Eski şablonda (bu turdan önce de) içindekiler tıklanan bölümün bir öncekini işaretliyordu: gözlem bandı kompakt header'ın arkasından
      başlıyordu (çamaşır makinesi rehberinde 7 bağlantının 6'sı yanlıştı). Düzeltmeden sonra dört denemede 28 tıklamanın 28'i doğru.
    - İlgili ürünler yüklenemeyince başlıkları yeni şablonda eski mavi görünümde kalıyordu.
    - Üst görsel testi yalnız dosya adlarını karşılaştırıyordu, yanlış kopyalanmış dosyayı yakalamazdı → içerikleri karşılaştırıyor.
    - Ankastre / solo karşılaştırma tablosu "Solo ürünler" başlığı altında kalmıştı → kendi bölümü. CE penceresinin alternatif metni,
      ARCHITECTURE'daki üç ifade ve iki kod yorumu düzeltildi.
  - Çürütülen iki bulgu için hazırlanan düzeltmeler uygulanmadı: derin dondurucu rehberinin üst görseli dar ekranda dondurucuyu kadraj
    dışında bırakıyor, ama kayıtlı gerçek sayfalar da ortadan kırpıyor; "Tekrar dene" sayfa sonundaki isteğe bağlı kartları yenilemiyor,
    ürün sayfasındaki kaydırıcılarla aynı tercih.
  - Hiçbir yerde kullanılmayan 6 görsel silindi. `scripts/with-api.mjs`, Nuxt süreci başarısız bitince bunu ve olası nedeni (bellek)
    söyleyen bir satır yazıyor.
- **Dürüst not:** Yeni şablonun içindekiler düğmelerinin görünümü ve rehber sonundaki dört kartın varlığı gerçek sitede doğrudan görülmedi;
  aynı şablonun öbür sayfalarındaki ölçülerden çıkarıldı (bu turda gerçek site açılamadı: Chrome'da iki tarayıcı bağlıydı). Altı sayfanın üst
  görseli hâlâ 1600 px'lik dosyadır (README §15). Bu turun commit'leri de doğrulamalardan sonra bir
  betikle, gerçek tarihleriyle atıldı; hiçbir yere gönderilmedi (push yok).
- **Doğrulama:** `typecheck` ve `check:any` temiz; Vitest 37 dosya / 471 test (emülatörler açık); `build` 62 ve `generate` 416 rota, hata
  yok. 13 sayfa × 4 genişlikte (375 / 768 / 1200 / 1600 px) 52 denetimde yatay taşma, konsol hatası ve başarısız istek yok. Lighthouse
  7 sayfada yeniden ölçüldü (mobil medyan / masaüstü): performans 57–81 / 96–99, erişilebilirlik 96–97, en iyi uygulamalar ve SEO 100;
  mobil puan bilgisayarın o anki yüküne göre oynuyor (README §13). Kod commit'lerinden sonra (`fe82e10`, 169 commit) depo boş bir
  klasöre klonlandı: `npm install` (45 sn), typecheck, `check:any`, Vitest, `build` ve `generate` hatasız, başta ve sonda `git status`
  temiz. Son derlemede duman testi 10/10 (ilk koşu giriş adımında durdu: emülatörlere örnek veri yüklenmemişti), geçiş denetimi 19/19.
  Videoda çekilecek akış gerçek fare tıklaması ve klavye girdisiyle prova edildi: 18/18 adım (üretimde 1440 ve 1920 px,
  `npm run dev:full` ile 1280 px). Prova SUNUM-REHBERI'nde eksik üç notu gösterdi (ilk sayfanın derlenme süresi, girişte sepetlerin
  birleşmesi, giriş adımının montajda kesilmesi); eklendi.

### 25. Gerçek Firebase projesine bağlanma (iş akışı, 6 ajan)
- **Araç:** Claude Code; kodu resmî Firebase belgeleriyle karşılaştıran salt okunur bir iş akışı (6 ajan); Claude yerleşik tarayıcısı
  (öğrencinin kendi hesabıyla oturum açtığı Firebase konsolu).
- **İstem:** "firebase hesabımı tarayıcında açtım gerekli tüm bağlantıları sen yapıp projeyi bağla. bana doldurmam gereken env dosyasını da
  hazırla sadece keyleri ben girerim" (24.12.2026).
- **Çıktı:**
  - Konsolda yeni bir Firebase projesi açıldı (ücretsiz plan): e-posta/şifre ile giriş, Firestore (Standard, `(default)`, Varşova,
    production mode), `firestore.rules` ve bir web uygulaması. Kodda değişiklik gerekmedi.
  - `.env.firebase` hazırlandı: anahtar olmayan ayarları ajan yazdı; `apiKey`, `messagingSenderId`, `appId` ve test şifresini öğrenci girdi.
    Dosya git'e girmez. `.env.example` emülatör değerleriyle kaldı, depoyu klonlayan projeyi eskisi gibi hesapsız çalıştırır.
- **Değerlendirme / karar (ana ajan):**
  - Anahtarlar ajanın bağlamına girmedi: `firebaseConfig` kutusu açıkken ekran görüntüsü alınmadı; dosyayı okuyan denetim betikleri değer
    yerine yalnız "tamam / sorunlu" yazdı. İlk denetim boş kalan şifre satırını yakaladı, öğrenci tamamladı.
  - Proje oluşturma ekranı hata verdi. Yeniden denemeden önce ağ kayıtlarına bakıldı: proje açılmıştı, yalnız ilerleme sorgusu kesilmişti.
  - Konsola yazılan kuralların SHA-256 özeti yayımdan önce ve sonra dosyanınkiyle karşılaştırıldı, aynı çıktı.
- **Doğrulama:** Örnek veri betiği gerçek projede hatasız bitti (3 hesap, 2 adres, 1 sipariş, favoriler, sepet, 7 yorum). Giriş yapmadan altı
  koleksiyona da yazılamadı, yorumlar dışındaki beşi okunamadı (hepsi 403). Ürün sayfasındaki puan canlı yorumlarla aynı (4,7 / 3 yorum).
  Vitest 37 dosya / 480 test (emülatörler açık). Anahtarlar ve test şifresi depodaki dosyalarda ve git geçmişinde yok.
  Arayüzde şifreyi öğrenci girdi, gerisini ajan denedi: sepet adedi değişikliği Firestore'a yazıldı; adres, kargo ve ödeme adımlarından
  geçen deneme siparişi (sitenin test kartıyla) `orders` koleksiyonunda oluştu, kartın yalnız son dört hanesi saklandı.
  Sayfa yenilenince oturum ve iki sipariş yerinde kaldı; konsolda hata yok.
- **Dürüst not:** Google ile giriş gerçek projede açılmadı, düğmesi orada çalışmaz. Yeni üyelik, şifre sıfırlama e-postası ve yorum yazma
  arayüzden gerçek projede denenmedi.

### 26. Rehberler, ürün çubuğu ve kategori sayfaları gerçek sitenin yanında (iş akışları, 8 + 8 ajan)
- **Araç:** Claude Code; Claude in Chrome (gerçek sayfalar yalnız açılıp kaydırıldı, kutu ölçüleri ve stiller okundu; istek, form ya da
  indirme yok); başsız Edge + CDP ölçüm betikleri (yalnız localhost); iki salt okunur inceleme iş akışı (dörder gözden geçirici ve onların
  bulgularını çürütmeye çalışan dörder doğrulayıcı).
- **İstem:** "öncelikle tüm herşey birebir aynı olmamış onu düzelt" isteğinin devamı; ara verildikten sonra "devam sonra video hazırlama
  rehberini ver" (25.12.2026).
- **Çıktı / değerlendirme:** #24'te gerçek site açılamadığı için iki şey başka sayfalardan çıkarsanmıştı. Sayfalar açılınca ikisi de yanlış
  çıktı, başka eksikler de göründü:
  - **Rehberler:** "içindekiler" satırı aslında header'ın altına yapışan bir bölüm çubuğuydu ve yalnız üç rehberde vardı; sonda dört değil üç
    kart duruyordu; ankastre / solo ve SSS rehberleri büyük grup başlıkları ile satırlardan oluşuyordu. Beş rehberin yapısı gerçek
    sayfalara göre yeniden kuruldu, metinler özgün yazıldı.
  - **Ürün sayfasının çubuğu** aynı bileşenmiş: tablette sığmayan sekmeler için oklar eksikti. İkisi de artık `TabNav` ile çizilir.
  - **Kategori sayfaları:** 14 kategoride ürünlerin altındaki görselli tanıtım satırları (70 satır) ve "Kategoriler" başlığı altındaki
    rehber / SSS / hazır filtre kutucukları (36) hiç yoktu; klima listesinde dördüncü hücredeki tanıtım kartı da. Veri dosyası, API
    alanları ve denetimleriyle birlikte eklendi (`category-content.json`).
  - **Aralıklar ve kurallar:** filtre çubuğunun ve bilgi kartlarının tablet boşlukları, ürün kaydırıcısında kaç kart göründüğü, elektrikli
    süpürge açıklamasının uzunluğu.
- **Düzeltme / karar (ana ajan):**
  - Tanıtım kartının ölçüleri `FeatureSlider`'ın `:deep` kurallarındaydı; kart ürün ızgarasında da kullanılınca `FeatureCard`'a taşındı. Ana
    sayfada bir şey bozulmadığı, 245 öğenin hesaplanmış stili önce ve sonra karşılaştırılarak gösterildi.
  - Klavyeyle gezinince 85 odak durağının 7'si yapışkan çubuğun altında tümüyle gizleniyordu. Sayfanın kaydırma çizgisi tek değişkene
    bağlandı (`--scroll-line`), çubuğu olan sayfa onu büyütür; sonraki yürüyüşlerin hiçbirinde tümüyle örtülen durak yok.
  - Geri tuşu rehberde bölüm başına ya da sayfa başına atıyordu; artık okunan yere dönüyor (`app/router.options.ts`).
  - İlk iş akışı 16 bulgu yazdı (ikisi iki alandan birden: 14 ayrı konu). İki doğrulayıcı 6 bulguyu bitirdi (5 doğru, 1 yanlış); öbür
    ikisi yarıda kesildi, kalan 10 bulguyu ana ajan tarayıcıda kendisi sınadı. 13 konu düzeltildi: gizlenen odak, pencere daralınca
    kaybolan etkin sekme, yazdırmada metnin üstüne basılan çubuk, zorunlu renklerde görünmeyen maddeler, sınanmayan iki doğrulama kuralı,
    yanlış bir alternatif metin ve benzerleri. Eski şablonda okunan bölümün işaretlenmemesi değiştirilmedi: Profilo'da da yok.
  - İkinci iş akışında dört denetçi içerik, kod, gezinme ve stil / erişilebilirlik alanlarını ayrı ayrı inceledi; dört doğrulayıcı bulguları
    çürütmeye çalıştı.
    - **İçerik, 25 bulgu:** doğrulayıcı 23'ünü doğruladı, 2'sini çürüttü (kurutma makinesi kapasitesi ve tamburu doldurma önerisi zaten
      rehberle uyumluydu; hazırlanan yeni cümleler geri alındı). 21'i olduğu gibi düzeltildi: ürün verisiyle çelişen cümleler (kendini
      temizleyen filtre, fanlı pişirme, üçlü cam, taksit sayısı, yarı ankastre makinede dolap kapağı), metnin anlattığı parçayı
      göstermeyen kadrajlar ve yazım. Aynı fotoğrafın hem kutucukta hem satırda çıkması iki sayfada giderildi, gerçek sayfaların da
      tekrarladığı yerlerde kaldı. Klimanın dördüncü satırındaki yakın kadraj değiştirilmedi: gerçek sayfa aynı fotoğrafı aynı kadrajla
      gösteriyor.
    - **Kod, 8 bulgu:** hepsi doğrulandı. Üçü içerik listesindeki kadrajlarla ortaktı. Kalanlar düzeltildi: eskimiş açıklamalar (ürün, sepet,
      kategori başlığı), sözleşmedeki kampanya sayısı, yanlış yazılmış bir filtre anahtarını fark edemeyen test, hiç gösterilmeyen bir
      alternatif metin alanı.
    - **Gezinme, 11 bulgu:** 10'u doğrulandı ve düzeltildi, 1'i çürütüldü (güncel tarayıcıların hepsi `:has()` seçicisini destekliyor;
      hazırlanan yedek kural geri alındı). Aynı bölümün bağlantısına yeniden tıklayınca bölüme gidilmemesi, geri tuşu düzeltmesinin yan
      etkisiydi. Öbürlerinden önemlileri: çapalı adreste "Daha fazla görüntüle" sayfayı başa atıyordu; çapalı adres doğrudan açılınca bölüm
      12–169 px kayıyordu; header'da ve bölüm çubuğunda her Tab sayfayı yarım ekran yukarı oynatıyordu; uzak bir sekmeye tıklayınca aradaki
      sekmeler sırayla yanıp sönüyordu.
    - **Stil ve erişilebilirlik, 10 bulgu:** hepsi doğrulandı, klima kadrajı dışında düzeltildi. En önemlisi: kartın metnine tıklayınca sayfa
      açılmıyordu. Düğme basılıyken %98'e küçülüyor, kartı kaplayan tıklama alanı da onunla birlikte düğmenin boyuna iniyordu; aynı hata beş
      yerde vardı. Ayrıca kırpılan odak halkası, yazı büyütülünce kesilen başlıklar ve Tab ile yarım görünen kutucuğa gelince ilerlemeyen
      kaydırıcı düzeldi.
  - Bu düzeltmeleri sınarken bir hata daha çıktı: F5'e basınca ana sayfa dışındaki sayfalar başa dönüyordu. vue-router'ın sayfa kapanırken
    yazdığı konum yenilemede kayboluyor, Nuxt da bunu ilk açılış sayıp başa kaydırıyordu; artık konumu tarayıcı geri getiriyor. İlk
    düzeltme geliştirme sunucusunda çalıştı ama üretim derlemesinin statik sayfalarında çalışmadı; ikinci biçim ikisinde de sınandı.
  - Ölçüm betikleri ayarlarını `.env` dosyasından alıyordu (değerleri yazdırmadan); #25'ten sonra orada gerçek anahtarlar var. Betikler artık
    `.env.example` değerleriyle ve yalnız emülatör kipinde çalışan sayfada koşuyor, gerçek projeye deneme kaydı yazılmadı.
- **Bilinçli farklar:** README §15'te (pasif sekmenin koyuluğu, etkin sekmenin oka göre yeri, SSS satırlarının yanıtları özetlemesi, bazı
  satır fotoğrafları, klima kartının hesaplayıcı yerine rehbere gitmesi).
- **Dürüst not:** Bu turda yeni görsel indirilmedi; kategori satırları klondaki fotoğrafları kullanır, bir kısmı gerçek sayfadakinden
  farklıdır. Derin dondurucunun ikinci satırındaki fotoğraf projedeki bir görselden kırpıldı (üstündeki reklam yazısı yarım kalıyordu).
  Karşılaştırma ölçülebilen şeyler (kutular, yazı boyutları, renkler, davranış) üzerinden yapıldı; metinler bilerek aynı değildir.
- **Doğrulama:** `typecheck` ve `check:any` temiz; Vitest 37 dosya / 487 test (emülatörler açık). Kod commit'lerinden sonra (`b8b36a5`, 193
  commit) depo boş bir klasöre klonlandı: `npm install` (34 sn), aynı denetimler, `generate` 416 ve `build` 62 rota hatasız; başta ve sonda
  `git status` temiz. O kopyanın üretim derlemesinde duman testi 10/10, geçiş denetimi 19/19, video akışının provası 1440 ve 1920 px'te
  18/18; 14 sayfa × 4 genişlikte (375 / 768 / 1200 / 1600 px) yatay taşma, konsol hatası ve başarısız istek yok; çapa, geri tuşu ve F5
  konumları yerinde (fark 0 px). Lighthouse 7 sayfada (mobil 3 koşunun medyanı / masaüstü): performans 62–80 /
  96–99, erişilebilirlik 96–97, en iyi uygulamalar ve SEO 100. Bütün denemeler emülatöre karşı koştu; gerçek Firebase projesine kayıt
  yazılmadı.

### 27. GitHub'a gönderme hazırlığı (iş akışı, 6 ajan)
- **Araç:** Claude Code; salt okunur bir denetim iş akışı (gizli bilgi, kişisel veri ve deponun GitHub'daki görünümü için üç denetçi, onların
  bulgularını çürütmeye çalışan üç doğrulayıcı); Claude yerleşik tarayıcısı (öğrencinin kendi hesabıyla oturum açtığı GitHub).
- **İstem:** "ben direkt github hesabımı tarayıcında açsam sen orada projeyi public repoya pushlayıp commitler misin" (25.12.2026).
- **Karar (öğrenci):** Commit'lerdeki kişisel e-posta GitHub'ın noreply adresine çevrildi ("Noreply'a çevir").
- **Çıktı / değerlendirme:** Bütün geçmişte (955 dosya sürümü, 197 mesaj) gerçek anahtar, şifre ya da izlenen bir `.env` bulunmadı.
  Doğrulanan bulgular düzeltildi:
  - `.gitignore`, Windows'un `.env` kopyasına verdiği " - Kopya.env" adını ve servis hesabı anahtarlarını kapsamıyordu; öğrenci adı ve
    numarası yazılacak teslim raporu (`RAPOR.pdf`, `RAPOR.docx`) da yoksayıldı.
  - En düşük Node sürümü 20.19 yazıyordu, Firebase paketleri 24.12, iki yardımcı paket 24.15 istiyor. README'deki kurulum satırları PowerShell
    5.1'de çalışmıyordu. GitHub `<ad>` gibi yer tutucuları HTML sanıp siliyordu. Kullanım haritasında bir composable eksikti.
  - README'nin başına deponun Profilo ile bağlantısı olmadığı ve marka ya da görseller için izin vermediği yazıldı.
  - Bu günlükte ajanın kendi düzeltmeleri "elle" diye geçiyordu; "ana ajan" olarak işaretlendi. Rapordaki "insan kararları" öğrencinin
    verdiği kararlarla sınırlandı.
- **Düzeltme / karar (ana ajan):** Henüz hiçbir yere gönderilmemiş geçmiş bir betikle son kez yeniden yazıldı:
  - 76 görselin meta verisindeki tasarım aracı kimlikleri, kişi adları, kamera seri numarası ve dosya yolları silindi. Telif alanı (Artist,
    Copyright) taşıyan 4 görsele dokunulmadı; değişen görsellerin pikselleri tarayıcıda karşılaştırıldı, hepsi aynı.
  - Bu günlükteki üç ayrıntı eski sürümlerden de çıkarıldı, yerlerine genel ifadeler kondu: Firebase projesinin kimliği, deneme siparişinin
    numarası, ders yürütücüsünün özel mesajından birebir alıntı.
  - Commit sayısı, yazar adı, tarihler ve mesajlar aynı kaldı; commit kimlikleri değişti, belgelerde anılanlar yenilendi.
- **Dürüst not:** Denetim düzeltmeleri 8 commit olarak, önceden hazırlanmış mesajlarla bir betikle art arda yazıldı (gerçek tarihli). Eski
  geçmişin yedeği depo dışında duruyor.
- **Doğrulama:** `typecheck` ve `check:any` temiz; birim 266 ve API 216 test geçti (5 kural testi emülatör ister, kurallar değişmediği için
  bu turda koşulmadı). Yeni geçmişte `git fsck --strict` temiz; eski e-posta ve çıkarılan üç ayrıntı hiçbir nesnede yok; her commit'te dosya
  listesi eskisiyle aynı.
- **Gönderme:** Depo önce özel oluşturuldu ve `git push` ile gönderildi. İstem herkese açık depoydu; ödev belgesi projenin
  yayımlanmayacağını söylediği ve görseller BSH'ye ait olduğu için herkese açma kararı ayrıca öğrenciye bırakıldı. GitHub'dan alınan temiz
  kopyada (`b9b780d`, 207 commit, 645 dosya) `npm install` (28 sn), typecheck, `check:any`, birim ve API testleri (36 dosya / 482 test)
  ile `build` hatasız; başta ve sonda `git status` temiz.
- **Karar (öğrenci):** Depo herkese açıldı ("Public yap", 25.12.2026). Açılmadan hemen önce bütün geçmiş gizli bilgi için bir kez daha
  tarandı (temiz); bağlantının giriş yapmadan açıldığı denendi. Sitenin kendisi hâlâ yalnız yerelde çalışır, canlı yayını yoktur.
  Günlükte anılan video anlatım rehberi (`SUNUM-REHBERI.md`) kişisel çalışma notu olduğu için öğrencinin isteğiyle sonradan depodan
  çıkarıldı.

### 28. Gereksinim belgesinin baştan sona denetimi ve eksik sayfalar (iş akışları, 8 + 9 ajan)
- **Araç:** Claude Code; iki iş akışı ve üç alt ajan. Birinci iş akışı belgeyi 205 maddeye bölüp deponun temiz kopyasında denetledi (beş
  denetçi, bulguları çürütmeye çalışan iki doğrulayıcı, bir tamlık denetçisi). İkincisi eksik sayfaları yazdı (üç içerik yazarı, dört
  yapımcı, iki gözden geçiren). Alt ajanlar rehber ve müşteri hizmetleri sayfalarını organizmalara böldü, ürün kaydı sayfasını ve beş ürün
  grubu yazısını hazırladı. Claude in Chrome: hedef sitenin menüsüne ve 25 kadar sayfasının düzenine tek tek bakmak için; veri ya da görsel
  alınmadı.
- **İstem:** "sunum rehberini depodan kaldır" ve "ayrıca proje gereksinimleri pdf imizi baştan sona bi analiz et eksik bi kısmımız kaldı mı
  projede diye. ve yapmam gereken adımların tamamını söyle ödevi yüklemeden." (25.12.2026).
- **Çıktı (denetim):** 205 maddenin 159'u karşılanıyor, 23'ü kısmen, 4'ü eksik; 18'i öğrencinin işi (rapora ad ve numara, video, onay
  tarihi, savunma gibi), 1'i uygulanamaz. Eksik dördün biri hızlı ürün önizleme, üçü isteğe bağlı bonus (canlı yayın, çoklu dil, karanlık
  tema). Bonuslar yapılmadı; canlı yayın belgenin "yayımlanmaz" notuyla da çelişirdi.
- **Düzeltilenler (ana ajan):**
  - **Hızlı ürün önizleme** geri getirildi. Belge "modal veya çekmece" örneği olarak sayıyor; benzerlik turunda Profilo'da olmadığı için
    kaldırılmıştı (#22).
  - **Eksik sayfalar.** Belge "hedef sitede bunların dışında kalan her sayfa da yapılmalıdır" diyor. Gerçek menü ve altbilgi klonla bağlantı
    bağlantı karşılaştırıldı; ürün kategorileri dışında karşılığı olmayan sayfalar eklendi: 56 içerik sayfası (`/spotlight/:slug`, tek şablon
    ve tek veri dosyası), basın bültenleri, yetkili servisler, iki başvuru formu, BTU hesaplama asistanı, kılavuz ve ürün etiketi sorgusu,
    ürün kaydı. Bunun için 4 yeni API ucu yazıldı (toplam 28). Klonda olmayan ürün grupları README §15'te yazılı.
  - **Firestore'a ulaşılamayınca** Siparişlerim ve Adreslerim "kaydınız yok" diyordu; artık hata ve "Tekrar dene" çıkıyor. Ödeme anında
    bağlantı yoksa sipariş sıraya girmiyor; sonradan kendiliğinden oluşup yeniden denemede ikinciye yol açmıyor. (Sunucuya ulaşan siparişin
    yanıtı yolda kaybolur ya da 8 saniyede gelmezse yeniden deneme yine ikinci sipariş açabilir.)
  - Yanıt vermeyen API'ye 10 saniyelik süre sınırı; yavaş geçişte ve CSR sayfaların ilk açılışında yüklenme göstergesi; hatalı aramada
    "0 sonuç" yazılmaması; dolu portta anlaşılır ileti; ürün meta açıklamalarının benzersizleşmesi. `nuxt build` ve `nuxt generate` artık
    doğrudan çalıştırılınca da API'yi kendisi açıyor (`modules/build-api.ts`).
  - Kampanya metinleri sepetin gerçek hesabıyla uyumlu yazıldı. Kullanılmayan kod ve üç test paketi kaldırıldı. 1.634 satırlık rehber sayfası
    organizmalara bölündü.
- **Gözden geçirme:** İçerik denetçisi yeni metinlerde 55 bulgu yazdı (4 hata, 11 önemli, 40 küçük). Yapay zekâ gaz kokusunda ne yapılacağını
  eksik, sıcak fırını silmeyi tehlikeli, yiyeceğin tezgâhta bekleme süresini yanlış anlatmış; katalogda olmayan özellikleri "modellerimizde"
  diye yazmış; fırınlara yanlış enerji ölçeği notu koymuştu. Kod denetçisi 15 bulgu yazdı (2 hata, 1 önemli, 12 küçük): model sorgusu
  sürerken yazılan ikinci numara yok sayılıyor, konum aramasında ara vererek yazınca harf siliniyor, liste hatasında arama formu ve klavye
  odağı kayboluyordu. Bulgular düzeltildi ve kod denetçisinin senaryoları tarayıcıda yeniden denendi (27/27). Yeni testlerin işe yaradığı,
  altı kural bilerek bozulup altısında da testin düştüğü görülerek denendi.
- **Karar (ana ajan):** Gerçek ödül, basın haberi, geri çağırma, firma künyesi ya da ücret uydurulmadı; bu sayfalar konuyu genel olarak
  anlatır ve bunu açıkça yazar (README §15). Yeni görsel indirilmedi, klondaki dosyalar kullanıldı.
- **Karar (öğrenci):** Video anlatım rehberi depodan çıkarıldı; dosya yalnız kendi bilgisayarında.
- **Doğrulama:** `typecheck` ve `check:any` temiz; 48 dosyada 670 test (birim, API, Firestore kuralları); `build` 184, `generate` 543 rota,
  hata yok. Üretim derlemesinde 316 iç bağlantının hepsi 200, 49 herkese açık adres ve 6 hesap sayfası üç genişlikte temiz, duman testi
  10/10, video akışının provası 18/18. Lighthouse 7 sayfada yeniden ölçüldü (mobil 3 koşunun medyanı / masaüstü): performans 69–85 /
  96–99, erişilebilirlik 96–97, en iyi uygulamalar ve SEO 100. GitHub'dan alınan temiz kopya (`98cc7c3`, 307 commit) `npm install` ve
  `npm run dev:full` ile açıldı; testler, `build` ve `generate` orada da hatasız.
- **Sonradan düzeltilen yazılar (26.12.2026):** Belgeler koda ve Git kaydına karşı bir kez daha okunurken yedi yazının gerçeği tam
  söylemediği görüldü; öğrencinin onayıyla düzeltildi. README'de iki söz: sepet store'u için "KDV hesabı" (öyle bir hesap yok) ve son
  commit'ler için "tek tek". Bu kayıtta bir cümle: çift sipariş. Dört bileşende renk açıklaması: geri alınmış koyu turuncuyu anlatıyordu.

### 29. Demo videosunun hazırlanması (iş akışları, 25 ajan)
- **Araç:** Claude Code. Site ekranları, deponun Firebase emülatörüyle çalışan ayrı bir kopyasında başsız Edge ve DevTools protokolüyle
  otomatik kaydedildi; slaytlar (store ve molekül kat planı, kod alıntıları) koddan üretildi; kurgu Python (Pillow) ve ffmpeg ile yapıldı;
  cümle süreleri Windows'un Türkçe sesiyle ölçüldü. Uygulama koduna dokunulmadı. Kayıt için gerçek Firebase projesine ve profilo.com'a
  istek atılmadı; yan yana karşılaştırmadaki gerçek site tarafı 23.12.2026 tarihli ekran görüntüleridir.
- **İstem:** "bu sohbette websitesi için gerekli 4 5 dklık tanıtım videosunu sen bana hazırlayacaksın", "videoyu ben seslendireceğim sen
  söylemem gerekenleri sahne sahne yaz" ve "videoyu da sen hazırlayacaksın ona göre ben sadece sesi ekleyeceğim" (26.12.2026).
- **Çıktı:** Sessiz demo videosu (1920×1080, 4 dk 49 sn), sahne sahne seslendirme metni, cümleleri ekrana yazan sufler kopyası ve
  öğrencinin ses kayıtlarını videoya yerleştiren bir araç. Teslim edilen video sessizdir, ses eklenmedi.
- **Gözden geçirme:** Senaryo ayrı ajanlarla koda karşı denetlendi (8 bulgu). Bitmiş video üç tur kare kare incelendi (26, 16 ve 7 bulgu),
  seslendirme cümleleri ve savunma notları koda karşı okundu (132 iddia, 11 bulgu), son hali de baştan bir kez daha incelendi
  (3 bulgu). Video turlarının ve metin denetiminin bulgularını ayrı ajanlar doğrulamaya ya da çürütmeye çalıştı.
- **Düzeltilenler (ana ajan):**
  - **Molekül tablosu** yanlıştı: araç, import zincirini ve `v-if` ile çizilmeyen bileşenleri de sayıyordu (ör. `CouponForm` altı sayfada
    görünüyordu, yalnız sepette çizilir). Sayım koşulları hesaba katacak biçimde yeniden yazıldı ve çalışan sitede gezilerek karşılaştırıldı.
  - **Store kat planı** route middleware'inden gelen kullanımı atlıyordu; 56 molekülün tek tek nerede durduğu gösterilmiyordu.
  - **Yanlış sözler:** "pencereler app.vue'dan her sayfada açılır" (pencereler bir kez bağlanır, açan düğme ilgili yerdedir), "moleküller
    yalnız props alıp emit gönderir", terminal görünümünde komutların yazmadığı satırlar, savunma notlarında anlatılan kodu içermeyen dosya
    adları ve "puanlar demo verisidir" (24 ürünün puanı kaynaktan).
  - **Son kabul:** 8. ve 9. sahnelerde farklı sipariş numarası görünüyordu (9. sahne tek başına yeniden kaydedilmişti); üç görüntü tek
    geçişte yeniden kaydedildi. Sufler şeridinde sahne başlığı cümleye biniyordu; bir savunma notunda iki sitenin sıralama farkı eksikti.
  - **Görüntü:** boş yükleme iskeletini çerçeveleyen vurgu, ekran dışında kalan kargo vurgusu, adres düğmelerini örten etiket, sayfa
    değişmeden başlayan cümle, kesilen tablo satırı.
- **Karar (öğrenci):** Videoyu yapay zekâ hazırlar, öğrenci yalnız sesini ekler; sonra videoyu sessiz teslim etmeye karar verdi. Hazırlığın
  sonunda "biraz daha acele et sürekli kontrol etmene gerek yok" dedi; yeni başlatılan süreklilik denetimi sonuç vermeden durduruldu.
- **Doğrulama:** Video 4 dk 49 sn; 50 cümlenin her biri kendi görüntü süresine sığıyor. Molekül tablosu çalışan sitede 52 rota
  (100 ürün, 19 kategori) gezilerek karşılaştırıldı; tek fark yalnız yönlendirme yapan `/checkout` sayfasındaki `AddressCard` (beklenen).
  Ses ekleme aracı sentetik sesle, sahne sahne ve tek parça kayıtla denendi (en büyük ses kayması 0,1 sn; `sesi-ekle.bat` de
  çalıştırıldı); gerçek insan sesiyle denenmedi.
