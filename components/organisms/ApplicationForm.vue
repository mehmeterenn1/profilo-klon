<script setup lang="ts">
/**
 * ApplicationForm — yetkili servis / yetkili satıcı başvuru formu → POST /api/applications (ApplicationInput). SİMÜLASYON.
 *
 * - Üç bölüm (fieldset): iletişim bilgileri; işletme bilgileri (il, ilçe, dükkân durumu, personel ve araç sayısı);
 *   deneyim + isteğe bağlı ek mesaj. Ardından KVKK onayı. Formun üstünde eğitim projesi notu vardır.
 * - Profilo formundaki doğum tarihi, vergi numarası ve referans kişiler bilinçli olarak istenmez: ilk başvuruyu
 *   değerlendirmek için gerekmeyen kişisel verilerdir, referanslar ayrıca üçüncü kişilere aittir.
 * - Kurallar `utils/application.ts`'tedir (API ile aynı); hatalar blur'da ve gönderimde alan altında gösterilir, ilk
 *   hatalı alana odaklanılır. Sayılar metin olarak girilir, gönderirken sayıya çevrilir.
 * - 201 → başarı kutusu (başvuru numarası + kayıt zamanı) ve "Yeni başvuru"; 422 → `details` alanlara eşlenir;
 *   diğer hatalar → hata kutusu (girilenler korunur). Gönderim sürerken ikinci gönderim yok sayılır.
 */
import { computed, nextTick, ref, useId } from 'vue'
import type {
  ApiResponse,
  ApplicationFormValues,
  ApplicationReceipt,
  ApplicationType,
  SelectOption,
} from '~/types'
import {
  APPLICATION_RULES,
  APPLICATION_SHOP_STATUS_OPTIONS,
  APPLICATION_TEXT_MAX,
  toApplicationInput,
} from '~/utils/application'
import { TURKISH_CITIES } from '~/utils/constants'
import { focusFirstInvalid } from '~/utils/dom'
import { getApiErrorDetails, getApiErrorMessage, getApiErrorStatus } from '~/utils/errors'
import { formatDate } from '~/utils/format'

const props = defineProps<{
  type: ApplicationType
}>()

type ApplicationField = keyof ApplicationFormValues

/** Formun alanları (422 yanıtındaki alan adlarını tanımak için) */
const FIELDS: readonly ApplicationField[] = [
  'firstName',
  'lastName',
  'email',
  'phone',
  'city',
  'district',
  'shopStatus',
  'staffCount',
  'vehicleCount',
  'experience',
  'message',
  'kvkkAccepted',
]

/** Üç haneden uzun yazılabilir: 1250 sessizce 125'e kısalmaz, "0-999" kuralı hatayı gösterir */
const COUNT_INPUT_MAX_LENGTH = 6

const CITY_OPTIONS: SelectOption[] = TURKISH_CITIES.map((city) => ({ value: city, label: city }))

const api = useApi()
const baseId = useId()

const { values, errors, validate, touch, reset, setErrors } = useFormValidation<ApplicationFormValues>(
  {
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    city: '',
    district: '',
    shopStatus: '',
    staffCount: '',
    vehicleCount: '',
    experience: '',
    message: '',
    kvkkAccepted: false,
  },
  APPLICATION_RULES,
)

const formEl = ref<HTMLFormElement | null>(null)
const submitting = ref(false)
const formError = ref<string | null>(null)
const result = ref<ApplicationReceipt | null>(null)
const successPanel = ref<HTMLElement | null>(null)
const errorPanel = ref<HTMLElement | null>(null)

const receivedAt = computed(() => (result.value ? formatDate(result.value.receivedAt, true) : ''))

function fieldId(field: ApplicationField): string {
  return `${baseId}-${field}`
}

function isApplicationField(value: string): value is ApplicationField {
  return FIELDS.some((field) => field === value)
}

async function onSubmit(): Promise<void> {
  if (submitting.value) return
  formError.value = null
  const input = validate() ? toApplicationInput(props.type, values) : null
  if (!input) {
    void focusFirstInvalid(formEl.value)
    return
  }

  submitting.value = true
  try {
    const response = await api<ApiResponse<ApplicationReceipt>>('/applications', { method: 'POST', body: input })
    result.value = response.data
    await nextTick()
    successPanel.value?.focus()
  } catch (error: unknown) {
    const details = getApiErrorDetails(error)
    if (getApiErrorStatus(error) === 422 && details) {
      const fieldErrors: Partial<Record<ApplicationField, string>> = {}
      const otherMessages: string[] = []
      for (const [key, message] of Object.entries(details)) {
        if (isApplicationField(key)) fieldErrors[key] = message
        else otherMessages.push(message)
      }
      setErrors(fieldErrors)
      formError.value = ['Lütfen işaretli alanları kontrol edin.', ...otherMessages].join(' ')
      void focusFirstInvalid(formEl.value)
    } else {
      formError.value = getApiErrorMessage(error, 'Başvurunuz gönderilemedi. Lütfen daha sonra tekrar deneyin.')
      await nextTick()
      errorPanel.value?.focus()
    }
  } finally {
    submitting.value = false
  }
}

async function startNewApplication(): Promise<void> {
  // Form kapanırken odaktaki alan blur alıp "dokunulmuş" sayılır; bu yüzden gönderimden sonra değil burada sıfırlanır
  reset()
  result.value = null
  formError.value = null
  await nextTick()
  document.getElementById(fieldId('firstName'))?.focus()
}
</script>

<template>
  <div class="application-form">
    <div v-if="result" ref="successPanel" class="application-form__success" tabindex="-1">
      <AlertBox variant="success" title="Başvurunuz alındı">
        <p>
          Başvuru numaranız <strong class="application-form__reference">{{ result.reference }}</strong>.
          Kayıt zamanı: {{ receivedAt }}.
        </p>
        <p class="application-form__demo-note">
          Bu bir eğitim projesidir: başvurunuz gerçek bir kuruma iletilmez, bilgileriniz kalıcı olarak saklanmaz.
        </p>
      </AlertBox>
      <BaseButton variant="outline" icon-left="plus" @click="startNewApplication">Yeni başvuru</BaseButton>
    </div>

    <form v-else ref="formEl" class="application-form__form" novalidate @submit.prevent="onSubmit">
      <AlertBox variant="info" title="Bu bir eğitim projesidir" :live="false">
        Başvurunuz gerçek bir kuruma iletilmez, bilgileriniz kalıcı olarak saklanmaz. Formu denemek için kurgusal
        bilgiler kullanabilirsiniz.
      </AlertBox>

      <p class="application-form__required-note">
        <span aria-hidden="true">*</span> ile işaretli alanların doldurulması zorunludur.
      </p>

      <div v-if="formError" ref="errorPanel" class="application-form__error" tabindex="-1">
        <AlertBox variant="error" title="Başvurunuz gönderilemedi">{{ formError }}</AlertBox>
      </div>

      <fieldset class="application-form__section">
        <legend class="application-form__legend">İletişim bilgileri</legend>
        <div class="application-form__grid">
          <FormField
            v-slot="{ id, describedby, invalid }"
            :id="fieldId('firstName')"
            label="Ad"
            required
            :error="errors.firstName"
            class="application-form__half"
          >
            <BaseInput
              :id="id"
              v-model="values.firstName"
              name="firstName"
              autocomplete="given-name"
              :maxlength="50"
              required
              :invalid="invalid"
              :describedby="describedby"
              @blur="touch('firstName')"
            />
          </FormField>

          <FormField
            v-slot="{ id, describedby, invalid }"
            :id="fieldId('lastName')"
            label="Soyad"
            required
            :error="errors.lastName"
            class="application-form__half"
          >
            <BaseInput
              :id="id"
              v-model="values.lastName"
              name="lastName"
              autocomplete="family-name"
              :maxlength="50"
              required
              :invalid="invalid"
              :describedby="describedby"
              @blur="touch('lastName')"
            />
          </FormField>

          <FormField
            v-slot="{ id, describedby, invalid }"
            :id="fieldId('email')"
            label="E-posta"
            required
            :error="errors.email"
            class="application-form__half"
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
            :id="fieldId('phone')"
            label="Cep telefonu"
            required
            :error="errors.phone"
            class="application-form__half"
          >
            <BaseInput
              :id="id"
              v-model="values.phone"
              type="tel"
              name="phone"
              autocomplete="tel"
              inputmode="tel"
              placeholder="05xx xxx xx xx"
              :maxlength="20"
              required
              :invalid="invalid"
              :describedby="describedby"
              @blur="touch('phone')"
            />
          </FormField>
        </div>
      </fieldset>

      <fieldset class="application-form__section">
        <legend class="application-form__legend">İşletme bilgileri</legend>
        <div class="application-form__grid">
          <FormField
            v-slot="{ id, describedby, invalid }"
            :id="fieldId('city')"
            label="İl"
            required
            :error="errors.city"
            class="application-form__half"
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
            class="application-form__half"
          >
            <BaseInput
              :id="id"
              v-model="values.district"
              name="district"
              autocomplete="address-level2"
              :maxlength="60"
              required
              :invalid="invalid"
              :describedby="describedby"
              @blur="touch('district')"
            />
          </FormField>

          <FormField
            v-slot="{ id, describedby, invalid }"
            :id="fieldId('shopStatus')"
            label="Mevcut dükkân durumu"
            required
            :error="errors.shopStatus"
            class="application-form__third"
          >
            <BaseSelect
              :id="id"
              v-model="values.shopStatus"
              name="shopStatus"
              :options="APPLICATION_SHOP_STATUS_OPTIONS"
              placeholder="Seçin"
              required
              :invalid="invalid"
              :describedby="describedby"
              @change="touch('shopStatus')"
              @blur="touch('shopStatus')"
            />
          </FormField>

          <FormField
            v-slot="{ id, describedby, invalid }"
            :id="fieldId('staffCount')"
            label="Personel sayısı"
            required
            hint="0-999 arası bir sayı yazın; personeliniz yoksa 0."
            :error="errors.staffCount"
            class="application-form__third"
          >
            <BaseInput
              :id="id"
              v-model="values.staffCount"
              name="staffCount"
              autocomplete="off"
              inputmode="numeric"
              :maxlength="COUNT_INPUT_MAX_LENGTH"
              required
              :invalid="invalid"
              :describedby="describedby"
              @blur="touch('staffCount')"
            />
          </FormField>

          <FormField
            v-slot="{ id, describedby, invalid }"
            :id="fieldId('vehicleCount')"
            label="Araç sayısı"
            required
            hint="0-999 arası bir sayı yazın; aracınız yoksa 0."
            :error="errors.vehicleCount"
            class="application-form__third"
          >
            <BaseInput
              :id="id"
              v-model="values.vehicleCount"
              name="vehicleCount"
              autocomplete="off"
              inputmode="numeric"
              :maxlength="COUNT_INPUT_MAX_LENGTH"
              required
              :invalid="invalid"
              :describedby="describedby"
              @blur="touch('vehicleCount')"
            />
          </FormField>
        </div>
      </fieldset>

      <fieldset class="application-form__section">
        <legend class="application-form__legend">Deneyim</legend>
        <div class="application-form__grid">
          <FormField
            v-slot="{ id, describedby, invalid }"
            :id="fieldId('experience')"
            label="Deneyiminiz"
            required
            :error="errors.experience"
            class="application-form__text"
          >
            <BaseTextarea
              :id="id"
              v-model="values.experience"
              name="experience"
              :rows="6"
              :maxlength="APPLICATION_TEXT_MAX"
              placeholder="Daha önce çalıştığınız alanları ve yaptığınız işleri kısaca anlatın."
              show-count
              required
              :invalid="invalid"
              :describedby="describedby"
              @blur="touch('experience')"
            />
          </FormField>

          <FormField
            v-slot="{ id, describedby, invalid }"
            :id="fieldId('message')"
            label="Ek mesajınız (isteğe bağlı)"
            :error="errors.message"
            class="application-form__text"
          >
            <BaseTextarea
              :id="id"
              v-model="values.message"
              name="message"
              :rows="6"
              :maxlength="APPLICATION_TEXT_MAX"
              placeholder="Eklemek istediğiniz başka bir bilgi varsa yazın."
              show-count
              :invalid="invalid"
              :describedby="describedby"
              @blur="touch('message')"
            />
          </FormField>
        </div>
      </fieldset>

      <div class="application-form__consent">
        <BaseCheckbox
          :id="fieldId('kvkkAccepted')"
          v-model="values.kvkkAccepted"
          name="kvkkAccepted"
          class="application-form__checkbox"
          :invalid="Boolean(errors.kvkkAccepted)"
          :aria-describedby="errors.kvkkAccepted ? `${fieldId('kvkkAccepted')}-error` : undefined"
          @change="touch('kvkkAccepted')"
        >
          <NuxtLink to="/privacy" target="_blank" rel="noopener" class="application-form__link">KVKK Aydınlatma Metni</NuxtLink>'ni
          okudum; başvurumun değerlendirilmesi için kişisel verilerimin işlenmesini kabul ediyorum.
          <span class="visually-hidden">(Bağlantı yeni sekmede açılır.)</span>
          <span class="application-form__required" aria-hidden="true">*</span>
        </BaseCheckbox>
        <p
          v-if="errors.kvkkAccepted"
          :id="`${fieldId('kvkkAccepted')}-error`"
          class="application-form__field-error"
          role="alert"
        >
          <BaseIcon name="alert-circle" :size="16" />
          <span>{{ errors.kvkkAccepted }}</span>
        </p>
      </div>

      <BaseButton type="submit" icon-left="mail" :loading="submitting" class="application-form__submit">
        Başvuruyu gönder
      </BaseButton>
    </form>
  </div>
</template>

<style scoped>
.application-form {
  min-width: 0;
}

.application-form__form {
  display: flex;
  flex-direction: column;
  gap: var(--space-6);
}

.application-form__required-note {
  color: var(--color-text-secondary);
  font-size: var(--fs-sm);
}

.application-form__required-note span,
.application-form__required {
  color: var(--color-danger);
}

.application-form__error,
.application-form__success {
  border-radius: var(--radius-sm);
}

.application-form__error:focus,
.application-form__success:focus {
  outline: none;
}

.application-form__error:focus-visible,
.application-form__success:focus-visible {
  box-shadow: var(--focus-ring);
}

/* ---- Bölümler: ince çizgiyle ayrılır ---- */
.application-form__section {
  display: flex;
  flex-direction: column;
  gap: var(--space-5);
  min-width: 0;
}

.application-form__section + .application-form__section {
  padding-top: var(--space-6);
  border-top: 1px solid var(--color-border-soft);
}

/* float → legend fieldset'in normal (esnek) çocuğu olur; erişilebilir grup adı korunur */
.application-form__legend {
  float: left;
  width: 100%;
  padding: 0;
  color: var(--color-text);
  font-size: var(--fs-lg);
  font-weight: var(--fw-semibold);
  line-height: 1.75rem;
}

.application-form__grid {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: var(--space-5);
}

/* ---- KVKK onayı ---- */
.application-form__consent {
  display: flex;
  flex-direction: column;
  gap: var(--space-1);
}

.application-form .application-form__checkbox {
  min-height: 2.75rem;
  font-size: var(--fs-sm);
}

.application-form__link {
  color: var(--color-primary);
  font-weight: var(--fw-semibold);
  text-decoration: underline;
  text-underline-offset: 0.2em;
}

.application-form__field-error {
  display: flex;
  align-items: flex-start;
  gap: var(--space-1);
  color: var(--color-danger);
  font-size: var(--fs-sm);
  line-height: 1.35;
}

/* ---- Başarı ---- */
.application-form__success {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: var(--space-4);
}

.application-form__success > :first-child {
  align-self: stretch;
}

.application-form__reference {
  font-size: 1.05em;
  letter-spacing: 0.04em;
}

.application-form__demo-note {
  margin-top: var(--space-2);
  color: var(--color-text-secondary);
  font-size: var(--fs-sm);
}

@media (min-width: 720px) {
  .application-form__form {
    gap: var(--space-8);
  }

  .application-form__section + .application-form__section {
    padding-top: var(--space-8);
  }

  .application-form__grid {
    grid-template-columns: repeat(6, minmax(0, 1fr));
    column-gap: var(--space-6);
  }

  .application-form__half {
    grid-column: span 3;
  }

  .application-form__third {
    grid-column: span 2;
  }

  .application-form__text {
    grid-column: 1 / -1;
  }

  .application-form .application-form__submit {
    align-self: flex-start;
    min-width: 13rem;
  }
}

@media (min-width: 1200px) {
  .application-form__text {
    grid-column: span 3;
  }
}
</style>
