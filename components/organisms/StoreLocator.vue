<script lang="ts">
/** Yetkili satıcı filtreleri (`update:filters` yükü) — tip merkezi `types/catalog.ts`'tedir; eski içe aktarmalar için yeniden dışa aktarılır */
import type { StoreFilters } from '~/types'

export type { StoreFilters }
</script>

<script setup lang="ts">
/**
 * StoreLocator — yetkili satıcı bulucu: il seçimi + arama + sonuç sayısı + StoreCard ızgarası.
 *
 * - İl: BaseSelect ("Tüm iller" + `cities`); seçim hemen `update:filters` yayar.
 * - Arama: mağaza adı / ilçe / adres / hizmet; yazarken 300 ms gecikmeyle (useDebouncedRef), Enter ile hemen yayar.
 * - Veri çekmez: sayfa `update:filters` ile route.query'yi günceller, yeni sonuçları `stores` / `total` olarak verir.
 *   `filters` prop'u URL'deki değerdir; tarayıcı geri/ileri ile değişince alanlar eşitlenir (tekrar olay yayılmaz).
 * - Yükleniyor: eski sonuçlar soluklaşır, 150 ms'yi aşan yüklemede iskelet kartlar; sonuç yoksa EmptyState + filtreleri temizle.
 * - Izgara: mobil 1, tablet 2, masaüstü 3 sütun.
 * - Başlık düzeni (Faz 3 KAL-13): sonuçların önünde görünmez h2 "Yetkili satıcı listesi" → sayfa H1'inden StoreCard'ların
 *   h3'üne atlama olmaz; boş sonuçta EmptyState başlığı da h2'dir.
 */
import { computed, onBeforeUnmount, ref, useId, watch } from 'vue'
import type { DealerStore, SelectOption } from '~/types'

const props = withDefaults(
  defineProps<{
    stores: DealerStore[]
    cities: string[]
    loading?: boolean
    /** URL'deki geçerli filtreler (alanların başlangıç değeri ve geri/ileri eşitlemesi) */
    filters?: StoreFilters
    /** Filtreye uyan toplam satıcı sayısı (sayfalı yanıtın meta.total değeri); verilmezse `stores.length` */
    total?: number
  }>(),
  { loading: false, filters: () => ({ city: '', q: '' }), total: undefined },
)

const emit = defineEmits<{
  'update:filters': [filters: StoreFilters]
}>()

const SKELETON_DELAY_MS = 150

const baseId = useId()
const cityId = `${baseId}-city`
const searchId = `${baseId}-search`
const summaryId = `${baseId}-summary`
const listTitleId = `${baseId}-list-title`

const city = ref(props.filters.city)
const search = ref(props.filters.q)
const debouncedSearch = useDebouncedRef(search, 300)

const cityOptions = computed<SelectOption[]>(() => {
  const names = [...props.cities]
  if (city.value && !names.includes(city.value)) names.unshift(city.value)
  return [{ value: '', label: 'Tüm iller' }, ...names.map((name) => ({ value: name, label: name }))]
})

const resultCount = computed(() => props.total ?? props.stores.length)
const hasFilters = computed(() => props.filters.city !== '' || props.filters.q.trim() !== '')
const isEmpty = computed(() => !props.loading && props.stores.length === 0)

const summary = computed(() => {
  if (props.loading) return 'Yetkili satıcılar aranıyor…'
  const parts: string[] = []
  if (props.filters.city) parts.push(props.filters.city)
  if (props.filters.q.trim()) parts.push(`“${props.filters.q.trim()}”`)
  const scope = parts.length > 0 ? ` (${parts.join(', ')})` : ''
  return `${resultCount.value} yetkili satıcı bulundu${scope}`
})

// ---- Olaylar ----
function sameAsCurrent(next: StoreFilters): boolean {
  return next.city === props.filters.city && next.q === props.filters.q.trim()
}

function emitFilters(next: StoreFilters): void {
  if (sameAsCurrent(next)) return
  emit('update:filters', next)
}

function onCityChange(value: string): void {
  city.value = value
  emitFilters({ city: value, q: search.value.trim() })
}

function submitSearch(): void {
  emitFilters({ city: city.value, q: search.value.trim() })
}

function clearSearch(): void {
  search.value = ''
  emitFilters({ city: city.value, q: '' })
}

function clearFilters(): void {
  city.value = ''
  search.value = ''
  emitFilters({ city: '', q: '' })
}

watch(debouncedSearch, (value) => {
  emitFilters({ city: city.value, q: value.trim() })
})

// URL değişince (geri/ileri, bağlantı) alanları eşitle
watch(
  () => [props.filters.city, props.filters.q] as const,
  ([nextCity, nextQ]) => {
    if (city.value !== nextCity) city.value = nextCity
    if (search.value.trim() !== nextQ.trim()) search.value = nextQ
  },
)

// ---- Yükleniyor durumu: kısa yüklemelerde iskelet yanıp sönmesin ----
const showSkeleton = ref(false)
let skeletonTimer: ReturnType<typeof setTimeout> | undefined

function clearSkeletonTimer(): void {
  if (skeletonTimer !== undefined) {
    clearTimeout(skeletonTimer)
    skeletonTimer = undefined
  }
}

watch(
  () => props.loading,
  (loading) => {
    clearSkeletonTimer()
    if (!loading) {
      showSkeleton.value = false
      return
    }
    if (props.stores.length === 0) {
      showSkeleton.value = true
      return
    }
    if (import.meta.client) {
      skeletonTimer = setTimeout(() => {
        showSkeleton.value = true
      }, SKELETON_DELAY_MS)
    }
  },
  { immediate: true },
)

onBeforeUnmount(clearSkeletonTimer)

const skeletonCount = computed(() => Math.min(Math.max(props.stores.length, 3), 6))
</script>

<template>
  <div class="store-locator">
    <form class="store-locator__filters" role="search" aria-label="Yetkili satıcı ara" @submit.prevent="submitSearch">
      <div class="store-locator__field">
        <label :for="cityId" class="store-locator__label">İl</label>
        <BaseSelect
          :id="cityId"
          :model-value="city"
          :options="cityOptions"
          name="city"
          @update:model-value="onCityChange"
        />
      </div>

      <div class="store-locator__field store-locator__field--search">
        <label :for="searchId" class="store-locator__label">Mağaza adı, ilçe veya hizmet</label>
        <div class="store-locator__search">
          <BaseIcon name="search" :size="20" class="store-locator__search-icon" />
          <BaseInput
            :id="searchId"
            v-model="search"
            type="search"
            name="q"
            class="store-locator__search-input"
            placeholder="Örn. Kadıköy, teknik servis"
            autocomplete="off"
            enterkeyhint="search"
            :maxlength="100"
          />
          <BaseIconButton
            v-if="search !== ''"
            icon="close"
            label="Aramayı temizle"
            size="sm"
            class="store-locator__search-clear"
            @click="clearSearch"
          />
        </div>
      </div>

      <button type="submit" class="visually-hidden">Ara</button>
    </form>

    <h2 :id="listTitleId" class="visually-hidden">Yetkili satıcı listesi</h2>

    <div class="store-locator__bar">
      <p :id="summaryId" class="store-locator__summary" role="status" aria-live="polite">{{ summary }}</p>
      <BaseButton v-if="hasFilters" variant="link" size="sm" icon-left="close" @click="clearFilters">
        Filtreleri temizle
      </BaseButton>
    </div>

    <ul v-if="showSkeleton" class="store-locator__grid" aria-hidden="true">
      <li v-for="index in skeletonCount" :key="`skeleton-${index}`" class="store-locator__skeleton">
        <div class="store-locator__skeleton-head">
          <BaseSkeleton variant="circle" :width="44" />
          <div class="store-locator__skeleton-title">
            <BaseSkeleton width="70%" :height="20" />
            <BaseSkeleton width="40%" :height="14" />
          </div>
        </div>
        <BaseSkeleton :lines="3" :height="14" />
        <BaseSkeleton width="55%" :height="28" radius="999px" />
        <BaseSkeleton variant="rect" width="9rem" :height="48" />
      </li>
    </ul>

    <EmptyState
      v-else-if="isEmpty"
      icon="store"
      title="Aramanıza uygun yetkili satıcı bulunamadı"
      description="Farklı bir il seçebilir ya da arama ifadenizi değiştirebilirsiniz. Tüm satıcılar için filtreleri temizleyin."
    >
      <BaseButton v-if="hasFilters" variant="outline" icon-left="refresh" @click="clearFilters">
        Filtreleri temizle
      </BaseButton>
    </EmptyState>

    <ul
      v-else
      class="store-locator__grid"
      :class="{ 'store-locator__grid--stale': loading }"
      :aria-busy="loading ? 'true' : undefined"
      :aria-labelledby="listTitleId"
      :aria-describedby="summaryId"
    >
      <li v-for="store in stores" :key="store.slug" class="store-locator__item">
        <StoreCard :store="store" />
      </li>
    </ul>
  </div>
</template>

<style scoped>
.store-locator {
  display: flex;
  flex-direction: column;
  gap: var(--space-5);
  min-width: 0;
}

/* ---- Filtreler ---- */
.store-locator__filters {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: var(--space-4);
  padding: var(--space-4);
  border-radius: var(--radius-sm);
  background: var(--color-surface-alt);
}

.store-locator__field {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
  min-width: 0;
}

.store-locator__label {
  color: var(--color-text);
  font-size: var(--fs-sm);
  font-weight: var(--fw-semibold);
  line-height: var(--lh-normal);
}

.store-locator__search {
  position: relative;
}

.store-locator__search-icon {
  position: absolute;
  top: 50%;
  left: var(--space-4);
  z-index: 1;
  color: var(--color-text-secondary);
  transform: translateY(-50%);
  pointer-events: none;
}

.store-locator__search-input :deep(.base-input__field) {
  padding-right: 3.25rem;
  padding-left: 2.875rem;
}

.store-locator__search .store-locator__search-clear {
  position: absolute;
  top: 50%;
  right: var(--space-1);
  color: var(--color-text-secondary);
  transform: translateY(-50%);
}

/* ---- Sonuç satırı ---- */
.store-locator__bar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-2) var(--space-4);
  min-height: 2.75rem;
}

.store-locator__summary {
  margin: 0;
  color: var(--color-text);
  font-size: var(--fs-md);
  font-weight: var(--fw-semibold);
}

/* ---- Izgara ---- */
.store-locator__grid {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: var(--space-4);
  margin: 0;
  padding: 0;
  list-style: none;
  transition: opacity var(--transition);
}

.store-locator__grid--stale {
  opacity: 0.55;
}

.store-locator__item {
  display: flex;
  min-width: 0;
  margin: 0;
}

.store-locator__item > * {
  flex: 1 1 auto;
}

.store-locator__skeleton {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
  min-width: 0;
  margin: 0;
  padding: var(--space-5);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-sm);
  background: var(--color-surface);
}

.store-locator__skeleton-head {
  display: flex;
  align-items: center;
  gap: var(--space-3);
}

.store-locator__skeleton-title {
  display: flex;
  flex: 1 1 auto;
  flex-direction: column;
  gap: var(--space-2);
}

@media (min-width: 720px) {
  .store-locator__filters {
    grid-template-columns: minmax(0, 15rem) minmax(0, 1fr);
    align-items: end;
    padding: var(--space-5) var(--space-6);
  }

  .store-locator__grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: var(--space-5);
  }
}

@media (min-width: 1200px) {
  .store-locator__filters {
    grid-template-columns: minmax(0, 18rem) minmax(0, 1fr);
  }

  .store-locator__grid {
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: var(--space-6);
  }
}
</style>
