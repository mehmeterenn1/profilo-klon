<script setup lang="ts">
/**
 * PressList — basın bültenleri (/press): "Bülten arama" (başlangıç ve bitiş için ay + yıl, turuncu "Ara"), altında
 * tarih + başlıklı akordeon listesi ve sayfalama.
 *
 * - Veri çekmez: `update:filters` / `update:page` yayar; sayfa URL'yi günceller, yeni sonuçları props ile verir.
 *   `filters` URL'deki geçerli aralıktır ('' = sınır yok); geri/ileri ile değişince seçim kutuları eşitlenir.
 * - Arama yalnız "Ara" ile yapılır. Yalnız yıl seçilirse yılın tamamı aranır (başlangıç ocak, bitiş aralık). Yılı
 *   seçilmemiş ay ve başlangıçtan önceki bitiş alan hatasıdır: olay yayılmaz (istek atılmaz), odak ilk hatalı kutuya gider.
 * - Sonuç satırı (`role="status"`) aralığı ve toplamı söyler. Yükleniyor: satır "Yükleniyor…" olur, eski sonuçlar
 *   soluklaşır (eski sonuç yoksa iskelet). Boş sonuç: sade EmptyState + "Aramayı temizle"; son sayfadan büyük `page`:
 *   "İlk sayfaya dön". `errorMessage` doluysa listenin yerinde ErrorState + "Tekrar dene" (`retry`); form yerinde kalır.
 * - Odak: sayfa değişince ve başarılı "Tekrar dene" sonrasında listenin başına, arama temizlenince ilk seçim kutusuna
 *   gider (tıklanan düğme ekrandan kalkınca odak boşa düşmez).
 * - Satır: <720 tarih başlığın üstünde, ≥720 solda ayrı sütunda ve başlıkla aynı taban çizgisinde. Ayırıcı çizgi satırın
 *   tamamındadır; AccordionItem'ın kendi çizgisi kapatılır.
 */
import { computed, nextTick, ref, useId, watch } from 'vue'
import type { PressFilters, PressRelease, SelectOption, ValidationRule } from '~/types'
import { focusFirstInvalid, revealAndFocus } from '~/utils/dom'
import { formatLongDate } from '~/utils/format'

interface SearchValues {
  fromMonth: string
  fromYear: string
  toMonth: string
  toYear: string
}

const props = withDefaults(
  defineProps<{
    releases: PressRelease[]
    /** Bülten bulunan yıllar (meta.years): yıl seçim kutuları */
    years: number[]
    /** URL'deki geçerli aralık (seçim kutularının başlangıç değeri ve geri/ileri eşitlemesi) */
    filters?: PressFilters
    /** Aralığa uyan toplam bülten sayısı (meta.total); verilmezse `releases.length` */
    total?: number
    page?: number
    totalPages?: number
    loading?: boolean
    /** Bültenler yüklenemediyse kullanıcıya gösterilecek mesaj ('' = hata yok) */
    errorMessage?: string
  }>(),
  {
    filters: () => ({ from: '', to: '' }),
    total: undefined,
    page: 1,
    totalPages: 1,
    loading: false,
    errorMessage: '',
  },
)

const emit = defineEmits<{
  'update:filters': [filters: PressFilters]
  'update:page': [page: number]
  retry: []
}>()

const MONTHS = [
  'Ocak',
  'Şubat',
  'Mart',
  'Nisan',
  'Mayıs',
  'Haziran',
  'Temmuz',
  'Ağustos',
  'Eylül',
  'Ekim',
  'Kasım',
  'Aralık',
] as const

/** Boş seçenek seçilebilir kalır: sınır yeniden kaldırılabilsin (BaseSelect `placeholder`'ı seçilemez) */
const MONTH_OPTIONS: SelectOption[] = [
  { value: '', label: 'Ay seçin' },
  ...MONTHS.map((label, index) => ({ value: String(index + 1).padStart(2, '0'), label })),
]

const FIELDS: readonly { name: keyof SearchValues; label: string; kind: 'month' | 'year' }[] = [
  { name: 'fromMonth', label: 'Başlangıç ayı', kind: 'month' },
  { name: 'fromYear', label: 'Başlangıç yılı', kind: 'year' },
  { name: 'toMonth', label: 'Bitiş ayı', kind: 'month' },
  { name: 'toYear', label: 'Bitiş yılı', kind: 'year' },
]

const RANGE_ERROR = 'Bitiş, başlangıçtan önce olamaz.'
const SKELETON_COUNT = 4

const baseId = useId()
const searchTitleId = `${baseId}-search-title`
const listTitleId = `${baseId}-list-title`
const formEl = ref<HTMLFormElement | null>(null)
const resultsEl = ref<HTMLElement | null>(null)

// ---- Arama formu ----
/** Ay seçildiyse yılı da gerekir */
function yearForMonth(monthField: 'fromMonth' | 'toMonth'): ValidationRule<string> {
  return (year, all) => (year === '' && all[monthField] !== '' ? 'Yılı da seçin.' : true)
}

const yearNotBeforeStart: ValidationRule<string> = (year, all) =>
  year !== '' && typeof all.fromYear === 'string' && year < all.fromYear ? RANGE_ERROR : true

/** Aynı yıl içinde bitiş ayı (yıl farklıysa hata yıl kutusundadır) */
const monthNotBeforeStart: ValidationRule<string> = (month, all) =>
  month !== '' &&
  all.toYear !== '' &&
  all.toYear === all.fromYear &&
  typeof all.fromMonth === 'string' &&
  month < all.fromMonth
    ? RANGE_ERROR
    : true

const { values, errors, validate, reset } = useFormValidation<SearchValues>(toSearchValues(props.filters), {
  fromYear: [yearForMonth('fromMonth')],
  toMonth: [monthNotBeforeStart],
  toYear: [yearForMonth('toMonth'), yearNotBeforeStart],
})

/** { from: '2026-03', to: '' } → seçim kutularının değerleri */
function toSearchValues({ from, to }: PressFilters): SearchValues {
  const [fromYear = '', fromMonth = ''] = from.split('-')
  const [toYear = '', toMonth = ''] = to.split('-')
  return { fromMonth, fromYear, toMonth, toYear }
}

function selectedFilters(): PressFilters {
  const { fromMonth, fromYear, toMonth, toYear } = values
  return {
    from: fromYear && `${fromYear}-${fromMonth || '01'}`,
    to: toYear && `${toYear}-${toMonth || '12'}`,
  }
}

/** Adresteki yıl veride yoksa da (ör. eski bağlantı) kutuda görünür */
const yearOptions = computed<SelectOption[]>(() => {
  const { fromYear, toYear } = toSearchValues(props.filters)
  const years = new Set([...props.years.map(String), fromYear, toYear].filter(Boolean))
  return [{ value: '', label: 'Yıl seçin' }, ...[...years].sort().reverse().map((year) => ({ value: year, label: year }))]
})

function fieldId(name: keyof SearchValues): string {
  return `${baseId}-${name}`
}

function onSubmit(): void {
  if (!validate()) {
    void focusFirstInvalid(formEl.value)
    return
  }
  const next = selectedFilters()
  // Kendiliğinden tamamlanan ay kutuda görünür; alanlar yeniden "dokunulmamış" olur, sonraki seçim erken hata göstermez
  reset(toSearchValues(next))
  emit('update:filters', next)
}

function clearSearch(): void {
  const next: PressFilters = { from: '', to: '' }
  reset(toSearchValues(next))
  emit('update:filters', next)
  void nextTick(() => document.getElementById(fieldId('fromMonth'))?.focus())
}

// Adresteki aralık değişince (geri/ileri, bağlantı) seçim kutularını eşitle; yalnız sayfa değişince seçimler kalır
watch([() => props.filters.from, () => props.filters.to], ([from, to]) => reset(toSearchValues({ from, to })))

// ---- Sonuçlar ----
const resultCount = computed(() => props.total ?? props.releases.length)
const hasFilters = computed(() => props.filters.from !== '' || props.filters.to !== '')
const isEmpty = computed(() => props.releases.length === 0)
/** Sonuç var ama istenen sayfa yok (eski bağlantı) */
const outOfRange = computed(() => isEmpty.value && resultCount.value > 0)

const summary = computed(() => {
  if (props.loading) return 'Yükleniyor…'
  if (props.errorMessage) return ''
  const { from, to } = props.filters
  const count = resultCount.value > 0 ? `${resultCount.value} bülten` : 'bülten bulunmuyor'
  if (from && from === to) return `${formatMonth(from)} ayında ${count}`
  if (from && to) return `${formatMonth(from)} ile ${formatMonth(to)} arasında ${count}`
  if (from) return `${formatMonth(from)} ve sonrasında ${count}`
  if (to) return `${formatMonth(to)} ve öncesinde ${count}`
  return `${resultCount.value} bülten`
})

/** "2026-03" → "Mart 2026" */
function formatMonth(value: string): string {
  const [year = '', month = ''] = value.split('-')
  return `${MONTHS[Number(month) - 1] ?? ''} ${year}`.trim()
}

/** Yalnız tarih içeren değer yerel öğle saati sayılır: sunucu ve tarayıcı ayrı saat dilimindeyken gün kaymaz */
function formatDay(date: string): string {
  return formatLongDate(`${date}T12:00:00`)
}

function goToPage(page: number): void {
  emit('update:page', page)
  revealAndFocus(resultsEl.value)
}
</script>

<template>
  <div class="press-list">
    <form
      ref="formEl"
      class="press-list__search"
      role="search"
      :aria-labelledby="searchTitleId"
      novalidate
      autocomplete="off"
      @submit.prevent="onSubmit"
    >
      <h2 :id="searchTitleId" class="press-list__title">Bülten arama</h2>

      <div class="press-list__fields">
        <FormField
          v-for="field in FIELDS"
          :id="fieldId(field.name)"
          :key="field.name"
          v-slot="{ id, describedby, invalid }"
          :label="field.label"
          :error="errors[field.name]"
        >
          <BaseSelect
            :id="id"
            v-model="values[field.name]"
            :options="field.kind === 'month' ? MONTH_OPTIONS : yearOptions"
            :invalid="invalid"
            :describedby="describedby"
          />
        </FormField>

        <BaseButton type="submit" class="press-list__submit">Ara</BaseButton>
      </div>
    </form>

    <section ref="resultsEl" class="press-list__results" tabindex="-1" :aria-labelledby="listTitleId">
      <h2 :id="listTitleId" class="visually-hidden">Bülten listesi</h2>

      <!-- Boş sonuçta satırın yerini EmptyState alır; canlı bölge yine okunur -->
      <div class="press-list__bar" :class="{ 'visually-hidden': isEmpty }">
        <p class="press-list__summary" role="status">{{ summary }}</p>
        <BaseButton
          v-if="hasFilters && !isEmpty"
          variant="link"
          size="sm"
          icon-left="close"
          class="press-list__reset"
          @click="clearSearch"
        >
          Aramayı temizle
        </BaseButton>
      </div>

      <div
        class="press-list__content"
        :class="{ 'press-list__content--stale': loading }"
        :aria-busy="loading ? 'true' : undefined"
      >
        <ErrorState
          v-if="errorMessage"
          title="Bültenler yüklenemedi"
          :message="errorMessage"
          :loading="loading"
          @retry="emit('retry')"
        />

        <div v-else-if="loading && isEmpty" class="press-list__skeleton" aria-hidden="true">
          <BaseSkeleton v-for="index in SKELETON_COUNT" :key="index" variant="rect" width="100%" height="3.5rem" />
        </div>

        <EmptyState
          v-else-if="outOfRange"
          variant="plain"
          title="Bu sayfada bülten bulunmuyor"
          description="Aradığınız sayfa artık mevcut değil. Listenin başından devam edebilirsiniz."
        >
          <BaseButton variant="outline" icon-left="arrow-left" @click="goToPage(1)">İlk sayfaya dön</BaseButton>
        </EmptyState>

        <EmptyState
          v-else-if="isEmpty"
          variant="plain"
          title="Bu aralıkta bülten bulunmuyor"
          description="Başka bir ay ya da yıl seçebilir, bütün bültenleri görmek için aramayı temizleyebilirsiniz."
        >
          <BaseButton v-if="hasFilters" variant="outline" icon-left="refresh" @click="clearSearch">
            Aramayı temizle
          </BaseButton>
        </EmptyState>

        <ul v-else class="press-list__items">
          <li v-for="release in releases" :key="release.slug" class="press-list__item">
            <time :datetime="release.date" class="press-list__date">{{ formatDay(release.date) }}</time>
            <AccordionItem :title="release.title" class="press-list__accordion">
              <p v-for="(paragraph, index) in release.paragraphs" :key="index" class="press-list__text">
                {{ paragraph }}
              </p>
              <NuxtLink v-if="release.link" :to="release.link.to" class="press-list__link">
                {{ release.link.label }}
              </NuxtLink>
            </AccordionItem>
          </li>
        </ul>
      </div>

      <Pagination
        v-if="!isEmpty"
        :page="page"
        :total-pages="totalPages"
        class="press-list__pagination"
        @update:page="goToPage"
      />
    </section>
  </div>
</template>

<style scoped>
.press-list {
  display: flex;
  flex-direction: column;
  gap: var(--space-8);
  min-width: 0;
}

/* ---- Bülten arama: mobilde ikişer kutu + tam genişlik düğme, ≥720 tek satır ---- */
.press-list__search {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
}

.press-list__title {
  margin: 0;
  color: var(--color-text);
  font-size: var(--fs-xl);
  font-weight: var(--fw-semibold);
  line-height: 2rem;
  hyphens: auto;
}

.press-list__fields {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  align-items: start;
  gap: var(--space-4) var(--space-3);
}

.press-list__submit {
  grid-column: 1 / -1;
}

/* ---- Sonuçlar ---- */
.press-list__results {
  min-width: 0;
}

/* Sayfa değişince programla odaklanır (tabindex="-1"): bölümün çevresine halka çizilmez */
.press-list__results:focus {
  outline: none;
  box-shadow: none;
}

.press-list__bar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0 var(--space-4);
  min-height: 2.75rem;
  margin-bottom: var(--space-2);
}

.press-list__summary {
  margin: 0;
  color: var(--color-text);
  font-size: var(--fs-md);
  font-weight: var(--fw-semibold);
  line-height: 1.5rem;
}

.press-list__bar .press-list__reset {
  min-height: 2.75rem;
}

.press-list__content {
  transition: opacity var(--transition);
}

.press-list__content--stale {
  opacity: 0.55;
}

.press-list__skeleton {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
}

.press-list__items {
  margin: 0;
  padding: 0;
  border-bottom: 1px solid var(--color-border-soft);
  list-style: none;
}

.press-list__item {
  margin: 0;
  padding-top: var(--space-3);
  border-top: 1px solid var(--color-border-soft);
}

.press-list__date {
  display: block;
  color: var(--color-text-secondary);
  font-size: var(--fs-sm);
  line-height: 1.25rem;
}

.press-list__item .press-list__accordion {
  min-width: 0;
  border-bottom: 0;
}

/* Tarih başlığın hemen üstünde: satırın üst boşluğu tarihtedir */
.press-list__accordion :deep(.accordion-item__trigger) {
  min-height: 2.75rem;
  padding-top: var(--space-1);
}

.press-list__text {
  max-width: 45rem;
  margin: 0;
}

.press-list__text + .press-list__text {
  margin-top: var(--space-3);
}

.press-list__link {
  display: inline-flex;
  align-items: center;
  min-height: 2.75rem;
  margin-top: var(--space-1);
  color: var(--color-primary);
  text-decoration: underline;
  text-underline-offset: 0.15em;
}

.press-list__link:hover {
  color: var(--color-primary-dark);
}

.press-list__pagination {
  margin-top: var(--space-8);
}

@media (min-width: 720px) {
  .press-list {
    gap: var(--space-10);
  }

  .press-list__search {
    gap: var(--space-6);
  }

  .press-list__title {
    font-size: var(--fs-2xl);
    line-height: 2.25rem;
  }

  .press-list__fields {
    grid-template-columns: repeat(4, minmax(0, 1fr)) auto;
    gap: var(--space-4);
  }

  /* Düğme seçim kutularıyla aynı hizada: üstünde etiket satırı kadar boşluk */
  .press-list__submit {
    grid-column: auto;
    margin-top: calc(var(--fs-sm) * var(--lh-normal) + var(--space-2));
  }

  .press-list__item {
    display: grid;
    grid-template-columns: 8rem minmax(0, 1fr);
    align-items: baseline;
    column-gap: var(--space-6);
    padding-top: 0;
  }

  .press-list__accordion :deep(.accordion-item__trigger) {
    padding-top: var(--space-4);
  }
}

@media (min-width: 1200px) {
  .press-list {
    gap: var(--space-12);
  }

  .press-list__title {
    font-size: var(--fs-3xl);
    line-height: 2.5rem;
  }

  .press-list__fields {
    gap: var(--space-6);
  }

  .press-list__item {
    grid-template-columns: 12rem minmax(0, 1fr);
  }

  .press-list__date {
    font-size: var(--fs-md);
    line-height: 1.5rem;
  }

  .press-list__accordion :deep(.accordion-item__trigger) {
    padding-top: var(--space-6);
  }

  .press-list__link {
    min-height: 0;
    margin-top: var(--space-4);
  }

  .press-list__pagination {
    margin-top: var(--space-10);
  }
}

@media (prefers-reduced-motion: reduce) {
  .press-list__content {
    transition: none;
  }
}
</style>
