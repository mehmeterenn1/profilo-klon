<script setup lang="ts">
/**
 * ContactForm — "Bize Ulaşın" formu → POST /api/contact (ContactInput).
 *
 * - Alanlar: ad soyad, e-posta, telefon (isteğe bağlı), konu (BaseSelect), sipariş no (isteğe bağlı), mesaj, KVKK onayı.
 *   İstemci kuralları API'deki `validateContactInput` ile aynıdır (ad ≥ 2, geçerli e-posta, 05xx telefon, konu zorunlu,
 *   mesaj 10+ karakter, KVKK onayı); hatalar blur'da ve gönderimde alan altında gösterilir, ilk hatalı alana odaklanılır.
 * - Sipariş numarası ContactInput'ta ayrı alan olmadığından mesajın ilk satırına eklenir ("Sipariş numarası: …").
 *   Mesaj üst sınırı bu satıra yer bırakacak şekilde 1950 karakterdir (API sınırı 2000).
 * - 201 → başarı kutusu (talep numarası + kayıt zamanı), form sıfırlanır; 422 → `details` alanlara eşlenir (setErrors);
 *   diğer hatalar → hata kutusu. Gönderim yalnız istemcide yapılır (SSG sayfada da çalışır).
 * - `?subject=<anahtar>` sorgusu (orders, payment, returns, warranty, product, account, privacy, feedback, other)
 *   konu alanını önceden seçer (hidrasyondan sonra okunur; aynı sayfada sorgu değişince de güncellenir).
 */
import { computed, nextTick, onMounted, ref, useId, watch } from 'vue'
import type { ApiResponse, ContactInput, ContactResult, SelectOption, ValidationRule } from '~/types'
import { focusFirstInvalid } from '~/utils/dom'
import { getApiErrorDetails, getApiErrorMessage, getApiErrorStatus } from '~/utils/errors'
import { formatDate } from '~/utils/format'
import { rules } from '~/utils/validators'

interface ContactFormValues {
  name: string
  email: string
  phone: string
  orderNumber: string
  subject: string
  message: string
  kvkkAccepted: boolean
}

type ContactField = keyof ContactFormValues

/** Konu seçenekleri: değer API'ye `subject` olarak gönderilen okunur metindir; anahtar `?subject=` sorgusu içindir */
const SUBJECTS: readonly { key: string; label: string }[] = [
  { key: 'orders', label: 'Sipariş ve teslimat' },
  { key: 'payment', label: 'Ödeme ve taksit' },
  { key: 'returns', label: 'İade ve değişim' },
  { key: 'warranty', label: 'Garanti ve teknik servis' },
  { key: 'product', label: 'Ürün bilgisi' },
  { key: 'account', label: 'Üyelik ve hesap' },
  { key: 'privacy', label: 'Kişisel veriler (KVKK başvurusu)' },
  { key: 'feedback', label: 'Öneri ve şikâyet' },
  { key: 'other', label: 'Diğer' },
]

const SUBJECT_OPTIONS: SelectOption[] = SUBJECTS.map((subject) => ({ value: subject.label, label: subject.label }))

const FIELDS: readonly ContactField[] = ['name', 'email', 'phone', 'orderNumber', 'subject', 'message', 'kvkkAccepted']

const MESSAGE_MAX_LENGTH = 1950
const ORDER_NUMBER_MAX_LENGTH = 20

const orderNumberRule: ValidationRule<string> = (value) =>
  value.trim() === '' || /^[A-Za-z0-9-]{4,20}$/.test(value.trim())
    ? true
    : 'Sipariş numarası harf, rakam ve tire içerebilir (ör. PR-20261215-1001).'

const api = useApi()
const route = useRoute()
const baseId = useId()

const { values, errors, validate, touch, reset, setErrors } = useFormValidation<ContactFormValues>(
  {
    name: '',
    email: '',
    phone: '',
    orderNumber: '',
    subject: '',
    message: '',
    kvkkAccepted: false,
  },
  {
    name: [
      rules.required('Lütfen adınızı ve soyadınızı yazın.'),
      rules.minLength(2, 'Ad soyad en az 2 karakter olmalıdır.'),
      rules.maxLength(100, 'Ad soyad en fazla 100 karakter olabilir.'),
    ],
    email: [
      rules.required('E-posta adresi zorunludur.'),
      rules.email(),
      rules.maxLength(254, 'E-posta adresi çok uzun.'),
    ],
    phone: [rules.phoneTR()],
    orderNumber: [orderNumberRule],
    subject: [rules.required('Lütfen bir konu seçin.')],
    message: [
      rules.required('Lütfen mesajınızı yazın.'),
      rules.minLength(10, 'Mesajınız en az 10 karakter olmalıdır.'),
      rules.maxLength(MESSAGE_MAX_LENGTH),
    ],
    kvkkAccepted: [rules.accepted('Devam etmek için KVKK aydınlatma metnini onaylamanız gerekir.')],
  },
)

const submitting = ref(false)
const formError = ref<string | null>(null)
const result = ref<ContactResult | null>(null)
const formEl = ref<HTMLFormElement | null>(null)
const successPanel = ref<HTMLElement | null>(null)
const errorPanel = ref<HTMLElement | null>(null)

const receivedAt = computed(() => (result.value ? formatDate(result.value.receivedAt, true) : ''))

function fieldId(field: ContactField): string {
  return `${baseId}-${field}`
}

function isContactField(value: string): value is ContactField {
  return FIELDS.some((field) => field === value)
}

function toContactInput(form: ContactFormValues): ContactInput {
  const orderNumber = form.orderNumber.trim().toUpperCase()
  const message = form.message.trim()
  return {
    name: form.name.trim(),
    email: form.email.trim(),
    phone: form.phone.trim(),
    subject: form.subject,
    message: orderNumber ? `Sipariş numarası: ${orderNumber}\n\n${message}` : message,
    kvkkAccepted: form.kvkkAccepted,
  }
}

async function onSubmit(): Promise<void> {
  if (submitting.value) return
  formError.value = null
  if (!validate()) {
    void focusFirstInvalid(formEl.value)
    return
  }

  submitting.value = true
  try {
    const response = await api<ApiResponse<ContactResult>>('/contact', {
      method: 'POST',
      body: toContactInput(values),
    })
    result.value = response.data
    await nextTick()
    reset() // form kapandıktan sonra: kapanırken odaktaki alan blur alıp dokunulmuş sayılır
    successPanel.value?.focus()
  } catch (error: unknown) {
    const details = getApiErrorDetails(error)
    if (getApiErrorStatus(error) === 422 && details) {
      const fieldErrors: Partial<Record<ContactField, string>> = {}
      const otherMessages: string[] = []
      for (const [key, message] of Object.entries(details)) {
        if (isContactField(key)) fieldErrors[key] = message
        else otherMessages.push(message)
      }
      setErrors(fieldErrors)
      formError.value = ['Lütfen işaretli alanları kontrol edin.', ...otherMessages].join(' ')
      void focusFirstInvalid(formEl.value)
    } else {
      formError.value = getApiErrorMessage(error, 'Mesajınız gönderilemedi. Lütfen daha sonra tekrar deneyin.')
      await nextTick()
      errorPanel.value?.focus()
    }
  } finally {
    submitting.value = false
  }
}

async function startNewMessage(): Promise<void> {
  result.value = null
  formError.value = null
  await nextTick()
  document.getElementById(fieldId('name'))?.focus()
}

function subjectFromQuery(): string | null {
  const key = route.query.subject
  const match = typeof key === 'string' ? SUBJECTS.find((subject) => subject.key === key) : undefined
  return match?.label ?? null
}

onMounted(() => {
  const label = subjectFromQuery()
  if (label && values.subject === '') values.subject = label
})

// Aynı sayfadaki bağlantılar (ör. "KVKK başvurusu" → /contact?subject=privacy#iletisim-formu) konuyu değiştirir
watch(
  () => route.query.subject,
  () => {
    const label = subjectFromQuery()
    if (!label) return
    values.subject = label
    if (result.value) result.value = null
  },
)
</script>

<template>
  <div class="contact-form">
    <div v-if="result" ref="successPanel" class="contact-form__success" tabindex="-1">
      <AlertBox variant="success" title="Mesajınız bize ulaştı">
        <p>
          Talep numaranız <strong class="contact-form__ticket">{{ result.ticketNumber }}</strong>.
          Kayıt zamanı: {{ receivedAt }}. Ekibimiz en geç 2 iş günü içinde e-posta adresinize dönüş yapacaktır.
        </p>
        <p class="contact-form__demo-note">
          Bu bir demo sitedir: mesajınız yalnızca simüle edilir, gerçek bir e-posta gönderilmez.
        </p>
      </AlertBox>
      <BaseButton variant="outline" icon-left="edit" class="contact-form__new" @click="startNewMessage">
        Yeni mesaj yaz
      </BaseButton>
    </div>

    <form v-else ref="formEl" class="contact-form__form" novalidate @submit.prevent="onSubmit">
      <p class="contact-form__required-note"><span aria-hidden="true">*</span> ile işaretli alanların doldurulması zorunludur.</p>

      <div v-if="formError" ref="errorPanel" class="contact-form__error" tabindex="-1">
        <AlertBox variant="error" title="Mesajınız gönderilemedi">{{ formError }}</AlertBox>
      </div>

      <div class="contact-form__grid">
        <FormField
          v-slot="{ id, describedby, invalid }"
          :id="fieldId('name')"
          label="Ad soyad"
          required
          :error="errors.name"
        >
          <BaseInput
            :id="id"
            v-model="values.name"
            name="name"
            autocomplete="name"
            :maxlength="100"
            required
            :invalid="invalid"
            :describedby="describedby"
            @blur="touch('name')"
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
          :id="fieldId('phone')"
          label="Cep telefonu (isteğe bağlı)"
          hint="Size telefonla dönmemizi isterseniz: 05xx xxx xx xx"
          :error="errors.phone"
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
            :invalid="invalid"
            :describedby="describedby"
            @blur="touch('phone')"
          />
        </FormField>

        <FormField
          v-slot="{ id, describedby, invalid }"
          :id="fieldId('orderNumber')"
          label="Sipariş numarası (isteğe bağlı)"
          hint="Örn. PR-20261215-1001"
          :error="errors.orderNumber"
        >
          <BaseInput
            :id="id"
            v-model="values.orderNumber"
            name="orderNumber"
            autocomplete="off"
            :maxlength="ORDER_NUMBER_MAX_LENGTH"
            :invalid="invalid"
            :describedby="describedby"
            @blur="touch('orderNumber')"
          />
        </FormField>

        <FormField
          v-slot="{ id, describedby, invalid }"
          :id="fieldId('subject')"
          label="Konu"
          required
          :error="errors.subject"
          class="contact-form__full"
        >
          <BaseSelect
            :id="id"
            v-model="values.subject"
            name="subject"
            :options="SUBJECT_OPTIONS"
            placeholder="Konu seçin"
            required
            :invalid="invalid"
            :describedby="describedby"
            @change="touch('subject')"
            @blur="touch('subject')"
          />
        </FormField>

        <FormField
          v-slot="{ id, describedby, invalid }"
          :id="fieldId('message')"
          label="Mesajınız"
          required
          :error="errors.message"
          class="contact-form__full"
        >
          <BaseTextarea
            :id="id"
            v-model="values.message"
            name="message"
            :rows="6"
            :maxlength="MESSAGE_MAX_LENGTH"
            placeholder="Size nasıl yardımcı olabiliriz? Ürün modeli, sorun ve talebinizi kısaca yazın."
            show-count
            required
            :invalid="invalid"
            :describedby="describedby"
            @blur="touch('message')"
          />
        </FormField>

        <div class="contact-form__full contact-form__consent">
          <BaseCheckbox
            :id="fieldId('kvkkAccepted')"
            v-model="values.kvkkAccepted"
            name="kvkkAccepted"
            class="contact-form__checkbox"
            :invalid="Boolean(errors.kvkkAccepted)"
            :aria-describedby="errors.kvkkAccepted ? `${fieldId('kvkkAccepted')}-error` : undefined"
            @change="touch('kvkkAccepted')"
          >
            <NuxtLink to="/privacy" target="_blank" rel="noopener" class="contact-form__link">KVKK Aydınlatma Metni</NuxtLink>'ni
            okudum; iletişim talebimin yanıtlanması için kişisel verilerimin işlenmesini kabul ediyorum.
            <span class="visually-hidden">(Bağlantı yeni sekmede açılır.)</span>
            <span class="contact-form__required" aria-hidden="true">*</span>
          </BaseCheckbox>
          <p
            v-if="errors.kvkkAccepted"
            :id="`${fieldId('kvkkAccepted')}-error`"
            class="contact-form__field-error"
            role="alert"
          >
            <BaseIcon name="alert-circle" :size="16" />
            <span>{{ errors.kvkkAccepted }}</span>
          </p>
        </div>
      </div>

      <div class="contact-form__actions">
        <BaseButton type="submit" icon-left="mail" :loading="submitting" class="contact-form__submit">
          Mesajı gönder
        </BaseButton>
        <p class="contact-form__privacy">
          <BaseIcon name="lock" :size="16" />
          Bilgileriniz yalnızca talebinizi yanıtlamak için kullanılır.
        </p>
      </div>
    </form>
  </div>
</template>

<style scoped>
.contact-form {
  min-width: 0;
}

.contact-form__form {
  display: flex;
  flex-direction: column;
  gap: var(--space-5);
}

.contact-form__required-note {
  margin: 0;
  color: var(--color-text-secondary);
  font-size: var(--fs-sm);
}

.contact-form__required-note span,
.contact-form__required {
  color: var(--color-danger);
}

.contact-form__error,
.contact-form__success {
  border-radius: var(--radius-sm);
}

.contact-form__error:focus,
.contact-form__success:focus {
  outline: none;
}

.contact-form__error:focus-visible,
.contact-form__success:focus-visible {
  box-shadow: var(--focus-ring);
}

.contact-form__grid {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: var(--space-5);
}

.contact-form__consent {
  display: flex;
  flex-direction: column;
  gap: var(--space-1);
}

.contact-form .contact-form__checkbox {
  min-height: 2.75rem;
  font-size: var(--fs-sm);
}

/* Profilo metin bağlantıları: turuncu, altı çizili */
.contact-form__link {
  color: var(--color-primary);
  font-weight: var(--fw-semibold);
  text-decoration: underline;
  text-underline-offset: 0.2em;
}

.contact-form__field-error {
  display: flex;
  align-items: flex-start;
  gap: var(--space-1);
  margin: 0;
  color: var(--color-danger);
  font-size: var(--fs-sm);
  line-height: 1.35;
}

.contact-form__actions {
  display: flex;
  flex-direction: column;
  align-items: stretch;
  gap: var(--space-3);
}

.contact-form__privacy {
  display: inline-flex;
  align-items: center;
  gap: var(--space-2);
  margin: 0;
  color: var(--color-text-secondary);
  font-size: var(--fs-sm);
}

/* ---- Başarı ---- */
.contact-form__success {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: var(--space-4);
}

.contact-form__success > :first-child {
  align-self: stretch;
}

.contact-form__ticket {
  font-size: 1.05em;
  letter-spacing: 0.04em;
}

.contact-form__demo-note {
  margin-top: var(--space-2);
  color: var(--color-text-secondary);
  font-size: var(--fs-sm);
}

@media (min-width: 720px) {
  .contact-form__grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    column-gap: var(--space-6);
  }

  .contact-form__full {
    grid-column: 1 / -1;
  }

  .contact-form__actions {
    flex-direction: row;
    align-items: center;
    gap: var(--space-5);
  }

  .contact-form .contact-form__submit {
    min-width: 13rem;
  }
}
</style>
