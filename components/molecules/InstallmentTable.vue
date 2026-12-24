<script setup lang="ts">
/**
 * InstallmentTable — taksit seçenekleri tablosu (Taksit sayısı | Aylık ödeme | Toplam).
 * Seçenekler ay sayısına göre sıralanır → "Peşin" (1 ay) her zaman ilk satırdır. Peşin tutarıyla aynı toplamlı
 * taksitler "Vade farksız" notu alır.
 * `selectable` → her satırın başında radyo düğmesi (tablo başına benzersiz grup adı, ok tuşlarıyla gezinme);
 * satıra tıklamak da seçer. Seçim `select(months)` ile bildirilir, seçili değer `selected` prop'udur.
 */
import { computed, useId } from 'vue'
import type { InstallmentOption } from '~/types'
import { formatPrice } from '~/utils/format'

const props = withDefaults(
  defineProps<{
    options: InstallmentOption[]
    selected?: number
    selectable?: boolean
  }>(),
  { selected: undefined, selectable: false },
)

const emit = defineEmits<{
  select: [months: number]
}>()

const groupName = `installments-${useId()}`

const rows = computed(() => [...props.options].sort((a, b) => a.months - b.months))
const cashTotal = computed(() => rows.value.find((option) => option.months <= 1)?.total ?? null)
const selectedValue = computed(() => (props.selected === undefined ? '' : String(props.selected)))

function rowLabel(option: InstallmentOption): string {
  return option.label.trim() || (option.months <= 1 ? 'Peşin' : `${option.months} Taksit`)
}

function isInterestFree(option: InstallmentOption): boolean {
  return option.months > 1 && cashTotal.value !== null && option.total <= cashTotal.value + 0.005
}

function choose(months: number): void {
  if (!props.selectable || months === props.selected) return
  emit('select', months)
}

function onRowClick(event: MouseEvent, months: number): void {
  // Radyonun kendisine (veya etiketine) tıklamada seçim zaten radyo üzerinden bildirilir
  if (event.target instanceof Element && event.target.closest('.installment-table__choice')) return
  choose(months)
}
</script>

<template>
  <div class="installment-table">
    <table class="installment-table__table" :class="{ 'installment-table__table--selectable': selectable }">
      <caption class="visually-hidden">Taksit seçenekleri</caption>
      <thead>
        <tr>
          <th v-if="selectable" scope="col" class="installment-table__select-col">
            <span class="visually-hidden">Seçim</span>
          </th>
          <th scope="col">Taksit sayısı</th>
          <th scope="col" class="installment-table__amount">Aylık ödeme</th>
          <th scope="col" class="installment-table__amount">Toplam</th>
        </tr>
      </thead>
      <tbody>
        <tr
          v-for="option in rows"
          :key="option.months"
          class="installment-table__row"
          :class="{ 'installment-table__row--selected': selectable && option.months === selected }"
          @click="onRowClick($event, option.months)"
        >
          <td v-if="selectable" class="installment-table__select-col">
            <BaseRadio
              class="installment-table__choice"
              :model-value="selectedValue"
              :value="String(option.months)"
              :name="groupName"
              @update:model-value="choose(option.months)"
            >
              <span class="visually-hidden">{{ rowLabel(option) }}, aylık {{ formatPrice(option.monthly) }}</span>
            </BaseRadio>
          </td>
          <th scope="row" class="installment-table__label">
            {{ rowLabel(option) }}
            <span v-if="isInterestFree(option)" class="installment-table__note">Vade farksız</span>
          </th>
          <td class="installment-table__amount">{{ formatPrice(option.monthly) }}</td>
          <td class="installment-table__amount installment-table__total">{{ formatPrice(option.total) }}</td>
        </tr>
      </tbody>
    </table>
  </div>
</template>

<style scoped>
.installment-table {
  width: 100%;
  min-width: 0;
  overflow-x: auto;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-sm);
  background: var(--color-surface);
}

.installment-table__table {
  width: 100%;
  border-collapse: collapse;
  color: var(--color-text);
  font-size: var(--fs-sm);
  line-height: var(--lh-tight);
}

/*
 * Hücre boşluğu: 720px altında yatayda 8px — ödeme adımındaki seçilebilir tablo (radyo sütunu + 3 sütun, 6 haneli
 * tutarlar) 375px'te ~307px'lik kartın içine yan kaydırmadan sığar; ≥720 12px 16px.
 */
.installment-table__table th,
.installment-table__table td {
  padding: var(--space-3) var(--space-2);
  border-bottom: 1px solid var(--color-border);
  text-align: left;
  vertical-align: middle;
}

.installment-table__table tbody tr:last-child th,
.installment-table__table tbody tr:last-child td {
  border-bottom: 0;
}

.installment-table__table thead th {
  background: var(--color-surface-alt);
  color: var(--color-text-secondary);
  font-size: var(--fs-xs);
  font-weight: var(--fw-semibold);
  white-space: nowrap;
}

.installment-table__label {
  font-weight: var(--fw-semibold);
}

.installment-table__note {
  display: block;
  margin-top: 0.125rem;
  color: var(--color-success-text);
  font-size: var(--fs-xs);
  font-weight: var(--fw-regular);
}

.installment-table__table .installment-table__amount {
  text-align: right;
  white-space: nowrap;
  font-variant-numeric: tabular-nums;
}

.installment-table__total {
  font-weight: var(--fw-semibold);
}

.installment-table__table .installment-table__select-col {
  width: 2.75rem;
  padding-right: 0;
}

/* ---- Seçilebilir satırlar (radyo hedefi 44px olduğundan dikey boşluk azaltılır) ---- */
.installment-table__table--selectable tbody th,
.installment-table__table--selectable tbody td {
  padding-block: var(--space-1);
}

.installment-table__table--selectable .installment-table__row {
  cursor: pointer;
  transition: background-color var(--transition-fast);
}

@media (hover: hover) {
  .installment-table__table--selectable .installment-table__row:hover {
    background: var(--color-surface-muted);
  }
}

.installment-table__row--selected,
.installment-table__table--selectable .installment-table__row--selected:hover {
  background: var(--color-primary-soft);
}

/* Seçili satır: turuncu açık zemin + sol vurgu çizgisi (metin rengi kontrast için koyu kalır) */
.installment-table__row--selected > :first-child {
  box-shadow: inset 3px 0 0 var(--color-primary);
}

.installment-table .installment-table__choice {
  min-height: 2.75rem;
  align-items: center;
  padding-block: 0;
}

@media (min-width: 720px) {
  .installment-table__table {
    font-size: var(--fs-md);
  }

  .installment-table__table th,
  .installment-table__table td {
    padding: var(--space-3) var(--space-4);
  }

  .installment-table__table thead th {
    font-size: var(--fs-sm);
  }
}
</style>
