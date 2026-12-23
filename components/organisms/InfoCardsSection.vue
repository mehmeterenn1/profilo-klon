<script setup lang="ts">
/**
 * InfoCardsSection — Profilo'nun sayfa sonlarındaki 4 bilgi kartı
 * (Müşteri Hizmetleri, Tüm Ürünler, Kampanyalar, Yetkili Satıcılar).
 *
 * - Kartlar `InfoCard`; Profilo görünümünde açık mavi-gri (`--color-surface-alt`) zeminli, ortalı içerik,
 *   turuncu çerçeveli "Ayrıntılı Bilgi" düğmesi. Kartın tamamı tıklanabilir (InfoCard genişletilmiş bağlantısı).
 * - Izgara: mobil 1, tablet 2, masaüstü 4 sütun.
 * - `variant="compact"`: daha küçük iç boşluk ve başlıklar (boş sepet, 404 gibi sayfa altı kullanımları için).
 * - `title` verilirse görünür bölüm başlığı (`SectionHeader`) çizilir; verilmezse bölüm görünmez bir h2 ile adlandırılır.
 */
import { computed } from 'vue'
import type { IconName } from '~/utils/icons'

const props = withDefaults(
  defineProps<{
    variant?: 'default' | 'compact'
    title?: string
  }>(),
  { variant: 'default', title: undefined },
)

interface InfoCardItem {
  icon: IconName
  title: string
  text: string
  to: string
}

const FALLBACK_LABEL = 'Size nasıl yardımcı olabiliriz?'

/** Telefon numarası satır sonunda bölünmesin (bölünmez boşluk) */
const PHONE_TEXT = CUSTOMER_SERVICE_PHONE.replace(/ /g, '\u00A0')

const cards: readonly InfoCardItem[] = [
  {
    icon: 'message',
    title: 'Müşteri Hizmetleri',
    text: `Ürün, sipariş ve servis sorularınız için ${PHONE_TEXT} numaralı çağrı merkezimiz her gün yanınızda.`,
    to: '/customer-service',
  },
  {
    icon: 'grid',
    title: 'Tüm Ürünler',
    text: 'Beyaz eşyadan küçük ev aletlerine tüm Profilo ürünlerini tek sayfada inceleyin ve karşılaştırın.',
    to: '/products',
  },
  {
    icon: 'tag',
    title: 'Kampanyalar',
    text: 'Güncel fırsatları ve size özel indirimleri kaçırmamak için kampanyalarımıza göz atın.',
    to: '/campaigns',
  },
  {
    icon: 'map-pin',
    title: 'Yetkili Satıcılar',
    text: 'Şehir ve ilçeye göre arama yaparak size en yakın Profilo yetkili satıcısını kolayca bulun.',
    to: '/stores',
  },
]

const label = computed(() => props.title?.trim() || FALLBACK_LABEL)
</script>

<template>
  <section class="info-cards" :class="`info-cards--${variant}`" :aria-label="label">
    <SectionHeader v-if="title" :title="title" />
    <h2 v-else class="visually-hidden">{{ label }}</h2>
    <ul class="info-cards__grid">
      <li v-for="card in cards" :key="card.to" class="info-cards__item">
        <InfoCard class="info-cards__card" :icon="card.icon" :title="card.title" :text="card.text" :to="card.to" />
      </li>
    </ul>
  </section>
</template>

<style scoped>
.info-cards {
  min-width: 0;
}

.info-cards__grid {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: var(--space-4);
}

.info-cards__item {
  display: flex;
  min-width: 0;
}

/* ---- Profilo bilgi kartı görünümü ---- */
.info-cards .info-cards__card {
  flex: 1;
  align-items: center;
  gap: var(--space-3);
  padding: var(--space-6) var(--space-5);
  background: var(--color-surface-alt);
  text-align: center;
}

.info-cards .info-cards__card :deep(.info-card__icon) {
  margin-bottom: 0;
  color: var(--color-text);
}

.info-cards .info-cards__card :deep(.info-card__title) {
  font-size: var(--fs-xl);
}

.info-cards .info-cards__card :deep(.info-card__text) {
  max-width: 22rem;
}

/* "Ayrıntılı Bilgi": turuncu çerçeveli düğme görünümü (bağlantı yine tüm kartı kaplar) */
.info-cards .info-cards__card :deep(.info-card__link) {
  justify-content: center;
  min-height: 3rem;
  margin-top: auto;
  padding: var(--space-2) var(--space-6);
  border: 1px solid var(--color-primary-strong);
  border-radius: var(--radius-sm);
  color: var(--color-primary-strong);
  font-size: var(--fs-sm);
  transition:
    background-color var(--transition-fast),
    border-color var(--transition-fast),
    color var(--transition-fast);
}

.info-cards .info-cards__card :deep(.info-card__link:focus-visible) {
  box-shadow: var(--focus-ring);
}

.info-cards .info-cards__card :deep(.info-card__chevron) {
  display: none;
}

/* Metin ile düğme arasında en az 8px */
.info-cards .info-cards__card :deep(.info-card__text) {
  margin-bottom: var(--space-2);
}

@media (hover: hover) {
  .info-cards .info-cards__card:hover :deep(.info-card__link) {
    border-color: var(--color-primary-dark);
    background: var(--color-primary-soft);
    color: var(--color-primary-dark);
    text-decoration: none;
  }
}

/* ---- Kompakt ---- */
.info-cards.info-cards--compact .info-cards__grid {
  gap: var(--space-3);
}

.info-cards.info-cards--compact .info-cards__card {
  gap: var(--space-2);
  padding: var(--space-5) var(--space-4);
}

.info-cards.info-cards--compact .info-cards__card :deep(.info-card__title) {
  font-size: var(--fs-lg);
}

@media (min-width: 720px) {
  .info-cards__grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: var(--space-5);
  }

  .info-cards .info-cards__card {
    padding: var(--space-8) var(--space-6) var(--space-6);
  }
}

@media (min-width: 1200px) {
  .info-cards__grid {
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: var(--space-6);
  }

  .info-cards.info-cards--compact .info-cards__grid {
    gap: var(--space-4);
  }

  .info-cards.info-cards--compact .info-cards__card {
    padding: var(--space-6) var(--space-4) var(--space-5);
  }
}
</style>
