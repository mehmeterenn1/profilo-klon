<script setup lang="ts">
/**
 * NotFoundView — 404 içeriği (pages/[...slug].vue ve error.vue kullanır; docs/ARCHITECTURE.md §15).
 *
 * Profilo "Hata Sayfası" düzeni (gerçek görsellerle; ölçüler 375 / 768 / 1024 / 1440 / 2560'ta alındı):
 * - Header'ın altında 72px boşluk (Profilo'da boş içerik yolu şeridi + 20px), sonra tam genişlik sahne görseli
 *   (1200×465, hiç kırpılmaz: her genişlikte genişlik %100, yükseklik oranla).
 * - Yarı saydam beyaz kutu (15px iç boşluk): tek H1 ("Sayfa Bulunamadı."), kısa açıklama, tam genişlikte turuncu
 *   "Anasayfaya git" düğmesi (16px/24px normal etiket). <900 görselin altında tam genişlik (600–899'da başlık 22px);
 *   ≥900 sahnenin üzerinde, üstten %10 / sağdan %10, 480px.
 * - 3 yönlendirme kutusu (sola yaslanan 100×100 görsel + turuncu başlık + kısa metin + "› Ayrıntılı Bilgi"; metin görselden
 *   uzunsa Profilo'daki gibi görselin altına akar): Müşteri Hizmetleri, Tüm Ürünler, Kampanyalar. <900 alt alta ve tam
 *   genişlik; ≥900 en çok 1080px'lik satırda 3 sütun. Yatay iç boşluk Profilo gibi satır genişliğinin %1.38889'u
 *   (375'te 5.2px, 1024'te 14.2px, 1080'de 15px).
 * - Kırılımlar Profilo'nun eski şablonundaki gibi 600 / 900px (docs/ARCHITECTURE.md "Kırılımlar" istisnası).
 * `homeMode="clear-error"` → düğme bağlantı yerine clearError({ redirect: '/' }) çağırır (error.vue içinde).
 */
interface NotFoundTeaser {
  title: string
  text: string
  to: string
  image: string
}

const props = withDefaults(
  defineProps<{
    homeMode?: 'link' | 'clear-error'
  }>(),
  { homeMode: 'link' },
)

/** Profilo 404 sahne görseli (1200×465) */
const STAGE_IMAGE = '/images/banners/hero-404.webp'

/**
 * Profilo'nun 404 yönlendirme kutuları; görseller gerçek sitedeki 100×100 ikonlar, metinler klona özgü.
 * Metin uzunlukları Profilo'daki satır sayılarını verecek şekilde seçildi (ilk kutu 375'te 3, 768'de 2, ≥900'de 4 satır;
 * diğerleri 375'te 2, 768'de 1 satır) → kutu ve footer konumları gerçek siteyle aynı kalır.
 */
const TEASERS: readonly NotFoundTeaser[] = [
  {
    title: 'Müşteri Hizmetleri',
    text: 'Servis talebi, onarım takibi, garanti ve sık sorulan sorular için müşteri hizmetleri sayfamıza göz atın.',
    to: '/customer-service',
    image: '/images/teasers/musteri-hizmetleri.webp',
  },
  {
    title: 'Tüm Ürünler',
    text: 'Beyaz eşyadan küçük ev aletlerine tüm ürünleri tek listede inceleyin.',
    to: '/products',
    image: '/images/teasers/tum-urunler.webp',
  },
  {
    title: 'Kampanyalar',
    text: 'Güncel indirim ve fırsatları kampanyalar sayfasında bulun.',
    to: '/campaigns',
    image: '/images/teasers/kampanyalar.webp',
  },
]

async function goHome(): Promise<void> {
  await clearError({ redirect: '/' })
}
</script>

<template>
  <section class="not-found" aria-labelledby="not-found-title">
    <div class="not-found__stage">
      <img
        class="not-found__stage-image"
        :src="STAGE_IMAGE"
        alt=""
        width="1200"
        height="465"
        fetchpriority="high"
        decoding="async"
      >
      <div class="not-found__box">
        <h1 id="not-found-title" class="not-found__title">
          <span class="visually-hidden">Hata 404: </span>Sayfa Bulunamadı.
        </h1>
        <p class="not-found__text">Aradığınız sayfa artık bu adreste bulunmuyor.</p>
        <BaseButton
          v-if="props.homeMode === 'clear-error'"
          block
          icon-left="chevron-right"
          class="not-found__home"
          @click="goHome"
        >
          Anasayfaya git
        </BaseButton>
        <BaseButton v-else to="/" block icon-left="chevron-right" class="not-found__home">Anasayfaya git</BaseButton>
      </div>
    </div>

    <div class="not-found__teasers">
      <ul class="not-found__teaser-list">
        <li v-for="teaser in TEASERS" :key="teaser.to" class="not-found__teaser">
          <img
            class="not-found__teaser-image"
            :src="teaser.image"
            :alt="teaser.title"
            width="100"
            height="100"
            loading="lazy"
            decoding="async"
          >
          <h2 class="not-found__teaser-title">{{ teaser.title }}</h2>
          <p class="not-found__teaser-text">{{ teaser.text }}</p>
          <NuxtLink :to="teaser.to" class="not-found__teaser-link">
            <BaseIcon name="chevron-right" :size="10" />
            <span>Ayrıntılı Bilgi<span class="visually-hidden">: {{ teaser.title }}</span></span>
          </NuxtLink>
        </li>
      </ul>
    </div>
  </section>
</template>

<style scoped>
/* ---- Sahne: header'dan 72px aşağıda, kırpılmayan tam genişlik görsel ---- */
.not-found__stage {
  position: relative;
  margin-top: 4.5rem;
}

.not-found__stage-image {
  display: block;
  width: 100%;
  height: auto;
}

/* Profilo kutusu: 15px iç boşluk, %70 opak beyaz zemin (<900 sayfa zemininde → beyaz) */
.not-found__box {
  display: flex;
  flex-direction: column;
  padding: 0.9375rem;
  background: var(--color-surface-veil);
}

/* Başlık 20px/26px 600 marka mavisi; başlık → metin 20px, metin → düğme 10px */
.not-found__title {
  margin-bottom: 1.25rem;
  color: var(--color-brand);
  font-size: var(--fs-lg);
  font-weight: var(--fw-semibold);
  line-height: 1.625rem;
}

.not-found__text {
  margin-bottom: 0.625rem;
  color: var(--color-text);
  font-size: var(--fs-md);
  line-height: 1.5rem;
}

/* Profilo 404 düğmesi: 16px/24px normal kalınlıkta etiket (BaseButton M ölçüsünde, 48px) */
.not-found__box .not-found__home {
  font-size: var(--fs-md);
  font-weight: var(--fw-regular);
  line-height: 1.5rem;
}

/* ---- Yönlendirme kutuları: <900 alt alta (kutu → ilk kutu 40px, aralar 40px, son kutu → footer 60px) ---- */
.not-found__teasers {
  padding-block: 2.5rem 3.75rem;
}

.not-found__teaser-list {
  display: flex;
  flex-wrap: wrap;
  row-gap: 2.5rem;
  max-width: 67.5rem;
  margin-inline: auto;
}

/* Yüzde iç boşluk esnek kabın genişliğine göre çözülür (Profilo: satırın %1.38889'u); flow-root sola yaslanan
   görseli kutunun yüksekliğine katar (kısa metinde kutu 115px: görsel + 15px alt boşluk) */
.not-found__teaser {
  display: flow-root;
  flex: 0 0 100%;
  min-width: 0;
  padding-inline: 1.38889%;
}

/* Profilo: görsel sola yaslı (sağ ve alt 15px), metin satırları yanından başlayıp altına akar */
.not-found__teaser-image {
  float: left;
  width: 6.25rem;
  height: 6.25rem;
  margin: 0 0.9375rem 0.9375rem 0;
  object-fit: contain;
}

/* Profilo: turuncu 16px/20.8px 600 başlık, 20px aşağıda 16px/25.6px metin, turuncu "› Ayrıntılı Bilgi" */
.not-found__teaser-title {
  color: var(--color-primary-strong);
  font-size: var(--fs-md);
  font-weight: var(--fw-semibold);
  line-height: 1.3;
}

.not-found__teaser-text {
  margin-top: 1.25rem;
  color: var(--color-text);
  font-size: var(--fs-md);
  line-height: 1.6;
}

/* Metin → bağlantı 10px, bağlantı 24px, altında 10px: 10px dikey iç boşlukla dokunma alanı 44px olur;
   ok 10px, etiket 15px içeriden başlar */
.not-found__teaser-link {
  display: inline-flex;
  align-items: center;
  gap: 0.3125rem;
  padding-block: 0.625rem;
  color: var(--color-primary-strong);
  font-size: var(--fs-md);
  line-height: 1.5rem;
  transition: color var(--transition-profilo);
}

@media (hover: hover) {
  .not-found__teaser-link:hover {
    color: var(--color-primary-dark);
    text-decoration: underline;
  }
}

.not-found__teaser-link:active {
  color: var(--color-primary-pressed);
}

/* Profilo 600–899: başlık 22px/28.6px; kutu ile ilk yönlendirme kutusu arası 60px */
@media (min-width: 600px) {
  .not-found__title {
    font-size: 1.375rem;
    line-height: 1.3;
  }

  .not-found__teasers {
    padding-top: 3.75rem;
  }
}

/* ≥900: kutu sahnenin üzerinde (üstten %10, sağdan %10, 480px); kutular en çok 1080px satırda 3 sütun, üst/alt 80px */
@media (min-width: 900px) {
  .not-found__box {
    position: absolute;
    top: 10%;
    right: 10%;
    width: 30rem;
  }

  .not-found__title {
    font-size: var(--fs-lg);
    line-height: 1.625rem;
  }

  .not-found__teasers {
    padding-block: 5rem;
  }

  .not-found__teaser {
    flex-basis: 33.3333%;
  }
}
</style>
