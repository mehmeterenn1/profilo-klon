<script setup lang="ts">
/**
 * ForgotPasswordForm — şifre sıfırlama bağlantısı isteği (auth.sendPasswordReset).
 *
 * - E-posta (rules.email) → "Sıfırlama bağlantısı gönder" (yükleniyor durumu).
 * - Başarı → yeşil AlertBox ("E-posta adresinize şifre sıfırlama bağlantısı gönderildi") + gönderilen adres; form gizlenir,
 *   "Başka bir adres dene" formu geri getirir. Hesabın var olup olmadığı açığa çıkarılmaz (kayıtlı olmayan adres de başarı).
 *   Emülatörde gerçek e-posta gönderilmez: bağlantı Emulator UI'da (http://127.0.0.1:4000/auth) ve emülatör günlüğünde görünür.
 * - Hata → kırmızı AlertBox (store'un Türkçe mesajı). Altta "Girişe dön" bağlantısı (/login).
 */
const auth = useAuthStore()

const uid = useId()
const emailId = `${uid}-email`

const { values, errors, touch, validate, reset } = useFormValidation(
  { email: '' },
  { email: [rules.required('E-posta adresinizi girin.'), rules.email()] },
)

const submitting = ref(false)
const formError = ref<string | null>(null)
/** Bağlantının gönderildiği adres (başarı durumu) */
const sentTo = ref<string | null>(null)
const formRef = ref<HTMLFormElement | null>(null)

const unavailable = computed(() => auth.status === 'unavailable')

async function onSubmit(): Promise<void> {
  if (submitting.value) return
  formError.value = null
  if (!validate()) {
    void nextTick(() => formRef.value?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus())
    return
  }
  submitting.value = true
  const email = values.email.trim()
  try {
    await auth.sendPasswordReset(email)
    sentTo.value = email
  } catch (cause) {
    formError.value =
      cause instanceof Error && cause.message.trim() ? cause.message : 'Bağlantı gönderilemedi. Lütfen tekrar deneyin.'
  } finally {
    submitting.value = false
  }
}

function tryAnotherAddress(): void {
  sentTo.value = null
  formError.value = null
  reset()
  void nextTick(() => document.getElementById(emailId)?.focus())
}
</script>

<template>
  <div class="forgot-password-form">
    <AlertBox v-if="unavailable" variant="warning" title="Üyelik servisi yapılandırılmamış">
      Şifre sıfırlama şu anda kullanılamıyor — README'deki Firebase kurulumuna bakın.
    </AlertBox>

    <div v-if="sentTo" class="forgot-password-form__success">
      <AlertBox variant="success" title="E-posta gönderildi">
        E-posta adresinize şifre sıfırlama bağlantısı gönderildi.
        <strong class="forgot-password-form__address">{{ sentTo }}</strong> adresiyle kayıtlı bir hesap varsa bağlantı
        birkaç dakika içinde gelen kutunuza ulaşır; istenmeyen e-postalar klasörünü de kontrol edin.
      </AlertBox>
      <BaseButton variant="link" icon-left="refresh" class="forgot-password-form__retry" @click="tryAnotherAddress">
        Başka bir e-posta adresi dene
      </BaseButton>
    </div>

    <form
      v-else
      ref="formRef"
      class="forgot-password-form__form"
      novalidate
      :aria-busy="submitting ? 'true' : undefined"
      @submit.prevent="onSubmit"
    >
      <AlertBox v-if="formError" variant="error" dismissible @dismiss="formError = null">
        {{ formError }}
      </AlertBox>

      <FormField
        v-slot="{ id, describedby, invalid }"
        :id="emailId"
        label="E-posta adresi"
        hint="Bağlantı yalnızca kayıtlı e-posta adreslerine gönderilir."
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

      <BaseButton type="submit" block size="lg" :loading="submitting" :disabled="unavailable">
        Sıfırlama bağlantısı gönder
      </BaseButton>
    </form>

    <NuxtLink to="/login" class="forgot-password-form__back">
      <BaseIcon name="arrow-left" :size="18" />
      Girişe dön
    </NuxtLink>
  </div>
</template>

<style scoped>
.forgot-password-form {
  display: flex;
  flex-direction: column;
  gap: var(--space-6);
  width: 100%;
  min-width: 0;
}

.forgot-password-form__form,
.forgot-password-form__success {
  display: flex;
  flex-direction: column;
  gap: var(--space-5);
}

.forgot-password-form__success {
  align-items: flex-start;
  gap: var(--space-4);
}

.forgot-password-form__address {
  overflow-wrap: anywhere;
}

.forgot-password-form .forgot-password-form__retry {
  min-height: 2.75rem;
}

.forgot-password-form__back {
  display: inline-flex;
  align-items: center;
  align-self: flex-start;
  gap: var(--space-2);
  min-height: 2.75rem;
  color: var(--color-brand);
  font-weight: var(--fw-semibold);
}

.forgot-password-form__back:hover {
  color: var(--color-brand-dark);
  text-decoration: underline;
  text-underline-offset: 0.2em;
}
</style>
