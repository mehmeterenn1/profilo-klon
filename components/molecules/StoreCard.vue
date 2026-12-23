<script setup lang="ts">
/**
 * StoreCard — yetkili satıcı (mağaza) kartı.
 * Mağaza adı + ilçe / şehir, adres, telefon (tel: bağlantısı), çalışma saatleri, hizmet etiketleri (BaseTag)
 * ve "Yol tarifi" (Google Haritalar arama bağlantısı, yeni sekmede). Mağaza verileri kurgusaldır (eğitim amaçlı klon).
 */
import { computed, useId } from 'vue'
import type { DealerStore } from '~/types'

const props = defineProps<{
  store: DealerStore
}>()

const titleId = useId()

const location = computed(() =>
  [props.store.district, props.store.city]
    .map((part) => part.trim())
    .filter(Boolean)
    .join(' / '),
)
/** "0(212) 000 00 11" → "tel:02120000011" */
const phoneHref = computed(() => {
  const digits = props.store.phone.replace(/[^\d+]/g, '')
  return digits ? `tel:${digits}` : ''
})
const directionsUrl = computed(() => {
  const query = [props.store.name, props.store.address, props.store.city].filter(Boolean).join(', ')
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`
})
</script>

<template>
  <article class="store-card" :aria-labelledby="titleId">
    <header class="store-card__header">
      <span class="store-card__icon" aria-hidden="true">
        <BaseIcon name="store" :size="22" />
      </span>
      <div class="store-card__heading">
        <h3 :id="titleId" class="store-card__name">{{ store.name }}</h3>
        <p v-if="location" class="store-card__location">{{ location }}</p>
      </div>
    </header>

    <dl class="store-card__details">
      <div class="store-card__detail">
        <dt class="store-card__term">
          <BaseIcon name="map-pin" :size="18" />
          <span class="visually-hidden">Adres</span>
        </dt>
        <dd class="store-card__value">{{ store.address }}</dd>
      </div>
      <div v-if="store.phone" class="store-card__detail">
        <dt class="store-card__term">
          <BaseIcon name="phone" :size="18" />
          <span class="visually-hidden">Telefon</span>
        </dt>
        <dd class="store-card__value">
          <a v-if="phoneHref" :href="phoneHref" class="store-card__phone">{{ store.phone }}</a>
          <template v-else>{{ store.phone }}</template>
        </dd>
      </div>
      <div v-if="store.hours" class="store-card__detail">
        <dt class="store-card__term">
          <BaseIcon name="clock" :size="18" />
          <span class="visually-hidden">Çalışma saatleri</span>
        </dt>
        <dd class="store-card__value">{{ store.hours }}</dd>
      </div>
    </dl>

    <ul v-if="store.services.length" class="store-card__services" aria-label="Hizmetler">
      <li v-for="service in store.services" :key="service">
        <BaseTag :label="service" size="sm" />
      </li>
    </ul>

    <BaseButton
      class="store-card__directions"
      :href="directionsUrl"
      target="_blank"
      rel="noopener noreferrer"
      variant="outline"
      icon-left="map-pin"
      icon-right="external-link"
    >
      Yol tarifi<span class="visually-hidden">: {{ store.name }} (yeni sekmede açılır)</span>
    </BaseButton>
  </article>
</template>

<style scoped>
.store-card {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
  height: 100%;
  min-width: 0;
  padding: var(--space-5);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-sm);
  background: var(--color-surface);
  color: var(--color-text);
  transition: box-shadow var(--transition);
}

@media (hover: hover) {
  .store-card:hover {
    box-shadow: var(--shadow-sm);
  }
}

.store-card__header {
  display: flex;
  align-items: flex-start;
  gap: var(--space-3);
}

.store-card__icon {
  display: inline-flex;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
  width: 2.75rem;
  height: 2.75rem;
  border-radius: 50%;
  background: var(--color-surface-alt);
  color: var(--color-brand);
}

.store-card__heading {
  display: flex;
  flex-direction: column;
  gap: var(--space-1);
  min-width: 0;
}

.store-card__name {
  font-size: var(--fs-lg);
  font-weight: var(--fw-semibold);
  line-height: var(--lh-tight);
  overflow-wrap: break-word;
}

.store-card__location {
  color: var(--color-text-secondary);
  font-size: var(--fs-sm);
  font-weight: var(--fw-semibold);
  line-height: var(--lh-tight);
}

/* ---- Adres, telefon, saatler ---- */
.store-card__details {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
  margin: 0;
}

.store-card__detail {
  display: flex;
  align-items: flex-start;
  gap: var(--space-2);
  font-size: var(--fs-sm);
  line-height: var(--lh-normal);
}

.store-card__term {
  display: inline-flex;
  flex-shrink: 0;
  padding-top: 0.125rem;
  color: var(--color-text-secondary);
}

.store-card__value {
  min-width: 0;
  margin: 0;
  overflow-wrap: anywhere;
}

.store-card__phone {
  color: var(--color-brand);
  font-weight: var(--fw-semibold);
  text-decoration: underline;
  text-underline-offset: 0.2em;
}

@media (hover: hover) {
  .store-card__phone:hover {
    color: var(--color-brand-dark);
  }
}

/* ---- Hizmetler + yol tarifi ---- */
.store-card__services {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-2);
}

/* Mobilde tam genişlik, tablet/masaüstünde içerik genişliğinde; kart ızgarasında hep en altta */
.store-card .store-card__directions {
  align-self: stretch;
  margin-top: auto;
}

@media (min-width: 720px) {
  .store-card .store-card__directions {
    align-self: flex-start;
  }
}
</style>
