<script setup lang="ts">
/**
 * /stores — Yetkili Satıcılar (SSR, default layout).
 * Veri: GET /api/stores?city=&q=&page=&limit= (meta.cities: tüm iller). Filtreler URL'de tutulur:
 * StoreLocator `update:filters` → route.query güncellenir (replace, sayfa 1'e döner); sayfalama push ile
 * (tarayıcı geri tuşu önceki sayfaya döner). useAsyncData anahtarı sorguyu içerir → sorgu değişince yeniden çekilir,
 * yeni veri gelene kadar önceki liste görünür kalır.
 */
import { computed, nextTick, ref } from 'vue'
import type { DealerStore, PaginatedResponse, StoreFilters } from '~/types'
import { CUSTOMER_SERVICE_PHONE } from '~/utils/constants'
import { getApiErrorMessage } from '~/utils/errors'

type StoreListResponse = PaginatedResponse<DealerStore, { cities: string[] }>

/** 12 kurgusal satıcı → sayfa başına 6 (sayfalama gerçekten kullanılır; mobil 1 / tablet 2 / masaüstü 3 sütuna tam bölünür) */
const STORES_PAGE_SIZE = 6

definePageMeta({ layout: 'default' })

const route = useRoute()
const api = useApi()
const resultsTop = ref<HTMLElement | null>(null)
const phoneHref = `tel:${CUSTOMER_SERVICE_PHONE.replace(/\s/g, '')}`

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

const breadcrumb = [
  { label: 'Ana Sayfa', to: '/' },
  { label: 'Müşteri Hizmetleri', to: '/customer-service' },
  { label: 'Yetkili Satıcılar' },
]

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
  resultsTop.value?.scrollIntoView({ block: 'start', behavior: 'smooth' })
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
    <div class="container-wide stores-page__inner">
      <Breadcrumb :items="breadcrumb" class="stores-page__breadcrumb" />

      <header class="stores-page__header">
        <h1 class="page-title stores-page__title">Yetkili Satıcılar</h1>
        <p class="stores-page__lead">
          Ürünlerimizi yerinde görmek, kurulum ya da teknik servis randevusu almak için size en yakın yetkili satıcıyı
          bulun. İl seçin veya mağaza adı, ilçe ya da hizmetle arayın.
        </p>
      </header>

      <div ref="resultsTop" class="stores-page__results">
        <ErrorState
          v-if="error"
          title="Yetkili satıcılar yüklenemedi"
          :message="errorMessage"
          @retry="refresh()"
        />

        <template v-else>
          <EmptyState
            v-if="pageOutOfRange"
            icon="store"
            title="Bu sayfada satıcı bulunmuyor"
            description="Aradığınız sayfa artık mevcut değil. Listenin başından devam edebilirsiniz."
          >
            <BaseButton variant="outline" icon-left="arrow-left" @click="onPageUpdate(1)">İlk sayfaya dön</BaseButton>
          </EmptyState>

          <StoreLocator
            v-else
            :stores="stores"
            :cities="cities"
            :loading="loading"
            :filters="filters"
            :total="meta?.total"
            @update:filters="onFiltersUpdate"
          />

          <Pagination
            v-if="!pageOutOfRange && totalPages > 1"
            :page="page"
            :total-pages="totalPages"
            class="stores-page__pagination"
            @update:page="onPageUpdate"
          />
        </template>
      </div>

      <aside class="stores-page__help" aria-labelledby="stores-help-title">
        <BaseIcon name="headset" :size="32" :stroke-width="1.5" class="stores-page__help-icon" />
        <div class="stores-page__help-text">
          <h2 id="stores-help-title" class="stores-page__help-title">Aradığınız satıcıyı bulamadınız mı?</h2>
          <p>
            Müşteri hizmetlerimiz bölgenizdeki satış ve servis noktaları için size yardımcı olabilir:
            <a :href="phoneHref" class="stores-page__phone">{{ CUSTOMER_SERVICE_PHONE }}</a>
          </p>
        </div>
        <BaseButton variant="outline" to="/contact" icon-right="arrow-right" class="stores-page__help-cta">
          Bize ulaşın
        </BaseButton>
      </aside>

      <p class="stores-page__note">
        <BaseIcon name="info" :size="16" class="stores-page__note-icon" />
        Listelenen satıcılar, adresler ve telefon numaraları eğitim amaçlı oluşturulmuş kurgusal verilerdir.
      </p>
    </div>
  </div>
</template>

<style scoped>
.stores-page {
  padding-block: var(--space-4) var(--space-12);
}

.stores-page__inner {
  display: flex;
  flex-direction: column;
  gap: var(--space-6);
}

.stores-page__header {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
  max-width: 48rem;
}

.stores-page__lead {
  color: var(--color-text-secondary);
  font-size: var(--fs-md);
  line-height: var(--lh-normal);
}

.stores-page__results {
  display: flex;
  flex-direction: column;
  gap: var(--space-8);
  scroll-margin-top: calc(var(--header-height-compact) + var(--space-4));
}

.stores-page__help {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: var(--space-4);
  margin-top: var(--space-4);
  padding: var(--space-6) var(--space-5);
  border-radius: var(--radius-sm);
  background: var(--color-surface-alt);
}

.stores-page__help-icon {
  flex-shrink: 0;
  color: var(--color-primary);
}

.stores-page__help-text {
  display: flex;
  flex: 1 1 auto;
  flex-direction: column;
  gap: var(--space-2);
  color: var(--color-text-secondary);
}

.stores-page__help-title {
  color: var(--color-text);
  font-size: var(--fs-lg);
  font-weight: var(--fw-semibold);
}

.stores-page__phone {
  color: var(--color-brand);
  font-weight: var(--fw-semibold);
  white-space: nowrap;
  text-decoration: underline;
  text-underline-offset: 0.2em;
}

.stores-page__note {
  display: flex;
  align-items: flex-start;
  gap: var(--space-2);
  color: var(--color-text-secondary);
  font-size: var(--fs-sm);
}

.stores-page__note-icon {
  flex-shrink: 0;
  margin-top: 0.1875rem;
}

@media (min-width: 720px) {
  .stores-page {
    padding-block: var(--space-6) var(--space-16);
  }

  .stores-page__inner {
    gap: var(--space-8);
  }

  .stores-page__help {
    flex-direction: row;
    align-items: center;
    padding: var(--space-6) var(--space-8);
  }

  .stores-page__help .stores-page__help-cta {
    flex-shrink: 0;
  }
}
</style>
