<script setup lang="ts">
/**
 * GuideRelated — eski şablonlu satın alma rehberinin sonundaki üç "Diğer rehberler" kartı (Profilo teaser'ı: 16:9 görsel,
 * 20/26 mavi başlık, kısa özet, turuncu "› Keşfedin"; her kartın altında 30px).
 *
 * - Düzen: <600 alt alta, görsel tam genişlik; 600–899 yatay kart, görsel solda yarım genişlik; ≥900 üç sütun (1440:
 *   3 × 330, 30px ara). 600 / 900px kırılımları Profilo eski şablonundandır.
 * - Kartın tamamı tek bağlantıdır: adı başlığı, açıklaması özeti; "Keşfedin" yalnız görseldir (`aria-hidden`).
 * - Bölümün görünür başlığı yoktur (Profilo'daki gibi); adını ekran okuyucular için gizli h2 verir.
 * - GuideCard kullanılmaz: o, rehber listesinin geniş metin / görsel satırıdır (≥1200 iki sütun, uzun giriş metni, ayrı
 *   metin bağlantısı); burada üç sütunlu, tamamı tıklanan küçük kart gerekir.
 */
import type { BuyingGuideSummary } from '~/types'
import { GUIDE_OTHERS_ID, guidePath } from '~/utils/guide'

defineProps<{ guides: BuyingGuideSummary[] }>()

/** Kart görselinin genişliği: ≥900 sütun (~325px), 600–899 kartın yarısı, <600 tam genişlik */
const IMAGE_SIZES = '(min-width: 900px) 330px, (min-width: 600px) 50vw, 100vw'
</script>

<template>
  <section :id="GUIDE_OTHERS_ID" class="guide-related" aria-labelledby="guide-others-title">
    <h2 id="guide-others-title" class="visually-hidden">Diğer rehberler</h2>
    <ul class="guide-related__list">
      <li v-for="guide in guides" :key="guide.slug" class="guide-related__item">
        <NuxtLink
          :to="guidePath(guide.slug)"
          class="guide-related__link"
          :aria-labelledby="`guide-more-${guide.slug}`"
          :aria-describedby="`guide-more-${guide.slug}-text`"
        >
          <div class="guide-related__media">
            <BaseImage
              :src="guide.image"
              alt=""
              :width="guide.imageWidth"
              :height="guide.imageHeight"
              ratio="16/9"
              fit="cover"
              :sizes="IMAGE_SIZES"
            />
          </div>
          <div class="guide-related__body">
            <h3 :id="`guide-more-${guide.slug}`" class="guide-related__title">{{ guide.title }}</h3>
            <p :id="`guide-more-${guide.slug}-text`" class="guide-related__text">{{ guide.summary }}</p>
            <span class="guide-related__cta" aria-hidden="true">
              <BaseIcon name="chevron-right" :size="10" />
              <span>Keşfedin</span>
            </span>
          </div>
        </NuxtLink>
      </li>
    </ul>
  </section>
</template>

<style scoped>
.guide-related__list {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  margin: 0;
  padding: 0;
  list-style: none;
}

.guide-related__item {
  margin: 0 0 1.875rem;
}

/* <600: görsel tam genişlik, 20px sonra metin */
.guide-related__link {
  display: flex;
  flex-direction: column;
  color: var(--color-brand);
  text-decoration: none;
}

.guide-related__media {
  min-width: 0;
  margin-bottom: 1.25rem;
}

.guide-related__body {
  min-width: 0;
}

/* Profilo: mavi 20/26 başlık → 20px → 16/24 metin (2 satır) → 10px → turuncu "› Keşfedin" (25px) → 10px */
.guide-related__title {
  margin: 0 0 1.25rem;
  color: inherit;
  font-size: var(--fs-lg);
  font-weight: var(--fw-semibold);
  line-height: 1.3;
}

.guide-related__text {
  display: -webkit-box;
  margin: 0 0 0.625rem;
  overflow: hidden;
  color: var(--color-text);
  font-size: var(--fs-md);
  line-height: 1.5rem;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
  line-clamp: 2;
}

.guide-related__cta {
  display: flex;
  align-items: center;
  gap: 0.3125rem;
  min-height: 1.5625rem;
  margin-bottom: 0.625rem;
  color: var(--color-primary-strong);
  font-size: var(--fs-md);
  line-height: 1.5rem;
  transition: color var(--transition-profilo);
}

@media (hover: hover) {
  .guide-related__link:hover .guide-related__title {
    color: var(--color-brand-dark);
    text-decoration: underline;
  }

  .guide-related__link:hover .guide-related__cta {
    color: var(--color-primary-dark);
  }
}

.guide-related__link:active .guide-related__cta {
  color: var(--color-primary-pressed);
}

.guide-related__link:focus-visible {
  outline: none;
  box-shadow: var(--focus-ring);
}

/* 600–899: yatay kart — görsel solda yarım genişlik (sağında kartın %1.389'u boşluk), metin sağda (solunda aynı boşluk) */
@media (min-width: 600px) {
  .guide-related__link {
    flex-direction: row;
    align-items: flex-start;
  }

  .guide-related__media {
    flex: 0 0 50%;
    padding-right: 1.389%;
  }

  .guide-related__body {
    flex: 0 0 50%;
    padding-left: 1.389%;
  }
}

/* ≥900: üç sütun — ara kabın %2.856'sı (1440: 30px, 1024: 28.4px); görsel sağdan, metin soldan sütunun %1.389'u içeride */
@media (min-width: 900px) {
  .guide-related__list {
    grid-template-columns: repeat(3, minmax(0, 1fr));
    column-gap: 2.856%;
  }

  .guide-related__link {
    flex-direction: column;
    align-items: stretch;
  }

  .guide-related__media,
  .guide-related__body {
    flex: none;
  }

  /* Profilo 900–1199'da sütun daraldığı için metin 3 satır */
  .guide-related__text {
    -webkit-line-clamp: 3;
    line-clamp: 3;
  }
}

@media (min-width: 1200px) {
  .guide-related__text {
    -webkit-line-clamp: 2;
    line-clamp: 2;
  }
}
</style>
