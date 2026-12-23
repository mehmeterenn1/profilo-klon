<script setup lang="ts">
/**
 * AddressFormModal — adres ekleme / düzenleme modalı (uygulama genelinde tek örnek, app.vue).
 *
 * Açma: `ui.openModal('address', { addressId: null })` → "Yeni adres"; `{ addressId: '<id>' }` → "Adresi düzenle"
 * (adres `useAddresses().addresses` listesinde yoksa liste yüklenir). Ödeme adımı ve Hesabım > Adreslerim aynı modalı kullanır.
 * Kaydetme `useAddresses().create/update` ile yapılır (paylaşılan liste güncellenir → açık sayfalar kendiliğinden yenilenir);
 * başarıda toast + modal kapanır, hata formun üstünde AlertBox ile gösterilir.
 * Yeni adres formu oturumdaki kullanıcının ad/soyad/telefonuyla doldurulur; kullanıcının ilk adresi varsayılan işaretli gelir.
 * Firestore profili arka planda okunuyorsa (`auth.profileLoading`, Faz 3) form telefon da gelince açılır (o arada yükleniyor göstergesi).
 * Formun başlangıç değerleri modal açılırken bir kez belirlenir (liste arka planda yenilense de yazılanlar silinmez).
 */
import { computed, ref, shallowRef, watch } from 'vue'
import type { Address, AddressInput } from '~/types'

const ui = useUiStore()
const auth = useAuthStore()
const toast = useToast()
const { addresses, loading, error: listError, load, create, update } = useAddresses()

const isOpen = computed(() => ui.activeModal === 'address')
const addressId = computed(() => (isOpen.value ? (ui.getModalPayload('address')?.addressId ?? null) : null))
const isEditing = computed(() => addressId.value !== null)
const target = computed<Address | null>(() =>
  addressId.value === null ? null : (addresses.value.find((address) => address.id === addressId.value) ?? null),
)

const title = computed(() => (isEditing.value ? 'Adresi düzenle' : 'Yeni adres'))
const submitting = ref(false)
const errorMessage = ref<string | null>(null)
/** Düzenlenecek adres listede yokken yapılan yükleme tamamlandı mı */
const lookupDone = ref(false)
/** Formun başlangıç değerleri hazır mı (açılışta bir kez belirlenir) */
const formReady = ref(false)
const formInitial = shallowRef<Partial<AddressInput>>({})

/** Düzenlenecek adres bulunamadı (silinmiş ya da başka kullanıcıya ait) */
const targetMissing = computed(() => isEditing.value && !target.value && lookupDone.value && !loading.value)

function toInput(address: Address): AddressInput {
  return {
    title: address.title,
    type: address.type,
    firstName: address.firstName,
    lastName: address.lastName,
    phone: address.phone,
    city: address.city,
    district: address.district,
    neighborhood: address.neighborhood,
    addressLine: address.addressLine,
    postalCode: address.postalCode,
    companyName: address.companyName,
    taxOffice: address.taxOffice,
    taxNumber: address.taxNumber,
    isDefault: address.isDefault,
  }
}

function newAddressDefaults(): Partial<AddressInput> {
  const user = auth.user
  return {
    firstName: user?.firstName ?? '',
    lastName: user?.lastName ?? '',
    phone: user?.phone ?? '',
    isDefault: addresses.value.length === 0,
  }
}

function prepareForm(): void {
  if (isEditing.value) {
    if (!target.value) return
    formInitial.value = toInput(target.value)
  } else {
    formInitial.value = newAddressDefaults()
  }
  formReady.value = true
}

/** Yeni adres: profil arka planda okunuyorsa önce o beklenir (telefon boş gelmesin) */
async function prepareNewForm(): Promise<void> {
  await auth.waitForProfile()
  if (isOpen.value && !isEditing.value && !formReady.value) prepareForm()
}

async function lookupTarget(): Promise<void> {
  lookupDone.value = false
  await load()
  lookupDone.value = true
  if (isOpen.value && !formReady.value) prepareForm()
}

watch(
  [isOpen, addressId],
  ([open]) => {
    formReady.value = false
    if (!open) return
    errorMessage.value = null
    submitting.value = false
    lookupDone.value = false
    if (isEditing.value && !target.value) void lookupTarget()
    else if (!isEditing.value && auth.profileLoading) void prepareNewForm()
    else prepareForm()
  },
  { immediate: true },
)

function close(): void {
  if (ui.activeModal === 'address') ui.closeModal()
}

async function onSubmit(input: AddressInput): Promise<void> {
  if (submitting.value) return
  submitting.value = true
  errorMessage.value = null
  try {
    const id = addressId.value
    if (id !== null) {
      await update(id, input)
      toast.success('Adresiniz güncellendi.')
    } else {
      await create(input)
      toast.success('Yeni adresiniz kaydedildi.')
    }
    close()
  } catch (cause) {
    errorMessage.value = cause instanceof Error ? cause.message : 'Adres kaydedilemedi. Lütfen tekrar deneyin.'
  } finally {
    submitting.value = false
  }
}
</script>

<template>
  <ModalShell :open="isOpen" :title="title" size="lg" @close="close">
    <div class="address-form-modal">
      <AlertBox v-if="errorMessage" variant="error" title="Adres kaydedilemedi">
        {{ errorMessage }}
      </AlertBox>

      <AddressForm
        v-if="formReady"
        :key="addressId ?? 'new'"
        :initial="formInitial"
        :submitting="submitting"
        :submit-label="isEditing ? 'Değişiklikleri kaydet' : 'Adresi kaydet'"
        @submit="onSubmit"
        @cancel="close"
      />

      <ErrorState
        v-else-if="targetMissing"
        title="Adres bulunamadı"
        :message="listError ?? 'Bu adres silinmiş olabilir. Listeyi yenileyip tekrar deneyin.'"
        @retry="lookupTarget"
      />

      <div v-else class="address-form-modal__loading">
        <BaseSpinner label="Adres bilgileri yükleniyor" />
        <span aria-hidden="true">Adres bilgileri yükleniyor…</span>
      </div>
    </div>
  </ModalShell>
</template>

<style scoped>
.address-form-modal {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
}

.address-form-modal__loading {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: var(--space-3);
  min-height: 12rem;
  color: var(--color-text-secondary);
  font-size: var(--fs-sm);
}
</style>
