<script setup lang="ts">
/**
 * RegisterForm — yeni üyelik formu (types/user.ts → RegisterInput alanlarının tamamı).
 *
 * - Ad, soyad (yalnız harf), e-posta, cep telefonu (zorunlu; rules.phoneTR, blur'da "0555 000 45 67" biçimi),
 *   şifre (rules.password + PasswordStrength), şifre tekrar (rules.sameAs), KVKK aydınlatma onayı (zorunlu;
 *   /privacy yeni sekmede) ve ticari elektronik ileti izni (isteğe bağlı) → auth.register.
 * - Alan hataları blur ve gönderimde alanın altında; sunucu hatası (ör. e-posta kullanımda) formun üstünde AlertBox.
 * - Başarı → hoş geldin toast'ı + `success`; `redirectTo` verilmişse (güvenli site içi yol) oraya gidilir (`replace`).
 */
import type { RegisterInput } from '~/types'

const props = withDefaults(
  defineProps<{
    redirectTo?: string
  }>(),
  { redirectTo: undefined },
)

const emit = defineEmits<{ success: [] }>()

const auth = useAuthStore()
const toast = useToast()

const uid = useId()
const fieldIds = {
  firstName: `${uid}-first-name`,
  lastName: `${uid}-last-name`,
  email: `${uid}-email`,
  phone: `${uid}-phone`,
  password: `${uid}-password`,
  passwordConfirm: `${uid}-password-confirm`,
  kvkk: `${uid}-kvkk`,
  marketing: `${uid}-marketing`,
} as const

const { values, errors, touch, validate } = useFormValidation<RegisterInput>(
  {
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    password: '',
    passwordConfirm: '',
    kvkkAccepted: false,
    marketingConsent: false,
  },
  {
    firstName: [rules.required('Adınızı girin.'), rules.personName(), rules.maxLength(50)],
    lastName: [rules.required('Soyadınızı girin.'), rules.personName(), rules.maxLength(50)],
    email: [rules.required('E-posta adresinizi girin.'), rules.email()],
    phone: [rules.required('Cep telefonu numaranızı girin.'), rules.phoneTR()],
    password: [rules.required('Bir şifre belirleyin.'), rules.password()],
    passwordConfirm: [rules.required('Şifrenizi tekrar girin.'), rules.sameAs('password', 'Şifreler eşleşmiyor.')],
    kvkkAccepted: [rules.accepted('Devam etmek için KVKK Aydınlatma Metni\'ni onaylamanız gerekir.')],
  },
)

const submitting = ref(false)
const formError = ref<string | null>(null)
const formRef = ref<HTMLFormElement | null>(null)

const unavailable = computed(() => auth.status === 'unavailable')
const kvkkErrorId = computed(() => (errors.value.kvkkAccepted ? `${fieldIds.kvkk}-error` : undefined))

function onPhoneBlur(): void {
  if (rules.phoneTR()(values.phone, {}) === true && values.phone.trim()) values.phone = formatPhone(values.phone)
  touch('phone')
}

function focusFirstInvalid(): void {
  void nextTick(() => {
    formRef.value?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus()
  })
}

async function onSubmit(): Promise<void> {
  if (submitting.value) return
  formError.value = null
  if (values.phone.trim() && rules.phoneTR()(values.phone, {}) === true) values.phone = formatPhone(values.phone)
  if (!validate()) {
    focusFirstInvalid()
    return
  }
  submitting.value = true
  try {
    await auth.register({
      firstName: values.firstName.trim(),
      lastName: values.lastName.trim(),
      email: values.email.trim(),
      phone: values.phone.trim(),
      password: values.password,
      passwordConfirm: values.passwordConfirm,
      kvkkAccepted: values.kvkkAccepted,
      marketingConsent: values.marketingConsent,
    })
  } catch (cause) {
    formError.value =
      cause instanceof Error && cause.message.trim() ? cause.message : 'Üyelik oluşturulamadı. Lütfen tekrar deneyin.'
    submitting.value = false
    return
  }
  submitting.value = false
  const name = auth.user?.firstName.trim() || values.firstName.trim()
  toast.success('Hesabınız oluşturuldu. Profilo\'ya hoş geldiniz!', name ? `Hoş geldiniz, ${name}!` : 'Hoş geldiniz!')
  emit('success')
  const target = props.redirectTo ? resolveSafeRedirect(props.redirectTo) : null
  if (target) await navigateTo(target, { replace: true })
}
</script>

<template>
  <form
    ref="formRef"
    class="register-form"
    novalidate
    :aria-busy="submitting ? 'true' : undefined"
    @submit.prevent="onSubmit"
  >
    <AlertBox v-if="unavailable" variant="warning" title="Üyelik servisi yapılandırılmamış">
      Üyelik şu anda kullanılamıyor — README'deki Firebase kurulumuna bakın.
    </AlertBox>

    <AlertBox v-if="formError" variant="error" dismissible @dismiss="formError = null">
      {{ formError }}
    </AlertBox>

    <div class="register-form__names">
      <FormField
        v-slot="{ id, describedby, invalid }"
        :id="fieldIds.firstName"
        label="Ad"
        :error="errors.firstName"
        required
      >
        <BaseInput
          :id="id"
          v-model="values.firstName"
          name="firstName"
          autocomplete="given-name"
          :maxlength="50"
          :describedby="describedby"
          :invalid="invalid"
          required
          @blur="touch('firstName')"
        />
      </FormField>

      <FormField
        v-slot="{ id, describedby, invalid }"
        :id="fieldIds.lastName"
        label="Soyad"
        :error="errors.lastName"
        required
      >
        <BaseInput
          :id="id"
          v-model="values.lastName"
          name="lastName"
          autocomplete="family-name"
          :maxlength="50"
          :describedby="describedby"
          :invalid="invalid"
          required
          @blur="touch('lastName')"
        />
      </FormField>
    </div>

    <FormField
      v-slot="{ id, describedby, invalid }"
      :id="fieldIds.email"
      label="E-posta adresi"
      :error="errors.email"
      required
    >
      <BaseInput
        :id="id"
        v-model="values.email"
        type="email"
        name="email"
        autocomplete="email"
        inputmode="email"
        placeholder="ornek@example.com"
        :maxlength="254"
        :describedby="describedby"
        :invalid="invalid"
        required
        @blur="touch('email')"
      />
    </FormField>

    <FormField
      v-slot="{ id, describedby, invalid }"
      :id="fieldIds.phone"
      label="Cep telefonu"
      hint="Sipariş ve teslimat bilgilendirmeleri için kullanılır."
      :error="errors.phone"
      required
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
        :describedby="describedby"
        :invalid="invalid"
        required
        @blur="onPhoneBlur"
      />
    </FormField>

    <div class="register-form__password">
      <FormField
        v-slot="{ id, describedby, invalid }"
        :id="fieldIds.password"
        label="Şifre"
        :error="errors.password"
        required
      >
        <BaseInput
          :id="id"
          v-model="values.password"
          type="password"
          name="new-password"
          autocomplete="new-password"
          :maxlength="128"
          :describedby="describedby"
          :invalid="invalid"
          required
          @blur="touch('password')"
        />
      </FormField>
      <PasswordStrength :password="values.password" />
    </div>

    <FormField
      v-slot="{ id, describedby, invalid }"
      :id="fieldIds.passwordConfirm"
      label="Şifre (tekrar)"
      :error="errors.passwordConfirm"
      required
    >
      <BaseInput
        :id="id"
        v-model="values.passwordConfirm"
        type="password"
        name="password-confirm"
        autocomplete="new-password"
        :maxlength="128"
        :describedby="describedby"
        :invalid="invalid"
        required
        @blur="touch('passwordConfirm')"
      />
    </FormField>

    <fieldset class="register-form__consents">
      <legend class="visually-hidden">Onaylar ve izinler</legend>

      <div class="register-form__consent">
        <BaseCheckbox
          :id="fieldIds.kvkk"
          v-model="values.kvkkAccepted"
          name="kvkkAccepted"
          :invalid="Boolean(errors.kvkkAccepted)"
          :aria-describedby="kvkkErrorId"
          aria-required="true"
          @blur="touch('kvkkAccepted')"
        >
          <BaseLink to="/privacy" external variant="underline" class="register-form__consent-link">KVKK Aydınlatma Metni</BaseLink>'ni
          okudum; kişisel verilerimin üyelik kapsamında işlenmesini kabul ediyorum.
          <span class="register-form__required" aria-hidden="true">*</span>
        </BaseCheckbox>
        <p v-if="errors.kvkkAccepted" :id="`${fieldIds.kvkk}-error`" class="register-form__error" role="alert">
          <BaseIcon name="alert-circle" :size="16" />
          <span>{{ errors.kvkkAccepted }}</span>
        </p>
      </div>

      <BaseCheckbox :id="fieldIds.marketing" v-model="values.marketingConsent" name="marketingConsent">
        Kampanya ve yeniliklerden haberdar olmak için tarafıma ticari elektronik ileti (e-posta, SMS) gönderilmesine
        izin veriyorum. <span class="register-form__optional">(İsteğe bağlı)</span>
      </BaseCheckbox>
    </fieldset>

    <BaseButton type="submit" block size="lg" :loading="submitting" :disabled="unavailable" class="register-form__submit">
      Üye ol
    </BaseButton>
  </form>
</template>

<style scoped>
.register-form {
  display: flex;
  flex-direction: column;
  gap: var(--space-5);
  width: 100%;
  min-width: 0;
}

.register-form__names {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(9rem, 1fr));
  gap: var(--space-5) var(--space-4);
}

.register-form__password {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
}

.register-form__consents {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
  min-width: 0;
}

.register-form__consent {
  display: flex;
  flex-direction: column;
  gap: var(--space-1);
}

.register-form__consent-link {
  color: var(--color-brand);
  font-weight: var(--fw-semibold);
}

.register-form__required {
  margin-left: var(--space-1);
  color: var(--color-danger);
}

.register-form__optional {
  color: var(--color-text-secondary);
}

.register-form__error {
  display: flex;
  align-items: flex-start;
  gap: var(--space-1);
  padding-left: calc(1.25rem + var(--space-3));
  color: var(--color-danger);
  font-size: var(--fs-sm);
  line-height: 1.35;
}

.register-form__error :deep(svg) {
  flex-shrink: 0;
  margin-top: 0.0625rem;
}

.register-form .register-form__submit {
  margin-top: var(--space-1);
}
</style>
