<script setup lang="ts">
/**
 * CampaignCard — kampanya kartı.
 * - `layout="card"` (vars.): dikey kart — "Öne Çıkan Yenilikler" slider'ı ve liste ızgaraları. Görsel, rozetler, başlık,
 *   3 satırlık özet, "Son gün: 31 Aralık 2026", turuncu çerçeveli "Hemen Keşfet" (kartın dibine hizalı). CTA Profilo'daki
 *   gibi BaseButton `sm-md-wide`: 1600px altında S (32px, 12 / 16px), ≥1600 M (48px, 14 / 20px) — iki düzende de.
 *   Rozetler görselin üstüne bindirilmez: kampanya görsellerindeki fiyat/logo yazılarını örtmesinler diye metin bloğundadır.
 * - `layout="row" | "row-reverse"`: kampanyalar sayfasındaki dönüşümlü satırlar (Profilo "editorial teaser") — kenarlıklı
 *   kutu; tablet/masaüstünde 2 eşit sütun (görsel | metin, ters düzende metin | görsel), mobilde dikey. Metin alanının
 *   tamamı CTA bağlantısıdır (üzerine gelince açık gri zemin + vurgulu CTA); görsel üzerine gelince yakınlaşmaz.
 * - `campaign.ctaLabel === null` → düğme çizilmez (Profilo'daki düğmesiz kampanya kartları). Kart yine kampanya sayfasına
 *   gider: bağlantı başlıktadır (klavyeyle odaklanır), görünmez katmanı metin alanının tamamını kaplar; odak halkası
 *   metin alanının iç kenarında çizilir.
 * - `isActive === false` → gri "Sona erdi" rozeti, soluk görsel ve "İncele" butonu (etiketten bağımsız).
 * - `showBadges` / `showDate` (vars. true): etiket çipleri ve "Son gün" satırı kapatılabilir (Profilo ana sayfa slider'ında
 *   ikisi de yok); kapalıyken DOM'a hiç yazılmaz.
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
    showBadges?: boolean
    showDate?: boolean
  }>(),
  { layout: 'card', showBadges: true, showDate: true },
)

const titleId = useId()

const detailUrl = computed(() => `/campaigns/${encodeURIComponent(props.campaign.slug)}`)
const isRow = computed(() => props.layout !== 'card')
const headingTag = computed(() => (isRow.value ? 'h2' : 'h3'))
/** Düğme etiketi; null → düğmesiz kart (bağlantı başlıkta) */
const ctaLabel = computed<string | null>(() =>
  props.campaign.isActive ? props.campaign.ctaLabel?.trim() || null : 'İncele',
)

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
      <ul v-if="showBadges && (!campaign.isActive || campaign.badge)" class="campaign-card__badges" aria-label="Kampanya etiketleri">
        <li v-if="!campaign.isActive">
          <BaseBadge variant="grey">Sona erdi</BaseBadge>
        </li>
        <li v-if="campaign.badge">
          <BaseBadge variant="orange">{{ campaign.badge }}</BaseBadge>
        </li>
      </ul>
      <component :is="headingTag" :id="titleId" class="campaign-card__title">
        <NuxtLink v-if="!ctaLabel" :to="detailUrl" class="campaign-card__title-link">{{ campaign.title }}</NuxtLink>
        <template v-else>{{ campaign.title }}</template>
      </component>
      <p class="campaign-card__summary">{{ campaign.summary }}</p>
      <p v-if="showDate && endDateText" class="campaign-card__date">
        <BaseIcon name="calendar" :size="16" />
        <span>
          {{ campaign.isActive ? 'Son gün' : 'Bitiş tarihi' }}:
          <time :datetime="campaign.endDate">{{ endDateText }}</time>
        </span>
      </p>
      <BaseButton
        v-if="ctaLabel"
        class="campaign-card__cta"
        :to="detailUrl"
        variant="outline"
        size="sm-md-wide"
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

/* Profilo'da kampanya görseli üzerine gelince yakınlaşmaz */
.campaign-card__image {
  transition: filter var(--transition);
}

.campaign-card--ended .campaign-card__image {
  filter: grayscale(0.7);
}

/* ---- Metin ---- (konumlu: başlık bağlantısının görünmez katmanı bu alanı kaplar) */
.campaign-card__body {
  position: relative;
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

/* Düğmesiz kart: bağlantı başlıktadır; görünmez katmanı metin alanının tamamını tıklanır yapar */
.campaign-card__title-link {
  color: inherit;
  text-decoration: none;
}

.campaign-card__title-link::after {
  position: absolute;
  inset: 0;
  content: '';
}

/* Odak halkası satır içi bağlantıda değil, metin alanının iç kenarında (kart taşmayı kırptığı için içe doğru);
   forced-colors modunda main.css'teki sistem çerçevesi bağlantının kendisinde görünür */
.campaign-card__title-link:focus-visible {
  outline: none;
  box-shadow: none;
}

.campaign-card__title-link:focus-visible::after {
  box-shadow:
    inset 0 0 0 2px var(--color-brand),
    inset 0 0 0 4px var(--color-surface);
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

/* Buton kartın dibine hizalanır (slider'da yan yana kartların butonları aynı hizada); metinle arasında en az 16px kalır.
   Düğmesiz kartta son satırın altına boşluk eklenmez */
.campaign-card__summary:not(:last-child),
.campaign-card__date:not(:last-child) {
  margin-bottom: var(--space-2);
}

.campaign-card__summary:has(+ .campaign-card__date) {
  margin-bottom: 0;
}

/* Profilo küçük çerçeveli düğmesi (BaseButton `sm-md-wide`: 1600px altında S 32px); görünmez genişletme ile 44px
   dokunma alanı */
.campaign-card .campaign-card__cta {
  margin-top: auto;
}

.campaign-card .campaign-card__cta::after {
  position: absolute;
  inset: -0.375rem 0;
  content: '';
}

/*
 * CTA'nın ::after'ı metin alanının tamamını kaplayabilir (satır düzeni, ana sayfa slider'ı). Basılıyken düğmeye
 * transform verilirse düğme ::after için kapsayıcı blok olur, tıklama alanı düğmeye küçülür ve fare bırakıldığında
 * tıklama bağlantıya ulaşmaz. Bu yüzden basılı durumda ölçekleme yapılmaz (renk değişimi kalır).
 */
.campaign-card .campaign-card__body .campaign-card__cta:active {
  transform: none;
}

/*
 * ---- Satır düzeni (kampanyalar sayfası, Profilo "editorial teaser") ----
 * Kenarlıklı kutu (1px %70 açık mavi, 4px köşe); mobilde görsel üstte, ≥720 yarım genişlikte yan yana (ters düzende
 * metin solda). Görsel 4:3'tür; metin alanı daha uzunsa satır yüksekliğini doldurur (kırpılır). Metin alanının tamamı
 * tek bağlantıdır (CTA'nın ::after'ı): üzerine gelince surface-muted, basılıyken surface-footer zemin ve CTA'nın vurgulu hâli.
 * Başlık grubu (başlık + metin) aralığı 8 / 12 (≥1200) / 16px (≥1600); grup ile CTA arası her genişlikte 24px.
 */
.campaign-card--row-layout {
  height: auto;
  overflow: hidden;
  border: 1px solid var(--color-border-soft);
  border-radius: var(--radius-sm);
  background: var(--color-surface);
}

.campaign-card--row-layout .campaign-card__media {
  border-radius: 0;
}

.campaign-card--row-layout .campaign-card__body {
  --campaign-row-gap: var(--space-2);

  position: relative;
  gap: var(--campaign-row-gap);
  padding: var(--space-6) var(--space-4);
  background: var(--color-surface);
  transition: background-color 600ms cubic-bezier(0.25, 0.1, 0, 1);
}

/* Profilo satır başlığı: en çok 3 satır (slider kartıyla aynı sınır; uzun başlık üçüncü satırda kesilir) */
.campaign-card--row-layout .campaign-card__title {
  display: -webkit-box;
  overflow: hidden;
  font-size: var(--fs-xl);
  line-height: 2rem;
  text-wrap: balance;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 3;
  line-clamp: 3;
}

/* Profilo açıklaması: 16/24, metin renginin %80'i, en fazla 8 satır (≥720 7) */
.campaign-card--row-layout .campaign-card__summary {
  margin-bottom: 0;
  color: color-mix(in srgb, var(--color-text) 80%, transparent);
  font-size: var(--fs-md);
  line-height: 1.5rem;
  -webkit-line-clamp: 8;
  line-clamp: 8;
}

.campaign-card--row-layout .campaign-card__date {
  margin-bottom: 0;
  font-size: var(--fs-sm);
}

.campaign-card--row-layout .campaign-card__cta {
  position: static;
  margin-top: calc(var(--space-6) - var(--campaign-row-gap));
}

.campaign-card--row-layout .campaign-card__cta::after {
  inset: 0;
}

@media (hover: hover) {
  .campaign-card--row-layout .campaign-card__body:hover {
    background: var(--color-surface-muted);
  }

  .campaign-card--row-layout .campaign-card__body:hover .campaign-card__cta {
    border-color: var(--btn-border-hover);
    background: var(--btn-bg-hover);
    color: var(--btn-fg-hover);
  }

  .campaign-card--row-layout .campaign-card__body:hover .campaign-card__cta:not(:focus-visible) {
    box-shadow: inset 0 0 0 0.03125rem var(--btn-border-hover);
  }
}

.campaign-card--row-layout .campaign-card__body:has(.campaign-card__cta:focus-visible),
.campaign-card--row-layout .campaign-card__body:has(.campaign-card__title-link:focus-visible) {
  background: var(--color-surface-muted);
}

.campaign-card--row-layout .campaign-card__body:active {
  background: var(--color-surface-footer);
}

.campaign-card--row-layout .campaign-card__body:active .campaign-card__cta {
  border-color: var(--btn-border-active);
  background: var(--btn-bg-active);
  color: var(--btn-fg-active);
}

.campaign-card--row-layout .campaign-card__body:active .campaign-card__cta:not(:focus-visible) {
  box-shadow: inset 0 0 0 0.0625rem var(--btn-border-active);
}

@media (min-width: 720px) {
  .campaign-card--row-layout {
    flex-direction: row;
  }

  .campaign-card--row-reverse {
    flex-direction: row-reverse;
  }

  .campaign-card--row-layout .campaign-card__media {
    flex: 0 0 50%;
    width: 50%;
  }

  /* Görsel satır yüksekliğini doldurur (metin alanı daha uzunsa kırpılarak) */
  .campaign-card--row-layout .campaign-card__image-link,
  .campaign-card--row-layout .campaign-card__image {
    height: 100%;
  }

  .campaign-card--row-layout .campaign-card__body {
    flex: 1 1 0;
    justify-content: center;
    min-height: 23.5rem;
    padding: var(--space-8);
  }

  .campaign-card--row-layout .campaign-card__title {
    font-size: var(--fs-2xl);
    line-height: 2.25rem;
  }

  .campaign-card--row-layout .campaign-card__summary {
    -webkit-line-clamp: 7;
    line-clamp: 7;
  }
}

@media (min-width: 1200px) {
  .campaign-card--row-layout .campaign-card__body {
    --campaign-row-gap: var(--space-3);

    min-height: 26rem;
    padding: var(--space-12);
  }

  .campaign-card--row-layout .campaign-card__title {
    font-size: var(--fs-3xl);
    line-height: 2.5rem;
  }
}

/*
 * ≥1600 (Profilo geniş ekran editoryal satırı): metin alanı 48 / 64px iç boşluk, en az 28rem; başlık 36/44, başlık
 * grubu aralığı 16px. Yalnız satır düzeni (slider kartı değişmez). CTA bu kırılımda BaseButton `sm-md-wide` ile M'ye
 * (48px, 14/20) büyür.
 */
@media (min-width: 1600px) {
  .campaign-card--row-layout .campaign-card__body {
    --campaign-row-gap: var(--space-4);

    min-height: 28rem;
    padding: var(--space-12) var(--space-16);
  }

  .campaign-card--row-layout .campaign-card__title {
    font-size: var(--fs-4xl);
    line-height: 2.75rem;
  }
}
</style>
