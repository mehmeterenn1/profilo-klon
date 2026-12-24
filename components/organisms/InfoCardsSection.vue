<script setup lang="ts">
/**
 * InfoCardsSection — Profilo'nun sayfa sonlarındaki 4 bilgi kartı
 * (Müşteri Hizmetleri, Tüm Ürünler, Kampanyalar, Yetkili Satıcılar).
 *
 * - Kartlar `InfoCard`; Profilo görünümünde açık mavi-gri (`--color-surface-alt`) zeminli, ortalı içerik,
 *   turuncu çerçeveli 48px "Ayrıntılı Bilgi" düğmesi. Kartın tamamı tıklanabilir (InfoCard genişletilmiş bağlantısı).
 *   Ölçüler Profilo'daki gibi her genişlikte aynıdır: 24 / 16px iç boşluk, ikon-başlık-metin arası 12px, metin ile
 *   düğme arası 24px, başlık 24 / 32px, metin 14 / 20px (metin renginin %80'i, genişlik sınırı yok), düğme etiketi
 *   14 / 20px. Kartın kendisi üzerine gelince gölgelenmez; yalnız düğme vurgulanır.
 * - İkonlar Profilo sırasıyla ve oranlarıyla: sohbet balonları, küre, kişi, konum — 32px, 2 birim çizgi
 *   (`messages`, `globe`, `person`, `location`; 24 birimlik alanı Profilo ikonları gibi doldurur).
 * - Metinler Profilo'dakilere yakın uzunluktadır (yeniden yazılmıştır): satır sayıları ve kart yükseklikleri her
 *   genişlikte Profilo ile aynı kalır (ör. 375'te 250 / 250 / 250 / 230px).
 * - Izgara: mobil 1, tablet 2, masaüstü 4 sütun; aralık 16px, ≥1200 24px.
 * - `padded`: Profilo'da bölüm kendi şeridi olarak (ana sayfa, kampanyalar, sepet ve yetkili satıcılar sayfaları)
 *   üstte ve altta 48 / 64 / 80px boşlukla çizilir (mobil / ≥720 / ≥1200). Vars. kapalıdır (ör. info layout kendi
 *   boşluğunu verir). Sayfa genişlik sınırını kendi kapsayıcı sınıfıyla verir (`class="…__container" padded`).
 * - `title` verilirse görünür bölüm başlığı (`SectionHeader`) çizilir; verilmezse bölüm görünmez bir h2 ile adlandırılır.
 */
import { computed } from 'vue'
import type { IconName } from '~/utils/icons'

const props = withDefaults(
  defineProps<{
    title?: string
    /** Profilo şerit boşluğu: üstte ve altta 48 / 64 / 80px (mobil / ≥720 / ≥1200) */
    padded?: boolean
  }>(),
  { title: undefined, padded: false },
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
    icon: 'messages',
    title: 'Müşteri Hizmetleri',
    text: `Ürün, sipariş ve servis sorularınız için ${PHONE_TEXT} numaralı çağrı merkezimiz her gün yanınızda.`,
    to: '/customer-service',
  },
  {
    icon: 'globe',
    title: 'Tüm Ürünler',
    text: 'Beyaz eşyadan küçük ev aletlerine tüm Profilo ürünlerini yakından inceleyin.',
    to: '/products',
  },
  {
    icon: 'person',
    title: 'Kampanyalar',
    text: 'Size özel fırsatları ve indirimli ürünleri hemen keşfedin.',
    to: '/campaigns',
  },
  {
    icon: 'location',
    title: 'Yetkili Satıcılar',
    text: 'Bölgenizdeki yetkili satıcıları kolayca bulun.',
    to: '/stores',
  },
]

const label = computed(() => props.title?.trim() || FALLBACK_LABEL)
</script>

<template>
  <section class="info-cards" :class="{ 'info-cards--padded': padded }" :aria-label="label">
    <SectionHeader v-if="title" :title="title" />
    <h2 v-else class="visually-hidden">{{ label }}</h2>
    <ul class="info-cards__grid">
      <li v-for="card in cards" :key="card.to" class="info-cards__item">
        <InfoCard
          class="info-cards__card"
          :icon="card.icon"
          :title="card.title"
          :text="card.text"
          :to="card.to"
          :icon-stroke-width="2"
        />
      </li>
    </ul>
  </section>
</template>

<style scoped>
.info-cards {
  min-width: 0;
}

/* Profilo şeridi: üstte ve altta 48 / 64 / 80px */
.info-cards--padded {
  padding-block: var(--space-12);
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

/* ---- Profilo bilgi kartı görünümü (her genişlikte aynı) ---- */
.info-cards .info-cards__card {
  flex: 1;
  align-items: center;
  gap: var(--space-3);
  padding: var(--space-6) var(--space-4);
  border: 1px solid transparent;
  background: var(--color-surface-alt);
  text-align: center;
}

.info-cards .info-cards__card :deep(.info-card__icon) {
  margin-bottom: 0;
  color: var(--color-text);
}

.info-cards .info-cards__card :deep(.info-card__title) {
  font-size: var(--fs-xl);
  line-height: 2rem;
}

.info-cards .info-cards__card :deep(.info-card__text) {
  color: color-mix(in srgb, var(--color-text) 80%, transparent);
  line-height: 1.25rem;
}

/* "Ayrıntılı Bilgi": turuncu çerçeveli düğme görünümü (bağlantı yine tüm kartı kaplar) */
.info-cards .info-cards__card :deep(.info-card__link) {
  justify-content: center;
  gap: 0.375rem;
  min-height: 3rem;
  margin-top: auto;
  padding: 0 var(--space-6);
  border: 1px solid var(--color-primary-strong);
  border-radius: var(--radius-sm);
  color: var(--color-primary-strong);
  font-size: var(--fs-sm);
  line-height: 1.25rem;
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

/* Metin ile düğme arasında en az 24px (12px gap + 12px) */
.info-cards .info-cards__card :deep(.info-card__text) {
  margin-bottom: var(--space-3);
}

/* Profilo kartı üzerine gelince gölgelenmez; yalnız düğme vurgulanır */
@media (hover: hover) {
  .info-cards .info-cards__card:hover {
    box-shadow: none;
  }

  .info-cards .info-cards__card:hover :deep(.info-card__link) {
    border-color: var(--color-primary-dark);
    background: var(--color-primary-soft);
    color: var(--color-primary-dark);
    text-decoration: none;
  }
}

@media (min-width: 720px) {
  .info-cards--padded {
    padding-block: var(--space-16);
  }

  .info-cards__grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (min-width: 1200px) {
  .info-cards--padded {
    padding-block: var(--space-20);
  }

  .info-cards__grid {
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: var(--space-6);
  }
}
</style>
