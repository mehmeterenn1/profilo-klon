<script setup lang="ts">
/**
 * CampaignCard — kampanya kartı.
 * - `layout="card"` (vars.): dikey kart — "Öne Çıkan Yenilikler" slider'ı ve liste ızgaraları. Görsel, rozetler, başlık,
 *   3 satırlık özet, "Son gün: 31 Aralık 2026", turuncu çerçeveli 32px "Hemen Keşfet" (kartın dibine hizalı).
 *   Rozetler görselin üstüne bindirilmez: kampanya görsellerindeki fiyat/logo yazılarını örtmesinler diye metin bloğundadır.
 * - `layout="row" | "row-reverse"`: kampanyalar sayfasındaki dönüşümlü satırlar — tablet/masaüstünde 2 sütun
 *   (görsel | metin, ters düzende metin | görsel), mobilde dikey.
 * - `isActive === false` → gri "Sona erdi" rozeti, soluk görsel ve "İncele" butonu.
 * Başlık düzeyi düzene göre seçilir: kart (bölüm altında) h3, satır (sayfa H1'i altında) h2.
 * Görsel oranı 4:3'tür: kampanya görselleri 4:3 hazırlanmıştır ve fiyat/ürün kodu yazıları kenarlara yakındır (kırpılmasın).
 */
import { computed, useId } from 'vue'
import type { Campaign } from '~/types'
import { formatLongDate } from '~/utils/format'

const props = withDefaults(
  defineProps<{
    campaign: Campaign
    layout?: 'card' | 'row' | 'row-reverse'
  }>(),
  { layout: 'card' },
)

const titleId = useId()

const detailUrl = computed(() => `/campaigns/${encodeURIComponent(props.campaign.slug)}`)
const isRow = computed(() => props.layout !== 'card')
const headingTag = computed(() => (isRow.value ? 'h2' : 'h3'))
const ctaLabel = computed(() => (props.campaign.isActive ? props.campaign.ctaLabel.trim() || 'Hemen Keşfet' : 'İncele'))

/**
 * "2026-12-31" biçimindeki tarih `new Date()` ile UTC gece yarısı olarak ayrıştırılır; sunucu ile tarayıcının saat
 * dilimi farklıysa gün kayabilir (hidrasyon uyumsuzluğu). Yalnız tarih içeren değer yerel öğle saati olarak yorumlanır.
 */
function toLocalNoon(value: string): string {
  return /^\d{4}-\d{2}-\d{2}$/.test(value) ? `${value}T12:00:00` : value
}

const endDateText = computed(() => formatLongDate(toLocalNoon(props.campaign.endDate)))
</script>

<template>
  <article
    class="campaign-card"
    :class="[`campaign-card--${layout}`, { 'campaign-card--row-layout': isRow, 'campaign-card--ended': !campaign.isActive }]"
    :aria-labelledby="titleId"
  >
    <div class="campaign-card__media">
      <NuxtLink :to="detailUrl" class="campaign-card__image-link" tabindex="-1" aria-hidden="true">
        <BaseImage class="campaign-card__image" :src="campaign.image" :alt="campaign.title" ratio="4/3" fit="cover" />
      </NuxtLink>
    </div>

    <div class="campaign-card__body">
      <ul v-if="!campaign.isActive || campaign.badge" class="campaign-card__badges" aria-label="Kampanya etiketleri">
        <li v-if="!campaign.isActive">
          <BaseBadge variant="grey">Sona erdi</BaseBadge>
        </li>
        <li v-if="campaign.badge">
          <BaseBadge variant="orange">{{ campaign.badge }}</BaseBadge>
        </li>
      </ul>
      <component :is="headingTag" :id="titleId" class="campaign-card__title">{{ campaign.title }}</component>
      <p class="campaign-card__summary">{{ campaign.summary }}</p>
      <p v-if="endDateText" class="campaign-card__date">
        <BaseIcon name="calendar" :size="16" />
        <span>
          {{ campaign.isActive ? 'Son gün' : 'Bitiş tarihi' }}:
          <time :datetime="campaign.endDate">{{ endDateText }}</time>
        </span>
      </p>
      <BaseButton
        class="campaign-card__cta"
        :to="detailUrl"
        variant="outline"
        size="sm"
        :aria-label="`${ctaLabel}: ${campaign.title}`"
      >
        {{ ctaLabel }}
      </BaseButton>
    </div>
  </article>
</template>

<style scoped>
.campaign-card {
  display: flex;
  flex-direction: column;
  height: 100%;
  min-width: 0;
  color: var(--color-text);
}

/* ---- Görsel ---- */
.campaign-card__media {
  flex-shrink: 0;
  overflow: hidden;
  border-radius: var(--radius-md);
  background: var(--color-surface-alt);
}

.campaign-card__image-link {
  display: block;
}

.campaign-card__image {
  transition:
    transform var(--transition),
    filter var(--transition);
}

@media (hover: hover) {
  .campaign-card__image-link:hover .campaign-card__image {
    transform: scale(1.03);
  }
}

.campaign-card--ended .campaign-card__image {
  filter: grayscale(0.7);
}

/* ---- Metin ---- */
.campaign-card__body {
  display: flex;
  flex: 1;
  flex-direction: column;
  align-items: flex-start;
  gap: var(--space-2);
  min-width: 0;
  padding-top: var(--space-4);
}

.campaign-card__badges {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-1);
}

.campaign-card__badges > li {
  display: flex;
  max-width: 100%;
}

.campaign-card__title {
  font-size: var(--fs-lg);
  font-weight: var(--fw-semibold);
  line-height: var(--lh-tight);
  overflow-wrap: break-word;
}

.campaign-card__summary {
  display: -webkit-box;
  overflow: hidden;
  color: var(--color-text-secondary);
  font-size: var(--fs-sm);
  line-height: var(--lh-normal);
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 3;
  line-clamp: 3;
}

.campaign-card__date {
  display: inline-flex;
  align-items: center;
  gap: var(--space-2);
  color: var(--color-text-secondary);
  font-size: var(--fs-xs);
  line-height: var(--lh-tight);
}

.campaign-card__date time {
  color: var(--color-text);
  font-weight: var(--fw-semibold);
}

/* Buton kartın dibine hizalanır (slider'da yan yana kartların butonları aynı hizada); metinle arasında en az 16px kalır */
.campaign-card__summary,
.campaign-card__date {
  margin-bottom: var(--space-2);
}

.campaign-card__summary:has(+ .campaign-card__date) {
  margin-bottom: 0;
}

/* Profilo ikincil CTA: 32px yükseklik, 12px kalın metin; görünmez genişletme ile 44px dokunma alanı */
.campaign-card .campaign-card__cta {
  --btn-height: 2rem;
  --btn-padding-x: var(--space-4);

  margin-top: auto;
  padding-block: 0;
  font-size: var(--fs-xs);
  font-weight: var(--fw-bold);
}

.campaign-card .campaign-card__cta::after {
  position: absolute;
  inset: -0.375rem 0;
  content: '';
}

/* ---- Satır düzeni (kampanyalar sayfası) ---- */
.campaign-card--row-layout {
  height: auto;
}

.campaign-card--row-layout .campaign-card__summary {
  display: block;
  font-size: var(--fs-md);
}

.campaign-card--row-layout .campaign-card__date {
  font-size: var(--fs-sm);
}

.campaign-card--row-layout .campaign-card__cta {
  margin-top: var(--space-2);
}

@media (min-width: 720px) {
  .campaign-card--row-layout {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    align-items: center;
    gap: var(--space-8);
  }

  .campaign-card--row-reverse .campaign-card__media {
    order: 2;
  }

  .campaign-card--row-layout .campaign-card__body {
    gap: var(--space-3);
    padding-top: 0;
  }

  .campaign-card--row-layout .campaign-card__title {
    font-size: var(--fs-xl);
  }
}

@media (min-width: 1200px) {
  .campaign-card--row-layout {
    gap: var(--space-12);
  }

  .campaign-card--row-layout .campaign-card__title {
    font-size: var(--fs-2xl);
  }
}
</style>
