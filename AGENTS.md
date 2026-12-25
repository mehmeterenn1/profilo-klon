# AGENTS.md — Yapay zekâ ajanları için proje kuralları

Bu dosya, bu depoda çalışan her yapay zekâ kodlama ajanının (Claude Code, Copilot, Cursor vb.) uyması gereken kuralları içerir.
Ayrıntılı sözleşme (API uçları, store/composable imzaları, bileşen envanteri, sayfa haritası): **`docs/ARCHITECTURE.md`**.
Ajan, kod yazmadan önce bu iki dosyayı okur; sözleşmeye aykırı bir değişiklik gerekiyorsa önce `docs/ARCHITECTURE.md`'yi günceller.

## 1. Proje

- **Hedef site:** https://www.profilo.com/tr/tr — Profilo (BSH) beyaz eşya / ankastre / küçük ev aletleri e-ticaret sitesi.
- **Amaç:** Web Programlama dönem projesi; yalnızca **eğitim amaçlı**, canlı yayını olmayan ve ticari kullanılmayan bir ön yüz klonu.
- **Arayüz dili:** Türkçe. **Kod/rota/dosya adları:** İngilizce.

## 2. Teknoloji yığını (değiştirilemez)

- Vue 3 **Composition API** — her bileşen `<script setup lang="ts">`. Options API (`export default { data() {...} }`) yasak.
- **Nuxt 3** (3.21.x) — dosya tabanlı rotalar, `layouts/`, auto-import, `routeRules` ile SSR/SSG/CSR. Nuxt 4'e yükseltme yapma.
- **TypeScript `strict: true`** — açık `any` yasak; tipler merkezi olarak `types/` altında.
- **Pinia** setup store'ları — `stores/` (auth, cart, favorites, catalog, ui, checkout, compare).
- **Express** katalog API'si — `server-api/` (port 3001), veri `server-api/data/*.json`. json-server kullanılmaz.
- **Firebase** Auth + Firestore — yalnızca kullanıcıya özel veri (users, carts, favorites, addresses, orders, reviews).
- Stil: saf CSS + `assets/css/main.css` token'ları + `<style scoped>`. UI kütüphanesi (Tailwind, Vuetify vb.) eklenmez.

## 3. Atomic Design kuralları

| Katman | Kural |
|---|---|
| **Atom** (`components/atoms`, `Base*`) | Tek sorumluluk. Başka bileşenimize bağımlı değil (BaseIcon dahil — ikonları `utils/icons.ts` verisiyle kendi `<svg>`'si çizer). Store/API/servis yok. |
| **Molekül** (`components/molecules`) | Atomların birleşimi. Yalnızca props/emits. Store'a, API'ye, veri composable'larına erişmez. |
| **Organizma** (`components/organisms`) | Bağımsız UI bölümü. Store ve composable kullanabilir. |
| **Template** (`layouts/`) | Yalnızca yerleşim + `<slot />`; veri çekmez. |
| **Page** (`pages/`) | Rota. Veriyi `useAsyncData` + `useApi()` ile çeker, organizmaları birleştirir, `useSeo()` çağırır. |

Bağımlılık yönü yalnızca yukarı: atom → molekül → organizma → layout/page. Atom molekül import edemez; molekül organizma import edemez.

## 4. Adlandırma

- Bileşen: PascalCase dosya, proje genelinde benzersiz ad (`pathPrefix: false`). Atomlar `Base` önekli. Tip adıyla çakışan bileşen adı yasak.
- Composable `useXxx`, store `useXxxStore`, servis `xxx.service.ts`, middleware kebab-case.
- Emits kebab-case (`add-to-cart`), props camelCase. CSS sınıfları BEM benzeri (`.product-card__title`).

## 5. TypeScript kuralları

- `defineProps<{ ... }>()` + `withDefaults`, `defineEmits<{ ... }>()` — tip tabanlı.
- `any` yerine `unknown` + tip daraltma; `as` dönüşümü yalnızca kaçınılmazsa ve gerekçeli.
- API yanıtları `ApiResponse<T>` / `PaginatedResponse<T, M>` ile tiplenir; Firestore belgeleri `types/` arayüzlerine dönüştürülür.
- `utils/` dosyaları saf TypeScript modülleridir ve Nuxt auto-import'una güvenmez (göreli import kullanır) → Vitest ile test edilir.
- Yeni paylaşılan tipler `types/` altına eklenir ve `types/index.ts` üzerinden dışa aktarılır; yalnız tek bir modülün iç ya da dönüş tipi
  (ör. bir composable'ın dönüş tipi) kendi dosyasında kalabilir.

## 6. Yapılmaması gerekenler

- Gerçek API anahtarı, Firebase gizli bilgisi veya kişisel veri repoya / koda / ajan bağlamına konmaz. Yapılandırma `.env` → `runtimeConfig`.
  Yalnızca `.env.example` (demo/emülatör değerleri) commit edilir.
- Hedef sitenin gerçek API'lerine otomatik istek atılmaz; ajanlar öğrencinin onayı olmadan siteden yeni veri ya da görsel almaz. Katalog
  verisi yerel JSON'dadır (olgusal ürün bilgileri proje başında herkese açık sayfalardan bir kez çıkarıldı, README §15).
- Gerçek ödeme, kargo veya stok entegrasyonu yapılmaz — simülasyondur. Kart numarası saklanmaz (yalnız son 4 hane + marka).
- Profilo pazarlama metinleri birebir kopyalanmaz; açıklamalar yeniden yazılır. (Görseller ders yürütücüsünün izniyle kullanılmıştır.)
- `fetch` ile ham istek, `document`/`window` erişimi SSR sırasında, şablonda `Math.random()`/`Date.now()` (hidrasyon uyumsuzluğu) yok.
- Doğrulanmamış kod commit edilmez: `npm run typecheck`, `npm run check:any`, `npm test` ve ilgili sayfanın tarayıcıda kontrolü yapılır.
- Büyük, karışık commit yok — küçük ve anlamlı commit'ler (Conventional Commits; kapsam katman ya da alan adıdır:
  `feat(stores): ...`, `feat(molecules): ...`, `fix(api): ...`; konu satırı en çok 72 karakter, ayrıntı gövdeye).

## 7. Çalışma biçimi

1. Önce plan: değişecek dosyaları ve sözleşmeyi (docs/ARCHITECTURE.md) belirle.
2. Katman sırasıyla ilerle: tipler → API/servis → store/composable → atom → molekül → organizma → layout/page.
3. Her adımda doğrula (typecheck, test, tarayıcı), sonra commit et.
4. Yapay zekâ kullanımı gizlenmez: önemli istemler, değerlendirme ve elle yapılan düzeltmeler `AI-LOG.md`'ye işlenir.
