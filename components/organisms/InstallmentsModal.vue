<script setup lang="ts">
/**
 * InstallmentsModal — "Taksit Seçenekleri" modalı (app.vue'da global).
 *
 * `ui.activeModal === 'installments'` olduğunda payload'daki `amount` için '/installments?amount=' istemcide çekilir
 * ve InstallmentTable ile (seçilemez) gösterilir; altta kart logoları ve bilgilendirme notu.
 * Taksit hesapları Express API'deki demo oranlarıdır; gerçek banka entegrasyonu yoktur.
 */
import type { ApiResponse, InstallmentOption } from '~/types'
import { getApiErrorMessage } from '~/utils/errors'
import { formatPrice } from '~/utils/format'

const ui = useUiStore()
const api = useApi()

const open = computed(() => ui.activeModal === 'installments')
const amount = computed(() => {
  const value = ui.getModalPayload('installments')?.amount
  return typeof value === 'number' && Number.isFinite(value) && value > 0 ? value : null
})

const options = ref<InstallmentOption[]>([])
const loading = ref(false)
const errorMessage = ref<string | null>(null)
let loadedAmount: number | null = null
let requestSeq = 0

async function fetchOptions(value: number): Promise<void> {
  if (loadedAmount === value && options.value.length > 0) return
  const seq = ++requestSeq
  loading.value = true
  errorMessage.value = null
  try {
    const response = await api<ApiResponse<InstallmentOption[]>>('/installments', { query: { amount: value } })
    if (seq !== requestSeq) return
    options.value = response.data
    loadedAmount = value
  } catch (cause) {
    if (seq !== requestSeq) return
    options.value = []
    loadedAmount = null
    errorMessage.value = getApiErrorMessage(cause, 'Taksit seçenekleri yüklenemedi.')
  } finally {
    if (seq === requestSeq) loading.value = false
  }
}

function retry(): void {
  if (amount.value !== null) void fetchOptions(amount.value)
}

watch(
  [open, amount],
  ([isOpen, value]) => {
    if (isOpen && value !== null && import.meta.client) void fetchOptions(value)
  },
  { immediate: true },
)

function close(): void {
  ui.closeModal()
}
</script>

<template>
  <ModalShell :open="open" title="Taksit Seçenekleri" size="md" @close="close">
    <div class="installments">
      <p v-if="amount !== null" class="installments__amount">
        Ürün tutarı: <strong>{{ formatPrice(amount) }}</strong>
      </p>

      <div v-if="loading" class="installments__loading" aria-busy="true">
        <p class="visually-hidden" role="status">Taksit seçenekleri yükleniyor…</p>
        <BaseSkeleton v-for="index in 6" :key="index" variant="rect" width="100%" height="2.75rem" />
      </div>

      <ErrorState v-else-if="errorMessage" title="Taksit seçenekleri gösterilemiyor" :message="errorMessage" @retry="retry" />

      <AlertBox v-else-if="amount === null" variant="warning">Taksit hesaplanacak tutar bulunamadı.</AlertBox>

      <InstallmentTable v-else :options="options" :selectable="false" />

      <div class="installments__cards">
        <span class="installments__cards-label">Geçerli kartlar</span>
        <ul class="installments__logos">
          <li><BaseImage src="/images/payment/visa.webp" alt="Visa" width="69" height="44" fit="contain" /></li>
          <li>
            <BaseImage src="/images/payment/mastercard.webp" alt="Mastercard" width="69" height="46" fit="contain" />
          </li>
        </ul>
      </div>

      <p class="installments__note">
        <BaseIcon name="info" :size="16" />
        <span>
          Taksit seçenekleri bilgilendirme amaçlıdır; bu eğitim amaçlı demoda gerçek ödeme alınmaz. Oranlar banka ve
          kampanyaya göre değişebilir.
        </span>
      </p>
    </div>

    <template #footer>
      <BaseButton variant="outline" @click="close">Kapat</BaseButton>
    </template>
  </ModalShell>
</template>

<style scoped>
.installments {
  display: flex;
  flex-direction: column;
  gap: var(--space-5);
}

.installments__amount {
  color: var(--color-text-secondary);
  font-size: var(--fs-sm);
}

.installments__amount strong {
  color: var(--color-text);
  font-size: var(--fs-md);
  font-weight: var(--fw-semibold);
}

.installments__loading {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
}

.installments__cards {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-3);
}

.installments__cards-label {
  color: var(--color-text-secondary);
  font-size: var(--fs-sm);
}

.installments__logos {
  display: flex;
  align-items: center;
  gap: var(--space-3);
}

.installments__logos li {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 4rem;
  height: 2.5rem;
  padding: var(--space-1);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-sm);
  background: var(--color-surface);
}

.installments__note {
  display: flex;
  align-items: flex-start;
  gap: var(--space-2);
  color: var(--color-text-muted);
  font-size: var(--fs-xs);
  line-height: var(--lh-normal);
}
</style>
