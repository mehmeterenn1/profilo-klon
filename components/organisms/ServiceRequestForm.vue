<script setup lang="ts">
/**
 * ServiceRequestForm — servis talebi formu → POST /api/service-requests (ServiceRequestInput). SİMÜLASYON.
 *
 * - Üç bölüm (fieldset): 1) talep türü (BaseRadio kartları), ürün grubu, isteğe bağlı model/seri no, açıklama
 *   2) tercih edilen gün (input type=date) + saat aralığı 3) ad soyad, cep telefonu, e-posta, il (TURKISH_CITIES),
 *   ilçe, açık adres; ardından KVKK onayı. İstemci kuralları API'deki `validateServiceRequestInput` ile aynıdır.
 * - Randevu penceresi (yarın … +30 gün, pazar yok, "bugün" Europe/Istanbul) yalnız istemcide hesaplanır: tarih
 *   alanının min/max öznitelikleri onMounted'dan sonra eklenir → SSG çıktısı deterministik, hidrasyon uyumlu.
 * - Gönderimde ilk hatalı alana odaklanılır (FIELD_ORDER = DOM sırası); 422 `details` alanlara eşlenir; ağ/sunucu
 *   hatası → AlertBox (odak kutuya). Gönderim sürerken düğme `loading` (çift gönderim engellenir).
 * - 201 → form yerine onay paneli: kayıt numarası (Kopyala: navigator.clipboard yalnız tıklama işleyicisinde;
 *   başarısızsa numara sessizce seçili bırakılır), randevu tercihi, sonraki adımlar, "Onarım takibine git"
 *   (numara `useState` ile /repair'deki sorgu alanına taşınır — URL'ye kişisel veri yazılmaz), "Yeni talep oluştur".
 * - `?type=installation|repair|maintenance` talep türünü önceden seçer (hidrasyondan sonra; sorgu değişince de).
 * - Oturum açık kullanıcıda ad soyad / e-posta / telefon, boşsa profilden doldurulur (yalnız istemcide, mount sonrası).
 * - Bölümler Profilo kart dilindedir (beyaz zemin, %70 opak mavi-gri ince çerçeve, 4px köşe).
 */
import { computed, nextTick, onBeforeUnmount, onMounted, ref, useId, watch } from 'vue'
import type {
  ApiResponse,
  SelectOption,
  ServiceProductGroup,
  ServiceRequestInput,
  ServiceRequestReceipt,
  ServiceRequestType,
  ValidationRule,
} from '~/types'
import { TURKISH_CITIES } from '~/utils/constants'
import { getApiErrorDetails, getApiErrorMessage, getApiErrorStatus } from '~/utils/errors'
import { formatPhone } from '~/utils/format'
import {
  SERVICE_LAST_REFERENCE_KEY,
  SERVICE_REQUEST_TYPES,
  SERVICE_REQUEST_TYPE_META,
  formatServiceDate,
  formatServiceDateTime,
  getServiceDateWindow,
  getServiceFirstAvailableDate,
  getServicePhoneLast4,
  getServicePreferredDateError,
  getServiceProductGroupLabel,
  getServiceRequestTypeLabel,
  getServiceTimeSlotLabel,
  isServiceMobilePhone,
  isServiceProductGroup,
  isServiceRequestType,
  isServiceTimeSlot,
  normalizeServicePhone,
  serviceProductGroupOptions,
  serviceTimeSlotOptions,
  toServiceIsoDate,
} from '~/utils/service-request'
import { rules } from '~/utils/validators'

interface ServiceFormValues {
  requestType: string
  productGroup: string
  modelNumber: string
  description: string
  preferredDate: string
  timeSlot: string
  fullName: string
  phone: string
  email: string
  city: string
  district: string
  address: string
  kvkkAccepted: boolean
}

type ServiceField = keyof ServiceFormValues

/** Onay panelinde gösterilen, gönderilen talebin özeti (formu sıfırladıktan sonra da kalır) */
interface SubmittedSummary {
  requestType: ServiceRequestType
  productGroup: ServiceProductGroup
  phoneLast4: string
}

/** DOM sırası: ilk hatalı alana odaklanmak için */
const FIELD_ORDER: readonly ServiceField[] = [
  'requestType',
  'productGroup',
  'modelNumber',
  'description',
  'preferredDate',
  'timeSlot',
  'fullName',
  'phone',
  'email',
  'city',
  'district',
  'address',
  'kvkkAccepted',
]

const DESCRIPTION_MAX_LENGTH = 1000
const ADDRESS_MAX_LENGTH = 300
const MODEL_MAX_LENGTH = 40

const DESCRIPTION_PLACEHOLDERS: Readonly<Record<ServiceRequestType, string>> = {
  installation: 'Ürünün yerleşeceği alanı ve bağlantılarla ilgili bilmemiz gereken durumları kısaca yazın.',
  repair: 'Sorunu, ne zamandır yaşandığını ve ekranda bir hata kodu görünüyorsa kodu kısaca yazın.',
  maintenance: 'Ürünü ne sıklıkla kullandığınızı ve fark ettiğiniz bir değişiklik varsa kısaca yazın.',
}

const PRODUCT_GROUP_OPTIONS: SelectOption[] = serviceProductGroupOptions()
const TIME_SLOT_OPTIONS: SelectOption[] = serviceTimeSlotOptions()
const CITY_OPTIONS: SelectOption[] = TURKISH_CITIES.map((city) => ({ value: city, label: city }))

const api = useApi()
const route = useRoute()
const auth = useAuthStore()
const baseId = useId()
const lastReference = useState<string>(SERVICE_LAST_REFERENCE_KEY, () => '')

/** Europe/Istanbul bugünü — yalnız istemcide (onMounted ve gönderimde) hesaplanır; SSR/hidrasyon sırasında '' */
const today = ref('')

const phoneRule: ValidationRule<string> = (value) =>
  value.trim() === '' || isServiceMobilePhone(value) ? true : 'Geçerli bir cep telefonu numarası girin (05XX XXX XX XX).'

const modelRule: ValidationRule<string> = (value) =>
  value.trim() === '' || /^[A-Za-z0-9 /-]+$/.test(value.trim())
    ? true
    : 'Model / seri numarası yalnızca harf, rakam, boşluk, tire (-) ve eğik çizgi (/) içerebilir.'

const preferredDateRule: ValidationRule<string> = (value) => {
  if (value === '' || today.value === '') return true
  return getServicePreferredDateError(value, today.value) ?? true
}

const { values, errors, validate, touch, reset, setErrors } = useFormValidation<ServiceFormValues>(
  {
    requestType: '',
    productGroup: '',
    modelNumber: '',
    description: '',
    preferredDate: '',
    timeSlot: '',
    fullName: '',
    phone: '',
    email: '',
    city: '',
    district: '',
    address: '',
    kvkkAccepted: false,
  },
  {
    requestType: [rules.required('Lütfen talep türünü seçin.')],
    productGroup: [rules.required('Lütfen ürün grubunu seçin.')],
    modelNumber: [rules.maxLength(MODEL_MAX_LENGTH, 'Model / seri numarası en fazla 40 karakter olabilir.'), modelRule],
    description: [
      rules.required('Lütfen talebinizi kısaca açıklayın.'),
      rules.minLength(20, 'Açıklama en az 20 karakter olmalıdır.'),
      rules.maxLength(DESCRIPTION_MAX_LENGTH, 'Açıklama en fazla 1000 karakter olabilir.'),
    ],
    preferredDate: [rules.required('Lütfen tercih ettiğiniz randevu tarihini seçin.'), preferredDateRule],
    timeSlot: [rules.required('Lütfen bir saat aralığı seçin.')],
    fullName: [
      rules.required('Ad soyad zorunludur.'),
      rules.minLength(2, 'Ad soyad en az 2 karakter olmalıdır.'),
      rules.maxLength(80, 'Ad soyad en fazla 80 karakter olabilir.'),
    ],
    phone: [rules.required('Cep telefonu numarası zorunludur.'), phoneRule],
    email: [
      rules.required('E-posta adresi zorunludur.'),
      rules.email(),
      rules.maxLength(254, 'E-posta adresi çok uzun.'),
    ],
    city: [rules.required('Lütfen il seçin.')],
    district: [
      rules.required('İlçe zorunludur.'),
      rules.minLength(2, 'İlçe en az 2 karakter olmalıdır.'),
      rules.maxLength(40, 'İlçe en fazla 40 karakter olabilir.'),
    ],
    address: [
      rules.required('Açık adres zorunludur.'),
      rules.minLength(10, 'Açık adres en az 10 karakter olmalıdır.'),
      rules.maxLength(ADDRESS_MAX_LENGTH, 'Açık adres en fazla 300 karakter olabilir.'),
    ],
    kvkkAccepted: [rules.accepted('Devam etmek için KVKK aydınlatma metnini onaylamanız gerekir.')],
  },
)

const submitting = ref(false)
const formError = ref<string | null>(null)
const result = ref<ServiceRequestReceipt | null>(null)
const submitted = ref<SubmittedSummary | null>(null)
const successPanel = ref<HTMLElement | null>(null)
const errorPanel = ref<HTMLElement | null>(null)
const referenceEl = ref<HTMLElement | null>(null)
const copied = ref(false)
const copyStatus = ref('')
/** Pano API'si kullanılamadığında numara seçilir ve kısayol ipucu gösterilir. */
const copyFallback = ref(false)
let copyTimer: ReturnType<typeof setTimeout> | undefined

const dateWindow = computed(() => (today.value ? getServiceDateWindow(today.value) : null))

const dateHint = computed(() => {
  const base = 'Yarından itibaren 30 gün içinde bir gün seçin; pazar günleri randevu verilmez.'
  return today.value ? `${base} En erken: ${formatServiceDate(getServiceFirstAvailableDate(today.value))}.` : base
})

const descriptionPlaceholder = computed(() =>
  isServiceRequestType(values.requestType) ? DESCRIPTION_PLACEHOLDERS[values.requestType] : DESCRIPTION_PLACEHOLDERS.repair,
)

const appointmentText = computed(() => {
  if (!result.value) return ''
  const date = formatServiceDate(result.value.preferredDate)
  const slot = getServiceTimeSlotLabel(result.value.timeSlot)
  return slot ? `${date}, ${slot}` : date
})

function fieldId(field: ServiceField): string {
  return `${baseId}-${field}`
}

function isServiceField(value: string): value is ServiceField {
  return FIELD_ORDER.some((field) => field === value)
}

function focusFirstInvalid(): void {
  const first = FIELD_ORDER.find((field) => errors.value[field])
  if (!first) return
  void nextTick(() => {
    document.getElementById(fieldId(first))?.focus()
  })
}

function prefersReducedMotion(): boolean {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

/**
 * Paneli görünür alana getirip odaklar. Tarayıcının odak kaydırması görüntü alanından uzun paneli ortaladığı için
 * (dar ekranda onay başlığı üst çubuğun altında kalıyordu) gerekirse önce üst kenar hizalanır
 * (html `scroll-padding-top` üst çubuk payını bırakır), sonra odak `preventScroll` ile verilir.
 */
function revealAndFocus(element: HTMLElement | null): void {
  if (!element) return
  const offset = Number.parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0
  const top = element.getBoundingClientRect().top
  if (top < offset || top > window.innerHeight * 0.6) {
    element.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth', block: 'start' })
  }
  element.focus({ preventScroll: true })
}

/** Telefon geçerliyse blur'da okunur biçime getirilir (0555 000 22 33) */
function onPhoneBlur(): void {
  if (isServiceMobilePhone(values.phone)) values.phone = formatPhone(normalizeServicePhone(values.phone))
  touch('phone')
}

function toServiceRequestInput(form: ServiceFormValues): ServiceRequestInput | null {
  const { productGroup, requestType, timeSlot } = form
  if (!isServiceProductGroup(productGroup) || !isServiceRequestType(requestType) || !isServiceTimeSlot(timeSlot)) return null
  return {
    fullName: form.fullName.trim().replace(/\s+/g, ' '),
    phone: normalizeServicePhone(form.phone),
    email: form.email.trim(),
    city: form.city,
    district: form.district.trim(),
    address: form.address.trim(),
    productGroup,
    modelNumber: form.modelNumber.trim().replace(/\s+/g, ' ').toUpperCase(),
    requestType,
    preferredDate: form.preferredDate,
    timeSlot,
    description: form.description.trim(),
    kvkkAccepted: form.kvkkAccepted,
  }
}

async function onSubmit(): Promise<void> {
  if (submitting.value) return
  formError.value = null
  today.value = toServiceIsoDate(new Date())
  if (!validate()) {
    focusFirstInvalid()
    return
  }
  const input = toServiceRequestInput(values)
  if (!input) {
    // Seçim listeleri dışında bir değer (ör. elle değiştirilmiş DOM): ilgili alanları yeniden seçtir
    setErrors({
      ...(isServiceRequestType(values.requestType) ? {} : { requestType: 'Lütfen talep türünü seçin.' }),
      ...(isServiceProductGroup(values.productGroup) ? {} : { productGroup: 'Lütfen ürün grubunu seçin.' }),
      ...(isServiceTimeSlot(values.timeSlot) ? {} : { timeSlot: 'Lütfen bir saat aralığı seçin.' }),
    })
    focusFirstInvalid()
    return
  }

  submitting.value = true
  try {
    const response = await api<ApiResponse<ServiceRequestReceipt>>('/service-requests', { method: 'POST', body: input })
    submitted.value = {
      requestType: input.requestType,
      productGroup: input.productGroup,
      phoneLast4: getServicePhoneLast4(input.phone),
    }
    result.value = response.data
    lastReference.value = response.data.reference
    copied.value = false
    copyFallback.value = false
    copyStatus.value = ''
    reset()
    prefilledFields.clear()
    await nextTick()
    revealAndFocus(successPanel.value)
  } catch (error: unknown) {
    const details = getApiErrorDetails(error)
    if (getApiErrorStatus(error) === 422 && details) {
      const fieldErrors: Partial<Record<ServiceField, string>> = {}
      const otherMessages: string[] = []
      for (const [key, message] of Object.entries(details)) {
        if (isServiceField(key)) fieldErrors[key] = message
        else otherMessages.push(message)
      }
      setErrors(fieldErrors)
      formError.value = ['Lütfen işaretli alanları kontrol edin.', ...otherMessages].join(' ')
      focusFirstInvalid()
    } else {
      formError.value = getApiErrorMessage(error, 'Servis talebiniz gönderilemedi. Lütfen daha sonra tekrar deneyin.')
      await nextTick()
      revealAndFocus(errorPanel.value)
    }
  } finally {
    submitting.value = false
  }
}

/** Kayıt numarasını seçili hale getirir (pano kullanılamazsa kullanıcı Ctrl+C ile kopyalayabilir) */
function selectReference(): void {
  const element = referenceEl.value
  const selection = window.getSelection()
  if (!element || !selection) return
  const range = document.createRange()
  range.selectNodeContents(element)
  selection.removeAllRanges()
  selection.addRange(range)
}

const COPY_FALLBACK_HINT = "Kayıt numarası seçildi; kopyalamak için Ctrl+C (Mac'te Cmd+C) tuşlarına basın."

async function copyReference(): Promise<void> {
  const reference = result.value?.reference
  if (!reference) return
  try {
    if (typeof navigator.clipboard?.writeText !== 'function') throw new Error('Pano kullanılamıyor')
    await navigator.clipboard.writeText(reference)
    copied.value = true
    copyFallback.value = false
    copyStatus.value = 'Kayıt numarası panoya kopyalandı.'
    if (copyTimer) clearTimeout(copyTimer)
    copyTimer = setTimeout(() => {
      copied.value = false
    }, 3000)
  } catch {
    selectReference()
    copyFallback.value = true
    copyStatus.value = COPY_FALLBACK_HINT
  }
}

async function startNewRequest(): Promise<void> {
  result.value = null
  submitted.value = null
  formError.value = null
  applyQueryType()
  prefillFromProfile()
  await nextTick()
  document.getElementById(fieldId('requestType'))?.focus()
}

// ---- ?type= sorgusu ----
function applyQueryType(): void {
  const type = route.query.type
  if (isServiceRequestType(type) && values.requestType === '') values.requestType = type
}

watch(
  () => route.query.type,
  (type) => {
    if (!isServiceRequestType(type)) return
    values.requestType = type
    if (result.value) {
      result.value = null
      submitted.value = null
      // Başarılı gönderimde form sıfırlandı; "Yeni talep oluştur" ile aynı biçimde profil bilgileri yeniden doldurulur
      prefillFromProfile()
    }
  },
)

// ---- Oturum açık kullanıcı: iletişim alanlarını profilden doldur (yalnız boş alanlar, her alan bir kez) ----
const prefilledFields = new Set<ServiceField>()

function prefillField(field: 'fullName' | 'email' | 'phone', value: string): void {
  if (!value || prefilledFields.has(field) || values[field].trim() !== '') return
  values[field] = value
  prefilledFields.add(field)
}

function prefillFromProfile(): void {
  const user = auth.user
  if (!user) return
  prefillField('fullName', `${user.firstName} ${user.lastName}`.trim() || user.displayName.trim())
  prefillField('email', user.email.trim())
  prefillField('phone', user.phone ? formatPhone(user.phone) : '')
}

onMounted(() => {
  today.value = toServiceIsoDate(new Date())
  applyQueryType()
  watch(
    () => [auth.user?.firstName, auth.user?.lastName, auth.user?.displayName, auth.user?.email, auth.user?.phone],
    () => prefillFromProfile(),
    { immediate: true },
  )
})

onBeforeUnmount(() => {
  if (copyTimer) clearTimeout(copyTimer)
})
</script>

<template>
  <div class="service-form">
    <!-- ---- Onay paneli ---- -->
    <div
      v-if="result"
      ref="successPanel"
      class="service-form__success"
      role="region"
      tabindex="-1"
      :aria-labelledby="`${baseId}-success-title`"
    >
      <div class="service-form__success-head">
        <span class="service-form__success-icon" aria-hidden="true">
          <BaseIcon name="check" :size="24" :stroke-width="2.5" />
        </span>
        <div class="service-form__success-intro">
          <h3 :id="`${baseId}-success-title`" class="service-form__success-title">Servis talebiniz alındı</h3>
          <p class="service-form__success-text">
            Kaydınız oluşturuldu. Randevunuzu teyit etmek için ekibimiz 1 iş günü içinde sizi arayacak.
          </p>
        </div>
      </div>

      <div class="service-form__reference">
        <p :id="`${baseId}-reference-label`" class="service-form__reference-label">Kayıt numaranız</p>
        <div class="service-form__reference-row">
          <strong ref="referenceEl" class="service-form__reference-value" :aria-describedby="`${baseId}-reference-label`">
            {{ result.reference }}
          </strong>
          <BaseButton
            variant="outline"
            size="sm"
            :icon-left="copied ? 'check' : undefined"
            class="service-form__copy"
            :aria-label="copied ? 'Kayıt numarası kopyalandı' : 'Kayıt numarasını kopyala'"
            @click="copyReference"
          >
            {{ copied ? 'Kopyalandı' : 'Kopyala' }}
          </BaseButton>
        </div>
        <p v-if="submitted?.phoneLast4" class="service-form__reference-hint">
          Bu numarayı not edin: Onarım Takibi'nde telefon numaranızın son 4 hanesiyle
          (<span class="service-form__nowrap">•••• {{ submitted.phoneLast4 }}</span>) birlikte kullanacaksınız.
        </p>
        <p v-if="copyFallback" class="service-form__reference-hint" aria-hidden="true">{{ COPY_FALLBACK_HINT }}</p>
        <span class="visually-hidden" role="status">{{ copyStatus }}</span>
      </div>

      <dl class="service-form__summary">
        <div v-if="submitted" class="service-form__summary-row">
          <dt>Talep türü</dt>
          <dd>{{ getServiceRequestTypeLabel(submitted.requestType) }}</dd>
        </div>
        <div v-if="submitted" class="service-form__summary-row">
          <dt>Ürün grubu</dt>
          <dd>{{ getServiceProductGroupLabel(submitted.productGroup) }}</dd>
        </div>
        <div class="service-form__summary-row">
          <dt>Tercih ettiğiniz randevu</dt>
          <dd>
            {{ appointmentText }}
            <span class="service-form__muted">(teyit bekliyor)</span>
          </dd>
        </div>
        <div class="service-form__summary-row">
          <dt>Kayıt zamanı</dt>
          <dd>
            <time :datetime="result.createdAt">{{ formatServiceDateTime(result.createdAt) }}</time>
          </dd>
        </div>
      </dl>

      <div class="service-form__next">
        <h4 class="service-form__next-title">Sonraki adımlar</h4>
        <ol class="service-form__next-list">
          <li class="service-form__next-item">
            Ekibimiz sizi arayarak tercih ettiğiniz gün ve saat aralığını teyit eder; uygun değilse birlikte yeni bir
            zaman belirlersiniz.
          </li>
          <li class="service-form__next-item">
            Randevu günü teknisyen yola çıkmadan önce telefonla bilgilendirme yapılır.
          </li>
          <li class="service-form__next-item">
            Talebinizin hangi aşamada olduğunu kayıt numaranızla Onarım Takibi sayfasından izleyebilirsiniz.
          </li>
        </ol>
      </div>

      <p class="service-form__demo-note">
        <BaseIcon name="info" :size="16" />
        <span>
          Bu bir demo sitedir: talebiniz yalnızca simüle edilir; e-posta veya SMS gönderilmez, gerçek bir teknisyen
          yönlendirilmez.
        </span>
      </p>

      <div class="service-form__success-actions">
        <BaseButton to="/repair" icon-right="arrow-right">Onarım takibine git</BaseButton>
        <BaseButton variant="outline" icon-left="plus" @click="startNewRequest">Yeni talep oluştur</BaseButton>
      </div>
    </div>

    <!-- ---- Form ---- -->
    <form v-else class="service-form__form" novalidate @submit.prevent="onSubmit">
      <p class="service-form__required-note">
        <span aria-hidden="true">*</span> ile işaretli alanların doldurulması zorunludur.
      </p>

      <div v-if="formError" ref="errorPanel" class="service-form__error" tabindex="-1">
        <AlertBox variant="error" title="Servis talebiniz gönderilemedi">{{ formError }}</AlertBox>
      </div>

      <!-- 1. Talep -->
      <fieldset class="service-form__section">
        <legend class="service-form__legend">
          <span class="service-form__step" aria-hidden="true">1</span>
          Talep bilgileri
        </legend>

        <div class="service-form__grid">
          <fieldset class="service-form__full service-form__types-group">
            <legend class="service-form__group-label">
              Talep türü <span class="service-form__required" aria-hidden="true">*</span>
            </legend>
            <div class="service-form__types">
              <BaseRadio
                v-for="(type, index) in SERVICE_REQUEST_TYPES"
                :id="index === 0 ? fieldId('requestType') : undefined"
                :key="type"
                v-model="values.requestType"
                :value="type"
                :name="`${baseId}-request-type`"
                class="service-form__type"
                :class="{ 'service-form__type--active': values.requestType === type }"
                required
                :aria-invalid="errors.requestType ? 'true' : undefined"
                :aria-describedby="errors.requestType ? `${fieldId('requestType')}-error` : undefined"
                @change="touch('requestType')"
              >
                <span class="service-form__type-title">
                  <BaseIcon :name="SERVICE_REQUEST_TYPE_META[type].icon" :size="18" class="service-form__type-icon" />
                  {{ SERVICE_REQUEST_TYPE_META[type].label }}
                </span>
                <span class="service-form__type-text">{{ SERVICE_REQUEST_TYPE_META[type].description }}</span>
              </BaseRadio>
            </div>
            <p
              v-if="errors.requestType"
              :id="`${fieldId('requestType')}-error`"
              class="service-form__field-error"
              role="alert"
            >
              <BaseIcon name="alert-circle" :size="16" />
              <span>{{ errors.requestType }}</span>
            </p>
          </fieldset>

          <FormField
            v-slot="{ id, describedby, invalid }"
            :id="fieldId('productGroup')"
            label="Ürün grubu"
            required
            :error="errors.productGroup"
          >
            <BaseSelect
              :id="id"
              v-model="values.productGroup"
              name="productGroup"
              :options="PRODUCT_GROUP_OPTIONS"
              placeholder="Ürün grubu seçin"
              required
              :invalid="invalid"
              :describedby="describedby"
              @change="touch('productGroup')"
              @blur="touch('productGroup')"
            />
          </FormField>

          <FormField
            v-slot="{ id, describedby, invalid }"
            :id="fieldId('modelNumber')"
            label="Model / seri numarası (isteğe bağlı)"
            hint="Ürünün kapak içindeki veya arka yüzündeki tip etiketinde yazar. Bilmiyorsanız boş bırakabilirsiniz."
            :error="errors.modelNumber"
          >
            <BaseInput
              :id="id"
              v-model="values.modelNumber"
              name="modelNumber"
              autocomplete="off"
              autocapitalize="characters"
              spellcheck="false"
              placeholder="Örn. PFX 1234 / 01"
              :maxlength="MODEL_MAX_LENGTH"
              :invalid="invalid"
              :describedby="describedby"
              @blur="touch('modelNumber')"
            />
          </FormField>

          <FormField
            v-slot="{ id, describedby, invalid }"
            :id="fieldId('description')"
            label="Talebinizin açıklaması"
            required
            :error="errors.description"
            class="service-form__full"
          >
            <BaseTextarea
              :id="id"
              v-model="values.description"
              name="description"
              :rows="5"
              :maxlength="DESCRIPTION_MAX_LENGTH"
              :placeholder="descriptionPlaceholder"
              show-count
              required
              :invalid="invalid"
              :describedby="describedby"
              @blur="touch('description')"
            />
          </FormField>
        </div>
      </fieldset>

      <!-- 2. Randevu -->
      <fieldset class="service-form__section">
        <legend class="service-form__legend">
          <span class="service-form__step" aria-hidden="true">2</span>
          Randevu tercihi
        </legend>

        <div class="service-form__grid">
          <FormField
            v-slot="{ id, describedby, invalid }"
            :id="fieldId('preferredDate')"
            label="Tercih ettiğiniz gün"
            required
            :hint="dateHint"
            :error="errors.preferredDate"
          >
            <BaseInput
              :id="id"
              v-model="values.preferredDate"
              type="date"
              name="preferredDate"
              :min="dateWindow?.min"
              :max="dateWindow?.max"
              required
              :invalid="invalid"
              :describedby="describedby"
              @blur="touch('preferredDate')"
            />
          </FormField>

          <FormField
            v-slot="{ id, describedby, invalid }"
            :id="fieldId('timeSlot')"
            label="Saat aralığı"
            required
            hint="Teknisyen seçtiğiniz aralıkta adresinizde olur."
            :error="errors.timeSlot"
          >
            <BaseSelect
              :id="id"
              v-model="values.timeSlot"
              name="timeSlot"
              :options="TIME_SLOT_OPTIONS"
              placeholder="Saat aralığı seçin"
              required
              :invalid="invalid"
              :describedby="describedby"
              @change="touch('timeSlot')"
              @blur="touch('timeSlot')"
            />
          </FormField>
        </div>
      </fieldset>

      <!-- 3. İletişim ve adres -->
      <fieldset class="service-form__section">
        <legend class="service-form__legend">
          <span class="service-form__step" aria-hidden="true">3</span>
          İletişim ve adres bilgileri
        </legend>

        <div class="service-form__grid">
          <FormField
            v-slot="{ id, describedby, invalid }"
            :id="fieldId('fullName')"
            label="Ad soyad"
            required
            :error="errors.fullName"
            class="service-form__full"
          >
            <BaseInput
              :id="id"
              v-model="values.fullName"
              name="fullName"
              autocomplete="name"
              :maxlength="80"
              required
              :invalid="invalid"
              :describedby="describedby"
              @blur="touch('fullName')"
            />
          </FormField>

          <FormField
            v-slot="{ id, describedby, invalid }"
            :id="fieldId('phone')"
            label="Cep telefonu"
            required
            hint="Randevu teyidi için aranacağınız numara: 05XX XXX XX XX"
            :error="errors.phone"
          >
            <BaseInput
              :id="id"
              v-model="values.phone"
              type="tel"
              name="phone"
              autocomplete="tel"
              inputmode="tel"
              placeholder="05XX XXX XX XX"
              :maxlength="20"
              required
              :invalid="invalid"
              :describedby="describedby"
              @blur="onPhoneBlur"
            />
          </FormField>

          <FormField
            v-slot="{ id, describedby, invalid }"
            :id="fieldId('email')"
            label="E-posta"
            required
            :error="errors.email"
          >
            <BaseInput
              :id="id"
              v-model="values.email"
              type="email"
              name="email"
              autocomplete="email"
              inputmode="email"
              placeholder="ornek@example.com"
              required
              :invalid="invalid"
              :describedby="describedby"
              @blur="touch('email')"
            />
          </FormField>

          <FormField
            v-slot="{ id, describedby, invalid }"
            :id="fieldId('city')"
            label="İl"
            required
            :error="errors.city"
          >
            <BaseSelect
              :id="id"
              v-model="values.city"
              name="city"
              autocomplete="address-level1"
              :options="CITY_OPTIONS"
              placeholder="İl seçin"
              required
              :invalid="invalid"
              :describedby="describedby"
              @change="touch('city')"
              @blur="touch('city')"
            />
          </FormField>

          <FormField
            v-slot="{ id, describedby, invalid }"
            :id="fieldId('district')"
            label="İlçe"
            required
            :error="errors.district"
          >
            <BaseInput
              :id="id"
              v-model="values.district"
              name="district"
              autocomplete="address-level2"
              :maxlength="40"
              required
              :invalid="invalid"
              :describedby="describedby"
              @blur="touch('district')"
            />
          </FormField>

          <FormField
            v-slot="{ id, describedby, invalid }"
            :id="fieldId('address')"
            label="Açık adres"
            required
            hint="Mahalle, cadde/sokak, bina ve daire numarası"
            :error="errors.address"
            class="service-form__full"
          >
            <BaseTextarea
              :id="id"
              v-model="values.address"
              name="address"
              autocomplete="street-address"
              :rows="3"
              :maxlength="ADDRESS_MAX_LENGTH"
              required
              :invalid="invalid"
              :describedby="describedby"
              @blur="touch('address')"
            />
          </FormField>
        </div>
      </fieldset>

      <div class="service-form__consent">
        <BaseCheckbox
          :id="fieldId('kvkkAccepted')"
          v-model="values.kvkkAccepted"
          name="kvkkAccepted"
          class="service-form__checkbox"
          :invalid="Boolean(errors.kvkkAccepted)"
          :aria-describedby="errors.kvkkAccepted ? `${fieldId('kvkkAccepted')}-error` : undefined"
          @change="touch('kvkkAccepted')"
        >
          <NuxtLink to="/privacy" target="_blank" rel="noopener" class="service-form__link">KVKK Aydınlatma Metni</NuxtLink>'ni
          okudum; servis talebimin oluşturulması ve randevu için benimle iletişime geçilmesi amacıyla kişisel
          verilerimin işlenmesini kabul ediyorum.
          <span class="visually-hidden">(Bağlantı yeni sekmede açılır.)</span>
          <span class="service-form__required" aria-hidden="true">*</span>
        </BaseCheckbox>
        <p
          v-if="errors.kvkkAccepted"
          :id="`${fieldId('kvkkAccepted')}-error`"
          class="service-form__field-error"
          role="alert"
        >
          <BaseIcon name="alert-circle" :size="16" />
          <span>{{ errors.kvkkAccepted }}</span>
        </p>
      </div>

      <div class="service-form__actions">
        <BaseButton type="submit" icon-left="calendar" :loading="submitting" class="service-form__submit">
          Servis talebi oluştur
        </BaseButton>
        <p class="service-form__privacy">
          <BaseIcon name="lock" :size="16" />
          Bilgileriniz yalnızca servis talebiniz için kullanılır.
        </p>
      </div>
    </form>
  </div>
</template>

<style scoped>
.service-form {
  min-width: 0;
}

.service-form__form {
  display: flex;
  flex-direction: column;
  gap: var(--space-5);
}

.service-form__required-note {
  margin: 0;
  color: var(--color-text-secondary);
  font-size: var(--fs-sm);
}

.service-form__required-note span,
.service-form__required {
  color: var(--color-danger);
}

.service-form__error,
.service-form__success {
  border-radius: var(--radius-sm);
}

.service-form__error:focus,
.service-form__success:focus {
  outline: none;
}

.service-form__error:focus-visible,
.service-form__success:focus-visible {
  box-shadow: var(--focus-ring);
}

/* ---- Bölümler (Profilo kartı: %70 opak mavi-gri ince çerçeve, 4px köşe, iç boşluk 24/16 → ≥720 32/24) ---- */
.service-form__section {
  display: flex;
  flex-direction: column;
  gap: var(--space-5);
  min-width: 0;
  margin: 0;
  padding: var(--space-6) var(--space-4);
  border: 1px solid var(--color-border-soft);
  border-radius: var(--radius-sm);
}

/* float → legend fieldset'in normal (esnek) çocuğu olur; erişilebilir grup adı korunur */
.service-form__legend {
  display: flex;
  float: left;
  align-items: center;
  gap: var(--space-3);
  width: 100%;
  margin: 0;
  padding: 0;
  color: var(--color-text);
  font-size: var(--fs-lg);
  font-weight: var(--fw-semibold);
  line-height: 1.75rem;
}

.service-form__step {
  display: inline-flex;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
  width: 2rem;
  height: 2rem;
  border-radius: 50%;
  background: var(--color-brand);
  color: var(--color-text-inverse);
  font-size: var(--fs-sm);
  font-weight: var(--fw-bold);
  font-variant-numeric: tabular-nums;
}

.service-form__grid {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: var(--space-5);
}

/* ---- Talep türü kartları ---- */
.service-form__types-group {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
  min-width: 0;
  margin: 0;
  padding: 0;
  border: 0;
}

.service-form__group-label {
  float: left;
  width: 100%;
  margin: 0;
  padding: 0;
  color: var(--color-text);
  font-size: var(--fs-sm);
  font-weight: var(--fw-semibold);
  line-height: var(--lh-tight);
}

.service-form__types {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: var(--space-3);
}

.service-form .service-form__type {
  display: flex;
  align-items: flex-start;
  min-height: 2.75rem;
  padding: var(--space-3) var(--space-4);
  border: 1px solid var(--color-border-strong);
  border-radius: var(--radius-sm);
  background: var(--color-surface);
  line-height: var(--lh-normal);
  transition:
    border-color var(--transition-fast),
    box-shadow var(--transition-fast),
    background-color var(--transition-fast);
}

.service-form .service-form__type--active {
  border-color: var(--color-primary);
  background: var(--color-primary-soft);
  box-shadow: inset 0 0 0 1px var(--color-primary);
}

.service-form__type-title {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  color: var(--color-text);
  font-size: var(--fs-md);
  font-weight: var(--fw-semibold);
  line-height: var(--lh-tight);
}

.service-form__type-icon {
  flex-shrink: 0;
  color: var(--color-primary-strong);
}

.service-form__type-text {
  display: block;
  margin-top: var(--space-1);
  color: var(--color-text-secondary);
  font-size: var(--fs-sm);
  line-height: var(--lh-normal);
}

/* ---- Onay + eylemler ---- */
.service-form__consent {
  display: flex;
  flex-direction: column;
  gap: var(--space-1);
}

.service-form .service-form__checkbox {
  min-height: 2.75rem;
  font-size: var(--fs-sm);
}

.service-form__link {
  color: var(--color-brand);
  font-weight: var(--fw-semibold);
  text-decoration: underline;
  text-underline-offset: 0.2em;
}

.service-form__field-error {
  display: flex;
  align-items: flex-start;
  gap: var(--space-1);
  margin: 0;
  color: var(--color-danger);
  font-size: var(--fs-sm);
  line-height: 1.35;
}

.service-form__actions {
  display: flex;
  flex-direction: column;
  align-items: stretch;
  gap: var(--space-3);
}

.service-form__privacy {
  display: inline-flex;
  align-items: center;
  gap: var(--space-2);
  margin: 0;
  color: var(--color-text-secondary);
  font-size: var(--fs-sm);
}

/* ---- Onay paneli ---- */
.service-form__success {
  display: flex;
  flex-direction: column;
  gap: var(--space-5);
  padding: var(--space-5) var(--space-4);
  border: 1px solid var(--color-border);
  border-top: 4px solid var(--color-success-text);
  border-radius: var(--radius-md);
  background: var(--color-surface);
}

.service-form__success-head {
  display: flex;
  align-items: flex-start;
  gap: var(--space-3);
}

.service-form__success-icon {
  display: inline-flex;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
  width: 2.5rem;
  height: 2.5rem;
  border-radius: 50%;
  background: var(--color-success-text);
  color: var(--color-text-inverse);
}

.service-form__success-intro {
  min-width: 0;
}

.service-form .service-form__success-title {
  margin: 0;
  font-size: var(--fs-xl);
  font-weight: var(--fw-semibold);
  line-height: var(--lh-tight);
}

.service-form__success-text {
  margin: var(--space-2) 0 0;
  color: var(--color-text-secondary);
}

.service-form__reference {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
  padding: var(--space-4);
  border-radius: var(--radius-sm);
  background: var(--color-surface-alt);
}

.service-form .service-form__reference-label {
  margin: 0;
  color: var(--color-text-secondary);
  font-size: var(--fs-sm);
  font-weight: var(--fw-semibold);
}

.service-form__reference-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-3) var(--space-4);
}

/* "Kopyala" görselde S düğmesi (12/16 etiket); S'nin 32px yüksekliği dokunma hedefi için az → 44px */
.service-form .service-form__copy {
  --btn-height: 2.75rem;
}

.service-form__reference-value {
  color: var(--color-brand);
  font-size: var(--fs-2xl);
  font-weight: var(--fw-bold);
  font-variant-numeric: tabular-nums;
  letter-spacing: 0.03em;
  line-height: var(--lh-tight);
  overflow-wrap: anywhere;
}

.service-form .service-form__reference-hint {
  margin: 0;
  color: var(--color-text-secondary);
  font-size: var(--fs-sm);
}

.service-form__nowrap {
  white-space: nowrap;
}

.service-form__summary {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: var(--space-3);
  margin: 0;
}

.service-form__summary-row {
  display: flex;
  flex-direction: column;
  gap: 0.125rem;
  min-width: 0;
}

.service-form__summary dt {
  color: var(--color-text-secondary);
  font-size: var(--fs-sm);
}

.service-form__summary dd {
  margin: 0;
  font-weight: var(--fw-semibold);
}

.service-form__muted {
  color: var(--color-text-secondary);
  font-size: var(--fs-sm);
  font-weight: var(--fw-regular);
}

.service-form .service-form__next-title {
  margin: 0;
  font-size: var(--fs-md);
  font-weight: var(--fw-semibold);
  line-height: var(--lh-tight);
}

.service-form .service-form__next-list {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
  margin: var(--space-3) 0 0;
  padding: 0;
  list-style: none;
  counter-reset: service-next;
}

.service-form .service-form__next-item {
  position: relative;
  margin: 0;
  padding-left: 2.25rem;
  font-size: var(--fs-sm);
  line-height: var(--lh-normal);
  counter-increment: service-next;
}

.service-form__next-item::before {
  content: counter(service-next);
  position: absolute;
  top: -0.0625rem;
  left: 0;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 1.5rem;
  height: 1.5rem;
  border-radius: 50%;
  background: var(--color-primary-soft);
  color: var(--color-primary-strong);
  font-size: var(--fs-xs);
  font-weight: var(--fw-bold);
}

.service-form .service-form__demo-note {
  display: flex;
  align-items: flex-start;
  gap: var(--space-2);
  margin: 0;
  color: var(--color-text-secondary);
  font-size: var(--fs-sm);
  line-height: var(--lh-normal);
}

.service-form__demo-note > :first-child {
  flex-shrink: 0;
  margin-top: 0.1875rem;
}

.service-form__success-actions {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
}

@media (min-width: 720px) {
  .service-form__section {
    padding: var(--space-8) var(--space-6);
  }

  .service-form__grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    column-gap: var(--space-6);
  }

  .service-form__full {
    grid-column: 1 / -1;
  }

  .service-form__types {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }

  .service-form__actions {
    flex-direction: row;
    align-items: center;
    gap: var(--space-5);
  }

  .service-form .service-form__submit {
    min-width: 15rem;
  }

  .service-form__success {
    padding: var(--space-6);
  }

  .service-form__summary {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    column-gap: var(--space-6);
  }

  .service-form__success-actions {
    flex-direction: row;
    flex-wrap: wrap;
  }
}
</style>
