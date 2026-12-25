<script setup lang="ts">
/**
 * GuideServiceStrip — eski şablonlu satın alma rehberinin sonundaki 3'lü servis yönlendirme şeridi (Müşteri Hizmetleri,
 * Tüm Ürünler, Kampanyalar): 100×100 ikon + turuncu başlık + metin + "› Ayrıntılı Bilgi".
 *
 * - Düzen (Profilo eski şablonu): <900 alt alta, üst / alt 20px, aralar 40px; ≥900 eşit yükseklikte üç sütun, üst / alt
 *   40px, bağlantılar kutunun altında hizalı.
 * - Bağlantılar InfoCardsSection'daki gibi sabittir: görseller gerçek sitedeki ikonlar, metinler klona özgü.
 * - InfoCard kullanılmaz: o, çizgi ikonu üstte duran, beyaz zeminli ve tamamı tıklanan karttır; bu şeritte ikon webp
 *   görseldir ve metnin solundadır, zemin yoktur, yalnız bağlantı tıklanır.
 */
interface GuideServiceLink {
  title: string
  text: string
  to: string
  image: string
}

const links: readonly GuideServiceLink[] = [
  {
    title: 'Müşteri Hizmetleri',
    text: 'Servis talebi, onarım takibi ve sık sorulan sorular için müşteri hizmetleri sayfamıza hemen göz atın.',
    to: '/customer-service',
    image: '/images/teasers/musteri-hizmetleri.webp',
  },
  {
    title: 'Tüm Ürünler',
    text: 'Tüm Profilo ürünlerini tek listede inceleyin ve karşılaştırın.',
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
</script>

<template>
  <section class="guide-service" aria-labelledby="guide-service-title">
    <h2 id="guide-service-title" class="visually-hidden">Size nasıl yardımcı olabiliriz?</h2>
    <ul class="guide-service__list">
      <li v-for="link in links" :key="link.to" class="guide-service__item">
        <BaseImage :src="link.image" alt="" :width="100" :height="100" fit="contain" class="guide-service__image" />
        <div class="guide-service__body">
          <h3 class="guide-service__title">{{ link.title }}</h3>
          <p class="guide-service__text">{{ link.text }}</p>
          <NuxtLink :to="link.to" class="guide-service__link">
            <BaseIcon name="chevron-right" :size="10" />
            <span>Ayrıntılı Bilgi<span class="visually-hidden">: {{ link.title }}</span></span>
          </NuxtLink>
        </div>
      </li>
    </ul>
  </section>
</template>

<style scoped>
.guide-service {
  padding-block: 1.25rem;
}

.guide-service__list {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  row-gap: 2.5rem;
  margin: 0;
  padding: 0;
  list-style: none;
}

/* 100×100 ikon + 15px + metin; kısa metinli kutu en az ikon + 15px yüksekliğinde (Profilo) */
.guide-service__item {
  display: flex;
  align-items: flex-start;
  gap: 0.9375rem;
  min-height: 7.1875rem;
  margin: 0;
}

.guide-service__image {
  flex-shrink: 0;
  width: 6.25rem;
  height: 6.25rem;
}

.guide-service__body {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  align-self: stretch;
  min-width: 0;
}

/* Profilo: turuncu 16/20.8 600 başlık, 20px sonra 16/25.6 metin */
.guide-service__title {
  margin: 0;
  color: var(--color-primary-strong);
  font-size: var(--fs-md);
  font-weight: var(--fw-semibold);
  line-height: 1.3;
}

.guide-service__text {
  margin: 1.25rem 0 0;
  color: var(--color-text);
  font-size: var(--fs-md);
  line-height: 1.6;
}

/* Metin → bağlantı 10px, altında 10px: dikey iç boşlukla dokunma alanı 44px; ok 10px, etiket 15px içeriden.
   Eşit yükseklikli sütunlarda (≥900) bağlantılar kutunun altında hizalanır. */
.guide-service__link {
  display: inline-flex;
  align-items: center;
  gap: 0.3125rem;
  margin-top: auto;
  padding-block: 0.625rem;
  color: var(--color-primary-strong);
  font-size: var(--fs-md);
  line-height: 1.5rem;
  text-decoration: none;
  transition: color var(--transition-profilo);
}

@media (hover: hover) {
  .guide-service__link:hover {
    color: var(--color-primary-dark);
    text-decoration: underline;
  }
}

.guide-service__link:active {
  color: var(--color-primary-pressed);
}

.guide-service__link:focus-visible {
  outline: none;
  box-shadow: var(--focus-ring);
}

/* ≥900: üç sütun — ara kabın %2.856'sı (1440: 30px, 1024: 28.4px) */
@media (min-width: 900px) {
  .guide-service {
    padding-block: 2.5rem;
  }

  .guide-service__list {
    grid-template-columns: repeat(3, minmax(0, 1fr));
    column-gap: 2.856%;
  }
}
</style>
