<script setup lang="ts">
/**
 * PaymentForm — ödeme adımı kart formu (demo; gerçek tahsilat yapılmaz).
 *
 * - Kart sahibi, kart numarası (4'lü gruplar, Luhn), son kullanma tarihi (AA/YY, geçmiş olamaz), CVV; canlı kart önizlemesi.
 *   Kart numarası/SKT/CVV yazılırken biçimlenir (imleç korunur). Doğrulama `useFormValidation` + `rules`; hatalar alan altında
 *   (blur + gönderim), geçersiz gönderimde odak ilk hatalı alana gider.
 * - Taksitler `GET /api/installments?amount=` ile alınır (`InstallmentTable` seçilebilir, varsayılan peşin).
 * - Ön Bilgilendirme Formu ve Mesafeli Satış Sözleşmesi onayı zorunludur; metinler modalda okunabilir.
 * - Gönderim: `submit({ card: CardFormInput, installments })` — kart numarası yalnız rakamlarla iletilir.
 *   Bileşen hiçbir şeyi saklamaz/loglamaz; kalıcı kayıt (yalnız marka + son 4 hane) checkout store'undadır.
 */
import { computed, nextTick, ref, useId, watch } from 'vue'
import type { ApiResponse, CardFormInput, InstallmentOption, ValidationSchema } from '~/types'
import { DEMO_CARD_NUMBER, DEMO_DECLINED_CARD_NUMBER } from '~/utils/constants'
import { getApiErrorMessage } from '~/utils/errors'
import { formatCardNumber, formatExpiry, formatPrice, getCardBrand } from '~/utils/format'
import { rules } from '~/utils/validators'

const props = withDefaults(
  defineProps<{
    amount: number
    submitting?: boolean
  }>(),
  { submitting: false },
)

const emit = defineEmits<{
  submit: [payload: { card: CardFormInput; installments: number }]
}>()

interface PaymentValues {
  holder: string
  number: string
  expiry: string
  cvv: string
  preInfoAccepted: boolean
  distanceSalesAccepted: boolean
}

type AgreementKey = 'preInfo' | 'distanceSales'

const schema: ValidationSchema<PaymentValues> = {
  holder: [
    rules.required('Kart üzerindeki adı ve soyadı girin.'),
    rules.personName('Kart sahibi adında yalnızca harf kullanın.'),
    rules.minLength(3, 'Kart sahibi adı en az 3 karakter olmalıdır.'),
  ],
  number: [rules.required('Kart numarasını girin.'), rules.cardNumber('Kart numarası geçersiz. Lütfen kontrol edin.')],
  expiry: [rules.required('Son kullanma tarihini girin.'), rules.cardExpiry()],
  cvv: [rules.required('Güvenlik kodunu (CVV) girin.'), rules.cvv()],
  preInfoAccepted: [rules.accepted('Devam etmek için Ön Bilgilendirme Formu\'nu onaylayın.')],
  distanceSalesAccepted: [rules.accepted('Devam etmek için Mesafeli Satış Sözleşmesi\'ni onaylayın.')],
}

const { values, errors, touch, validate } = useFormValidation<PaymentValues>(
  { holder: '', number: '', expiry: '', cvv: '', preInfoAccepted: false, distanceSalesAccepted: false },
  schema,
)

const baseId = useId()
const ids = {
  holder: `${baseId}-holder`,
  number: `${baseId}-number`,
  expiry: `${baseId}-expiry`,
  cvv: `${baseId}-cvv`,
  preInfo: `${baseId}-pre-info`,
  distanceSales: `${baseId}-distance-sales`,
  installmentsTitle: `${baseId}-installments-title`,
  cardTitle: `${baseId}-card-title`,
}

const formEl = ref<HTMLFormElement | null>(null)
const brand = computed(() => getCardBrand(values.number))

// ── Biçimlendirme (yazarken) ──────────────────────────────────────────────
/**
 * Alan değerini biçimler ve imleci aynı rakamın arkasında tutar. BaseInput'un kendi `input` dinleyicisinden önce
 * çalışır (öznitelik dinleyicisi önce birleştirilir) → model biçimlenmiş değeri alır, geçersiz karakter ekranda kalmaz.
 */
function reformat(event: Event, format: (raw: string) => string): void {
  const target = event.target
  if (!(target instanceof HTMLInputElement)) return
  const raw = target.value
  const formatted = format(raw)
  if (formatted === raw) return
  const caret = target.selectionStart ?? raw.length
  const digitsBeforeCaret = raw.slice(0, caret).replace(/\D/g, '').length
  target.value = formatted
  let position = 0
  let seen = 0
  while (position < formatted.length && seen < digitsBeforeCaret) {
    if (/\d/.test(formatted.charAt(position))) seen += 1
    position += 1
  }
  if (document.activeElement === target) target.setSelectionRange(position, position)
}

const onNumberInput = (event: Event): void => reformat(event, formatCardNumber)
const onExpiryInput = (event: Event): void => reformat(event, formatExpiry)
const onCvvInput = (event: Event): void => reformat(event, (raw) => raw.replace(/\D/g, '').slice(0, 4))

// ── Taksitler ─────────────────────────────────────────────────────────────
const api = useApi()
const selectedInstallment = ref(1)

const {
  data: installmentData,
  status: installmentStatus,
  error: installmentError,
  refresh: refreshInstallments,
} = useAsyncData(
  'checkout-installments',
  () =>
    props.amount > 0
      ? api<ApiResponse<InstallmentOption[]>>('/installments', { query: { amount: props.amount } })
      : Promise.resolve<ApiResponse<InstallmentOption[]>>({ data: [] }),
  { watch: [() => props.amount], server: false },
)

const installmentOptions = computed(() => installmentData.value?.data ?? [])
const installmentsLoading = computed(() => installmentStatus.value === 'pending' && installmentOptions.value.length === 0)
const installmentErrorMessage = computed(() =>
  installmentError.value ? getApiErrorMessage(installmentError.value, 'Taksit seçenekleri yüklenemedi.') : null,
)
const selectedOption = computed(
  () => installmentOptions.value.find((option) => option.months === selectedInstallment.value) ?? null,
)
/** Vade farkı varsa seçilen taksitle ödenecek toplam */
const installmentNote = computed(() => {
  const option = selectedOption.value
  if (!option || option.months <= 1) return null
  const extra = option.total - props.amount
  const base = `${option.months} × ${formatPrice(option.monthly)}`
  return extra > 0.005
    ? `${base} — vade farkıyla toplam ${formatPrice(option.total)} (bankanızca uygulanır, demo).`
    : `${base} — vade farksız, toplam ${formatPrice(option.total)}.`
})

// Tutar değişip seçili taksit listede kalmazsa peşine dön
watch(installmentOptions, (options) => {
  if (options.length > 0 && !options.some((option) => option.months === selectedInstallment.value)) {
    selectedInstallment.value = 1
  }
})

function selectInstallment(months: number): void {
  selectedInstallment.value = months
}

// ── Sözleşmeler ───────────────────────────────────────────────────────────
const openAgreement = ref<AgreementKey | null>(null)
const agreementTitle = computed(() =>
  openAgreement.value === 'preInfo' ? 'Ön Bilgilendirme Formu (demo)' : 'Mesafeli Satış Sözleşmesi (demo)',
)

function showAgreement(key: AgreementKey): void {
  openAgreement.value = key
}

function closeAgreement(): void {
  openAgreement.value = null
}

function acceptAgreement(): void {
  if (openAgreement.value === 'preInfo') {
    values.preInfoAccepted = true
    touch('preInfoAccepted')
  } else if (openAgreement.value === 'distanceSales') {
    values.distanceSalesAccepted = true
    touch('distanceSalesAccepted')
  }
  closeAgreement()
}

// ── Gönderim ─────────────────────────────────────────────────────────────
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
  emit('submit', {
    card: {
      holder: values.holder.trim(),
      number: values.number.replace(/\D/g, ''),
      expiry: values.expiry.trim(),
      cvv: values.cvv.trim(),
    },
    installments: selectedOption.value ? selectedOption.value.months : 1,
  })
}
</script>

<template>
  <form ref="formEl" class="payment-form" novalidate @submit.prevent="onSubmit">
    <AlertBox :live="false" variant="info" title="Bu bir demo ödemedir">
      <p>Gerçek tahsilat yapılmaz ve kart bilgileriniz saklanmaz.</p>
      <p>
        Test kartı: <strong class="payment-form__test-card">{{ DEMO_CARD_NUMBER }}</strong> (ileri bir son kullanma tarihi
        ve herhangi bir 3 haneli CVV ile). Reddedilen kart senaryosu:
        <strong class="payment-form__test-card">{{ DEMO_DECLINED_CARD_NUMBER }}</strong>
      </p>
    </AlertBox>

    <section class="payment-form__section" :aria-labelledby="ids.cardTitle">
      <h3 :id="ids.cardTitle" class="payment-form__title">
        <BaseIcon name="credit-card" :size="22" class="payment-form__title-icon" />
        Kart bilgileri
      </h3>

      <div class="payment-form__card">
        <div class="payment-form__fields">
          <FormField
            v-slot="{ id, describedby, invalid }"
            :id="ids.holder"
            label="Kart üzerindeki ad soyad"
            required
            :error="errors.holder"
          >
            <BaseInput
              :id="id"
              v-model="values.holder"
              name="cc-name"
              autocomplete="cc-name"
              autocapitalize="characters"
              spellcheck="false"
              :maxlength="40"
              :describedby="describedby"
              :invalid="invalid"
              required
              @blur="touch('holder')"
            />
          </FormField>

          <FormField
            v-slot="{ id, describedby, invalid }"
            :id="ids.number"
            label="Kart numarası"
            required
            :error="errors.number"
          >
            <BaseInput
              :id="id"
              v-model="values.number"
              name="cc-number"
              autocomplete="cc-number"
              inputmode="numeric"
              placeholder="0000 0000 0000 0000"
              :maxlength="19"
              :describedby="describedby"
              :invalid="invalid"
              required
              @input="onNumberInput"
              @blur="touch('number')"
            />
          </FormField>

          <div class="payment-form__row">
            <FormField
              v-slot="{ id, describedby, invalid }"
              :id="ids.expiry"
              label="Son kullanma tarihi"
              hint="AA/YY"
              required
              :error="errors.expiry"
            >
              <BaseInput
                :id="id"
                v-model="values.expiry"
                name="cc-exp"
                autocomplete="cc-exp"
                inputmode="numeric"
                placeholder="AA/YY"
                :maxlength="5"
                :describedby="describedby"
                :invalid="invalid"
                required
                @input="onExpiryInput"
                @blur="touch('expiry')"
              />
            </FormField>

            <FormField
              v-slot="{ id, describedby, invalid }"
              :id="ids.cvv"
              label="CVV"
              hint="Kartın arkasındaki 3-4 hane"
              required
              :error="errors.cvv"
            >
              <BaseInput
                :id="id"
                v-model="values.cvv"
                name="cc-csc"
                autocomplete="cc-csc"
                inputmode="numeric"
                :maxlength="4"
                :describedby="describedby"
                :invalid="invalid"
                required
                @input="onCvvInput"
                @blur="touch('cvv')"
              />
            </FormField>
          </div>
        </div>

        <div class="payment-form__preview">
          <PaymentCardPreview :number="values.number" :holder="values.holder" :expiry="values.expiry" :brand="brand" />
          <p class="payment-form__secure">
            <BaseIcon name="lock" :size="16" />
            Kart bilgileriniz yalnızca bu sayfada doğrulanır.
          </p>
        </div>
      </div>
    </section>

    <section class="payment-form__section" :aria-labelledby="ids.installmentsTitle">
      <h3 :id="ids.installmentsTitle" class="payment-form__title">
        <BaseIcon name="calendar" :size="22" class="payment-form__title-icon" />
        Taksit seçenekleri
      </h3>

      <div v-if="installmentsLoading" class="payment-form__installments-loading" aria-busy="true">
        <BaseSkeleton v-for="row in 4" :key="row" variant="rect" height="2.75rem" />
        <span class="visually-hidden">Taksit seçenekleri yükleniyor</span>
      </div>

      <AlertBox v-else-if="installmentErrorMessage" variant="warning" title="Taksit seçenekleri yüklenemedi">
        <p>{{ installmentErrorMessage }} Siparişiniz tek çekim olarak alınır.</p>
        <BaseButton variant="link" size="sm" icon-left="refresh" class="payment-form__retry" @click="refreshInstallments()">
          Tekrar dene
        </BaseButton>
      </AlertBox>

      <template v-else-if="installmentOptions.length > 0">
        <InstallmentTable
          :options="installmentOptions"
          :selected="selectedInstallment"
          selectable
          @select="selectInstallment"
        />
        <p v-if="installmentNote" class="payment-form__installment-note" role="status">
          <BaseIcon name="info" :size="16" />
          <span>{{ installmentNote }}</span>
        </p>
      </template>
    </section>

    <section class="payment-form__section payment-form__agreements" aria-label="Sözleşme onayları">
      <div class="payment-form__agreement">
        <BaseCheckbox
          :id="ids.preInfo"
          v-model="values.preInfoAccepted"
          name="pre-info"
          :invalid="Boolean(errors.preInfoAccepted)"
          :aria-describedby="errors.preInfoAccepted ? `${ids.preInfo}-error` : undefined"
          @change="touch('preInfoAccepted')"
        >
          Ön Bilgilendirme Formu'nu okudum ve onaylıyorum.
        </BaseCheckbox>
        <button type="button" class="payment-form__doc-link" @click="showAgreement('preInfo')">
          Formu oku<span class="visually-hidden">: Ön Bilgilendirme Formu</span>
        </button>
        <p v-if="errors.preInfoAccepted" :id="`${ids.preInfo}-error`" class="payment-form__error" role="alert">
          <BaseIcon name="alert-circle" :size="16" />
          <span>{{ errors.preInfoAccepted }}</span>
        </p>
      </div>

      <div class="payment-form__agreement">
        <BaseCheckbox
          :id="ids.distanceSales"
          v-model="values.distanceSalesAccepted"
          name="distance-sales"
          :invalid="Boolean(errors.distanceSalesAccepted)"
          :aria-describedby="errors.distanceSalesAccepted ? `${ids.distanceSales}-error` : undefined"
          @change="touch('distanceSalesAccepted')"
        >
          Mesafeli Satış Sözleşmesi'ni okudum ve kabul ediyorum.
        </BaseCheckbox>
        <button type="button" class="payment-form__doc-link" @click="showAgreement('distanceSales')">
          Sözleşmeyi oku<span class="visually-hidden">: Mesafeli Satış Sözleşmesi</span>
        </button>
        <p
          v-if="errors.distanceSalesAccepted"
          :id="`${ids.distanceSales}-error`"
          class="payment-form__error"
          role="alert"
        >
          <BaseIcon name="alert-circle" :size="16" />
          <span>{{ errors.distanceSalesAccepted }}</span>
        </p>
      </div>
    </section>

    <div class="payment-form__submit">
      <BaseButton type="submit" size="lg" block icon-left="lock" :loading="submitting">
        Siparişi onayla — {{ formatPrice(amount) }}
      </BaseButton>
      <p v-if="submitting" class="payment-form__processing" role="status">Ödemeniz onaylanıyor, lütfen bekleyin…</p>
    </div>

    <ModalShell :open="openAgreement !== null" :title="agreementTitle" size="lg" @close="closeAgreement">
      <div class="payment-form__doc prose">
        <template v-if="openAgreement === 'preInfo'">
          <p>
            Bu form, eğitim amaçlı hazırlanan Profilo arayüz klonu için yazılmış <strong>örnek</strong> bir metindir; hukuki
            bağlayıcılığı yoktur ve gerçek bir satış ilişkisi kurmaz.
          </p>
          <h3>Satıcı</h3>
          <p>Profilo Klon — Web Programlama dönem projesi (kurgusal satıcı, ticari faaliyeti yoktur).</p>
          <h3>Ürün ve bedel</h3>
          <p>
            Siparişinizdeki ürünlerin vergiler dahil toplam bedeli <strong>{{ formatPrice(amount) }}</strong> olup ayrıntısı
            sipariş özetinde yer alır. Teslimat ücreti, seçtiğiniz teslimat yöntemine göre hesaplanır.
          </p>
          <h3>Ödeme</h3>
          <p>
            Kart bilgileri yalnızca tarayıcınızda biçim yönünden doğrulanır. Tahsilat yapılmaz; siparişe yalnızca kart
            markası ve son dört hane yazılır.
          </p>
          <h3>Cayma hakkı</h3>
          <p>
            Gerçek bir mesafeli satışta tüketici, teslimattan itibaren 14 gün içinde gerekçe göstermeden cayma hakkını
            kullanabilir. Bu demoda iade süreci simüle edilmez.
          </p>
        </template>
        <template v-else>
          <p>
            Bu sözleşme metni, eğitim amaçlı Profilo klonunun ödeme akışını tamamlamak için yazılmış <strong>örnek</strong>
            bir metindir ve hiçbir hukuki sonuç doğurmaz.
          </p>
          <h3>Taraflar</h3>
          <p>Alıcı: siparişi veren üye. Satıcı: Profilo Klon eğitim projesi (kurgusal).</p>
          <h3>Konu</h3>
          <p>
            Alıcının elektronik ortamda sipariş verdiği ürünlerin satışı ve teslimine ilişkin tarafların hak ve
            yükümlülüklerinin örnek olarak tarif edilmesidir.
          </p>
          <h3>Teslimat</h3>
          <p>Ürünler, sipariş özetindeki teslimat adresine seçilen teslimat yöntemiyle gönderilmiş sayılır (simülasyon).</p>
          <h3>Cayma ve iade</h3>
          <p>
            Alıcı, teslimattan sonraki 14 gün içinde cayma bildiriminde bulunabilir; demo kapsamında ürün iadesi ve geri ödeme
            yapılmaz.
          </p>
        </template>
      </div>
      <template #footer>
        <BaseButton variant="outline" @click="closeAgreement">Kapat</BaseButton>
        <BaseButton icon-left="check" @click="acceptAgreement">Okudum, onaylıyorum</BaseButton>
      </template>
    </ModalShell>
  </form>
</template>

<style scoped>
.payment-form {
  display: flex;
  flex-direction: column;
  gap: var(--space-6);
  min-width: 0;
  color: var(--color-text);
}

.payment-form__test-card {
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}

.payment-form__section {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
  min-width: 0;
}

/* Bölüm başlığı (h3) adım başlığının (h2: mobil 20px, ≥720 24px) bir kademe altında: mobil 16px, ≥720 20px */
.payment-form__title {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  font-size: var(--fs-md);
  font-weight: var(--fw-semibold);
}

.payment-form__title-icon {
  color: var(--color-brand);
}

.payment-form__card {
  display: flex;
  flex-direction: column-reverse;
  gap: var(--space-5);
}

.payment-form__fields {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
  min-width: 0;
}

.payment-form__row {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: var(--space-4);
  align-items: start;
}

.payment-form__preview {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--space-3);
}

.payment-form__secure {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  color: var(--color-text-secondary);
  font-size: var(--fs-xs);
}

.payment-form__installments-loading {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
}

.payment-form .payment-form__retry {
  min-height: 2.75rem;
}

.payment-form__installment-note {
  display: flex;
  align-items: flex-start;
  gap: var(--space-2);
  color: var(--color-text-secondary);
  font-size: var(--fs-sm);
  line-height: var(--lh-normal);
}

.payment-form__installment-note :deep(svg) {
  flex-shrink: 0;
  margin-top: 0.1875rem;
  color: var(--color-accent);
}

/* ---- Sözleşmeler ---- */
.payment-form__agreements {
  gap: var(--space-3);
  padding: var(--space-4);
  border-radius: var(--radius-sm);
  background: var(--color-surface-alt);
}

.payment-form__agreement {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0 var(--space-3);
}

.payment-form__agreement :deep(.base-checkbox) {
  min-height: 2.75rem;
  align-items: center;
}

.payment-form__doc-link {
  min-height: 2.75rem;
  padding-inline: var(--space-1);
  color: var(--color-brand);
  font-size: var(--fs-sm);
  font-weight: var(--fw-semibold);
  text-decoration: underline;
  text-underline-offset: 0.2em;
}

@media (hover: hover) {
  .payment-form__doc-link:hover {
    color: var(--color-brand-dark);
  }
}

.payment-form__error {
  display: flex;
  flex-basis: 100%;
  align-items: flex-start;
  gap: var(--space-1);
  color: var(--color-danger);
  font-size: var(--fs-sm);
  line-height: 1.35;
}

.payment-form__error :deep(svg) {
  flex-shrink: 0;
  margin-top: 0.0625rem;
}

/* ---- Gönder ---- */
.payment-form__submit {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
}

.payment-form__processing {
  color: var(--color-text-secondary);
  font-size: var(--fs-sm);
  text-align: center;
}

.payment-form__doc h3 {
  font-size: var(--fs-md);
}

@media (min-width: 720px) {
  .payment-form {
    gap: var(--space-8);
  }

  .payment-form__title {
    font-size: var(--fs-lg);
  }

  .payment-form__card {
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(16rem, 20rem);
    align-items: start;
    gap: var(--space-6);
  }

  .payment-form__preview {
    position: sticky;
    top: var(--space-6);
  }

  .payment-form__agreements {
    padding: var(--space-5);
  }

  .payment-form__submit {
    align-items: stretch;
  }
}
</style>
