<script setup lang="ts">
/**
 * BrandHero — seri (marka) sayfasının üst alanı; Profilo "spotlight" (ör. Home Connect) sayfa düzeni.
 *
 * - Mobil: 16:9 seri görseli, altında beyaz metin kutusu.
 * - Tablet/masaüstü: tam genişlik görsel (≈2.3:1) + sağ altta beyaz metin kutusu (Profilo'daki gibi sağa hizalı).
 * - Kutu: "Profilo serisi" üst etiketi, tek H1 (seri adı), slogan (`tagline`), açıklama, "N ürün" ve ürünlere inen bağlantı.
 * - Altında seri öne çıkanları (`highlights`) onay ikonlu kartlar halinde (mobil 1, tablet 2, masaüstü 4 sütun).
 */
import { computed, useId } from 'vue'
import type { Brand } from '~/types'

const props = withDefaults(
  defineProps<{
    brand: Brand
    /** "Ürünleri incele" bağlantısının hedefi (liste bölümünün id'si) */
    productsAnchor?: string
  }>(),
  { productsAnchor: 'urunler' },
)

const titleId = useId()

const countText = computed(() => {
  const count = Number.isFinite(props.brand.productCount) ? Math.max(0, Math.floor(props.brand.productCount)) : 0
  return `${count.toLocaleString('tr-TR')} ürün`
})

const hasProducts = computed(() => props.brand.productCount > 0)
</script>

<template>
  <section class="brand-hero" :aria-labelledby="titleId">
    <div class="brand-hero__banner">
      <BaseImage
        class="brand-hero__image"
        :src="brand.heroImage"
        :alt="`${brand.name} serisi`"
        ratio="16/9"
        fit="cover"
        loading="eager"
        fetchpriority="high"
        sizes="100vw"
      />
      <div class="brand-hero__inner container-wide">
        <div class="brand-hero__panel">
          <p class="brand-hero__eyebrow">Profilo serisi</p>
          <h1 :id="titleId" class="brand-hero__title">{{ brand.name }}</h1>
          <p class="brand-hero__tagline">{{ brand.tagline }}</p>
          <p class="brand-hero__description">{{ brand.description }}</p>
          <div class="brand-hero__meta">
            <span class="brand-hero__count">
              <BaseIcon name="package" :size="20" class="brand-hero__count-icon" />
              {{ countText }}
            </span>
            <a v-if="hasProducts" :href="`#${productsAnchor}`" class="brand-hero__link">
              Ürünleri incele
              <BaseIcon name="arrow-down" :size="18" :stroke-width="2" />
            </a>
          </div>
        </div>
      </div>
    </div>

    <div v-if="brand.highlights.length > 0" class="brand-hero__highlights container-wide">
      <h2 class="visually-hidden">{{ brand.name }} serisinin öne çıkan özellikleri</h2>
      <ul class="brand-hero__highlight-list">
        <li v-for="highlight in brand.highlights" :key="highlight" class="brand-hero__highlight">
          <span class="brand-hero__highlight-icon" aria-hidden="true">
            <BaseIcon name="check" :size="18" :stroke-width="2.5" />
          </span>
          <span class="brand-hero__highlight-text">{{ highlight }}</span>
        </li>
      </ul>
    </div>
  </section>
</template>

<style scoped>
.brand-hero {
  display: flex;
  flex-direction: column;
  background: var(--color-surface);
}

/* ---- Görsel + metin kutusu ---- */
.brand-hero__banner {
  position: relative;
  display: flex;
  flex-direction: column;
}

.brand-hero__image {
  background: var(--color-surface-alt);
}

.brand-hero__inner {
  position: relative;
}

.brand-hero__panel {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
  margin-top: calc(var(--space-8) * -1);
  padding: var(--space-5) var(--space-5) var(--space-6);
  border-radius: var(--radius-sm);
  background: var(--color-surface);
  box-shadow: var(--shadow-md);
}

.brand-hero__eyebrow {
  color: var(--color-brand);
  font-size: var(--fs-sm);
  font-weight: var(--fw-semibold);
  letter-spacing: 0.02em;
}

.brand-hero__title {
  font-size: var(--fs-3xl);
  font-weight: var(--fw-semibold);
  line-height: 1.25;
  text-wrap: balance;
}

.brand-hero__tagline {
  color: var(--color-text);
  font-size: var(--fs-lg);
  line-height: 1.4;
  text-wrap: pretty;
}

.brand-hero__description {
  color: var(--color-text-secondary);
  font-size: var(--fs-md);
  line-height: var(--lh-normal);
  text-wrap: pretty;
}

.brand-hero__meta {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-2) var(--space-6);
  margin-top: var(--space-1);
}

.brand-hero__count {
  display: inline-flex;
  align-items: center;
  gap: var(--space-2);
  color: var(--color-text);
  font-weight: var(--fw-semibold);
}

.brand-hero__count-icon {
  color: var(--color-brand);
}

.brand-hero__link {
  display: inline-flex;
  align-items: center;
  gap: var(--space-1);
  min-height: 2.75rem;
  color: var(--color-primary-strong);
  font-weight: var(--fw-semibold);
  text-decoration: underline;
  text-underline-offset: 0.2em;
}

@media (hover: hover) {
  .brand-hero__link:hover {
    color: var(--color-primary-dark);
  }
}

/* ---- Öne çıkanlar ---- */
.brand-hero__highlights {
  padding-block: var(--space-8);
}

.brand-hero__highlight-list {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: var(--space-3);
}

.brand-hero__highlight {
  display: flex;
  align-items: flex-start;
  gap: var(--space-3);
  height: 100%;
  padding: var(--space-4);
  border-radius: var(--radius-md);
  background: var(--color-surface-alt);
  color: var(--color-text);
  font-weight: var(--fw-semibold);
  line-height: 1.35;
}

.brand-hero__highlight-icon {
  display: inline-flex;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
  width: 2rem;
  height: 2rem;
  border-radius: 50%;
  background: var(--color-primary);
  color: var(--color-text-inverse);
}

.brand-hero__highlight-text {
  align-self: center;
}

@media (min-width: 720px) {
  .brand-hero__banner {
    justify-content: flex-end;
    min-height: 28rem;
    padding-block: var(--space-10) var(--space-8);
    aspect-ratio: 2 / 1;
  }

  .brand-hero__banner .brand-hero__image {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
  }

  .brand-hero__panel {
    width: fit-content;
    max-width: 36rem;
    margin: 0 0 0 auto;
    padding: var(--space-6);
    text-align: end;
    box-shadow: none;
  }

  .brand-hero__meta {
    justify-content: flex-end;
  }

  .brand-hero__highlights {
    padding-block: var(--space-10);
  }

  .brand-hero__highlight-list {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: var(--space-4);
  }

  .brand-hero__title {
    font-size: var(--fs-4xl);
  }
}

@media (min-width: 1200px) {
  .brand-hero__banner {
    min-height: 36rem;
    padding-block: var(--space-12);
    aspect-ratio: 2.333 / 1;
  }

  .brand-hero__panel {
    gap: var(--space-4);
    max-width: 46rem;
    padding: var(--space-8) var(--space-6);
  }

  .brand-hero__title {
    font-size: var(--fs-5xl);
  }

  .brand-hero__tagline {
    font-size: var(--fs-xl);
  }

  .brand-hero__description {
    font-size: var(--fs-lg);
    line-height: 1.45;
  }

  .brand-hero__highlight-list {
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: var(--space-6);
  }
}
</style>
