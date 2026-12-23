<script setup lang="ts">
/**
 * AddressForm — doğrulamalı teslimat / fatura adresi formu (bireysel veya kurumsal).
 *
 * - Alanlar `types/user.ts` → AddressInput ile birebir aynıdır: başlık, tür, ad, soyad, telefon, il, ilçe, mahalle,
 *   açık adres, posta kodu, (kurumsal) firma adı / vergi dairesi / vergi no, varsayılan adres.
 * - Doğrulama `useFormValidation` + `rules` (utils/validators.ts); hata mesajı alanın altında, blur'da ve gönderimde görünür.
 *   Kurumsal alanlar yalnız "Kurumsal" seçiliyken zorunludur. Geçersiz gönderimde odak ilk hatalı alana taşınır.
 * - Telefon blur'da "0532 123 45 67" biçimine getirilir; gönderilen veride metinler kırpılmıştır, bireysel adreste
 *   kurumsal alanlar boştur.
 * - Olaylar: `submit(input: AddressInput)`, `cancel` ("Vazgeç" düğmesi yalnız `@cancel` dinleniyorsa çizilir).
 * - `initial` değişirse form o değerlerle sıfırlanır (aynı form başka bir adres için yeniden kullanılabilir).
 */
import { computed, getCurrentInstance, nextTick, ref, useId, watch } from 'vue'
import type { AddressInput, AddressType, SelectOption, ValidationRule, ValidationSchema } from '~/types'
import { TURKISH_CITIES } from '~/utils/constants'
import { formatPhone } from '~/utils/format'
import { rules } from '~/utils/validators'

const props = withDefaults(
  defineProps<{
    initial?: Partial<AddressInput>
    submitting?: boolean
    submitLabel?: string
  }>(),
  { initial: undefined, submitting: false, submitLabel: 'Adresi kaydet' },
)

const emit = defineEmits<{
  submit: [input: AddressInput]
  cancel: []
}>()

/** "Vazgeç" düğmesi yalnız üst bileşen `cancel` olayını dinliyorsa anlamlıdır */
const hasCancelListener = Boolean(getCurrentInstance()?.vnode.props?.onCancel)

const EMPTY_ADDRESS: AddressInput = {
  title: '',
  type: 'individual',
  firstName: '',
  lastName: '',
  phone: '',
  city: '',
  district: '',
  neighborhood: '',
  addressLine: '',
  postalCode: '',
  companyName: '',
  taxOffice: '',
  taxNumber: '',
  isDefault: false,
}

const TYPE_OPTIONS: { value: AddressType; label: string }[] = [
  { value: 'individual', label: 'Bireysel' },
  { value: 'corporate', label: 'Kurumsal' },
]

const cityOptions: SelectOption[] = TURKISH_CITIES.map((city) => ({ value: city, label: city }))

/** Boş/eksik alanlar varsayılanlarla tamamlanır (yalnız metin alanları kopyalanır) */
function toValues(initial: Partial<AddressInput> | undefined): AddressInput {
  const source = initial ?? {}
  const text = (value: string | undefined): string => (typeof value === 'string' ? value : '')
  return {
    title: text(source.title),
    type: source.type === 'corporate' ? 'corporate' : 'individual',
    firstName: text(source.firstName),
    lastName: text(source.lastName),
    phone: source.phone ? formatPhone(source.phone) : '',
    city: text(source.city),
    district: text(source.district),
    neighborhood: text(source.neighborhood),
    addressLine: text(source.addressLine),
    postalCode: text(source.postalCode),
    companyName: text(source.companyName),
    taxOffice: text(source.taxOffice),
    taxNumber: text(source.taxNumber),
    isDefault: source.isDefault === true,
  }
}

/** Yalnız kurumsal adreste zorunlu alan */
function requiredIfCorporate(message: string): ValidationRule<string> {
  return (value, all) => (all.type === 'corporate' && value.trim() === '' ? message : true)
}

/** Vergi kimlik no (10 hane) veya T.C. kimlik no (11 hane) */
const taxNumberRule: ValidationRule<string> = (value, all) =>
  all.type !== 'corporate' || value.trim() === '' || /^\d{10,11}$/.test(value.trim())
    ? true
    : 'Vergi numarası 10 (VKN) veya 11 (TCKN) haneli olmalıdır.'

const schema: ValidationSchema<AddressInput> = {
  title: [rules.required('Adres başlığını girin.'), rules.maxLength(30)],
  firstName: [rules.required('Adınızı girin.'), rules.personName(), rules.maxLength(40)],
  lastName: [rules.required('Soyadınızı girin.'), rules.personName(), rules.maxLength(40)],
  phone: [rules.required('Cep telefonu numaranızı girin.'), rules.phoneTR()],
  city: [rules.required('Lütfen il seçin.')],
  district: [rules.required('İlçe bilgisini girin.'), rules.maxLength(40)],
  neighborhood: [rules.required('Mahalle bilgisini girin.'), rules.maxLength(60)],
  addressLine: [
    rules.required('Açık adresinizi girin.'),
    rules.minLength(10, 'Açık adres en az 10 karakter olmalıdır (cadde, sokak, bina ve daire no).'),
    rules.maxLength(250),
  ],
  postalCode: [rules.postalCode()],
  companyName: [requiredIfCorporate('Firma adını girin.'), rules.maxLength(80)],
  taxOffice: [requiredIfCorporate('Vergi dairesini girin.'), rules.maxLength(60)],
  taxNumber: [requiredIfCorporate('Vergi numarasını girin.'), taxNumberRule],
}

const { values, errors, touch, validate, reset } = useFormValidation<AddressInput>(toValues(props.initial), schema)

watch(
  () => props.initial,
  (next) => reset(toValues(next)),
  { deep: true },
)

const baseId = useId()
const ids = {
  type: `${baseId}-type`,
  title: `${baseId}-title`,
  firstName: `${baseId}-first-name`,
  lastName: `${baseId}-last-name`,
  phone: `${baseId}-phone`,
  city: `${baseId}-city`,
  district: `${baseId}-district`,
  neighborhood: `${baseId}-neighborhood`,
  addressLine: `${baseId}-address-line`,
  postalCode: `${baseId}-postal-code`,
  companyName: `${baseId}-company`,
  taxOffice: `${baseId}-tax-office`,
  taxNumber: `${baseId}-tax-number`,
  isDefault: `${baseId}-default`,
}

const formEl = ref<HTMLFormElement | null>(null)
const isCorporate = computed(() => values.type === 'corporate')
/** Düzenlenen adres zaten varsayılansa işaret kaldırılamaz (her zaman bir varsayılan adres kalır) */
const defaultLocked = computed(() => props.initial?.isDefault === true)

function setType(value: string): void {
  values.type = value === 'corporate' ? 'corporate' : 'individual'
}

function onPhoneBlur(): void {
  values.phone = formatPhone(values.phone.trim())
  touch('phone')
}

function buildInput(): AddressInput {
  const corporate = values.type === 'corporate'
  return {
    title: values.title.trim(),
    type: corporate ? 'corporate' : 'individual',
    firstName: values.firstName.trim(),
    lastName: values.lastName.trim(),
    phone: formatPhone(values.phone.trim()),
    city: values.city.trim(),
    district: values.district.trim(),
    neighborhood: values.neighborhood.trim(),
    addressLine: values.addressLine.trim(),
    postalCode: values.postalCode.trim(),
    companyName: corporate ? values.companyName.trim() : '',
    taxOffice: corporate ? values.taxOffice.trim() : '',
    taxNumber: corporate ? values.taxNumber.trim() : '',
    isDefault: values.isDefault || defaultLocked.value,
  }
}

async function focusFirstInvalid(): Promise<void> {
  await nextTick()
  const field = formEl.value?.querySelector<HTMLElement>('[aria-invalid="true"]')
  field?.focus()
}

function onSubmit(): void {
  if (props.submitting) return
  if (!validate()) {
    void focusFirstInvalid()
    return
  }
  emit('submit', buildInput())
}
</script>

<template>
  <form ref="formEl" class="address-form" novalidate @submit.prevent="onSubmit">
    <fieldset class="address-form__fieldset">
      <legend class="address-form__legend">Adres türü</legend>
      <div class="address-form__types">
        <BaseRadio
          v-for="option in TYPE_OPTIONS"
          :key="option.value"
          class="address-form__type"
          :class="{ 'address-form__type--active': values.type === option.value }"
          :model-value="values.type"
          :value="option.value"
          :name="ids.type"
          :label="option.label"
          @update:model-value="setType"
        />
      </div>
    </fieldset>

    <div class="address-form__grid">
      <FormField
        v-slot="{ id, describedby, invalid }"
        :id="ids.title"
        class="address-form__field"
        label="Adres başlığı"
        hint="Örneğin Ev, İş veya Yazlık"
        required
        :error="errors.title"
      >
        <BaseInput
          :id="id"
          v-model="values.title"
          name="address-title"
          autocomplete="off"
          :maxlength="30"
          :describedby="describedby"
          :invalid="invalid"
          required
          @blur="touch('title')"
        />
      </FormField>

      <FormField
        v-slot="{ id, describedby, invalid }"
        :id="ids.phone"
        class="address-form__field"
        label="Cep telefonu"
        hint="05xx xxx xx xx"
        required
        :error="errors.phone"
      >
        <BaseInput
          :id="id"
          v-model="values.phone"
          type="tel"
          name="tel"
          autocomplete="tel-national"
          inputmode="tel"
          :maxlength="16"
          placeholder="05xx xxx xx xx"
          :describedby="describedby"
          :invalid="invalid"
          required
          @blur="onPhoneBlur"
        />
      </FormField>

      <FormField
        v-slot="{ id, describedby, invalid }"
        :id="ids.firstName"
        class="address-form__field"
        label="Ad"
        required
        :error="errors.firstName"
      >
        <BaseInput
          :id="id"
          v-model="values.firstName"
          name="given-name"
          autocomplete="given-name"
          :maxlength="40"
          :describedby="describedby"
          :invalid="invalid"
          required
          @blur="touch('firstName')"
        />
      </FormField>

      <FormField
        v-slot="{ id, describedby, invalid }"
        :id="ids.lastName"
        class="address-form__field"
        label="Soyad"
        required
        :error="errors.lastName"
      >
        <BaseInput
          :id="id"
          v-model="values.lastName"
          name="family-name"
          autocomplete="family-name"
          :maxlength="40"
          :describedby="describedby"
          :invalid="invalid"
          required
          @blur="touch('lastName')"
        />
      </FormField>

      <FormField
        v-slot="{ id, describedby, invalid }"
        :id="ids.city"
        class="address-form__field"
        label="İl"
        required
        :error="errors.city"
      >
        <BaseSelect
          :id="id"
          v-model="values.city"
          :options="cityOptions"
          placeholder="İl seçin"
          name="address-level1"
          autocomplete="address-level1"
          :describedby="describedby"
          :invalid="invalid"
          required
          @change="touch('city')"
          @blur="touch('city')"
        />
      </FormField>

      <FormField
        v-slot="{ id, describedby, invalid }"
        :id="ids.district"
        class="address-form__field"
        label="İlçe"
        required
        :error="errors.district"
      >
        <BaseInput
          :id="id"
          v-model="values.district"
          name="address-level2"
          autocomplete="address-level2"
          :maxlength="40"
          :describedby="describedby"
          :invalid="invalid"
          required
          @blur="touch('district')"
        />
      </FormField>

      <FormField
        v-slot="{ id, describedby, invalid }"
        :id="ids.neighborhood"
        class="address-form__field"
        label="Mahalle"
        required
        :error="errors.neighborhood"
      >
        <BaseInput
          :id="id"
          v-model="values.neighborhood"
          name="address-level3"
          autocomplete="address-level3"
          :maxlength="60"
          :describedby="describedby"
          :invalid="invalid"
          required
          @blur="touch('neighborhood')"
        />
      </FormField>

      <FormField
        v-slot="{ id, describedby, invalid }"
        :id="ids.postalCode"
        class="address-form__field"
        label="Posta kodu"
        hint="İsteğe bağlı, 5 haneli"
        :error="errors.postalCode"
      >
        <BaseInput
          :id="id"
          v-model="values.postalCode"
          name="postal-code"
          autocomplete="postal-code"
          inputmode="numeric"
          :maxlength="5"
          :describedby="describedby"
          :invalid="invalid"
          @blur="touch('postalCode')"
        />
      </FormField>

      <FormField
        v-slot="{ id, describedby, invalid }"
        :id="ids.addressLine"
        class="address-form__field address-form__field--full"
        label="Açık adres"
        hint="Cadde / sokak, bina no, kat ve daire bilgisi"
        required
        :error="errors.addressLine"
      >
        <BaseTextarea
          :id="id"
          v-model="values.addressLine"
          name="street-address"
          autocomplete="street-address"
          :rows="3"
          :maxlength="250"
          show-count
          :describedby="describedby"
          :invalid="invalid"
          required
          @blur="touch('addressLine')"
        />
      </FormField>
    </div>

    <fieldset v-if="isCorporate" class="address-form__fieldset address-form__corporate">
      <legend class="address-form__legend">Kurumsal fatura bilgileri</legend>
      <div class="address-form__grid">
        <FormField
          v-slot="{ id, describedby, invalid }"
          :id="ids.companyName"
          class="address-form__field address-form__field--full"
          label="Firma adı"
          required
          :error="errors.companyName"
        >
          <BaseInput
            :id="id"
            v-model="values.companyName"
            name="organization"
            autocomplete="organization"
            :maxlength="80"
            :describedby="describedby"
            :invalid="invalid"
            required
            @blur="touch('companyName')"
          />
        </FormField>

        <FormField
          v-slot="{ id, describedby, invalid }"
          :id="ids.taxOffice"
          class="address-form__field"
          label="Vergi dairesi"
          required
          :error="errors.taxOffice"
        >
          <BaseInput
            :id="id"
            v-model="values.taxOffice"
            name="tax-office"
            autocomplete="off"
            :maxlength="60"
            :describedby="describedby"
            :invalid="invalid"
            required
            @blur="touch('taxOffice')"
          />
        </FormField>

        <FormField
          v-slot="{ id, describedby, invalid }"
          :id="ids.taxNumber"
          class="address-form__field"
          label="Vergi numarası"
          hint="10 haneli VKN veya 11 haneli TCKN"
          required
          :error="errors.taxNumber"
        >
          <BaseInput
            :id="id"
            v-model="values.taxNumber"
            name="tax-number"
            autocomplete="off"
            inputmode="numeric"
            :maxlength="11"
            :describedby="describedby"
            :invalid="invalid"
            required
            @blur="touch('taxNumber')"
          />
        </FormField>
      </div>
    </fieldset>

    <div class="address-form__default">
      <BaseCheckbox
        :id="ids.isDefault"
        v-model="values.isDefault"
        :disabled="defaultLocked"
        name="is-default"
        label="Varsayılan adresim olarak kaydet"
      />
      <p v-if="defaultLocked" class="address-form__note">Bu adres şu anda varsayılan adresinizdir.</p>
    </div>

    <div class="address-form__actions">
      <BaseButton
        v-if="hasCancelListener"
        variant="outline"
        class="address-form__action"
        :disabled="submitting"
        @click="emit('cancel')"
      >
        Vazgeç
      </BaseButton>
      <BaseButton type="submit" class="address-form__action address-form__action--submit" :loading="submitting">
        {{ submitLabel }}
      </BaseButton>
    </div>
  </form>
</template>

<style scoped>
.address-form {
  display: flex;
  flex-direction: column;
  gap: var(--space-5);
  min-width: 0;
  color: var(--color-text);
}

.address-form__fieldset {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
  min-width: 0;
}

/* float → legend fieldset'in normal (esnek) çocuğu olur; boşluklar gap ile gelir. Erişilebilir grup adı korunur. */
.address-form__legend {
  float: left;
  width: 100%;
  padding: 0;
  margin: 0;
  color: var(--color-text);
  font-size: var(--fs-sm);
  font-weight: var(--fw-semibold);
  line-height: var(--lh-tight);
}

.address-form__types {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-3);
}

/* Tür seçenekleri: dokunma hedefi ≥ 44px çerçeveli kutular */
.address-form .address-form__type {
  flex: 1 1 8rem;
  align-items: center;
  min-height: 2.75rem;
  padding: var(--space-2) var(--space-4);
  border: 1px solid var(--color-border-strong);
  border-radius: var(--radius-sm);
  background: var(--color-surface);
  transition:
    border-color var(--transition-fast),
    box-shadow var(--transition-fast);
}

.address-form .address-form__type--active {
  border-color: var(--color-primary);
  box-shadow: inset 0 0 0 1px var(--color-primary);
}

.address-form__grid {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: var(--space-4);
}

.address-form__corporate {
  gap: var(--space-4);
  padding: var(--space-4);
  border-radius: var(--radius-sm);
  background: var(--color-surface-alt);
}

.address-form__default {
  display: flex;
  flex-direction: column;
  gap: var(--space-1);
}

.address-form__note {
  color: var(--color-text-secondary);
  font-size: var(--fs-xs);
}

.address-form__actions {
  display: flex;
  flex-direction: column-reverse;
  gap: var(--space-3);
  padding-top: var(--space-2);
}

.address-form .address-form__action {
  width: 100%;
}

@media (min-width: 720px) {
  .address-form__grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: var(--space-5) var(--space-4);
  }

  .address-form__field--full {
    grid-column: 1 / -1;
  }

  .address-form .address-form__type {
    flex: 0 1 12rem;
  }

  .address-form__corporate {
    padding: var(--space-5);
  }

  .address-form__actions {
    flex-direction: row;
    justify-content: flex-end;
  }

  .address-form .address-form__action {
    width: auto;
    min-width: 10rem;
  }
}
</style>
