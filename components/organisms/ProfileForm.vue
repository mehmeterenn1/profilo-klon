<script setup lang="ts">
/**
 * ProfileForm — "Profilim" kişisel bilgiler formu (ProfileUpdateInput: ad, soyad, telefon, ticari ileti izni).
 *
 * - Oturumdaki kullanıcının değerleriyle dolu başlar; auth.user değişince (giriş/kayıt/başka sekmede güncelleme)
 *   form yeni değerlere sıfırlanır. E-posta yalnız okunur (giriş bilgisi).
 * - "Değişiklikleri kaydet" yalnız değişiklik varken etkin → auth.updateProfile → başarı toast'ı;
 *   "Vazgeç" değişiklikleri geri alır. Hata → formun üstünde AlertBox.
 * - Telefon isteğe bağlıdır (kayıtta zorunlu, Google ile gelen hesaplarda boş olabilir); girilirse rules.phoneTR.
 * - Oturum Auth bilgileriyle hemen açılır, Firestore profili arka planda gelir (`auth.profileLoading`, Faz 3 UYUM-02):
 *   o sürede kaydetme kapalıdır (telefon / ileti izni boş değerlerle ezilmesin); profil gelince kullanıcının o arada
 *   değiştirdiği alanlar korunur, dokunmadığı alanlar kayıtlı değerlerle dolar. Profil okunamadıysa (`auth.profileStale`)
 *   uyarı gösterilir ve kaydetme kapalı kalır (eksik Auth bilgileri kayıtlı profilin üstüne yazılmasın).
 */
import type { AppUser, ProfileUpdateInput } from '~/types'

const auth = useAuthStore()
const toast = useToast()

const uid = useId()
const fieldIds = {
  firstName: `${uid}-first-name`,
  lastName: `${uid}-last-name`,
  email: `${uid}-email`,
  phone: `${uid}-phone`,
} as const

function fromUser(user: AppUser | null): ProfileUpdateInput {
  return {
    firstName: user?.firstName ?? '',
    lastName: user?.lastName ?? '',
    phone: user?.phone ? formatPhone(user.phone) : '',
    marketingConsent: user?.marketingConsent ?? false,
  }
}

const { values, errors, touch, validate, reset } = useFormValidation<ProfileUpdateInput>(fromUser(auth.user), {
  firstName: [rules.required('Adınızı girin.'), rules.personName(), rules.maxLength(50)],
  lastName: [rules.required('Soyadınızı girin.'), rules.personName(), rules.maxLength(50)],
  phone: [rules.phoneTR()],
})

/** Formun karşılaştırıldığı kayıtlı değerler (kaydetme / kullanıcı değişince güncellenir) */
const saved = shallowRef<ProfileUpdateInput>(fromUser(auth.user))
const submitting = ref(false)
const formError = ref<string | null>(null)
const formRef = ref<HTMLFormElement | null>(null)

const email = computed(() => auth.user?.email ?? '')
/** Kayıtlı profil henüz gelmedi ya da okunamadı → kaydetme kapalı */
const saveLocked = computed(() => auth.profileLoading || auth.profileStale)

const isDirty = computed(
  () =>
    values.firstName.trim() !== saved.value.firstName.trim() ||
    values.lastName.trim() !== saved.value.lastName.trim() ||
    values.phone.trim() !== saved.value.phone.trim() ||
    values.marketingConsent !== saved.value.marketingConsent,
)

function resetTo(next: ProfileUpdateInput): void {
  saved.value = next
  reset(next)
  formError.value = null
}

// Oturumdaki kullanıcı (veya bilgileri) değişirse form yeni değerlerle başlar. Aynı hesabın profili sonradan
// geldiyse (arka planda okuma) kullanıcının o arada değiştirdiği alanlar korunur.
watch(
  () => auth.user,
  (user, previous) => {
    const next = fromUser(user)
    if (!user || !previous || user.uid !== previous.uid || !isDirty.value) {
      resetTo(next)
      return
    }
    const base = saved.value
    const merged: ProfileUpdateInput = {
      firstName: values.firstName !== base.firstName ? values.firstName : next.firstName,
      lastName: values.lastName !== base.lastName ? values.lastName : next.lastName,
      phone: values.phone !== base.phone ? values.phone : next.phone,
      marketingConsent: values.marketingConsent !== base.marketingConsent ? values.marketingConsent : next.marketingConsent,
    }
    saved.value = next
    reset(merged)
  },
)

function normalizedPhone(value: string): string {
  const trimmed = value.trim()
  return trimmed && rules.phoneTR()(trimmed, {}) === true ? formatPhone(trimmed) : trimmed
}

function onPhoneBlur(): void {
  values.phone = normalizedPhone(values.phone)
  touch('phone')
}

function onCancel(): void {
  resetTo(saved.value)
}

async function onSubmit(): Promise<void> {
  if (submitting.value || !isDirty.value || saveLocked.value) return
  formError.value = null
  values.phone = normalizedPhone(values.phone)
  if (!validate()) {
    void nextTick(() => formRef.value?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus())
    return
  }
  submitting.value = true
  try {
    await auth.updateProfile({
      firstName: values.firstName.trim(),
      lastName: values.lastName.trim(),
      phone: values.phone.trim(),
      marketingConsent: values.marketingConsent,
    })
    resetTo(fromUser(auth.user))
    toast.success('Profil bilgileriniz güncellendi.')
  } catch (cause) {
    formError.value =
      cause instanceof Error && cause.message.trim() ? cause.message : 'Profil bilgileriniz güncellenemedi. Lütfen tekrar deneyin.'
  } finally {
    submitting.value = false
  }
}
</script>

<template>
  <form
    ref="formRef"
    class="profile-form"
    novalidate
    :aria-busy="submitting || auth.profileLoading ? 'true' : undefined"
    @submit.prevent="onSubmit"
  >
    <AlertBox v-if="formError" variant="error" dismissible @dismiss="formError = null">
      {{ formError }}
    </AlertBox>
    <AlertBox v-else-if="auth.profileStale && !auth.profileLoading" variant="warning" title="Kayıtlı bilgileriniz alınamadı">
      Telefon ve iletişim izni gibi bilgileriniz şu anda yüklenemediği için değişiklik kaydı kapalı. Bağlantınızı kontrol edip
      sayfayı yenileyin.
    </AlertBox>

    <div class="profile-form__grid">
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

      <FormField
        v-slot="{ id, describedby }"
        :id="fieldIds.email"
        label="E-posta adresi"
        hint="Giriş bilginizdir; buradan değiştirilemez."
      >
        <BaseInput
          :id="id"
          :model-value="email"
          type="email"
          name="email"
          autocomplete="email"
          :describedby="describedby"
          readonly
          class="profile-form__readonly"
        />
      </FormField>

      <FormField
        v-slot="{ id, describedby, invalid }"
        :id="fieldIds.phone"
        label="Cep telefonu"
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
          :describedby="describedby"
          :invalid="invalid"
          @blur="onPhoneBlur"
        />
      </FormField>
    </div>

    <div class="profile-form__section">
      <fieldset class="profile-form__consents">
        <legend class="profile-form__legend">İletişim izinleri</legend>
        <BaseCheckbox v-model="values.marketingConsent" name="marketingConsent">
          Kampanya, indirim ve yeniliklerden haberdar olmak için ticari elektronik ileti (e-posta, SMS) almak istiyorum.
        </BaseCheckbox>
        <p class="profile-form__note">İzninizi dilediğiniz zaman buradan geri alabilirsiniz.</p>
      </fieldset>
    </div>

    <div class="profile-form__actions">
      <BaseButton
        type="submit"
        :loading="submitting"
        :disabled="!isDirty || saveLocked"
        class="profile-form__save"
      >
        Değişiklikleri kaydet
      </BaseButton>
      <BaseButton variant="ghost" :disabled="!isDirty || submitting" class="profile-form__cancel" @click="onCancel">
        Vazgeç
      </BaseButton>
      <p v-if="auth.profileLoading && isDirty" class="profile-form__pending">Kayıtlı bilgileriniz yükleniyor…</p>
    </div>
  </form>
</template>

<style scoped>
.profile-form {
  display: flex;
  flex-direction: column;
  gap: var(--space-6);
  min-width: 0;
}

.profile-form__grid {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: var(--space-5);
}

.profile-form__readonly :deep(input) {
  background: var(--color-surface-muted);
  color: var(--color-text-secondary);
}

.profile-form__section {
  padding-top: var(--space-5);
  border-top: 1px solid var(--color-border);
}

.profile-form__consents {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
  min-width: 0;
}

.profile-form__legend {
  float: left;
  width: 100%;
  margin-bottom: var(--space-2);
  padding: 0;
  color: var(--color-text);
  font-size: var(--fs-md);
  font-weight: var(--fw-semibold);
}

.profile-form__note {
  color: var(--color-text-secondary);
  font-size: var(--fs-xs);
}

.profile-form__actions {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
}

.profile-form__pending {
  margin: 0;
  color: var(--color-text-secondary);
  font-size: var(--fs-sm);
}

@media (min-width: 720px) {
  .profile-form__grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: var(--space-5) var(--space-6);
  }

  .profile-form__actions {
    flex-direction: row;
    align-items: center;
  }

  .profile-form__note {
    font-size: var(--fs-sm);
  }
}
</style>
