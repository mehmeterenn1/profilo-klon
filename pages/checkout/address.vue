<script setup lang="ts">
/**
 * /checkout/address — 1. adım: teslimat (ve gerekirse fatura) adresi seçimi.
 * Adresler `useAddresses()` ile Firestore'dan yüklenir (liste AddressFormModal ile paylaşılır). Varsayılan adres önceden
 * seçilidir; kartlardan düzenleme/silme/varsayılan yapma yapılabilir, "Yeni adres ekle" modalı açar (eklenen adres seçilir).
 * Hiç adres yoksa form satır içinde gösterilir. Devam → checkout.setAddresses(snapshot…) → /checkout/shipping.
 */
import type { Address, AddressInput } from '~/types'
import { toAddressSnapshot } from '~/utils/address'

definePageMeta({
  middleware: ['checkout-step'],
})

// Her adımın kendi sekme başlığı (üst sayfanın 'Güvenli Ödeme' başlığını ezer): ekran okuyucu ve geçmiş listesi adımı ayırt eder.
useSeo({
  title: 'Teslimat adresi (1/3) – Güvenli Ödeme',
  description: 'Siparişinizin teslim edileceği adresi seçin ya da yeni bir adres ekleyin.',
  path: '/checkout/address',
  noindex: true,
})

type AddressTarget = 'shipping' | 'billing'

const auth = useAuthStore()
const ui = useUiStore()
const toast = useToast()
const checkout = useCheckoutStore()
const { addresses, defaultAddress, loading, error, load, create, remove, setDefault } = useAddresses()

const loaded = ref(false)
/**
 * Yalnız LİSTE yükleme hatası. `error` (useAddresses) son işlemin hatasını tuttuğundan adres kaydetme hatası da
 * oraya düşer; ona bakılsaydı kaydetme hatasında satır içi form kaldırılıp "Adresleriniz yüklenemedi" gösterilirdi
 * (Faz 3 ISLEV-02: girilen bilgiler kayboluyordu). Kaydetme hatası formun içinde `formError` ile gösterilir.
 */
const loadError = ref<string | null>(null)
const shippingId = ref<string | null>(checkout.shippingAddress?.id ?? null)
const billingSame = ref(checkout.billingSameAsShipping)
const billingId = ref<string | null>(checkout.billingAddress?.id ?? null)
/** "Yeni adres ekle" ile modal açıldıysa eklenen adresin seçileceği liste */
const awaitingNew = ref<AddressTarget | null>(null)
const creating = ref(false)
const formError = ref<string | null>(null)
const stepError = ref<string | null>(null)
const stepErrorEl = ref<HTMLElement | null>(null)

/** Liste gösterilebilir mi (ilk yükleme bitti ya da paylaşılan listede zaten adres var) */
const ready = computed(() => loaded.value || addresses.value.length > 0)
const showSkeleton = computed(() => !ready.value)
const showLoadError = computed(() => loaded.value && Boolean(loadError.value) && addresses.value.length === 0)
const showInlineForm = computed(() => loaded.value && !loadError.value && addresses.value.length === 0)

/** Satır içi form (ilk adres) başlangıç değerleri — profil okunduktan sonra, form gösterilmeden önce belirlenir */
function inlineDefaults(): Partial<AddressInput> {
  return {
    title: 'Ev',
    firstName: auth.user?.firstName ?? '',
    lastName: auth.user?.lastName ?? '',
    phone: auth.user?.phone ?? '',
    isDefault: true,
  }
}
const inlineInitial = shallowRef<Partial<AddressInput>>(inlineDefaults())

function ensureSelection(): void {
  const list = addresses.value
  if (!list.some((address) => address.id === shippingId.value)) {
    shippingId.value = defaultAddress.value?.id ?? null
  }
  if (billingId.value && !list.some((address) => address.id === billingId.value)) {
    billingId.value = null
  }
}

let knownIds = new Set<string>()

watch(
  addresses,
  (list) => {
    const added = loaded.value ? list.filter((address) => !knownIds.has(address.id)) : []
    knownIds = new Set(list.map((address) => address.id))
    const [newest] = added
    if (added.length === 1 && newest && awaitingNew.value) {
      if (awaitingNew.value === 'billing') billingId.value = newest.id
      else shippingId.value = newest.id
      awaitingNew.value = null
    }
    if (ready.value) ensureSelection()
  },
  { immediate: true },
)

// Modal eklemeden kapanırsa bekleyen seçim hedefi unutulur (liste izleyicisinden sonra çalışır)
watch(
  () => ui.activeModal,
  (modal) => {
    if (modal !== 'address') awaitingNew.value = null
  },
)

watch(billingSame, () => {
  stepError.value = null
})

async function loadAddresses(): Promise<void> {
  // Profil (telefon …) oturum açılışında arka planda okunur; ilk adres formu onunla dolsun diye ikisi birlikte beklenir.
  await Promise.all([load(), auth.waitForProfile()])
  loadError.value = error.value
  if (addresses.value.length === 0) inlineInitial.value = inlineDefaults()
  loaded.value = true
  ensureSelection()
}

void loadAddresses()

function openNew(target: AddressTarget): void {
  awaitingNew.value = target
  ui.openModal('address', { addressId: null })
}

function openEdit(address: Address): void {
  awaitingNew.value = null
  ui.openModal('address', { addressId: address.id })
}

async function onDelete(address: Address): Promise<void> {
  const confirmed = await ui.confirm({
    title: 'Adresi sil',
    message: `"${address.title || 'Adres'}" adresi adres defterinizden silinsin mi? Bu işlem geri alınamaz.`,
    confirmLabel: 'Sil',
  })
  if (!confirmed) return
  try {
    await remove(address.id)
    toast.success('Adres silindi.')
  } catch (cause) {
    toast.error(cause instanceof Error ? cause.message : 'Adres silinemedi. Lütfen tekrar deneyin.')
  }
}

async function onSetDefault(address: Address): Promise<void> {
  try {
    await setDefault(address.id)
    toast.success('Varsayılan adresiniz güncellendi.')
  } catch (cause) {
    toast.error(cause instanceof Error ? cause.message : 'Varsayılan adres değiştirilemedi.')
  }
}

async function onInlineCreate(input: AddressInput): Promise<void> {
  if (creating.value) return
  creating.value = true
  formError.value = null
  try {
    const created = await create(input)
    shippingId.value = created.id
    toast.success('Adresiniz kaydedildi ve teslimat adresi olarak seçildi.')
  } catch (cause) {
    formError.value = cause instanceof Error ? cause.message : 'Adres kaydedilemedi. Lütfen tekrar deneyin.'
  } finally {
    creating.value = false
  }
}

function selectShipping(address: Address): void {
  shippingId.value = address.id
  stepError.value = null
}

function selectBilling(address: Address): void {
  billingId.value = address.id
  stepError.value = null
}

async function showStepError(message: string): Promise<void> {
  stepError.value = message
  await nextTick()
  stepErrorEl.value?.scrollIntoView({ behavior: 'smooth', block: 'center' })
}

async function continueToShipping(): Promise<void> {
  stepError.value = null
  const shipping = addresses.value.find((address) => address.id === shippingId.value)
  if (!shipping) {
    await showStepError('Lütfen siparişinizin teslim edileceği adresi seçin.')
    return
  }
  let billing: Address | null = null
  if (!billingSame.value) {
    billing = addresses.value.find((address) => address.id === billingId.value) ?? null
    if (!billing) {
      await showStepError('Lütfen bir fatura adresi seçin ya da "Fatura adresim teslimat adresiyle aynı" seçeneğini işaretleyin.')
      return
    }
  }
  checkout.setAddresses(toAddressSnapshot(shipping), billing ? toAddressSnapshot(billing) : null)
  await navigateTo('/checkout/shipping')
}
</script>

<template>
  <section class="checkout-step" aria-labelledby="checkout-address-title">
    <div class="checkout-step__card">
      <header class="checkout-step__header">
        <h2 id="checkout-address-title" class="checkout-step__title">
          <BaseIcon name="map-pin" :size="24" class="checkout-step__title-icon" />
          Teslimat adresi
        </h2>
        <BaseButton
          v-if="ready && addresses.length > 0"
          variant="outline"
          size="sm"
          icon-left="plus"
          @click="openNew('shipping')"
        >
          Yeni adres ekle
        </BaseButton>
      </header>

      <!-- Yükleniyor -->
      <div v-if="showSkeleton" class="checkout-step__grid" aria-busy="true">
        <div v-for="card in 2" :key="card" class="checkout-step__skeleton">
          <BaseSkeleton width="45%" height="1.25rem" />
          <BaseSkeleton :lines="3" />
        </div>
        <span class="visually-hidden" role="status">Adresleriniz yükleniyor</span>
      </div>

      <!-- Hata -->
      <ErrorState
        v-else-if="showLoadError"
        title="Adresleriniz yüklenemedi"
        :message="loadError ?? undefined"
        @retry="loadAddresses"
      />

      <!-- Hiç adres yok: satır içi form -->
      <div v-else-if="showInlineForm" class="checkout-step__inline">
        <p class="checkout-step__lead">
          Kayıtlı adresiniz bulunmuyor. Siparişinizin teslim edileceği adresi ekleyin; bu adres hesabınıza da kaydedilir.
        </p>
        <AlertBox v-if="formError" variant="error" title="Adres kaydedilemedi">{{ formError }}</AlertBox>
        <AddressForm :initial="inlineInitial" :submitting="creating" submit-label="Adresi kaydet" @submit="onInlineCreate" />
      </div>

      <!-- Adres listesi -->
      <fieldset v-else class="checkout-step__fieldset" :aria-busy="loading ? 'true' : undefined">
        <legend class="visually-hidden">Teslimat adresi seçin</legend>
        <div class="checkout-step__grid">
          <AddressCard
            v-for="address in addresses"
            :key="address.id"
            :address="address"
            selectable
            show-actions
            :selected="address.id === shippingId"
            @select="selectShipping"
            @edit="openEdit"
            @delete="onDelete"
            @set-default="onSetDefault"
          />
        </div>
      </fieldset>
    </div>

    <div v-if="ready && addresses.length > 0" class="checkout-step__card checkout-step__billing">
      <BaseCheckbox v-model="billingSame" name="billing-same" label="Fatura adresim teslimat adresiyle aynı" />

      <template v-if="!billingSame">
        <div class="checkout-step__header">
          <h3 id="checkout-billing-title" class="checkout-step__subtitle">
            <BaseIcon name="file-text" :size="22" class="checkout-step__title-icon" />
            Fatura adresi
          </h3>
          <BaseButton variant="outline" size="sm" icon-left="plus" @click="openNew('billing')">Yeni adres ekle</BaseButton>
        </div>
        <fieldset class="checkout-step__fieldset">
          <legend class="visually-hidden">Fatura adresi seçin</legend>
          <div class="checkout-step__grid">
            <AddressCard
              v-for="address in addresses"
              :key="address.id"
              :address="address"
              selectable
              :selected="address.id === billingId"
              @select="selectBilling"
            />
          </div>
        </fieldset>
      </template>
    </div>

    <div v-if="stepError" ref="stepErrorEl">
      <AlertBox variant="error">{{ stepError }}</AlertBox>
    </div>

    <div class="checkout-step__actions">
      <BaseButton to="/cart" variant="ghost" icon-left="arrow-left" class="checkout-step__back">Sepete dön</BaseButton>
      <BaseButton
        size="lg"
        icon-right="arrow-right"
        class="checkout-step__next"
        :disabled="!ready || addresses.length === 0"
        @click="continueToShipping"
      >
        Kargo seçimine devam et
      </BaseButton>
    </div>
  </section>
</template>

<style scoped>
.checkout-step {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
  min-width: 0;
}

.checkout-step__card {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
  padding: var(--space-4);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-sm);
  background: var(--color-surface);
}

.checkout-step__header {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-3);
}

/* Kart başlığı (h2) sayfa başlığının (h1: 24 → 28 → 32px) bir kademe altında: mobil 20px, ≥720 24px */
.checkout-step__title {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  font-size: var(--fs-lg);
  font-weight: var(--fw-semibold);
}

.checkout-step__subtitle {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  font-size: var(--fs-md);
  font-weight: var(--fw-semibold);
}

.checkout-step__title-icon {
  color: var(--color-brand);
}

.checkout-step__lead {
  color: var(--color-text-secondary);
  font-size: var(--fs-sm);
  line-height: var(--lh-normal);
}

.checkout-step__inline {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
}

.checkout-step__fieldset {
  min-width: 0;
}

.checkout-step__grid {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: var(--space-3);
}

.checkout-step__skeleton {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
  padding: var(--space-5);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-sm);
}

.checkout-step__billing :deep(.base-checkbox) {
  min-height: 2.75rem;
  align-items: center;
}

.checkout-step__actions {
  display: flex;
  flex-direction: column-reverse;
  gap: var(--space-3);
}

.checkout-step .checkout-step__next {
  width: 100%;
}

@media (min-width: 720px) {
  .checkout-step__card {
    padding: var(--space-6);
  }

  .checkout-step__title {
    font-size: var(--fs-xl);
  }

  .checkout-step__subtitle {
    font-size: var(--fs-lg);
  }

  .checkout-step__grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: var(--space-4);
  }

  .checkout-step__actions {
    flex-direction: row;
    align-items: center;
    justify-content: space-between;
  }

  .checkout-step .checkout-step__next {
    width: auto;
    min-width: 16rem;
  }
}
</style>
