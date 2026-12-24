<script setup lang="ts">
/**
 * InfoCard — Profilo bilgi kartı (Müşteri Hizmetleri, Tüm Ürünler, Kampanyalar, Yetkili Satıcılar ...).
 * Beyaz kart: turuncu ikon (2rem; akışkan köklü sayfalarda kökle ölçeklenir), yarı kalın başlık, açıklama ve altta mavi "Ayrıntılı Bilgi" + chevron bağlantısı.
 * Bağlantı "genişletilmiş bağlantı" olarak kartın tamamını kaplar (tamamı tıklanabilir); klavye odağında halka kartı çevreler.
 * Başlık h3'tür (InfoCardsSection bölüm başlığının altında).
 * `samePage`: bağlantı bulunulan sayfadaki bir bölüme gidiyorsa (yalnız sorgu/çapa farkı) `aria-current` bastırılır —
 * vue-router tam eşleşmede sorguyu ve çapayı yok saydığı için aksi hâlde ekran okuyucu "geçerli sayfa" der.
 * `iconStrokeWidth`: ikon çizgi kalınlığı (24 birimlik alanda; vars. 1.5). Profilo sayfa sonu bilgi kartları 2 kullanır.
 */
import { useId } from 'vue'
import type { IconName } from '~/utils/icons'

withDefaults(
  defineProps<{
    icon: IconName
    title: string
    text: string
    to: string
    linkLabel?: string
    samePage?: boolean
    iconStrokeWidth?: number
  }>(),
  { linkLabel: 'Ayrıntılı Bilgi', samePage: false, iconStrokeWidth: 1.5 },
)

const titleId = useId()
</script>

<template>
  <article class="info-card" :aria-labelledby="titleId">
    <BaseIcon class="info-card__icon" :name="icon" size="2rem" :stroke-width="iconStrokeWidth" />
    <h3 :id="titleId" class="info-card__title">{{ title }}</h3>
    <p class="info-card__text">{{ text }}</p>
    <NuxtLink :to="to" class="info-card__link" v-bind="samePage ? { 'aria-current': 'false' } : {}">
      <span>{{ linkLabel }}<span class="visually-hidden">: {{ title }}</span></span>
      <BaseIcon class="info-card__chevron" name="chevron-right" size="1.125rem" />
    </NuxtLink>
  </article>
</template>

<style scoped>
.info-card {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: var(--space-2);
  height: 100%;
  min-width: 0;
  padding: var(--space-6) var(--space-5) var(--space-5);
  border-radius: var(--radius-sm);
  background: var(--color-surface);
  color: var(--color-text);
  transition: box-shadow var(--transition);
}

.info-card__icon {
  margin-bottom: var(--space-2);
  color: var(--color-primary);
}

.info-card__title {
  font-size: var(--fs-lg);
  font-weight: var(--fw-semibold);
  line-height: var(--lh-tight);
  overflow-wrap: break-word;
}

.info-card__text {
  color: var(--color-text-secondary);
  font-size: var(--fs-sm);
  line-height: var(--lh-normal);
}

.info-card__link {
  display: inline-flex;
  align-items: center;
  gap: var(--space-1);
  min-height: 2.75rem;
  margin-top: auto;
  color: var(--color-brand);
  font-size: var(--fs-md);
  font-weight: var(--fw-semibold);
  line-height: var(--lh-tight);
}

/* Genişletilmiş bağlantı: tıklama alanı tüm kart */
.info-card__link::after {
  content: '';
  position: absolute;
  inset: 0;
  border-radius: var(--radius-sm);
}

.info-card__link:focus-visible {
  box-shadow: none;
}

.info-card__link:focus-visible::after {
  box-shadow: var(--focus-ring);
}

.info-card__chevron {
  transition: transform var(--transition-fast);
}

@media (hover: hover) {
  .info-card:hover {
    box-shadow: var(--shadow-md);
  }

  .info-card:hover .info-card__link {
    color: var(--color-brand-dark);
    text-decoration: underline;
    text-underline-offset: 0.2em;
  }

  .info-card:hover .info-card__chevron {
    transform: translateX(3px);
  }
}

@media (min-width: 1200px) {
  .info-card {
    padding: var(--space-8) var(--space-6) var(--space-6);
  }
}
</style>
