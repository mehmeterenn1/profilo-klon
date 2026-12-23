<script setup lang="ts">
/**
 * HeroBanner — tam genişlik hero alanı (ana sayfa, kampanyalar sayfası).
 *
 * - Görsel kenardan kenara uzanır; mobil görseli olan banner'lar `<picture>` ile dar ekranda dikey görseli kullanır.
 *   Tüm slaytlar aynı en-boy oranındaki kutuda `object-fit: cover` ile çizilir (slayt değişince yükseklik oynamaz).
 * - Metin kutusu (beyaz zemin, başlık, metin, turuncu dolu CTA) masaüstü/tablette görselin sol (ya da `contentAlign="right"`
 *   ile sağ) alt köşesine, içerik kapsayıcısı hizasına oturur; mobilde görselin alt kısmına 16px içeriden bindirilir.
 * - Birden çok banner varsa slayt gösterisi olur: önceki/sonraki okları + noktalar (sol/sağ ok tuşları), dokunmatik kaydırma,
 *   otomatik geçiş YOK. Görünmeyen slaytlar `inert` + `aria-hidden` (odaklanamaz), değişiklik kibar canlı bölgeyle duyurulur.
 * - İlk slayt görseli `loading="eager"` + `fetchpriority="high"` + `decoding="auto"` (LCP, ilk karede çizilir).
 *   Diğer slaytların görselleri tarayıcı boşa çıkınca (onNuxtReady) veya kullanıcı o slayda geçince eklenir: yerel
 *   `loading="lazy"` yatay komşu slaytları hemen indirir (mobilde masaüstü görseli dahil ~160 KB) ve yavaş ağda LCP
 *   görseliyle bant genişliği için yarışırdı. Otomatik geçiş olmadığından görünür bir fark oluşmaz.
 * - Başlık düzeyi: `headingLevel=1` → ilk slaytın başlığı sayfanın H1'i olur (diğerleri h2); vars. tüm başlıklar h2;
 *   `headingLevel="none"` → kutudaki başlık bir slogan paragrafı (<p>) olarak çizilir (sayfanın H1'i hero'nun altındaysa).
 */
import { computed, ref, watch } from 'vue'
import type { Banner } from '~/types'

const props = withDefaults(
  defineProps<{
    banners: Banner[]
    /** Slayt başlık düzeyi (1 → yalnız ilk slayt H1; 'none' → başlık etiketi yerine paragraf) */
    headingLevel?: 1 | 2 | 'none'
    /** Metin kutusunun yatay konumu (masaüstü/tablet) */
    contentAlign?: 'left' | 'right'
    /** Bölgenin erişilebilir adı */
    ariaLabel?: string
  }>(),
  { headingLevel: 2, contentAlign: 'left', ariaLabel: 'Öne çıkanlar' },
)

/** Swipe algılama eşiği (px) */
const SWIPE_THRESHOLD = 48

const slides = computed(() => props.banners.filter((banner) => banner.image.trim() !== ''))
const count = computed(() => slides.value.length)
const isCarousel = computed(() => count.value > 1)

const current = ref(0)
/** İlk slayt dışındaki görseller eklenebilir mi? (SSR + hidrasyonda false → yalnız ilk görsel HTML'de) */
const deferredImagesReady = ref(false)
onNuxtReady(() => {
  deferredImagesReady.value = true
})

function showImage(index: number): boolean {
  return index === 0 || index === current.value || deferredImagesReady.value
}
/** Ekran okuyucu duyurusu — yalnız kullanıcı slayt değiştirince dolar (sayfa açılışında okunmaz) */
const liveMessage = ref('')

watch(count, (total) => {
  if (current.value >= total) current.value = 0
})

function headingTag(index: number): 'h1' | 'h2' | 'p' {
  if (props.headingLevel === 'none') return 'p'
  return props.headingLevel === 1 && index === 0 ? 'h1' : 'h2'
}

function goTo(index: number): void {
  const total = count.value
  if (total === 0) return
  const next = ((index % total) + total) % total
  if (next === current.value) return
  current.value = next
  const banner = slides.value[next]
  liveMessage.value = banner ? `${next + 1} / ${total}: ${banner.title}` : ''
}

function prev(): void {
  goTo(current.value - 1)
}

function next(): void {
  goTo(current.value + 1)
}

/** Kontroller odaktayken sol/sağ ok tuşları slayt değiştirir (odak kontrollerde kalır) */
function onControlsKeydown(event: KeyboardEvent): void {
  if (event.key === 'ArrowLeft') {
    event.preventDefault()
    prev()
  } else if (event.key === 'ArrowRight') {
    event.preventDefault()
    next()
  } else if (event.key === 'Home') {
    event.preventDefault()
    goTo(0)
  } else if (event.key === 'End') {
    event.preventDefault()
    goTo(count.value - 1)
  }
}

// ---- Dokunmatik kaydırma (yalnız yatay ve yeterince uzun hareket) ----
let touchStartX = 0
let touchStartY = 0
let tracking = false

function onTouchStart(event: TouchEvent): void {
  const touch = event.touches[0]
  if (!isCarousel.value || !touch || event.touches.length > 1) return
  touchStartX = touch.clientX
  touchStartY = touch.clientY
  tracking = true
}

function onTouchEnd(event: TouchEvent): void {
  if (!tracking) return
  tracking = false
  const touch = event.changedTouches[0]
  if (!touch) return
  const deltaX = touch.clientX - touchStartX
  const deltaY = touch.clientY - touchStartY
  if (Math.abs(deltaX) < SWIPE_THRESHOLD || Math.abs(deltaX) < Math.abs(deltaY) * 1.5) return
  if (deltaX < 0) next()
  else prev()
}
</script>

<template>
  <section
    v-if="count > 0"
    class="hero-banner"
    :class="[`hero-banner--${contentAlign}`, { 'hero-banner--carousel': isCarousel }]"
    :aria-label="ariaLabel"
    :aria-roledescription="isCarousel ? 'carousel' : undefined"
  >
    <div class="hero-banner__viewport" @touchstart.passive="onTouchStart" @touchend.passive="onTouchEnd">
      <div
        v-for="(banner, index) in slides"
        :key="banner.id"
        class="hero-banner__slide"
        :class="{ 'hero-banner__slide--active': index === current }"
        :role="isCarousel ? 'group' : undefined"
        :aria-roledescription="isCarousel ? 'slayt' : undefined"
        :aria-label="isCarousel ? `${index + 1} / ${count}` : undefined"
        :aria-hidden="index === current ? undefined : 'true'"
        :inert="index !== current"
      >
        <picture v-if="showImage(index)" class="hero-banner__media">
          <source v-if="banner.mobileImage" media="(max-width: 719.98px)" :srcset="banner.mobileImage" />
          <img
            class="hero-banner__image"
            :src="banner.image"
            alt=""
            width="1600"
            height="686"
            :loading="index === 0 ? 'eager' : 'lazy'"
            :fetchpriority="index === 0 ? 'high' : 'low'"
            :decoding="index === 0 ? 'auto' : 'async'"
          />
        </picture>

        <div class="hero-banner__overlay">
          <div class="hero-banner__inner">
            <div class="hero-banner__box">
              <component :is="headingTag(index)" class="hero-banner__title">{{ banner.title }}</component>
              <p v-if="banner.text" class="hero-banner__text">{{ banner.text }}</p>
              <BaseButton v-if="banner.ctaLabel && banner.link" :to="banner.link" size="lg" class="hero-banner__cta">
                {{ banner.ctaLabel }}
              </BaseButton>
            </div>
          </div>
        </div>
      </div>
    </div>

    <div v-if="isCarousel" class="hero-banner__controls-wrap">
      <div class="hero-banner__controls" role="group" aria-label="Slayt kontrolleri" @keydown="onControlsKeydown">
        <BaseIconButton
          icon="chevron-left"
          label="Önceki slayt"
          size="sm"
          class="hero-banner__arrow"
          @click="prev"
        />
        <div class="hero-banner__dots">
          <button
            v-for="(banner, index) in slides"
            :key="banner.id"
            type="button"
            class="hero-banner__dot"
            :class="{ 'hero-banner__dot--active': index === current }"
            :aria-label="`${index + 1}. slayt: ${banner.title}`"
            :aria-current="index === current ? 'true' : undefined"
            @click="goTo(index)"
          />
        </div>
        <BaseIconButton
          icon="chevron-right"
          label="Sonraki slayt"
          size="sm"
          class="hero-banner__arrow"
          @click="next"
        />
      </div>
      <p class="visually-hidden" aria-live="polite" aria-atomic="true">{{ liveMessage }}</p>
    </div>
  </section>
</template>

<style scoped>
.hero-banner {
  /* Profilo içerik kapsayıcısı: en fazla 87.5rem, yan boşluk 1 / 2 / 3rem */
  --hero-pad-inline: var(--space-4);

  position: relative;
  width: 100%;
  background: var(--color-surface);
}

/* Slaytlar aynı ızgara hücresinde üst üste: yükseklik sabit, geçiş opaklıkla */
.hero-banner__viewport {
  display: grid;
  overflow: hidden;
}

.hero-banner__slide {
  position: relative;
  grid-area: 1 / 1;
  min-width: 0;
  opacity: 0;
  visibility: hidden;
  transition:
    opacity 450ms ease,
    visibility 0s linear 450ms;
}

.hero-banner__slide--active {
  z-index: 1;
  opacity: 1;
  visibility: visible;
  transition:
    opacity 450ms ease,
    visibility 0s;
}

/* ---- Görsel ---- */
.hero-banner__media {
  display: block;
  width: 100%;
  aspect-ratio: 7 / 10;
  overflow: hidden;
  background: var(--color-surface-alt);
}

.hero-banner__image {
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: center;
}

/* ---- Metin kutusu ---- */
.hero-banner__overlay {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: flex-end;
  pointer-events: none;
}

.hero-banner__inner {
  display: flex;
  width: 100%;
  max-width: 87.5rem;
  margin-inline: auto;
  padding: 0 var(--hero-pad-inline) var(--space-4);
}

.hero-banner--right .hero-banner__inner {
  justify-content: flex-end;
}

.hero-banner__box {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: var(--space-3);
  width: 100%;
  padding: var(--space-6) var(--space-5);
  background: var(--color-surface);
  color: var(--color-text);
  pointer-events: auto;
}

.hero-banner--right .hero-banner__box {
  align-items: flex-end;
  text-align: right;
}

.hero-banner__title {
  font-size: var(--fs-3xl);
  font-weight: var(--fw-semibold);
  line-height: var(--lh-tight);
  overflow-wrap: break-word;
}

.hero-banner__text {
  max-width: 36rem;
  color: var(--color-text);
  font-size: var(--fs-md);
  line-height: var(--lh-normal);
}

/* Profilo hero CTA'sı: mobilde kompakt 32px / 12px kalın (görünmez genişletme ile 44px dokunma alanı),
   tablette 56px, masaüstünde 64px */
.hero-banner .hero-banner__cta {
  --btn-height: 2rem;
  --btn-padding-x: var(--space-4);

  margin-top: var(--space-3);
  padding-block: 0;
  font-size: var(--fs-xs);
  font-weight: var(--fw-bold);
}

.hero-banner .hero-banner__cta::after {
  position: absolute;
  inset: -0.375rem 0;
  content: '';
}

/* ---- Slayt kontrolleri (mobil: görselin altında ortada) ---- */
.hero-banner__controls-wrap {
  display: flex;
  justify-content: center;
  padding: var(--space-2) var(--hero-pad-inline) 0;
}

.hero-banner__controls {
  display: inline-flex;
  align-items: center;
  gap: var(--space-1);
  border-radius: var(--radius-pill);
  background: var(--color-surface);
}

.hero-banner__dots {
  display: flex;
  align-items: center;
}

/* Görünen nokta 10px, dokunma alanı 28×44px */
.hero-banner__dot {
  position: relative;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 1.75rem;
  height: 2.75rem;
  border-radius: var(--radius-pill);
}

.hero-banner__dot::before {
  content: '';
  width: 0.625rem;
  height: 0.625rem;
  border: 1px solid var(--color-accent);
  border-radius: var(--radius-pill);
  background: transparent;
  transition:
    width var(--transition-fast),
    background-color var(--transition-fast),
    border-color var(--transition-fast);
}

.hero-banner__dot--active::before {
  width: 1.5rem;
  border-color: var(--color-primary);
  background: var(--color-primary);
}

@media (hover: hover) {
  .hero-banner__dot:not(.hero-banner__dot--active):hover::before {
    background: var(--color-accent-soft);
  }
}

.hero-banner .hero-banner__arrow {
  color: var(--color-text);
}

/* ---- Tablet ---- */
@media (min-width: 720px) {
  .hero-banner {
    --hero-pad-inline: var(--space-8);
  }

  .hero-banner__media {
    aspect-ratio: 16 / 9;
  }

  .hero-banner__inner {
    padding-bottom: var(--space-8);
  }

  .hero-banner__box {
    width: 28rem;
    max-width: 100%;
    padding: var(--space-6);
  }

  .hero-banner__title {
    font-size: var(--fs-3xl);
  }

  .hero-banner .hero-banner__cta {
    --btn-height: 3.5rem;
    --btn-padding-x: var(--space-8);

    font-size: var(--fs-md);
  }

  .hero-banner .hero-banner__cta::after {
    content: none;
  }

  .hero-banner__controls-wrap {
    position: absolute;
    right: 0;
    bottom: 0;
    left: 0;
    z-index: 2;
    max-width: 87.5rem;
    margin-inline: auto;
    padding: 0 var(--hero-pad-inline) var(--space-8);
    justify-content: flex-end;
    pointer-events: none;
  }

  .hero-banner--right .hero-banner__controls-wrap {
    justify-content: flex-start;
  }

  .hero-banner__controls {
    padding: 0 var(--space-1);
    box-shadow: var(--shadow-md);
    pointer-events: auto;
  }
}

/* ---- Masaüstü ---- */
@media (min-width: 1200px) {
  .hero-banner {
    --hero-pad-inline: var(--space-12);
  }

  .hero-banner__media {
    aspect-ratio: 15 / 7;
    max-height: 45rem;
  }

  .hero-banner__inner {
    padding-bottom: var(--space-12);
  }

  /* Profilo: 720px genişliğinde kutu */
  .hero-banner__box {
    width: 45rem;
    padding: var(--space-8) var(--space-6);
  }

  .hero-banner__title {
    font-size: var(--fs-5xl);
  }

  .hero-banner__text {
    max-width: none;
    font-size: var(--fs-lg);
  }

  .hero-banner .hero-banner__cta {
    --btn-height: 4rem;

    margin-top: var(--space-6);
  }

  .hero-banner__controls-wrap {
    padding-bottom: var(--space-12);
  }
}

@media (prefers-reduced-motion: reduce) {
  .hero-banner__slide,
  .hero-banner__slide--active {
    transition: none;
  }
}
</style>
