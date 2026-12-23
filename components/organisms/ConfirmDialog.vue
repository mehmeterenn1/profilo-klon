<script setup lang="ts">
/**
 * ConfirmDialog — `ui.confirm({ title, message, confirmLabel? })` ile açılan onay penceresi (docs/ARCHITECTURE.md §10, §13.3).
 *
 * - `ui.activeModal === 'confirm'` iken `ModalShell` (size sm) açılır; içerik `ui.getModalPayload('confirm')`'dan okunur.
 *   Kapanış animasyonunda metin değişmesin diye son veri yerelde tutulur.
 * - "Vazgeç" (ikincil, ilk odak — yıkıcı işlemlerde güvenli seçenek) ve ModalShell kapanışı (Esc / karartma / ×)
 *   → `ui.resolveConfirm(false)`.
 * - "<confirmLabel>" (birincil) → `payload.onConfirm()` beklenir (yükleniyor durumu) → `ui.resolveConfirm(true)`.
 *   `ui.confirm()` verisinde `onConfirm` zaten onayı sonuçlandırır; doğrudan `openModal('confirm', …)` ile verilen
 *   eşzamansız `onConfirm` hata fırlatırsa pencere açık kalır ve hata pencerede gösterilir (yeniden denenebilir).
 * - İşlem sürerken pencere kapatılamaz (Vazgeç devre dışı, Esc/karartma yok sayılır).
 * - Odak güvenlik ağı: ModalShell odağı pencereyi açan öğeye döndürür; ama o öğe kapanış anında devre dışıysa
 *   (ör. onay beklerken kilitlenen sepet satırı) ya da onaydan sonra DOM'dan kalktıysa odak `body`'ye düşer.
 *   Kapanıştan sonraki ilk makro görevde (tüketicinin `await ui.confirm()` sonrası işi bitmişken) odak hâlâ kayıpsa
 *   açan öğeye, o yoksa `#main`'e taşınır. Tüketici odağı kendisi yönettiyse dokunulmaz.
 */
import type { ModalPayloads } from '~/types'

type ConfirmPayload = NonNullable<ModalPayloads['confirm']>

const ui = useUiStore()

const payload = computed(() => ui.getModalPayload('confirm'))
const isOpen = computed(() => ui.activeModal === 'confirm')

/** Gösterilen (son) veri — pencere kapanırken de metin korunur */
const shown = shallowRef<ConfirmPayload | null>(null)
const busy = ref(false)
const errorMessage = ref<string | null>(null)

watch(
  payload,
  (value) => {
    if (!value) return
    shown.value = value
    busy.value = false
    errorMessage.value = null
  },
  { immediate: true },
)

const title = computed(() => shown.value?.title || 'Onay')
const confirmLabel = computed(() => shown.value?.confirmLabel || 'Onayla')

function describeError(cause: unknown): string {
  const apiMessage = getApiErrorMessage(cause, '')
  if (apiMessage) return apiMessage
  if (cause instanceof Error && cause.message.trim() !== '') return cause.message
  return 'İşlem tamamlanamadı. Lütfen tekrar deneyin.'
}

function cancel(): void {
  if (busy.value || ui.activeModal !== 'confirm') return
  ui.resolveConfirm(false)
}

// ── Odak güvenlik ağı ──────────────────────────────────────────────────────
/** Pencereyi açan öğe (açılış anında odaklı olan; ModalShell odağı içeri almadan önce yakalanır) */
let opener: HTMLElement | null = null

function isFocusLost(active: Element | null): boolean {
  if (!active || active === document.body) return true
  // Kapanış animasyonundaki kendi düğmelerimizde kalan odak da kayıp sayılır (öğe birazdan DOM'dan kalkar)
  return active.closest('.confirm-dialog, .confirm-dialog__actions') !== null
}

function recoverFocus(target: HTMLElement | null): void {
  if (!isFocusLost(document.activeElement)) return
  if (target?.isConnected && !target.matches(':disabled')) target.focus({ preventScroll: true })
  else document.getElementById('main')?.focus({ preventScroll: true })
}

watch(
  isOpen,
  (open) => {
    if (open) {
      const active = document.activeElement
      opener = active instanceof HTMLElement && active !== document.body ? active : null
      return
    }
    const target = opener
    opener = null
    window.setTimeout(() => recoverFocus(target), 0)
  },
  // sync: açılışta odak henüz tetikleyici öğedeyken yakalanır (ModalShell'in odak tuzağı post-flush çalışır)
  { flush: 'sync' },
)

async function confirm(): Promise<void> {
  if (busy.value || ui.activeModal !== 'confirm') return
  const current = payload.value
  if (!current) {
    ui.resolveConfirm(true)
    return
  }
  busy.value = true
  errorMessage.value = null
  try {
    await current.onConfirm()
    // onConfirm onayı zaten sonuçlandırmış olabilir; yalnız aynı onay hâlâ açıksa kapat
    // (arada açılmış yeni bir onay yanlışlıkla "evet" ile sonuçlanmasın).
    if (ui.getModalPayload('confirm') === current) ui.resolveConfirm(true)
  } catch (cause) {
    if (ui.getModalPayload('confirm') === current) errorMessage.value = describeError(cause)
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <ModalShell :open="isOpen" :title="title" size="sm" @close="cancel">
    <div class="confirm-dialog">
      <p class="confirm-dialog__message">{{ shown?.message }}</p>
      <AlertBox v-if="errorMessage" variant="error" class="confirm-dialog__error">{{ errorMessage }}</AlertBox>
    </div>

    <template #footer>
      <div class="confirm-dialog__actions">
        <BaseButton variant="outline" class="confirm-dialog__button" :disabled="busy" data-autofocus @click="cancel">
          Vazgeç
        </BaseButton>
        <BaseButton class="confirm-dialog__button" :loading="busy" @click="confirm">
          {{ confirmLabel }}
        </BaseButton>
      </div>
    </template>
  </ModalShell>
</template>

<style scoped>
.confirm-dialog {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
}

.confirm-dialog__message {
  color: var(--color-text-secondary);
  font-size: var(--fs-md);
  line-height: var(--lh-normal);
  white-space: pre-line;
  overflow-wrap: anywhere;
}

.confirm-dialog__actions {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-3);
  width: 100%;
}

/* Mobil (alttan açılan sayfa): iki eşit düğme; tablet ve üstünde sağa hizalı */
.confirm-dialog__actions .confirm-dialog__button {
  flex: 1 1 8rem;
}

@media (min-width: 720px) {
  .confirm-dialog__actions {
    justify-content: flex-end;
  }

  .confirm-dialog__actions .confirm-dialog__button {
    flex: 0 0 auto;
    min-width: 8.5rem;
  }
}
</style>
