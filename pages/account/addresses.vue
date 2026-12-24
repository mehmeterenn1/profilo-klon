<script setup lang="ts">
/**
 * /account/addresses — Adreslerim (CSR). useAddresses() paylaşımlı listesi → AddressCard ızgarası.
 * - Düzenle → ui.openModal('address', { addressId }); "Yeni adres ekle" → ui.openModal('address', { addressId: null })
 *   (AddressFormModal kaydedince paylaşımlı liste kendiliğinden güncellenir).
 * - Sil → ui.confirm → remove + toast; Varsayılan yap → setDefault + toast.
 * - Durumlar: yükleniyor (iskelet), hata (ErrorState + yeniden dene), boş (EmptyState + ekle düğmesi).
 */
import type { Address } from '~/types'

const ui = useUiStore()
const toast = useToast()
const { addresses, loading, error, load, remove, setDefault } = useAddresses()

const loaded = ref(false)
/** Silme sonrası odak (silinen kartın düğmesi DOM'dan kalkar) sayfa başlığına taşınır */
const headingRef = ref<HTMLHeadingElement | null>(null)
/** Üzerinde işlem süren adres (aynı anda tek işlem; kartlar bu sırada soluk) */
const busyId = ref<string | null>(null)

const showSkeleton = computed(() => !loaded.value || (loading.value && addresses.value.length === 0 && !busyId.value))

async function fetchAddresses(): Promise<void> {
  await load()
  loaded.value = true
}

onMounted(fetchAddresses)

function openNew(): void {
  ui.openModal('address', { addressId: null })
}

function onEdit(address: Address): void {
  ui.openModal('address', { addressId: address.id })
}

function addressLabel(address: Address): string {
  return address.title.trim() || 'Adres'
}

async function onDelete(address: Address): Promise<void> {
  if (busyId.value) return
  const confirmed = await ui.confirm({
    title: 'Adresi sil',
    message: `"${addressLabel(address)}" adresi adres defterinizden silinecek. Bu işlem geri alınamaz.`,
    confirmLabel: 'Adresi sil',
  })
  if (!confirmed) return
  busyId.value = address.id
  try {
    await remove(address.id)
    toast.success(`"${addressLabel(address)}" adresi silindi.`)
    await nextTick()
    headingRef.value?.focus()
  } catch (cause) {
    toast.error(cause instanceof Error ? cause.message : 'Adres silinemedi. Lütfen tekrar deneyin.')
  } finally {
    busyId.value = null
  }
}

async function onSetDefault(address: Address): Promise<void> {
  if (busyId.value) return
  busyId.value = address.id
  try {
    await setDefault(address.id)
    toast.success(`"${addressLabel(address)}" varsayılan adresiniz oldu.`)
  } catch (cause) {
    toast.error(cause instanceof Error ? cause.message : 'Varsayılan adres değiştirilemedi. Lütfen tekrar deneyin.')
  } finally {
    busyId.value = null
  }
}

useSeo({
  title: 'Adreslerim',
  description: 'Profilo hesabınızdaki teslimat ve fatura adreslerini yönetin.',
  noindex: true,
})
</script>

<template>
  <div class="account-addresses">
    <header class="account-addresses__header">
      <div class="account-addresses__heading">
        <h1 ref="headingRef" class="account-addresses__title" tabindex="-1">Adreslerim</h1>
        <p class="account-addresses__lead">Teslimat ve fatura adreslerinizi kaydedin; siparişlerinizde tek tıkla seçin.</p>
      </div>
      <BaseButton
        v-if="loaded && !error && addresses.length > 0"
        icon-left="plus"
        class="account-addresses__add"
        @click="openNew"
      >
        Yeni adres ekle
      </BaseButton>
    </header>

    <div v-if="showSkeleton" class="account-addresses__grid" aria-busy="true">
      <span class="visually-hidden" role="status">Adresleriniz yükleniyor</span>
      <div v-for="n in 2" :key="n" class="address-skeleton" aria-hidden="true">
        <BaseSkeleton width="40%" height="1.125rem" />
        <BaseSkeleton :lines="4" height="0.875rem" />
        <BaseSkeleton width="60%" height="1rem" />
      </div>
    </div>

    <div v-else-if="error && addresses.length === 0" class="account-addresses__panel">
      <ErrorState title="Adresleriniz yüklenemedi" :message="error" @retry="fetchAddresses" />
    </div>

    <div v-else-if="addresses.length === 0" class="account-addresses__panel">
      <EmptyState
        icon="map-pin"
        title="Kayıtlı adresiniz yok"
        description="Siparişlerinizi daha hızlı tamamlamak için teslimat adresinizi şimdi ekleyin."
      >
        <BaseButton icon-left="plus" @click="openNew">Yeni adres ekle</BaseButton>
      </EmptyState>
    </div>

    <ul v-else class="account-addresses__grid">
      <li
        v-for="address in addresses"
        :key="address.id"
        class="account-addresses__item"
        :class="{ 'account-addresses__item--busy': busyId === address.id }"
        :aria-busy="busyId === address.id ? 'true' : undefined"
      >
        <AddressCard
          :address="address"
          show-actions
          @edit="onEdit"
          @delete="onDelete"
          @set-default="onSetDefault"
        />
      </li>
      <li class="account-addresses__item">
        <button type="button" class="account-addresses__new" @click="openNew">
          <span class="account-addresses__new-icon" aria-hidden="true"><BaseIcon name="plus" :size="26" /></span>
          <span class="account-addresses__new-label">Yeni adres ekle</span>
          <span class="account-addresses__new-text">Ev, iş veya kurumsal fatura adresi</span>
        </button>
      </li>
    </ul>
  </div>
</template>

<style scoped>
.account-addresses {
  display: flex;
  flex-direction: column;
  gap: var(--space-5);
  min-width: 0;
}

.account-addresses__header {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  justify-content: space-between;
  gap: var(--space-4);
}

.account-addresses__heading {
  display: flex;
  flex: 1 1 18rem;
  flex-direction: column;
  gap: var(--space-2);
}

.account-addresses__title {
  outline: none;
  font-size: var(--fs-2xl);
  font-weight: var(--fw-semibold);
  line-height: var(--lh-tight);
}

.account-addresses__lead {
  color: var(--color-text-secondary);
  font-size: var(--fs-md);
}

.account-addresses__grid {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: var(--space-4);
}

.account-addresses__item {
  display: flex;
  flex-direction: column;
  min-width: 0;
  transition: opacity var(--transition-fast);
}

/* Aynı satırdaki kartlar eşit yükseklikte */
.account-addresses__item > * {
  flex: 1 1 auto;
}

.account-addresses__item--busy {
  opacity: 0.55;
  pointer-events: none;
}

.account-addresses__panel {
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  background: var(--color-surface);
}

/* "Yeni adres ekle" kartı: kesikli çerçeve */
.account-addresses__new {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: var(--space-2);
  width: 100%;
  height: 100%;
  min-height: 11rem;
  padding: var(--space-6) var(--space-4);
  border: 2px dashed var(--color-border-strong);
  border-radius: var(--radius-sm);
  background: var(--color-surface);
  color: var(--color-brand);
  text-align: center;
  transition:
    border-color var(--transition-fast),
    background-color var(--transition-fast);
}

.account-addresses__new-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 3rem;
  height: 3rem;
  border-radius: 50%;
  background: var(--color-surface-alt);
}

.account-addresses__new-label {
  font-size: var(--fs-md);
  font-weight: var(--fw-semibold);
}

.account-addresses__new-text {
  color: var(--color-text-secondary);
  font-size: var(--fs-sm);
}

@media (hover: hover) {
  .account-addresses__new:hover {
    border-color: var(--color-accent);
    background: var(--color-surface-alt);
  }
}

.address-skeleton {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
  min-height: 11rem;
  padding: var(--space-5);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-sm);
  background: var(--color-surface);
}

@media (min-width: 720px) {
  .account-addresses {
    gap: var(--space-6);
  }

  .account-addresses__title {
    font-size: var(--fs-3xl);
    line-height: 2.5rem;
  }

  .account-addresses__grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
</style>
