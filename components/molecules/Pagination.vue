<script setup lang="ts">
/**
 * Pagination — sayfalama: ‹ 1 … 4 5 6 … 12 ›
 *
 * - `nav aria-label="Sayfalama"`; geçerli sayfa `aria-current="page"`, her düğme "Sayfa N" olarak okunur.
 * - Öğe sayısı sabittir (ilk + son sayfa, geçerli sayfanın her iki yanında `siblingCount` sayfa, gerektiğinde "…"):
 *   tek bir sayfayı gizleyen "…" yerine o sayfanın numarası gösterilir. Mobilde komşu sayısı 0'a iner (sığması için).
 * - `totalPages <= 1` ise hiçbir şey çizilmez. Sayfa değişimi `update:page` ile bildirilir (sayfa/rota yönetir).
 * - Önceki / sonraki okları ilk / son sayfada yerel `disabled` yerine `aria-disabled="true"` alır: odaktaki ok sınıra
 *   varınca odak <body>'ye düşmez, görünüm aynıdır; tıklama yok sayılır (0 ya da toplam + 1 hiçbir zaman yayılmaz).
 */
import { computed } from 'vue'
import { useBreakpoint } from '~/composables/useBreakpoint'

type PageItem = { type: 'page'; page: number } | { type: 'ellipsis'; position: 'start' | 'end' }

const props = withDefaults(
  defineProps<{
    page: number
    totalPages: number
    siblingCount?: number
  }>(),
  { siblingCount: 1 },
)

const emit = defineEmits<{ 'update:page': [page: number] }>()

const { isMobile } = useBreakpoint()

/** Baştaki ve sondaki her zaman görünen sayfa sayısı */
const BOUNDARY_COUNT = 1

const total = computed(() => (Number.isFinite(props.totalPages) ? Math.max(0, Math.floor(props.totalPages)) : 0))
const current = computed(() => {
  const page = Number.isFinite(props.page) ? Math.floor(props.page) : 1
  return Math.min(Math.max(page, 1), Math.max(total.value, 1))
})
const siblings = computed(() =>
  isMobile.value ? 0 : Number.isFinite(props.siblingCount) ? Math.max(0, Math.floor(props.siblingCount)) : 1,
)

function range(start: number, end: number): number[] {
  return end < start ? [] : Array.from({ length: end - start + 1 }, (_, index) => start + index)
}

function pageItems(pages: number[]): PageItem[] {
  return pages.map((page): PageItem => ({ type: 'page', page }))
}

const items = computed<PageItem[]>(() => {
  const count = total.value
  if (count <= 1) return []
  const page = current.value
  const sibling = siblings.value

  const startPages = range(1, Math.min(BOUNDARY_COUNT, count))
  const endPages = range(Math.max(count - BOUNDARY_COUNT + 1, BOUNDARY_COUNT + 1), count)
  const firstEndPage = endPages[0] ?? count + 1

  const siblingsStart = Math.max(
    Math.min(page - sibling, count - BOUNDARY_COUNT - sibling * 2 - 1),
    BOUNDARY_COUNT + 2,
  )
  const siblingsEnd = Math.min(
    Math.max(page + sibling, BOUNDARY_COUNT + sibling * 2 + 2),
    endPages.length > 0 ? firstEndPage - 2 : count - 1,
  )

  const result: PageItem[] = pageItems(startPages)

  if (siblingsStart > BOUNDARY_COUNT + 2) result.push({ type: 'ellipsis', position: 'start' })
  else if (BOUNDARY_COUNT + 1 < count - BOUNDARY_COUNT) result.push({ type: 'page', page: BOUNDARY_COUNT + 1 })

  result.push(...pageItems(range(siblingsStart, siblingsEnd)))

  if (siblingsEnd < count - BOUNDARY_COUNT - 1) result.push({ type: 'ellipsis', position: 'end' })
  else if (count - BOUNDARY_COUNT > BOUNDARY_COUNT) result.push({ type: 'page', page: count - BOUNDARY_COUNT })

  result.push(...pageItems(endPages))
  return result
})

function itemKey(item: PageItem): string {
  return item.type === 'page' ? `page-${item.page}` : `ellipsis-${item.position}`
}

/** Sınırdaki (aria-disabled) oklar da buraya gelir: aralık dışı (0 / toplam + 1) ya da geçerli sayfa yayılmaz */
function goTo(page: number): void {
  if (page < 1 || page > total.value || page === current.value) return
  emit('update:page', page)
}
</script>

<template>
  <nav v-if="total > 1" class="pagination" aria-label="Sayfalama">
    <ul class="pagination__list">
      <li class="pagination__item">
        <BaseIconButton
          icon="chevron-left"
          label="Önceki sayfa"
          variant="outline"
          class="pagination__arrow"
          :aria-disabled="current <= 1 ? 'true' : undefined"
          @click="goTo(current - 1)"
        />
      </li>

      <li v-for="item in items" :key="itemKey(item)" class="pagination__item">
        <span v-if="item.type === 'ellipsis'" class="pagination__ellipsis" aria-hidden="true">…</span>
        <button
          v-else
          type="button"
          class="pagination__page"
          :class="{ 'pagination__page--current': item.page === current }"
          :aria-current="item.page === current ? 'page' : undefined"
          :aria-label="`Sayfa ${item.page}`"
          @click="goTo(item.page)"
        >
          {{ item.page }}
        </button>
      </li>

      <li class="pagination__item">
        <BaseIconButton
          icon="chevron-right"
          label="Sonraki sayfa"
          variant="outline"
          class="pagination__arrow"
          :aria-disabled="current >= total ? 'true' : undefined"
          @click="goTo(current + 1)"
        />
      </li>
    </ul>
    <p class="visually-hidden" aria-live="polite">Sayfa {{ current }} / {{ total }}</p>
  </nav>
</template>

<style scoped>
.pagination {
  display: flex;
  justify-content: center;
  min-width: 0;
}

.pagination__list {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: center;
  gap: var(--space-1);
  /* info layout'unun zengin metin liste kuralları (.prose ul / li + li) sayfalamayı kaydırmasın */
  margin: 0;
  padding: 0;
  list-style: none;
}

.pagination__item {
  display: flex;
  margin: 0;
}

.pagination__page {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 2.75rem;
  height: 2.75rem;
  padding: 0 var(--space-2);
  border: 1px solid transparent;
  border-radius: var(--radius-sm);
  color: var(--color-text);
  font-size: var(--fs-md);
  font-weight: var(--fw-semibold);
  font-variant-numeric: tabular-nums;
  transition:
    background-color var(--transition-fast),
    border-color var(--transition-fast),
    color var(--transition-fast);
}

@media (hover: hover) {
  .pagination__page:not(.pagination__page--current):hover {
    border-color: var(--color-border-blue);
    background: var(--color-surface);
    color: var(--color-brand);
  }
}

.pagination__page--current {
  border-color: var(--color-brand);
  background: var(--color-brand);
  color: var(--color-text-inverse);
  cursor: default;
}

.pagination__ellipsis {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 1.75rem;
  height: 2.75rem;
  color: var(--color-text-muted);
  user-select: none;
}

@media (min-width: 720px) {
  .pagination__list {
    flex-wrap: nowrap;
    gap: var(--space-2);
  }
}

@media (min-width: 1200px) {
  .pagination__page {
    min-width: 2.5rem;
    height: 2.5rem;
  }

  .pagination__ellipsis {
    height: 2.5rem;
  }

  .pagination__list .pagination__arrow {
    --ib-size: 2.5rem;
    --ib-icon: 1.25rem;
  }
}
</style>
