<script setup lang="ts">
/**
 * FaqAccordion — arama kutulu, gruplu SSS akordeonu (Profilo SSS: grup başlıkları + turuncu chevron'lu satırlar).
 *
 * - Arama: soru + cevapta, Türkçe karakter ve büyük/küçük harf duyarsız (utils/faq → normalizeSearch + katlama),
 *   tüm kelimeler eşleşmeli; eşleşme sayısı canlı bölgede duyurulur, cevaplardaki eşleşmeler <mark> ile vurgulanır,
 *   sonuç yoksa EmptyState (+ aramayı temizle / bize ulaşın). Az sonuçta (≤ 3) eşleşen sorular kendiliğinden açılır.
 * - Grup başlıkları (h2, Profilo: 24/32 → 28/36 → 32/40) + AccordionItem (h3); Profilo'da konu kısayolu yoktur.
 * - Derin bağlantı: her soru sorudan türetilen kimliği taşır (`/faq#siparislerimi-nasil-takip-edebilirim`) → sayfa o soru açık gelir,
 *   odak sorunun düğmesine taşınır; aynı sayfada hash değişince de çalışır.
 * - Klavye: soru düğmeleri arasında ↑/↓/Home/End ile gezinme (Enter/Boşluk aç/kapa — yerel düğme davranışı).
 * - SSR: tüm sorular ve cevaplar ilk HTML'dedir (kapalı cevaplar DOM'da, `inert`) → SEO ve JS'siz okuma.
 */
import { computed, nextTick, onMounted, reactive, ref, useId, watch } from 'vue'
import type { FaqGroup, FaqTextSegment } from '~/types'
import { buildFaqSections, countFaqItems, filterFaqSections, highlightFaqText, tokenizeFaqQuery } from '~/utils/faq'

const props = defineProps<{
  groups: FaqGroup[]
}>()

/** Bu sayı ve altındaki sonuçlar aramada kendiliğinden açılır */
const AUTO_OPEN_LIMIT = 3

const route = useRoute()
const baseId = useId()
const searchId = `${baseId}-search`
const statusId = `${baseId}-status`

const query = ref('')
const debouncedQuery = useDebouncedRef(query, 300)
const openIds = reactive(new Set<string>())
const groupsContainer = ref<HTMLElement | null>(null)
const searchInputWrapper = ref<HTMLElement | null>(null)

const sections = computed(() => buildFaqSections(props.groups))
const totalCount = computed(() => countFaqItems(sections.value))
const tokens = computed(() => tokenizeFaqQuery(query.value))
const hasQuery = computed(() => tokens.value.length > 0)
const visibleSections = computed(() => filterFaqSections(sections.value, query.value))
const matchCount = computed(() => countFaqItems(visibleSections.value))

/** Canlı bölge metni (yazarken her tuşta değil, 300 ms durunca güncellenir) */
const statusText = computed(() => {
  const term = debouncedQuery.value.trim()
  if (tokenizeFaqQuery(term).length === 0) {
    return `${sections.value.length} konu başlığında ${totalCount.value} soru`
  }
  const count = countFaqItems(filterFaqSections(sections.value, term))
  return count > 0 ? `“${term}” için ${count} soru bulundu` : `“${term}” için sonuç bulunamadı`
})

const noResults = computed(() => hasQuery.value && matchCount.value === 0)

function segments(text: string): FaqTextSegment[] {
  return highlightFaqText(text, tokens.value)
}

function isOpen(id: string): boolean {
  return openIds.has(id)
}

function setOpen(id: string, value: boolean): void {
  if (value) openIds.add(id)
  else openIds.delete(id)
}

function focusSearch(): void {
  searchInputWrapper.value?.querySelector('input')?.focus()
}

function clearSearch(): void {
  query.value = ''
  focusSearch()
}

function onSearchKeydown(event: KeyboardEvent): void {
  if (event.key === 'Escape' && query.value !== '') {
    // Arama kutusu bir modal/çekmece içinde olsa bile önce yalnız aramayı temizle
    event.preventDefault()
    query.value = ''
  }
}

// Az sayıda sonuç → cevapları göster (vurgular görünür olsun)
watch(debouncedQuery, (value) => {
  const visible = filterFaqSections(sections.value, value)
  if (tokenizeFaqQuery(value).length === 0 || countFaqItems(visible) > AUTO_OPEN_LIMIT) return
  for (const section of visible) {
    for (const item of section.items) openIds.add(item.id)
  }
})

// ---- Klavye: soru düğmeleri arasında ok tuşlarıyla gezinme ----
function triggerButtons(): HTMLButtonElement[] {
  return Array.from(groupsContainer.value?.querySelectorAll<HTMLButtonElement>('button[aria-expanded][aria-controls]') ?? [])
}

function onGroupsKeydown(event: KeyboardEvent): void {
  if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) return
  const target = event.target
  if (!(target instanceof HTMLButtonElement) || !target.matches('[aria-expanded][aria-controls]')) return
  const buttons = triggerButtons()
  const index = buttons.indexOf(target)
  if (index === -1 || buttons.length === 0) return
  event.preventDefault()
  let next = index
  if (event.key === 'ArrowDown') next = (index + 1) % buttons.length
  else if (event.key === 'ArrowUp') next = (index - 1 + buttons.length) % buttons.length
  else if (event.key === 'Home') next = 0
  else next = buttons.length - 1
  buttons[next]?.focus()
}

// ---- Derin bağlantı: /faq#soru-kimligi ----
function hashToId(hash: string): string {
  const raw = hash.replace(/^#/, '')
  if (raw === '') return ''
  try {
    return decodeURIComponent(raw)
  } catch {
    return raw
  }
}

async function revealFromHash(hash: string, scroll: boolean): Promise<void> {
  const id = hashToId(hash)
  if (!id) return
  const exists = sections.value.some((section) => section.items.some((item) => item.id === id))
  if (!exists) return
  const shown = visibleSections.value.some((section) => section.items.some((item) => item.id === id))
  if (!shown) query.value = ''
  openIds.add(id)
  await nextTick()
  const element = document.getElementById(id)
  if (!element) return
  const rect = element.getBoundingClientRect()
  if (scroll || !shown || rect.top < 0 || rect.top > window.innerHeight * 0.6) {
    element.scrollIntoView({ block: 'start' })
  }
  document.getElementById(`${id}-button`)?.focus({ preventScroll: true })
}

onMounted(() => {
  void revealFromHash(route.hash, false)
})

watch(
  () => route.hash,
  (hash) => {
    void revealFromHash(hash, true)
  },
)
</script>

<template>
  <div class="faq-accordion">
    <div class="faq-accordion__search" role="search" aria-label="Sıkça sorulan sorularda ara">
      <label :for="searchId" class="faq-accordion__search-label">Sorularda arayın</label>
      <div ref="searchInputWrapper" class="faq-accordion__search-field">
        <BaseIcon name="search" :size="20" class="faq-accordion__search-icon" />
        <BaseInput
          :id="searchId"
          v-model="query"
          type="search"
          class="faq-accordion__search-input"
          placeholder="Örn. kargo ücreti, iade süresi, taksit"
          autocomplete="off"
          enterkeyhint="search"
          :maxlength="100"
          :describedby="statusId"
          @keydown="onSearchKeydown"
        />
        <BaseIconButton
          v-if="query !== ''"
          icon="close"
          label="Aramayı temizle"
          size="sm"
          class="faq-accordion__search-clear"
          @click="clearSearch"
        />
      </div>
      <p :id="statusId" class="faq-accordion__status" role="status" aria-live="polite">{{ statusText }}</p>
    </div>

    <EmptyState
      v-if="noResults"
      icon="help-circle"
      title="Aradığınız soruyu bulamadık"
      description="Farklı bir kelimeyle aramayı deneyebilir ya da sorunuzu doğrudan bize iletebilirsiniz."
      class="faq-accordion__empty"
    >
      <BaseButton variant="outline" icon-left="refresh" @click="clearSearch">Aramayı temizle</BaseButton>
      <BaseButton variant="secondary" icon-left="mail" to="/contact">Bize ulaşın</BaseButton>
    </EmptyState>

    <div v-else ref="groupsContainer" class="faq-accordion__groups" @keydown="onGroupsKeydown">
      <section
        v-for="section in visibleSections"
        :id="section.id"
        :key="section.id"
        class="faq-accordion__group"
        :aria-labelledby="`${section.id}-title`"
      >
        <h2 :id="`${section.id}-title`" class="faq-accordion__group-title">
          {{ section.title }}
          <span v-if="hasQuery" class="faq-accordion__group-count">({{ section.items.length }})</span>
        </h2>
        <div class="faq-accordion__items">
          <AccordionItem
            v-for="item in section.items"
            :id="item.id"
            :key="item.id"
            :title="item.question"
            :heading-level="3"
            :open="isOpen(item.id)"
            class="faq-accordion__item"
            @update:open="setOpen(item.id, $event)"
          >
            <p class="faq-accordion__answer">
              <template v-for="(segment, index) in segments(item.answer)" :key="index">
                <mark v-if="segment.match" class="faq-accordion__mark">{{ segment.text }}</mark>
                <template v-else>{{ segment.text }}</template>
              </template>
            </p>
          </AccordionItem>
        </div>
      </section>
    </div>
  </div>
</template>

<style scoped>
.faq-accordion {
  display: flex;
  flex-direction: column;
  gap: var(--space-8);
  min-width: 0;
}

/* ---- Arama (Profilo'da yok; işlevsel olduğu için sayfanın sade diliyle: kutusuz, dar sütun) ---- */
.faq-accordion__search {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
  max-width: 40rem;
}

.faq-accordion__search-label {
  color: var(--color-text);
  font-size: var(--fs-sm);
  font-weight: var(--fw-semibold);
  line-height: 1.25rem;
}

.faq-accordion__search-field {
  position: relative;
}

.faq-accordion__search-icon {
  position: absolute;
  top: 50%;
  left: var(--space-4);
  z-index: 1;
  color: var(--color-text-secondary);
  transform: translateY(-50%);
  pointer-events: none;
}

.faq-accordion__search-input :deep(.base-input__field) {
  padding-right: 3.25rem;
  padding-left: 2.875rem;
}

.faq-accordion__search-field .faq-accordion__search-clear {
  position: absolute;
  top: 50%;
  right: var(--space-1);
  color: var(--color-text-secondary);
  transform: translateY(-50%);
}

.faq-accordion__status {
  margin: 0;
  color: var(--color-text-secondary);
  font-size: var(--fs-sm);
  line-height: var(--lh-normal);
}

/* ---- Gruplar (Profilo: gruplar arası 32 → 64 → 80px; başlık → ilk satır 24 → 32 → 48px) ---- */
.faq-accordion__groups {
  display: flex;
  flex-direction: column;
  gap: var(--space-8);
}

.faq-accordion__group {
  display: flex;
  flex-direction: column;
  gap: var(--space-6);
  scroll-margin-top: calc(var(--header-height-compact) + var(--space-4));
}

.faq-accordion__group-title {
  max-width: 72.5rem;
  margin: 0;
  color: var(--color-text);
  font-size: var(--fs-xl);
  font-weight: var(--fw-semibold);
  line-height: 2rem;
  hyphens: auto;
}

.faq-accordion__group-count {
  color: var(--color-text-secondary);
  font-size: var(--fs-md);
  font-weight: var(--fw-regular);
}

.faq-accordion__item {
  scroll-margin-top: calc(var(--header-height-compact) + var(--space-4));
}

/* Profilo SSS: satırlar arasında ince çizgi, grubun son satırında çizgi yok */
.faq-accordion__items > .faq-accordion__item:last-child {
  border-bottom: 0;
}

/* Profilo: cevap metni ana metin rengi, tam genişlik; boyut AccordionItem içeriğinden (14/20, ≥1600 16/24) */
.faq-accordion__answer {
  margin: 0;
  color: var(--color-text);
  white-space: pre-line;
}

.faq-accordion__mark {
  padding: 0 0.0625rem;
  border-radius: 2px;
  background: var(--color-primary-soft-2);
  color: var(--color-text);
}

@media (min-width: 720px) {
  .faq-accordion,
  .faq-accordion__groups {
    gap: var(--space-16);
  }

  .faq-accordion__group {
    gap: var(--space-8);
  }

  .faq-accordion__group-title {
    font-size: var(--fs-2xl);
    line-height: 2.25rem;
  }
}

@media (min-width: 1200px) {
  .faq-accordion,
  .faq-accordion__groups {
    gap: var(--space-20);
  }

  .faq-accordion__group {
    gap: var(--space-12);
  }

  .faq-accordion__group-title {
    font-size: var(--fs-3xl);
    line-height: 2.5rem;
  }
}
</style>
