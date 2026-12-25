# Proje Raporu — Profilo Klonu

**Ders:** Web Programlama — Dönem Projesi · **Hedef site:** profilo.com/tr/tr · **Öğrenci:** ______________ · **No:** ______________

## 1. Özet

Profilo'nun (BSH) e-ticaret sitesinin yalnız eğitim amaçlı bir ön yüz klonu geliştirildi: Nuxt 3 + Vue 3 Composition API +
TypeScript (strict), Pinia, yerel JSON'dan beslenen Express API ve kullanıcıya özel veriler için Firebase Auth + Firestore.
Proje **46 sayfa dosyası, 5 layout, 25 atom / 53 molekül / 52 organizma, 7 Pinia store, 27 composable dosyası, 5 middleware,
24 API ucu (21 GET + 3 POST), 6 Firestore koleksiyonu** içerir; sayfalar `routeRules` ile SSR / SSG / CSR olarak ayrılmıştır.
Kalite kanıtları: 37 dosyada 487 Vitest testi (birim, API, Firestore kuralları); `nuxt build` (62 prerender rotası) ve `nuxt generate`
(416 rota) hatasız; açık `any` yok; uçtan uca duman testi 10/10; Lighthouse (7 sayfa) performans masaüstü 96–99, mobil 62–80;
erişilebilirlik 96–97 (Profilo'nun turuncusu bilerek korundu; düşen tek denetim düğme etiketlerinin karşıtlığı), en iyi uygulamalar
ve SEO 100. Teslim dosyaları boş bir klasörde `npm install` ile sıfırdan kurulup aynı sonuçlarla yeniden doğrulandı. Ayrıntılar
README'de, yapay zekâ kullanımı AI-LOG'da.

## 2. Karşılaşılan zorluklar ve çözümler

1. **Hidrasyon uyuşmazlıkları.** Sepet sayacı, favori, karşılaştırma seçimi ve oturum yalnız tarayıcıda bilinir; SSR HTML'iyle ilk
   istemci render'ı farklı olunca uyarı çıkıyordu. Tarayıcı depolamasındaki durum Nuxt'ın `app:suspense:resolve` anında yüklendi;
   yalnız istemcide bilinen arayüz `<ClientOnly>` / `useHydrated()` ile gösterildi.
2. **Üç render modunun birlikte çalışması.** SSG sayfaları (SSS, kargo, satın alma rehberleri) build sırasında API'den beslendiği için
   `npm run build` API'yi geçici başlatan bir sarmalayıcıyla (`scripts/with-api.mjs`) çalışır. CSR sayfaları `noindex`'tir.
3. **Firebase.** Emülatörün güncel CLI'ı Java 25 istediği için `firebase-tools` 15.40.0'a sabitlendi (Java 21). Kayıtta oturum
   dinleyicisi ile kayıt akışı aynı kullanıcı belgesini eşzamanlı yazınca 409 alındı → aynı uid için çağrılar sıraya alındı.
   Güvenlik kuralları sahiplik ve veri doğrulamasıyla sıkılaştırılıp emülatöre karşı test edildi.
4. **Atomic Design disiplini.** "Molekül store'a erişmez", "layout veri çekmez" gibi kurallar yalnız gözle denetlenince kolay deliniyor.
   Kurallar `AGENTS.md`'ye yazıldı, kullanım haritası koddan üretildi (`docs/USAGE-MAP.md`), denetim ajanı import taramasıyla doğruladı.
5. **Görsel sadakat.** Header ve sayfa ölçüleri önce referans ekran görüntülerinden (1440 / 390 px) alındı; benzerlik turlarında
   gerçek sitenin kutu, yazı tipi, renk ve boşluk değerleri tarayıcıda 375–2560 px'te okunup klonla altı turda karşılaştırıldı
   (AI-LOG #22, #26). Pazarlama metinleri kopyalanmadı, özgün yazıldı.
6. **Performans.** İlk ölçüm: ana sayfa mobil 55 / masaüstü 77. Dinamik HTML'in sıkıştırılması (401 KB → 48 KB), Firebase SDK'sının
   ve Google betiğinin yalnız gerektiğinde yüklenmesiyle ana sayfa mobil 72 / masaüstü 97'ye çıktı; mobil açığı 4. bölümde.
7. **Prerender ve Windows.** `nuxt generate`, sorgulu adresleri (`/contact?subject=…`) eşzamanlı işlerken Windows'ta `EPERM` dosya
   kilidi hatası veriyordu. Bunları dışlayan ayar, Nuxt 3.21'in tanımadığı üst düzey `prerender` anahtarına yazıldığı için sessizce yok
   sayılmıştı; `nitro.prerender`'a taşındı (bugün 416 rota, 0 hata).
8. **Etik sınırlar.** Hedef sitenin API'lerine otomatik istek atılmadı: ürün bilgileri geliştirme sırasında herkese açık ~20 sayfanın
   HTML'inden bir kez çıkarıldı, görseller hocanın izniyle bir kez indirildi, hepsi yerel JSON ve dosya olarak saklandı; çalışan uygulama
   hedef siteye hiç istek atmaz. Kart numarası saklanmaz (yalnız marka + son 4 hane).
9. **Geçiş ve üretime özgü hatalar.** Layout değişen gezinmelerde Nuxt'ın geçiş sözü çözülmüyor, eski sayfanın JSON-LD'si kalıyor ve
   başa kaydırma yapılmıyordu → sözü çözen bir istemci eklentisi yazıldı (geçiş denetimi 19/19). Üretimde sıkıştırma eklentisi hata
   sayfasını çizen iç isteği de sıkıştırıp sayfa düzeyindeki 404'leri boş bırakıyordu → karar testli, saf bir fonksiyona taşındı.

## 3. Yapay zekânın katkısı

- **Analiz ve sözleşme:** Gereksinim belgesi kontrol listesine çevrildi; kod yazılmadan önce mimari sözleşme (`docs/ARCHITECTURE.md`:
  API uçları, store/composable imzaları, bileşen envanteri) ve ajan kuralları (`AGENTS.md`) yazıldı.
- **Paralel üretim:** Bağımsız katmanlar iş akışlarıyla paralel üretildi (Faz 1: API, atomlar, moleküller, durum katmanı; Faz 2:
  organizmalar, layout'lar, sayfalar; Faz 3: bağımsız denetim → düzeltme → doğrulama; Faz 4: hedef sitenin eksik 7 sayfası için
  3 inşa + 3 bağımsız inceleme + 1 son doğrulama ajanı; benzerlik turları: 5 tur, 37 ajan; kalite kontrolü ve son
  karşılaştırmalar: 7 + 8 + 8 + 6 + 8 + 8 ajan).
  Her ajan yalnız kendi dosyalarına yazdı.
- **Doğrulama araçları:** Vitest/supertest ve Firestore kural testleri, sayfaları üç genişlikte açıp konsol/hidrasyon/taşma raporlayan
  denetim aracı, uçtan uca duman testi, gezinmeyi taze sayfa yüklemesiyle karşılaştıran geçiş denetimi ve Lighthouse iz analizi.
- **Belgeleme:** README, kullanım haritası, AI-LOG ve bu raporun taslağı.

## 4. Yapay zekânın yetersiz kaldığı yerler

- **Tip denetimi ≠ çalışan arayüz.** Tip denetiminden ve testlerden geçen kodda hidrasyon uyarıları, açılır filtrede odak kaybı,
  HTTP durum satırında bozulan Türkçe 404 mesajı gibi hatalar yalnız gerçek tarayıcıdaki denetimde ortaya çıktı.
- **Yanlış hipotezler.** Mobil performansta yapay zekâ ilk boyamanın hidrasyon yüzünden geciktiğini varsayıp bir eklenti yazdı; ölçüm
  fark göstermedi, eklenti geri alındı. Asıl nedenler tembel yükleme eşiği yüzünden erken başlayan görseller ve kuralları zaten satır
  içi olan engelleyici CSS bağlantılarıydı (neden giderilmediği: README §15).
- **"Düzelttim" beyanları doğrulama ister.** Ajan raporları her zaman doğru değildi; her fazın sonunda bağımsız bir inceleme ya da
  doğrulama ajanı (Faz 3–4'te bulguları çürütmeye çalışan ayrı doğrulayıcılar) ve tarayıcıda tekrar kontrol kullanıldı. Yapay zekânın
  kendi önceki iki hatası (yok sayılan prerender ayarı, boş 404 üreten sıkıştırma) da ancak son doğrulamada bulundu.
- **Platform sürprizleri** (Windows dosya kilidi, Git Bash'in yol dönüştürmesi, emülatörün Java sürümü, bağımlılıklarla gelen Nuxt 4
  şemasının geçersiz bir ayarı geçerli göstermesi) öngörülemedi; kök neden hata günlüğünden bulunarak çözüldü.
- **İnsan kararları.** Hedef sitenin seçimi, renkler dahil birebir benzerlik isteği (turuncu etiketlerin karşıtlık bedeli README §15'te),
  görsel indirmelerinin onayı ve gerçek Firebase projesinin bağlanması öğrencinin kararıdır. Metinleri yapay zekâ özgün olarak yazdı; demo
  videosunu öğrenci çeker, anlatım planını yapay zekâ hazırladı.

## 5. Sonuç

En çok işe yarayan yöntem "önce sözleşme, sonra küçük adımlar ve her adımda doğrulama" oldu: tip denetimi → test → tarayıcı.
Yapay zekâ üretim hızını belirgin biçimde artırdı; ancak doğruluğu ölçüm, tarayıcı testi ve bağımsız doğrulama sağladı.
