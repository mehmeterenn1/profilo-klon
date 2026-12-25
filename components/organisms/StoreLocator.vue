<script setup lang="ts">
/**
 * StoreLocator — yetkili satıcı bulucu (Profilo "Konum" paneli): arama alanı + il seçimi + "N Konum" + satıcı listesi.
 *
 * - Arama: Profilo'daki gibi 64px gri alan — solda büyüteç, yüzen etiket "Konum ara", sağda turuncu konum simgeli
 *   gönder düğmesi (+ doluyken temizle). Mağaza adı / ilçe / adres / hizmette arar; yazarken 300 ms gecikmeyle
 *   (useDebouncedRef), Enter ya da düğmeyle hemen yayar.
 * - İl: aynı görünümde alan (sabit küçük etiket "İl", "Tüm iller" + `cities`); seçim hemen `update:filters` yayar.
 * - Veri çekmez: sayfa `update:filters` ile route.query'yi günceller, yeni sonuçları `stores` / `total` olarak verir.
 *   `filters` prop'u URL'deki değerdir; tarayıcı geri/ileri ile değişince alanlar eşitlenir (tekrar olay yayılmaz).
 *   Kendi yaydığı arama adresten geri gelince alana yazılmaz: o sırada yazılan harfler silinmez.
 * - Yükleniyor: eski sonuçlar soluklaşır, 150 ms'yi aşan yüklemede iskelet satırlar; sonuç yoksa sade EmptyState +
 *   filtreleri temizle; son sayfadan büyük `page`: "İlk sayfaya dön". `errorMessage` doluysa listenin yerinde
 *   ErrorState + "Tekrar dene" (`retry`). Arama alanları her durumda ekranda kalır.
 * - Odak: "Aramayı temizle" ve iki "Filtreleri temizle" düğmesi (sonuç satırı / boş sonuç) işlemden sonra DOM'dan
 *   kalktığı için odak, çizimden sonra (nextTick) her zaman yerinde kalan arama alanına taşınır. "İlk sayfaya dön" ve
 *   başarılı "Tekrar dene" sonrasında odak liste bölümüne geçer (`tabindex="-1"`).
 * - Liste tek sütundur (satırlar ince çizgiyle ayrılır). Kapsayıcı yükseklik verirse (≥720 sayfa paneli) arama alanı
 *   sabit kalır, liste kendi içinde kayar; yeni sonuçlar gelince liste başa döner. Sayfalama listenin sonundadır
 *   (kayan alanın içinde) ve `update:page` yayar.
 * - Mobilde (<720) alanlar Profilo'daki gibi kenardan kenara, köşesizdir.
 * - Başlık düzeni (Faz 3 KAL-13): sonuçların önünde görünmez h2 "Yetkili satıcı listesi" → sayfa H1'inden StoreCard'ların
 *   h3'üne atlama olmaz; boş sonuçta EmptyState başlığı da h2'dir.
 * - `kind`: listelenen noktanın türü; yalnız metinleri değiştirir (`dealer` yetkili satıcı, `service-center` yetkili
 *   servis — /service-centers).
 */
import { computed, nextTick, onBeforeUnmount, ref, useId, watch } from 'vue'
import type { DealerStore, SelectOption, StoreFilters } from '~/types'
import { revealAndFocus } from '~/utils/dom'

const props = withDefaults(
  defineProps<{
    stores: DealerStore[]
    cities: string[]
    loading?: boolean
    /** URL'deki geçerli filtreler (alanların başlangıç değeri ve geri/ileri eşitlemesi) */
    filters?: StoreFilters
    /** Filtreye uyan toplam satıcı sayısı (sayfalı yanıtın meta.total değeri); verilmezse `stores.length` */
    total?: number
    page?: number
    totalPages?: number
    /** Liste yüklenemediyse kullanıcıya gösterilecek mesaj ('' = hata yok) */
    errorMessage?: string
    kind?: 'dealer' | 'service-center'
  }>(),
  {
    loading: false,
    filters: () => ({ city: '', q: '' }),
    total: undefined,
    page: 1,
    totalPages: 1,
    errorMessage: '',
    kind: 'dealer',
  },
)

const emit = defineEmits<{
  'update:filters': [filters: StoreFilters]
  'update:page': [page: number]
  retry: []
}>()

const SKELETON_DELAY_MS = 150

const KIND_TEXTS = {
  dealer: {
    found: 'yetkili satıcı bulundu',
    notFound: 'yetkili satıcı bulunamadı',
    searchLabel: 'Yetkili satıcı ara',
    searchPlaceholder: 'Mağaza, ilçe veya hizmet',
    listTitle: 'Yetkili satıcı listesi',
    emptyTitle: 'Aramanıza uygun yetkili satıcı bulunamadı',
    emptyText:
      'Farklı bir il seçebilir ya da arama ifadenizi değiştirebilirsiniz. Tüm satıcılar için filtreleri temizleyin.',
    outOfRangeTitle: 'Bu sayfada satıcı bulunmuyor',
    errorTitle: 'Yetkili satıcılar yüklenemedi',
  },
  'service-center': {
    found: 'yetkili servis bulundu',
    notFound: 'yetkili servis bulunamadı',
    searchLabel: 'Yetkili servis ara',
    searchPlaceholder: 'Servis, ilçe veya hizmet',
    listTitle: 'Yetkili servis listesi',
    emptyTitle: 'Aramanıza uygun yetkili servis bulunamadı',
    emptyText:
      'Farklı bir il seçebilir ya da arama ifadenizi değiştirebilirsiniz. Tüm servisler için filtreleri temizleyin.',
    outOfRangeTitle: 'Bu sayfada servis bulunmuyor',
    errorTitle: 'Yetkili servisler yüklenemedi',
  },
} as const

const texts = computed(() => KIND_TEXTS[props.kind])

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
/** Sonuç var ama istenen sayfa yok (eski bağlantı) */
const outOfRange = computed(() => isEmpty.value && resultCount.value > 0)

/** Görünen kısa özet ("12 Konum"); ekran okuyucu için kapsam görünmez ekle okunur. Hatayı ErrorState duyurur */
const summary = computed(() => {
  if (props.loading) return 'Aranıyor…'
  return props.errorMessage ? '' : `${resultCount.value} Konum`
})
const summaryDetail = computed(() => {
  if (props.loading || props.errorMessage) return ''
  const parts: string[] = []
  if (props.filters.city) parts.push(props.filters.city)
  if (props.filters.q.trim()) parts.push(`“${props.filters.q.trim()}”`)
  const scope = parts.length > 0 ? ` (${parts.join(', ')})` : ''
  return `, ${resultCount.value > 0 ? texts.value.found : texts.value.notFound}${scope}`
})

// ---- Olaylar ----
function sameAsCurrent(next: StoreFilters): boolean {
  return next.city === props.filters.city && next.q === props.filters.q.trim()
}

/** Son yaydığımız arama; adresten geri gelince tanınsın diye tutulur */
let emittedQ: string | null = null

function emitFilters(next: StoreFilters): void {
  if (sameAsCurrent(next)) return
  emittedQ = next.q
  emit('update:filters', next)
}

function onCityChange(value: string): void {
  city.value = value
  emitFilters({ city: value, q: search.value.trim() })
}

function submitSearch(): void {
  emitFilters({ city: city.value, q: search.value.trim() })
}

/** Temizleme düğmeleri kendilerini v-if ile kaldırır (odak boşa düşerdi): odak her zaman DOM'da kalan arama alanına */
function focusSearch(): void {
  document.getElementById(searchId)?.focus()
}

function clearSearch(): void {
  search.value = ''
  emitFilters({ city: city.value, q: '' })
  void nextTick(focusSearch)
}

function clearFilters(): void {
  city.value = ''
  search.value = ''
  emitFilters({ city: '', q: '' })
  void nextTick(focusSearch)
}

watch(debouncedSearch, (value) => {
  emitFilters({ city: city.value, q: value.trim() })
})

// URL değişince (geri/ileri, bağlantı) alanları eşitle; kendi aramamız geri geldiyse alan zaten ondan yenidir
watch(
  () => [props.filters.city, props.filters.q] as const,
  ([nextCity, nextQ]) => {
    const isOwnSearch = nextQ === emittedQ
    emittedQ = null
    if (city.value !== nextCity) city.value = nextCity
    if (!isOwnSearch && search.value.trim() !== nextQ.trim()) search.value = nextQ
  },
)

// Yeni sonuç listesi (filtre / sayfa değişimi) → kendi içinde kayan liste başa döner
const results = ref<HTMLElement | null>(null)
watch(
  () => props.stores,
  () => {
    if (results.value && results.value.scrollTop > 0) results.value.scrollTop = 0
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

function goToFirstPage(): void {
  emit('update:page', 1)
  revealAndFocus(results.value)
}

const skeletonCount = computed(() => Math.min(Math.max(props.stores.length, 3), 6))
</script>

<template>
  <div class="store-locator">
    <div class="store-locator__head">
      <form class="store-locator__filters" role="search" :aria-label="texts.searchLabel" @submit.prevent="submitSearch">
        <div class="store-locator__field" :class="{ 'store-locator__field--filled': search !== '' }">
          <BaseIcon name="search" :size="16" class="store-locator__field-icon" />
          <div class="store-locator__control">
            <label :for="searchId" class="store-locator__label">Konum ara</label>
            <BaseInput
              :id="searchId"
              v-model="search"
              type="search"
              name="q"
              class="store-locator__input"
              :placeholder="texts.searchPlaceholder"
              autocomplete="off"
              enterkeyhint="search"
              :maxlength="100"
            />
          </div>
          <BaseIconButton
            v-if="search !== ''"
            icon="close"
            label="Aramayı temizle"
            size="sm"
            class="store-locator__clear"
            @click="clearSearch"
          />
          <button type="submit" class="store-locator__submit">
            <BaseIcon name="location" :size="16" />
            <span class="visually-hidden">Ara</span>
          </button>
        </div>

        <div class="store-locator__field store-locator__field--select">
          <BaseIcon name="map-pin" :size="16" class="store-locator__field-icon" />
          <div class="store-locator__control">
            <label :for="cityId" class="store-locator__label store-locator__label--fixed">İl</label>
            <BaseSelect
              :id="cityId"
              :model-value="city"
              :options="cityOptions"
              name="city"
              class="store-locator__select"
              @update:model-value="onCityChange"
            />
          </div>
        </div>
      </form>

      <div class="store-locator__bar">
        <p :id="summaryId" class="store-locator__summary" role="status" aria-live="polite">
          {{ summary }}<span v-if="summaryDetail" class="visually-hidden">{{ summaryDetail }}</span>
        </p>
        <BaseButton
          v-if="hasFilters"
          variant="link"
          size="sm"
          icon-left="close"
          class="store-locator__reset"
          @click="clearFilters"
        >
          Filtreleri temizle
        </BaseButton>
      </div>
    </div>

    <h2 :id="listTitleId" class="visually-hidden">{{ texts.listTitle }}</h2>

    <div ref="results" class="store-locator__results" tabindex="-1">
      <ErrorState
        v-if="errorMessage"
        :title="texts.errorTitle"
        :message="errorMessage"
        :loading="loading"
        @retry="emit('retry')"
      />

      <ul v-else-if="showSkeleton" class="store-locator__list" aria-hidden="true">
        <li v-for="index in skeletonCount" :key="`skeleton-${index}`" class="store-locator__item store-locator__skeleton">
          <BaseSkeleton width="65%" :height="20" />
          <BaseSkeleton width="35%" :height="14" />
          <BaseSkeleton :lines="3" :height="14" />
          <BaseSkeleton variant="rect" width="7.5rem" :height="32" />
        </li>
      </ul>

      <EmptyState
        v-else-if="outOfRange"
        variant="plain"
        :title="texts.outOfRangeTitle"
        description="Aradığınız sayfa artık mevcut değil. Listenin başından devam edebilirsiniz."
        class="store-locator__empty"
      >
        <BaseButton variant="outline" size="sm" icon-left="arrow-left" @click="goToFirstPage">İlk sayfaya dön</BaseButton>
      </EmptyState>

      <EmptyState
        v-else-if="isEmpty"
        variant="plain"
        :title="texts.emptyTitle"
        :description="texts.emptyText"
        class="store-locator__empty"
      >
        <BaseButton v-if="hasFilters" variant="outline" size="sm" icon-left="refresh" @click="clearFilters">
          Filtreleri temizle
        </BaseButton>
      </EmptyState>

      <ul
        v-else
        class="store-locator__list"
        :class="{ 'store-locator__list--stale': loading }"
        :aria-busy="loading ? 'true' : undefined"
        :aria-labelledby="listTitleId"
        :aria-describedby="summaryId"
      >
        <li v-for="store in stores" :key="store.slug" class="store-locator__item">
          <StoreCard :store="store" />
        </li>
      </ul>

      <Pagination
        v-if="totalPages > 1 && !outOfRange"
        :page="page"
        :total-pages="totalPages"
        @update:page="emit('update:page', $event)"
      />
    </div>
  </div>
</template>

<style scoped>
/*
 * Profilo "Konum" paneli: yan boşluk --store-locator-pad (mobil 16px, ≥720 32px, ≥1024 48px — bayi bulucu masaüstü
 * paneline 1024px'te geçer, sayfa paneliyle aynı ölçülmüş kırılım); arama bloğu ile liste arasında 32px. Mobilde arama
 * alanları kenardan kenaradır.
 */
.store-locator {
  --store-locator-pad: var(--space-4);

  display: flex;
  flex-direction: column;
  min-width: 0;
  min-height: 0;
}

.store-locator__head {
  display: flex;
  flex-direction: column;
  gap: var(--space-6);
}

/* ---- Arama alanları (Profilo: 64px, surface-alt zemin, saydam 1px çerçeve, 4px köşe, 0 16px iç boşluk) ---- */
.store-locator__filters {
  display: flex;
  flex-direction: column;
  gap: 1px;
}

.store-locator__field {
  position: relative;
  display: flex;
  align-items: center;
  height: 4rem;
  padding: 0 var(--space-4);
  border: 1px solid transparent;
  border-radius: 0;
  background: var(--color-surface-alt);
  transition:
    border-color var(--transition-profilo),
    box-shadow var(--transition-fast);
}

@media (hover: hover) {
  .store-locator__field:hover {
    border-color: var(--color-border-strong);
  }
}

.store-locator__field:focus-within {
  border-color: var(--color-accent);
  box-shadow: var(--focus-ring);
}

/* 24px kutuda 16px ikon, metnin %80'i */
.store-locator__field-icon {
  box-sizing: content-box;
  padding: 0 var(--space-1);
  color: color-mix(in srgb, var(--color-text) 80%, transparent);
  pointer-events: none;
}

.store-locator__control {
  position: relative;
  flex: 1 1 auto;
  align-self: stretch;
  min-width: 0;
  padding-inline: var(--space-2);
}

/* Yüzen etiket: boş ve odaksızken alanın ortasında 16/24, odakta / doluyken üstte 12/16 */
.store-locator__label {
  position: absolute;
  top: 50%;
  right: var(--space-2);
  left: var(--space-2);
  z-index: 1;
  overflow: hidden;
  color: color-mix(in srgb, var(--color-text) 80%, transparent);
  font-size: var(--fs-md);
  line-height: 1.5rem;
  white-space: nowrap;
  text-overflow: ellipsis;
  transform: translateY(-50%);
  pointer-events: none;
  transition:
    top var(--transition-fast),
    font-size var(--transition-fast),
    line-height var(--transition-fast),
    transform var(--transition-fast);
}

.store-locator__field:focus-within .store-locator__label,
.store-locator__field--filled .store-locator__label,
.store-locator__label.store-locator__label--fixed {
  top: 0.625rem;
  font-size: var(--fs-xs);
  line-height: 1rem;
  transform: none;
}

.store-locator__input,
.store-locator__select {
  height: 100%;
}

.store-locator__input :deep(.base-input__field),
.store-locator__select :deep(.base-select__field) {
  height: 100%;
  padding: 1.25rem 0 0;
  border: 0;
  border-radius: 0;
  background: transparent;
  box-shadow: none;
  font-size: var(--fs-md);
  line-height: 1.5rem;
}

.store-locator__input :deep(.base-input__field:focus),
.store-locator__select :deep(.base-select__field:focus) {
  box-shadow: none;
}

/* Etiket yer tutucu görevini görür: örnek metin yalnız odakta görünür */
.store-locator__input :deep(.base-input__field::placeholder) {
  color: transparent;
}

.store-locator__field:focus-within .store-locator__input :deep(.base-input__field::placeholder) {
  color: var(--color-text-muted);
}

.store-locator__select :deep(.base-select__field) {
  padding-right: var(--space-6);
}

.store-locator__select :deep(.base-select__chevron) {
  right: 0;
  width: 1rem;
  height: 1rem;
}

.store-locator__field .store-locator__clear {
  color: var(--color-text-secondary);
}

/* Profilo'daki turuncu konum simgesi (24×48) — burada aramayı gönderir */
.store-locator__submit {
  display: inline-flex;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
  width: 1.5rem;
  height: 3rem;
  padding: 0;
  border: 0;
  border-radius: var(--radius-sm);
  background: transparent;
  color: var(--color-primary);
  cursor: pointer;
  transition: color var(--transition-fast);
}

@media (hover: hover) {
  .store-locator__submit:hover {
    color: var(--color-primary-dark);
  }
}

.store-locator__submit:active {
  color: var(--color-primary-pressed);
}

.store-locator__submit:focus-visible {
  outline: none;
  box-shadow: var(--focus-ring);
}

/* ---- "N Konum" satırı (Profilo: 16/24 600) ---- */
.store-locator__bar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-2) var(--space-4);
  min-height: 1.5rem;
  padding-inline: var(--store-locator-pad);
}

.store-locator__summary {
  margin: 0;
  color: var(--color-text);
  font-size: var(--fs-md);
  font-weight: var(--fw-semibold);
  line-height: 1.5rem;
}

.store-locator__bar .store-locator__reset {
  min-height: 1.5rem;
  padding-block: 0;
}

/* ---- Liste ---- */
.store-locator__results {
  display: flex;
  flex-direction: column;
  gap: var(--space-6);
  margin-top: var(--space-6);
  padding: 0 var(--store-locator-pad) var(--space-8);
}

/* Programla odaklanır (tabindex="-1"): listenin çevresine halka çizilmez */
.store-locator__results:focus {
  outline: none;
  box-shadow: none;
}

.store-locator__list {
  margin: 0;
  padding: 0;
  list-style: none;
  transition: opacity var(--transition);
}

.store-locator__list--stale {
  opacity: 0.55;
}

.store-locator__item {
  min-width: 0;
  margin: 0;
  padding-block: var(--space-6);
}

.store-locator__item:first-child {
  padding-top: 0;
}

.store-locator__item + .store-locator__item {
  border-top: 1px solid var(--color-border-soft);
}

.store-locator__skeleton {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
}

@media (min-width: 720px) {
  .store-locator {
    --store-locator-pad: var(--space-8);

    flex: 1 1 auto;
  }

  .store-locator__head {
    gap: var(--space-4);
  }

  .store-locator__filters {
    gap: var(--space-4);
    padding-inline: var(--store-locator-pad);
  }

  .store-locator__field {
    border-radius: var(--radius-sm);
  }

  /*
   * Panel yükseklik verirse liste kendi içinde kayar; arama alanı yerinde kalır. `position: relative`: kartlardaki
   * görünmez (`.visually-hidden`, mutlak konumlu) etiketler kayan alanı içerme bloğu alır ve onunla kırpılır — aksi
   * hâlde belge yüksekliğini uzatıp alt bilginin altında boşluk bırakıyorlardı (1200×768'de +67px).
   */
  .store-locator__results {
    position: relative;
    flex: 1 1 0;
    min-height: 0;
    margin-top: var(--space-8);
    overflow-y: auto;
    overscroll-behavior: contain;
  }
}

/* Profilo masaüstü paneli (≥1024): 48px yan boşluk → içerik yine 352px */
@media (min-width: 1024px) {
  .store-locator {
    --store-locator-pad: var(--space-12);
  }
}

@media (prefers-reduced-motion: reduce) {
  .store-locator__label,
  .store-locator__field,
  .store-locator__list {
    transition: none;
  }
}
</style>
