<script setup lang="ts">
/**
 * /press — Basın Bültenleri (SSR, info layout): H1 + örnek metin notu → PressList (bülten arama, liste, sayfalama).
 *
 * Veri: GET /api/press?from=&to=&page=&limit= (meta.years: yıl seçim kutuları). Aralık ve sayfa URL'dedir
 * (/press?from=2026-03&to=2026-09&page=2): PressList `update:filters` (ilk sayfaya döner) ve `update:page` push ile
 * yazılır → geri/ileri önceki sonucu açar. useAsyncData anahtarı sorguyu içerir: sorgu değişince yeniden çekilir, yeni
 * veri gelene kadar önceki liste soluk görünür.
 * - Adresteki bozuk ay, başlangıçtan önceki bitiş ve bozuk sayfa yok sayılır: 400 dönecek istek atılmaz.
 * - Hata, boş sonuç ve son sayfadan büyük ?page= PressList'tedir: arama formu her durumda ekranda kalır. Hatada noindex.
 * - Bültenler haber değil, mevsimlik kullanım ve bakım notlarıdır; H1 altındaki not metinlerin örnek olduğunu söyler.
 */
import { computed } from 'vue'
import type { PaginatedResponse, PressFilters, PressMeta, PressRelease } from '~/types'
import { getApiErrorMessage } from '~/utils/errors'

/** 10 bülten → 2 sayfa */
const PRESS_PAGE_SIZE = 6

/** API'nin kabul ettiği ay biçimi (server-api/lib/press.ts → PRESS_MONTH_PATTERN) */
const MONTH_PATTERN = /^\d{4}-(?:0[1-9]|1[0-2])$/

definePageMeta({ layout: 'info', fluidRoot: true })

const route = useRoute()
const api = useApi()

function readParam(value: unknown): string {
  const raw: unknown = Array.isArray(value) ? value[0] : value
  return typeof raw === 'string' ? raw.trim() : ''
}

function readMonth(value: unknown): string {
  const month = readParam(value)
  return MONTH_PATTERN.test(month) ? month : ''
}

const filters = computed<PressFilters>(() => {
  const from = readMonth(route.query.from)
  const to = readMonth(route.query.to)
  return from && to && from > to ? { from: '', to: '' } : { from, to }
})

const page = computed(() => {
  const value = Number(readParam(route.query.page))
  return Number.isSafeInteger(value) && value > 0 ? value : 1
})

/** Aralık ve sayfanın sorgusu; boş sınır ve ilk sayfa yazılmaz */
function toQuery({ from, to }: PressFilters, target = 1): Record<string, string> {
  const query: Record<string, string> = {}
  if (from) query.from = from
  if (to) query.to = to
  if (target > 1) query.page = String(target)
  return query
}

const params = computed(() => ({ ...toQuery(filters.value, page.value), limit: String(PRESS_PAGE_SIZE) }))

const { data, status, error, refresh } = await useAsyncData(
  () => `press-${JSON.stringify(params.value)}`,
  (_nuxtApp, { signal }) =>
    api<PaginatedResponse<PressRelease, PressMeta>>('/press', { query: params.value, signal }),
)

const releases = computed(() => data.value?.data ?? [])
const meta = computed(() => data.value?.meta ?? null)
/** İstek hata verince son bilinen yıllar kalır: seçim kutuları boşalmaz */
const years = computed<number[]>((previous) => meta.value?.years ?? previous ?? [])
const loading = computed(() => status.value === 'pending')
const errorMessage = computed(() => (error.value ? getApiErrorMessage(error.value, 'Bültenler yüklenemedi.') : ''))

async function onFiltersUpdate(next: PressFilters): Promise<void> {
  await navigateTo({ query: toQuery(next) })
}

async function onPageUpdate(next: number): Promise<void> {
  await navigateTo({ query: toQuery(filters.value, next) })
}

useSeo(() => ({
  title: 'Basın Bültenleri',
  description:
    'Ev aletlerinin kullanımı, bakımı ve enerji tüketimi üzerine bilgi notlarını aylara göre arayın. Metinler eğitim amaçlı örneklerdir, resmî bülten değildir.',
  path: '/press',
  noindex: Boolean(error.value),
}))
</script>

<template>
  <article class="info-page">
    <header class="info-page__header">
      <h1 class="info-page__title">Basın Bültenleri</h1>
      <AlertBox :live="false" variant="info" class="press-page__note">
        Buradaki bültenler eğitim amaçlı örnek metinlerdir; Profilo'nun resmî basın bültenleri değildir.
      </AlertBox>
    </header>

    <PressList
      :releases="releases"
      :years="years"
      :filters="filters"
      :total="meta?.total"
      :page="page"
      :total-pages="meta?.totalPages"
      :loading="loading"
      :error-message="errorMessage"
      @update:filters="onFiltersUpdate"
      @update:page="onPageUpdate"
      @retry="refresh()"
    />
  </article>
</template>

<style scoped>
/* Başlık ve dikey ritim info layout'tan gelir (.info-page__header / .info-page__title) */
.info-page {
  min-width: 0;
}

.press-page__note {
  margin-top: var(--space-6);
}
</style>
