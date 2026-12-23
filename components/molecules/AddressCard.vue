<script setup lang="ts">
/**
 * AddressCard — kayıtlı adres kartı (Adreslerim, ödeme adımı adres seçimi).
 * Başlık (Ev / İş) + "Varsayılan" / "Kurumsal" rozetleri, ad soyad, telefon, adres satırları
 * (mahalle + açık adres, ilçe / il + posta kodu) ve kurumsal adreste firma + vergi bilgileri.
 * - `selectable` → kart bir radyo seçeneğidir (BaseRadio etiketi kartın içeriğini sarar; seçili kart turuncu kenarlıklı).
 *   Radyo adı her kart için benzersizdir: aynı sayfada iki liste (teslimat + fatura) birbirinin seçimini bozmaz;
 *   kartlar Tab ile gezilir, Boşluk ile seçilir. Seçim `select(address)` ile bildirilir.
 * - `showActions` → "Düzenle" / "Sil" / "Varsayılan yap" (eylem düğmeleri etiketin dışındadır — iç içe etkileşim yok).
 */
import { computed, useId } from 'vue'
import { BaseRadio } from '#components'
import type { Address } from '~/types'
import { formatPhone } from '~/utils/format'

const props = withDefaults(
  defineProps<{
    address: Address
    selectable?: boolean
    selected?: boolean
    showActions?: boolean
  }>(),
  { selectable: false, selected: false, showActions: false },
)

const emit = defineEmits<{
  select: [address: Address]
  edit: [address: Address]
  delete: [address: Address]
  'set-default': [address: Address]
}>()

const radioName = `address-${useId()}`

const title = computed(() => props.address.title.trim() || 'Adres')
const isCorporate = computed(() => props.address.type === 'corporate')
const fullName = computed(() => `${props.address.firstName} ${props.address.lastName}`.trim())
const phone = computed(() => (props.address.phone ? formatPhone(props.address.phone) : ''))
const streetLine = computed(() =>
  [props.address.neighborhood, props.address.addressLine]
    .map((part) => part.trim())
    .filter(Boolean)
    .join(', '),
)
const cityLine = computed(() => {
  const place = [props.address.district, props.address.city]
    .map((part) => part.trim())
    .filter(Boolean)
    .join(' / ')
  return [place, props.address.postalCode.trim()].filter(Boolean).join(' ')
})
const taxLine = computed(() =>
  [
    props.address.taxOffice.trim() ? `Vergi dairesi: ${props.address.taxOffice.trim()}` : '',
    props.address.taxNumber.trim() ? `Vergi no: ${props.address.taxNumber.trim()}` : '',
  ]
    .filter(Boolean)
    .join(' · '),
)

/** Seçilebilir kartta içerik BaseRadio etiketinin içine, aksi halde düz bir <div>'e yerleşir */
const mainComponent = computed(() => (props.selectable ? BaseRadio : 'div'))
const mainBindings = computed((): Record<string, string> => {
  if (!props.selectable) return {}
  return { modelValue: props.selected ? props.address.id : '', value: props.address.id, name: radioName }
})

function onSelect(): void {
  if (props.selectable) emit('select', props.address)
}
</script>

<template>
  <article
    class="address-card"
    :class="{
      'address-card--selectable': selectable,
      'address-card--selected': selectable && selected,
    }"
    :aria-label="`${title} adresi`"
  >
    <component :is="mainComponent" class="address-card__main" v-bind="mainBindings" @update:model-value="onSelect">
      <span class="address-card__body">
        <span class="address-card__header">
          <span class="address-card__title">
            <BaseIcon class="address-card__title-icon" :name="isCorporate ? 'store' : 'home'" :size="18" />
            {{ title }}
          </span>
          <BaseBadge v-if="address.isDefault" variant="blue" size="sm">Varsayılan</BaseBadge>
          <BaseBadge v-if="isCorporate" variant="grey" size="sm">Kurumsal</BaseBadge>
        </span>
        <span v-if="fullName" class="address-card__name">{{ fullName }}</span>
        <span v-if="phone" class="address-card__line">
          <span class="visually-hidden">Telefon: </span>{{ phone }}
        </span>
        <span v-if="streetLine" class="address-card__line">{{ streetLine }}</span>
        <span v-if="cityLine" class="address-card__line">{{ cityLine }}</span>
        <span v-if="isCorporate && (address.companyName || taxLine)" class="address-card__company">
          <span v-if="address.companyName" class="address-card__line address-card__line--strong">
            {{ address.companyName }}
          </span>
          <span v-if="taxLine" class="address-card__line">{{ taxLine }}</span>
        </span>
      </span>
    </component>

    <div v-if="showActions" class="address-card__actions">
      <BaseButton class="address-card__action" variant="link" size="sm" icon-left="edit" @click="emit('edit', address)">
        Düzenle<span class="visually-hidden">: {{ title }} adresi</span>
      </BaseButton>
      <BaseButton
        class="address-card__action address-card__action--danger"
        variant="link"
        size="sm"
        icon-left="trash"
        @click="emit('delete', address)"
      >
        Sil<span class="visually-hidden">: {{ title }} adresi</span>
      </BaseButton>
      <BaseButton
        v-if="!address.isDefault"
        class="address-card__action"
        variant="link"
        size="sm"
        icon-left="check-circle"
        @click="emit('set-default', address)"
      >
        Varsayılan yap<span class="visually-hidden">: {{ title }} adresi</span>
      </BaseButton>
    </div>
  </article>
</template>

<style scoped>
.address-card {
  display: flex;
  flex-direction: column;
  height: 100%;
  min-width: 0;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-sm);
  background: var(--color-surface);
  color: var(--color-text);
  transition:
    border-color var(--transition-fast),
    box-shadow var(--transition-fast);
}

.address-card .address-card__main {
  display: flex;
  flex: 1;
  min-width: 0;
  min-height: 0;
  padding: var(--space-5);
}

/* Seçilebilir kart: radyo etiketi kalan genişliği kaplar */
.address-card--selectable :deep(.base-radio__label) {
  flex: 1;
  min-width: 0;
}

@media (hover: hover) {
  .address-card--selectable:hover {
    border-color: var(--color-primary-strong);
  }
}

.address-card--selected {
  border-color: var(--color-primary);
  box-shadow: inset 0 0 0 1px var(--color-primary);
}

.address-card--selectable:has(input:focus-visible) {
  box-shadow: var(--focus-ring);
}

.address-card--selected:has(input:focus-visible) {
  box-shadow:
    inset 0 0 0 1px var(--color-primary),
    var(--focus-ring);
}

.address-card__body {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: var(--space-1);
  min-width: 0;
  font-size: var(--fs-sm);
  line-height: var(--lh-normal);
}

.address-card__header {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-2);
  margin-bottom: var(--space-2);
}

.address-card__title {
  display: inline-flex;
  align-items: center;
  gap: var(--space-2);
  color: var(--color-text);
  font-size: var(--fs-md);
  font-weight: var(--fw-semibold);
  line-height: var(--lh-tight);
}

.address-card__title-icon {
  color: var(--color-brand);
}

.address-card__name {
  font-weight: var(--fw-semibold);
}

.address-card__line {
  display: block;
  color: var(--color-text-secondary);
  overflow-wrap: anywhere;
}

.address-card__line--strong {
  color: var(--color-text);
  font-weight: var(--fw-semibold);
}

.address-card__company {
  display: flex;
  flex-direction: column;
  gap: 0.125rem;
  margin-top: var(--space-2);
  padding-top: var(--space-2);
  border-top: 1px dashed var(--color-border);
}

/* ---- Eylemler ---- */
.address-card__actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0 var(--space-5);
  padding: 0 var(--space-5) var(--space-2);
  border-top: 1px solid var(--color-border);
}

.address-card .address-card__action {
  min-height: 2.75rem;
}

.address-card .address-card__action--danger {
  --btn-fg: var(--color-danger);
  --btn-fg-hover: var(--color-danger);
}
</style>
