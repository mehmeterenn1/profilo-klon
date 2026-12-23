<script setup lang="ts">
/**
 * LoginForm — e-posta/şifre ile giriş formu (giriş sayfası ve giriş modalı).
 *
 * - Alanlar: e-posta (rules.email), şifre (göster/gizle), "Beni hatırla" (auth store → Firebase oturum kalıcılığı:
 *   işaretliyse tarayıcı kapansa da oturum sürer, değilse yalnız sekme açıkken), "Şifremi unuttum" bağlantısı.
 * - "Giriş yap" (yükleniyor durumu) + "veya" ayırıcısı + "Google ile devam et" (açılır pencere; emülatörde sahte hesap seçici)
 *   + altında kısa not: açılır pencere desteklemeyen uygulama içi tarayıcılarda e-posta ile giriş / normal tarayıcı
 *   (Faz 3 ISLEV-04 — ör. Claude uygulamasının yerleşik tarayıcısında window.open aynı sekmeyi değiştirir).
 * - Hata → formun üstünde AlertBox (store'un Türkçe mesajı); alan hataları blur ve gönderimde alan altında.
 * - Başarı → "Hoş geldiniz, <ad>" toast'ı + `success` olayı; `redirectTo` verilmişse (güvenli site içi yol) oraya gidilir
 *   (sayfada `replace`: geri tuşu giriş formuna dönmez; `compact`/modalda normal gezinme). `redirectTo` yoksa
 *   yönlendirme üst bileşenin işidir.
 * - `compact` → modal içi sıkı düzen; e-posta alanı modal açılınca odak alır (`data-autofocus`).
 * - Firebase yapılandırılmamışsa (auth.status 'unavailable') uyarı kutusu gösterilir ve düğmeler devre dışı kalır.
 */
import type { LoginInput } from '~/types'

const props = withDefaults(
  defineProps<{
    redirectTo?: string
    compact?: boolean
  }>(),
  { redirectTo: undefined, compact: false },
)

const emit = defineEmits<{ success: [] }>()

const auth = useAuthStore()
const toast = useToast()

const uid = useId()
const fieldIds = {
  email: `${uid}-email`,
  password: `${uid}-password`,
} as const
const googleHintId = `${uid}-google-hint`

const { values, errors, touch, validate } = useFormValidation<LoginInput>(
  { email: '', password: '', remember: true },
  {
    email: [rules.required('E-posta adresinizi girin.'), rules.email()],
    password: [rules.required('Şifrenizi girin.')],
  },
)

/** Hangi giriş yöntemi sürüyor (aynı anda tek istek) */
const pendingMethod = ref<'password' | 'google' | null>(null)
const formError = ref<string | null>(null)
const formRef = ref<HTMLFormElement | null>(null)

const unavailable = computed(() => auth.status === 'unavailable')
const busy = computed(() => pendingMethod.value !== null)

function errorMessage(cause: unknown, fallback: string): string {
  return cause instanceof Error && cause.message.trim() ? cause.message : fallback
}

/** Gönderimde ilk hatalı alana odaklan (ekran okuyucu hata metnini alanla birlikte okur) */
function focusFirstInvalid(): void {
  void nextTick(() => {
    formRef.value?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus()
  })
}

async function completeLogin(): Promise<void> {
  const name = auth.user?.firstName.trim() || auth.displayName
  toast.success(name ? `Hoş geldiniz, ${name}!` : 'Hoş geldiniz!', 'Giriş yapıldı')
  emit('success')
  const target = props.redirectTo ? resolveSafeRedirect(props.redirectTo) : null
  // Giriş sayfasında geçmişteki /login kaydı değiştirilir (geri tuşu forma dönmez); modalda normal gezinme.
  if (target) await navigateTo(target, { replace: !props.compact })
}

async function onSubmit(): Promise<void> {
  if (busy.value) return
  formError.value = null
  if (!validate()) {
    focusFirstInvalid()
    return
  }
  pendingMethod.value = 'password'
  try {
    await auth.login({ email: values.email.trim(), password: values.password, remember: values.remember })
  } catch (cause) {
    formError.value = errorMessage(cause, 'Giriş yapılamadı. Lütfen tekrar deneyin.')
    pendingMethod.value = null
    return
  }
  pendingMethod.value = null
  await completeLogin()
}

async function onGoogle(): Promise<void> {
  if (busy.value) return
  formError.value = null
  pendingMethod.value = 'google'
  try {
    await auth.loginWithGoogle()
  } catch (cause) {
    formError.value = errorMessage(cause, 'Google ile giriş yapılamadı. Lütfen tekrar deneyin.')
    pendingMethod.value = null
    return
  }
  pendingMethod.value = null
  await completeLogin()
}
</script>

<template>
  <form
    ref="formRef"
    class="login-form"
    :class="{ 'login-form--compact': compact }"
    novalidate
    :aria-busy="busy ? 'true' : undefined"
    @submit.prevent="onSubmit"
  >
    <AlertBox v-if="unavailable" variant="warning" title="Üyelik servisi yapılandırılmamış">
      Giriş şu anda kullanılamıyor — README'deki Firebase kurulumuna bakın.
    </AlertBox>

    <AlertBox v-if="formError" variant="error" dismissible @dismiss="formError = null">
      {{ formError }}
    </AlertBox>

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
        :data-autofocus="compact ? '' : undefined"
        required
        @blur="touch('email')"
      />
    </FormField>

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
        name="password"
        autocomplete="current-password"
        :maxlength="128"
        :describedby="describedby"
        :invalid="invalid"
        required
        @blur="touch('password')"
      />
    </FormField>

    <div class="login-form__row">
      <BaseCheckbox v-model="values.remember" name="remember" label="Beni hatırla" />
      <NuxtLink to="/forgot-password" class="login-form__forgot">Şifremi unuttum</NuxtLink>
    </div>

    <BaseButton
      type="submit"
      block
      :size="compact ? 'md' : 'lg'"
      :loading="pendingMethod === 'password'"
      :disabled="unavailable || pendingMethod === 'google'"
      class="login-form__submit"
    >
      Giriş yap
    </BaseButton>

    <p class="login-form__separator"><span>veya</span></p>

    <BaseButton
      variant="ghost"
      block
      :size="compact ? 'md' : 'lg'"
      icon-left="google"
      :loading="pendingMethod === 'google'"
      :disabled="unavailable || pendingMethod === 'password'"
      class="login-form__google"
      :aria-describedby="googleHintId"
      @click="onGoogle"
    >
      Google ile devam et
    </BaseButton>
    <p :id="googleHintId" class="login-form__hint">
      Google penceresi açılmıyorsa (ör. uygulama içi tarayıcılar) e-posta ile giriş yapın ya da sayfayı tarayıcınızda açın.
    </p>
  </form>
</template>

<style scoped>
.login-form {
  display: flex;
  flex-direction: column;
  gap: var(--space-5);
  width: 100%;
  min-width: 0;
}

.login-form--compact {
  gap: var(--space-4);
}

.login-form__hint {
  margin-top: calc(-1 * var(--space-2));
  color: var(--color-text-secondary);
  font-size: var(--fs-xs);
  line-height: var(--lh-normal);
  text-align: center;
}

.login-form__row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-2) var(--space-4);
  margin-top: calc(-1 * var(--space-2));
}

.login-form__forgot {
  display: inline-flex;
  align-items: center;
  min-height: 2.75rem;
  color: var(--color-brand);
  font-size: var(--fs-sm);
  font-weight: var(--fw-semibold);
  text-decoration: underline;
  text-underline-offset: 0.2em;
}

.login-form__forgot:hover {
  color: var(--color-brand-dark);
}

.login-form .login-form__submit {
  margin-top: var(--space-1);
}

/* "veya" ayırıcısı: iki yanında ince çizgi */
.login-form__separator {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  color: var(--color-text-secondary);
  font-size: var(--fs-sm);
}

.login-form__separator::before,
.login-form__separator::after {
  content: '';
  flex: 1 1 auto;
  border-top: 1px solid var(--color-border);
}

/* Google düğmesi: nötr, gri çerçeveli */
.login-form .login-form__google {
  --btn-border: var(--color-border-strong);
  --btn-border-hover: var(--color-text-secondary);
  --btn-bg-hover: var(--color-surface-muted);
  --btn-fg-hover: var(--color-text);
}

.login-form--compact .login-form__row {
  margin-top: calc(-1 * var(--space-1));
}
</style>
