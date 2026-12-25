<script setup lang="ts">
/**
 * /stores — Yetkili Satıcılar (SSR, default layout). Profilo "bayi bul" sayfası düzeni: ekmek kırıntısı, giriş metni
 * ve yardım kutusu yoktur.
 * - Mobil (<720): kenardan kenara arama alanları header'ın hemen altında (H1 "Konum" görünmez), altında liste,
 *   sayfalama ve harita notu; ardından bilgi kartları.
 * - ≥720: ekran yüksekliğinde (100dvh − header) iki sütun — solda 448px sütunda beyaz panel (H1 "Konum", arama,
 *   "N Konum", kendi içinde kayan liste + sayfalama), sağda harita alanı. Panel tablette 416px / 32px iç boşluk,
 *   ≥1024 448px / 48px (içerik her ikisinde 352px). Profilo bayi bulucusu masaüstü paneline 1024px'te geçer
 *   (ölçüm: 1023px'te 416 / 32px ve H1 24/32, 1024px'te 448 / 48px ve H1 28/36) — docs/ARCHITECTURE.md "Kırılımlar"
 *   istisnası; bilgi kartları kabı ortak 720 / 1200 kırılımlarında kalır.
 *   Gerçek harita gömülmez (dış API yok): yerine ızgara desenli bir not alanı satıcıların kurgusal olduğunu söyler.
 *   Altta bilgi kartları (InfoCardsSection `padded`: 48 / 64 / 80px dikey boşluk).
 * Veri: GET /api/stores?city=&q=&page=&limit= (meta.cities: tüm iller). Filtreler URL'de tutulur:
 * StoreLocator `update:filters` → route.query güncellenir (replace, sayfa 1'e döner); sayfalama push ile
 * (tarayıcı geri tuşu önceki sayfaya döner). useAsyncData anahtarı sorguyu içerir → sorgu değişince yeniden çekilir,
 * yeni veri gelene kadar önceki liste görünür kalır.
 */
import { computed, nextTick, ref } from 'vue'
import type { DealerStore, PaginatedResponse, StoreFilters } from '~/types'
import { getApiErrorMessage } from '~/utils/errors'

type StoreListResponse = PaginatedResponse<DealerStore, { cities: string[] }>

/** 12 kurgusal satıcı → sayfa başına 6 (sayfalama gerçekten kullanılır; liste panelinde 6 satır) */
const STORES_PAGE_SIZE = 6

definePageMeta({ layout: 'default' })

const route = useRoute()
const api = useApi()
const { isMobile } = useBreakpoint()
const resultsTop = ref<HTMLElement | null>(null)

function readParam(value: unknown): string {
  const raw: unknown = Array.isArray(value) ? value[0] : value
  return typeof raw === 'string' ? raw.trim().slice(0, 100) : ''
}

const city = computed(() => readParam(route.query.city))
const q = computed(() => readParam(route.query.q))
const page = computed(() => {
  const parsed = Number.parseInt(readParam(route.query.page), 10)
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 1
})
const filters = computed<StoreFilters>(() => ({ city: city.value, q: q.value }))

const params = computed(() => {
  const query: Record<string, string> = { limit: String(STORES_PAGE_SIZE) }
  if (city.value) query.city = city.value
  if (q.value) query.q = q.value
  if (page.value > 1) query.page = String(page.value)
  return query
})

const { data, status, error, refresh } = await useAsyncData(
  () => `stores-${JSON.stringify(params.value)}`,
  (_nuxtApp, { signal }) => api<StoreListResponse>('/stores', { query: params.value, signal }),
)

const stores = computed(() => data.value?.data ?? [])
const meta = computed(() => data.value?.meta ?? null)
const cities = computed(() => meta.value?.cities ?? [])
const totalPages = computed(() => meta.value?.totalPages ?? 0)
const loading = computed(() => status.value === 'pending')
const errorMessage = computed(() =>
  error.value ? getApiErrorMessage(error.value, 'Yetkili satıcı listesi yüklenemedi.') : '',
)
/** ?page= son sayfadan büyükse (eski bağlantı) */
const pageOutOfRange = computed(
  () => !loading.value && stores.value.length === 0 && page.value > 1 && totalPages.value > 0,
)

async function onFiltersUpdate(next: StoreFilters): Promise<void> {
  if (next.city === city.value && next.q === q.value) return
  const query: Record<string, string> = {}
  if (next.city) query.city = next.city
  if (next.q) query.q = next.q
  await navigateTo({ query }, { replace: true })
}

async function onPageUpdate(next: number): Promise<void> {
  const query: Record<string, string> = {}
  if (city.value) query.city = city.value
  if (q.value) query.q = q.value
  if (next > 1) query.page = String(next)
  await navigateTo({ query })
  await nextTick()
  // ≥720 liste panelin içinde kayar (StoreLocator başa döndürür); mobilde sayfa arama alanının başına kaydırılır
  if (isMobile.value) resultsTop.value?.scrollIntoView({ block: 'start', behavior: 'smooth' })
}

useSeo({
  title: 'Yetkili Satıcılar',
  description:
    'Size en yakın Profilo yetkili satıcısını il ve ilçeye göre bulun; adres, telefon, çalışma saatleri ve sunulan hizmetleri görün. (Eğitim amaçlı klon — satıcılar kurgusaldır.)',
  path: '/stores',
})
</script>

<template>
  <div class="stores-page">
    <div class="stores-page__locator">
      <div ref="resultsTop" class="stores-page__panel">
        <h1 class="stores-page__title">Konum<span class="visually-hidden">: yetkili satıcı bul</span></h1>

        <ErrorState
          v-if="error"
          class="stores-page__state"
          title="Yetkili satıcılar yüklenemedi"
          :message="errorMessage"
          :loading="loading"
          @retry="refresh()"
        />

        <EmptyState
          v-else-if="pageOutOfRange"
          class="stores-page__state"
          icon="store"
          title="Bu sayfada satıcı bulunmuyor"
          description="Aradığınız sayfa artık mevcut değil. Listenin başından devam edebilirsiniz."
        >
          <BaseButton variant="outline" icon-left="arrow-left" @click="onPageUpdate(1)">İlk sayfaya dön</BaseButton>
        </EmptyState>

        <StoreLocator
          v-else
          class="stores-page__results"
          :stores="stores"
          :cities="cities"
          :loading="loading"
          :filters="filters"
          :total="meta?.total"
          @update:filters="onFiltersUpdate"
        >
          <template v-if="totalPages > 1" #footer>
            <Pagination :page="page" :total-pages="totalPages" @update:page="onPageUpdate" />
          </template>
        </StoreLocator>
      </div>

      <div class="stores-page__map" role="note" aria-labelledby="stores-map-title">
        <span class="stores-page__map-icon" aria-hidden="true">
          <BaseIcon name="location" :size="28" :stroke-width="1.5" />
        </span>
        <p id="stores-map-title" class="stores-page__map-title">Harita bu eğitim klonunda gösterilmiyor</p>
        <p class="stores-page__map-text">
          Satıcıları listeden inceleyebilir, yol tarifini satıcının bağlantısıyla açabilirsiniz. Listelenen satıcılar,
          adresler ve telefon numaraları eğitim amaçlı oluşturulmuş kurgusal verilerdir.
        </p>
      </div>
    </div>

    <!-- Bilgi kartları: Profilo'da ayrı şerit (48 / 64 / 80px) -->
    <InfoCardsSection class="stores-page__container" padded />
  </div>
</template>

<style scoped>
/* Profilo içerik kapsayıcısı: en fazla 87.5rem (iç boşluk dahil), yan boşluk 1 / 2 / 3rem */
.stores-page__container {
  width: 100%;
  max-width: var(--container-max);
  margin-inline: auto;
  padding-inline: var(--space-4);
}

.stores-page__locator {
  display: flex;
  flex-direction: column;
}

.stores-page__panel {
  display: flex;
  flex-direction: column;
  min-width: 0;
  min-height: 0;
  background: var(--color-surface);
  scroll-margin-top: var(--header-height-compact);
}

/* Profilo'da mobilde panel başlığı gizlidir: H1 yalnız ekran okuyucuya okunur */
.stores-page__title {
  position: absolute;
  width: 1px;
  height: 1px;
  margin: -1px;
  overflow: hidden;
  clip: rect(0 0 0 0);
  white-space: nowrap;
}

.stores-page__state {
  margin: var(--space-6) var(--space-4);
}

/* ---- Harita yerine not alanı (ızgara desenli zemin) ---- */
.stores-page__map {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: var(--space-2);
  padding: var(--space-8) var(--space-4);
  background-color: var(--color-surface-alt);
  background-image:
    linear-gradient(var(--color-border-soft) 1px, transparent 1px),
    linear-gradient(90deg, var(--color-border-soft) 1px, transparent 1px);
  background-position: center;
  background-size: 3rem 3rem;
  text-align: center;
}

.stores-page__map-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 3.5rem;
  height: 3.5rem;
  margin-bottom: var(--space-2);
  border-radius: 50%;
  background: var(--color-surface);
  color: var(--color-primary);
  box-shadow: var(--shadow-sm);
}

.stores-page__map-title {
  color: var(--color-text);
  font-size: var(--fs-md);
  font-weight: var(--fw-semibold);
  line-height: 1.5rem;
}

.stores-page__map-text {
  max-width: 26rem;
  color: color-mix(in srgb, var(--color-text) 80%, transparent);
  font-size: var(--fs-sm);
  line-height: 1.25rem;
}

@media (min-width: 720px) {
  .stores-page__container {
    padding-inline: var(--space-8);
  }

  /* Profilo: 448px panel | harita; yükseklik = görünür alan − header */
  .stores-page__locator {
    display: grid;
    grid-template-columns: 28rem minmax(0, 1fr);
    height: calc(100dvh - var(--header-height));
    min-height: 32rem;
  }

  /*
   * Profilo tablet paneli (744–1023px): 448px sütunda 416px (26rem) beyaz panel, 32px iç boşluk → içerik 352px.
   * (720–743px arasında Profilo mobil paneli gösterir; klon 744 kırılımını kullanmaz, tablet paneli 720'de başlar.)
   */
  .stores-page__panel {
    gap: var(--space-8);
    max-width: 26rem;
    padding-top: var(--space-8);
    overflow: hidden;
  }

  .stores-page__title {
    position: static;
    width: auto;
    height: auto;
    margin: 0;
    padding-inline: var(--space-8);
    overflow: visible;
    clip: auto;
    color: var(--color-text);
    font-size: var(--fs-xl);
    font-weight: var(--fw-semibold);
    line-height: 2rem;
    white-space: normal;
  }

  .stores-page__panel .stores-page__results {
    flex: 1 1 0;
    min-height: 0;
  }

  .stores-page__state {
    margin: 0 var(--space-8);
  }

  .stores-page__map {
    padding: var(--space-8);
  }
}

/*
 * Profilo masaüstü paneli 1024px'te başlar (bayi bulucuya özgü ölçülmüş kırılım): sütunun tamamı (448px), 48px iç
 * boşluk → içerik yine 352px; H1 28/36.
 */
@media (min-width: 1024px) {
  .stores-page__panel {
    max-width: none;
    padding-top: var(--space-12);
  }

  .stores-page__title {
    padding-inline: var(--space-12);
    font-size: var(--fs-2xl);
    line-height: 2.25rem;
  }

  .stores-page__state {
    margin-inline: var(--space-12);
  }
}

@media (min-width: 1200px) {
  .stores-page__container {
    padding-inline: var(--space-12);
  }
}
</style>
