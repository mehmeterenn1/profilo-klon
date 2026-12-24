<script setup lang="ts">
/**
 * RepairStatusLookup — onarım takibi: kayıt numarası + telefonun son 4 hanesi → POST /api/service-requests/lookup.
 *
 * - Sorgu GET değil POST'tur: telefon hanesi URL'ye / geçmişe girmez. Kayıt numarası yazarken büyük harfe çevrilir
 *   (imleç konumu korunur), blur'da SR-YYYY-NNNNNN biçimine getirilir; son 4 hane alanı yalnız rakam kabul eder.
 * - Durumlar: başlangıç (açıklama + biçim örneği) · yükleniyor (iskelet, aria-busy) · bulundu (sonuç kartı: durum
 *   rozeti, ürün grubu, talep türü, talep tarihi, randevu, StatusTimeline, teknisyen notu) · bulunamadı (404 — kayıt
 *   yoksa da son 4 hane yanlışsa da aynı mesaj) · bağlantı/sunucu hatası (ErrorState + "Tekrar dene").
 *   Sonuç geldiğinde odak sonuç kartına (ya da uyarı kutusuna) taşınır; "Yeni sorgu" formu temizleyip ilk alana döner.
 * - ServiceRequestForm'un son oluşturduğu kayıt numarası (`useState`) varsa alan mount sonrası doldurulur ve odak
 *   son 4 hane alanına geçer. "Demo kayıtları" listesi tohum verisindeki kurgusal kayıtları tek tıkla sorgular.
 * - `headingLevel`: panel ve sonuç kartı başlıklarının düzeyi (vars. 2; sayfada üstte bir bölüm başlığı varsa 3 —
 *   alt başlıklar bir düzey aşağıdan devam eder). Görünüm Profilo kart dilindedir: beyaz zemin, %70 opak mavi-gri
 *   ince çerçeve, 4px köşe.
 */
import { computed, nextTick, onMounted, ref, useId } from 'vue'
import type {
  ApiResponse,
  ServiceRequestDemoEntry,
  ServiceRequestLookupInput,
  ServiceRequestStatusView,
  ValidationRule,
} from '~/types'
import { getApiErrorDetails, getApiErrorMessage, getApiErrorStatus } from '~/utils/errors'
import {
  SERVICE_DEMO_LOOKUPS,
  SERVICE_LAST_REFERENCE_KEY,
  SERVICE_REFERENCE_EXAMPLE,
  SERVICE_REFERENCE_MAX_LENGTH,
  buildServiceTimelineSteps,
  formatServiceDate,
  formatServiceDateTime,
  getServiceProductGroupLabel,
  getServiceRequestTypeLabel,
  getServiceStatusLabel,
  getServiceStatusMeta,
  getServiceStatusSummary,
  getServiceTimeSlotLabel,
  isServiceReference,
  normalizeServiceReference,
  toServiceLast4Input,
} from '~/utils/service-request'
import { rules } from '~/utils/validators'

interface LookupValues {
  reference: string
  phoneLast4: string
}

type LookupField = keyof LookupValues
type LookupState = 'idle' | 'loading' | 'success' | 'not-found' | 'error'

const props = withDefaults(
  defineProps<{
    /** Panel ve sonuç kartı başlıklarının düzeyi; alt başlıklar bir düzey aşağıdadır */
    headingLevel?: 2 | 3
  }>(),
  { headingLevel: 2 },
)

const titleTag = computed(() => `h${props.headingLevel}`)
const subTitleTag = computed(() => `h${props.headingLevel + 1}`)

const FIELD_ORDER: readonly LookupField[] = ['reference', 'phoneLast4']

const referenceRule: ValidationRule<string> = (value) =>
  value.trim() === '' || isServiceReference(value)
    ? true
    : `Kayıt numarası SR-YYYY-NNNNNN biçiminde olmalıdır (ör. ${SERVICE_REFERENCE_EXAMPLE}).`

const last4Rule: ValidationRule<string> = (value) =>
  value === '' || /^\d{4}$/.test(value) ? true : 'Son 4 hane yalnızca 4 rakamdan oluşmalıdır.'

const api = useApi()
const baseId = useId()
const lastReference = useState<string>(SERVICE_LAST_REFERENCE_KEY, () => '')

const { values, errors, validate, touch, reset, setErrors } = useFormValidation<LookupValues>(
  { reference: '', phoneLast4: '' },
  {
    reference: [rules.required('Kayıt numarası zorunludur.'), referenceRule],
    phoneLast4: [rules.required('Telefon numaranızın son 4 hanesini girin.'), last4Rule],
  },
)

const state = ref<LookupState>('idle')
const record = ref<ServiceRequestStatusView | null>(null)
const problem = ref('')
const liveMessage = ref('')
const prefilled = ref(false)
const lastQuery = ref<ServiceRequestLookupInput | null>(null)
const resultEl = ref<HTMLElement | null>(null)
const notFoundEl = ref<HTMLElement | null>(null)
const errorEl = ref<HTMLElement | null>(null)

const loading = computed(() => state.value === 'loading')
const steps = computed(() => (record.value ? buildServiceTimelineSteps(record.value) : []))
const statusMeta = computed(() => (record.value ? getServiceStatusMeta(record.value.status) : null))
const statusLabel = computed(() =>
  record.value ? getServiceStatusLabel(record.value.status, record.value.requestType) : '',
)
const statusSummary = computed(() =>
  record.value ? getServiceStatusSummary(record.value.status, record.value.requestType) : '',
)

const appointmentText = computed(() => {
  const current = record.value
  if (!current) return ''
  if (!current.appointment) return current.status === 'cancelled' ? 'Randevu iptal edildi' : 'Henüz planlanmadı'
  const slot = getServiceTimeSlotLabel(current.appointment.timeSlot)
  const date = formatServiceDate(current.appointment.date)
  return slot ? `${date}, ${slot}` : date
})

function fieldId(field: LookupField): string {
  return `${baseId}-${field}`
}

function isLookupField(value: string): value is LookupField {
  return FIELD_ORDER.some((field) => field === value)
}

function focusField(field: LookupField): void {
  void nextTick(() => {
    document.getElementById(fieldId(field))?.focus()
  })
}

function focusFirstInvalid(): void {
  const first = FIELD_ORDER.find((field) => errors.value[field])
  if (first) focusField(first)
}

function prefersReducedMotion(): boolean {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

/**
 * Sonuç bölgesini görünür alana getirir ve odağı ona taşır. Tarayıcının kendi odak kaydırması görüntü alanından
 * uzun kartı ortaladığı için başlık sabit üst çubuğun altında kalıyordu; bu yüzden gerekirse önce kartın üst
 * kenarı hizalanır (html `scroll-padding-top` üst çubuk payını bırakır), sonra odak `preventScroll` ile verilir.
 * Geniş ekranda sonuç formun yanında ve zaten görünürken sayfa kaydırılmaz.
 */
function revealAndFocus(element: HTMLElement | null): void {
  if (!element) return
  const offset = Number.parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0
  const top = element.getBoundingClientRect().top
  if (top < offset || top > window.innerHeight * 0.6) {
    element.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth', block: 'start' })
  }
  element.focus({ preventScroll: true })
}

/** Yazarken büyük harf; uzunluk değişmediği için imleç olduğu yerde kalır (BaseInput modeli bu değeri okur) */
function onReferenceInput(event: Event): void {
  const target = event.target
  if (!(target instanceof HTMLInputElement)) return
  const upper = target.value.toUpperCase()
  if (upper === target.value) return
  const start = target.selectionStart
  const end = target.selectionEnd
  target.value = upper
  if (start !== null && end !== null) target.setSelectionRange(start, end)
  values.reference = upper
}

function onReferenceBlur(): void {
  if (values.reference.trim() !== '') values.reference = normalizeServiceReference(values.reference)
  touch('reference')
}

/**
 * Yalnız rakam (en çok 4); silinen karakter kadar imleç geri alınır. `maxlength` bilinçli olarak yok:
 * tarayıcı yapıştırılan "12 34" gibi değeri süzmeden önce 4 karaktere kırpıp "12 3" bırakırdı.
 */
function onLast4Input(event: Event): void {
  const target = event.target
  if (!(target instanceof HTMLInputElement)) return
  const digits = toServiceLast4Input(target.value)
  if (digits === target.value) return
  const caret = target.selectionStart ?? digits.length
  const removedBeforeCaret = target.value.slice(0, caret).replace(/\d/g, '').length
  target.value = digits
  const next = Math.max(0, Math.min(digits.length, caret - removedBeforeCaret))
  target.setSelectionRange(next, next)
  values.phoneLast4 = digits
}

async function lookup(query: ServiceRequestLookupInput): Promise<void> {
  if (state.value === 'loading') return
  lastQuery.value = query
  state.value = 'loading'
  liveMessage.value = 'Kayıt sorgulanıyor…'
  try {
    const response = await api<ApiResponse<ServiceRequestStatusView>>('/service-requests/lookup', {
      method: 'POST',
      body: query,
    })
    record.value = response.data
    state.value = 'success'
    liveMessage.value = `Kayıt bulundu. Durum: ${getServiceStatusLabel(response.data.status, response.data.requestType)}.`
    await nextTick()
    revealAndFocus(resultEl.value)
  } catch (error: unknown) {
    record.value = null
    const status = getApiErrorStatus(error)
    const details = getApiErrorDetails(error)
    if (status === 404) {
      state.value = 'not-found'
      problem.value = getApiErrorMessage(error, 'Bu bilgilerle eşleşen bir servis kaydı bulunamadı.')
      // Uyarı kutusu içeriğiyle birlikte eklendiği için kendi role="status"'u okunmayabilir; kalıcı bölge duyurur
      liveMessage.value = problem.value
      await nextTick()
      revealAndFocus(notFoundEl.value)
    } else if (status === 422 && details) {
      const fieldErrors: Partial<Record<LookupField, string>> = {}
      for (const [key, message] of Object.entries(details)) if (isLookupField(key)) fieldErrors[key] = message
      state.value = 'idle'
      liveMessage.value = ''
      setErrors(fieldErrors)
      focusFirstInvalid()
    } else {
      state.value = 'error'
      problem.value = getApiErrorMessage(error, 'Sorgu şu anda yapılamıyor. Lütfen biraz sonra tekrar deneyin.')
      liveMessage.value = ''
      await nextTick()
      revealAndFocus(errorEl.value)
    }
  }
}

async function onSubmit(): Promise<void> {
  if (loading.value) return
  if (values.reference.trim() !== '') values.reference = normalizeServiceReference(values.reference)
  if (!validate()) {
    focusFirstInvalid()
    return
  }
  await lookup({ reference: values.reference, phoneLast4: values.phoneLast4 })
}

function retry(): void {
  if (lastQuery.value) void lookup(lastQuery.value)
}

function newQuery(): void {
  reset()
  record.value = null
  problem.value = ''
  liveMessage.value = ''
  prefilled.value = false
  state.value = 'idle'
  focusField('reference')
}

function tryDemo(entry: ServiceRequestDemoEntry): void {
  values.reference = entry.reference
  values.phoneLast4 = entry.phoneLast4
  setErrors({})
  prefilled.value = false
  void lookup({ reference: entry.reference, phoneLast4: entry.phoneLast4 })
}

onMounted(() => {
  if (lastReference.value && values.reference === '') {
    values.reference = lastReference.value
    prefilled.value = true
    focusField('phoneLast4')
  }
})
</script>

<template>
  <div class="repair-lookup">
    <section class="repair-lookup__panel" :aria-labelledby="`${baseId}-form-title`">
      <component :is="titleTag" :id="`${baseId}-form-title`" class="repair-lookup__title">
        Kaydınızı sorgulayın
      </component>
      <p class="repair-lookup__intro">
        Servis talebinizi oluşturduğunuzda verilen kayıt numarasını ve talepte kullandığınız cep telefonunun son 4
        hanesini girin.
      </p>

      <form class="repair-lookup__form" novalidate @submit.prevent="onSubmit">
        <FormField
          v-slot="{ id, describedby, invalid }"
          :id="fieldId('reference')"
          label="Kayıt numarası"
          required
          :hint="
            prefilled
              ? 'Son oluşturduğunuz talebin kayıt numarası dolduruldu.'
              : `Örnek biçim: ${SERVICE_REFERENCE_EXAMPLE}`
          "
          :error="errors.reference"
        >
          <BaseInput
            :id="id"
            v-model="values.reference"
            name="reference"
            class="repair-lookup__reference"
            autocomplete="off"
            autocapitalize="characters"
            spellcheck="false"
            :placeholder="SERVICE_REFERENCE_EXAMPLE"
            :maxlength="SERVICE_REFERENCE_MAX_LENGTH + 4"
            required
            :invalid="invalid"
            :describedby="describedby"
            @input="onReferenceInput"
            @blur="onReferenceBlur"
          />
        </FormField>

        <FormField
          v-slot="{ id, describedby, invalid }"
          :id="fieldId('phoneLast4')"
          label="Telefonunuzun son 4 hanesi"
          required
          hint="Örn. 0555 000 22 33 için 2233"
          :error="errors.phoneLast4"
        >
          <BaseInput
            :id="id"
            v-model="values.phoneLast4"
            name="phoneLast4"
            class="repair-lookup__last4"
            autocomplete="off"
            inputmode="numeric"
            pattern="[0-9]*"
            required
            :invalid="invalid"
            :describedby="describedby"
            @input="onLast4Input"
            @blur="touch('phoneLast4')"
          />
        </FormField>

        <BaseButton type="submit" icon-left="search" :loading="loading" block class="repair-lookup__submit">
          Sorgula
        </BaseButton>
      </form>

      <details class="repair-lookup__demo">
        <summary class="repair-lookup__demo-summary">
          <BaseIcon name="info" :size="18" />
          <span>Demo kayıtlarıyla deneyin</span>
          <BaseIcon name="chevron-down" :size="18" class="repair-lookup__demo-chevron" />
        </summary>
        <p class="repair-lookup__demo-note">
          Aşağıdaki kayıtlar sunum için hazırlanmış kurgusal örneklerdir; kişisel veri içermez.
        </p>
        <ul class="repair-lookup__demo-list">
          <li v-for="entry in SERVICE_DEMO_LOOKUPS" :key="entry.reference" class="repair-lookup__demo-item">
            <span class="repair-lookup__demo-text">
              <span class="repair-lookup__demo-ref">{{ entry.reference }}</span>
              <span class="repair-lookup__demo-meta">
                {{ getServiceProductGroupLabel(entry.productGroup) }} · {{ getServiceStatusMeta(entry.status).label }} ·
                son 4 hane {{ entry.phoneLast4 }}
              </span>
            </span>
            <BaseButton
              variant="outline"
              size="sm"
              class="repair-lookup__demo-button"
              :disabled="loading"
              :aria-label="`${entry.reference} kaydını sorgula`"
              @click="tryDemo(entry)"
            >
              Sorgula
            </BaseButton>
          </li>
        </ul>
      </details>
    </section>

    <div class="repair-lookup__result">
      <p class="visually-hidden" role="status">{{ liveMessage }}</p>

      <!-- Başlangıç -->
      <div v-if="state === 'idle'" class="repair-lookup__placeholder">
        <span class="repair-lookup__placeholder-icon" aria-hidden="true">
          <BaseIcon name="wrench" :size="32" :stroke-width="1.5" />
        </span>
        <p class="repair-lookup__placeholder-text">
          Sorguladığınız kaydın durumu, randevu bilgisi ve tüm servis adımları burada görünür.
        </p>
        <p class="repair-lookup__placeholder-example">
          Kayıt numarası biçimi: <strong>{{ SERVICE_REFERENCE_EXAMPLE }}</strong>
        </p>
      </div>

      <!-- Yükleniyor -->
      <div v-else-if="state === 'loading'" class="repair-lookup__card repair-lookup__card--loading" aria-busy="true">
        <BaseSkeleton width="45%" height="1.75rem" />
        <BaseSkeleton :lines="3" />
        <BaseSkeleton variant="rect" width="100%" height="12rem" />
      </div>

      <!-- Bulunamadı -->
      <div v-else-if="state === 'not-found'" ref="notFoundEl" class="repair-lookup__notice" tabindex="-1">
        <AlertBox variant="warning" title="Kayıt bulunamadı">
          <p>{{ problem }}</p>
          <ul class="repair-lookup__tips">
            <li>Kayıt numarasının {{ SERVICE_REFERENCE_EXAMPLE }} biçiminde olduğundan emin olun.</li>
            <li>Talepte kullandığınız cep telefonu numarasının son 4 hanesini girin.</li>
          </ul>
        </AlertBox>
        <div class="repair-lookup__actions">
          <BaseButton variant="outline" icon-left="refresh" @click="newQuery">Yeni sorgu</BaseButton>
          <BaseButton
            variant="link"
            to="/services#servis-talebi"
            icon-right="arrow-right"
            class="repair-lookup__new-request"
          >
            Yeni servis talebi oluşturun
          </BaseButton>
        </div>
      </div>

      <!-- Bağlantı / sunucu hatası -->
      <div v-else-if="state === 'error'" ref="errorEl" class="repair-lookup__notice" tabindex="-1">
        <ErrorState title="Sorgu yapılamadı" :message="problem" @retry="retry" />
      </div>

      <!-- Sonuç -->
      <article
        v-else-if="record && statusMeta"
        ref="resultEl"
        class="repair-lookup__card"
        tabindex="-1"
        :aria-labelledby="`${baseId}-result-title`"
      >
        <header class="repair-lookup__card-head">
          <div class="repair-lookup__card-heading">
            <p class="repair-lookup__eyebrow">Servis kaydı</p>
            <component :is="titleTag" :id="`${baseId}-result-title`" class="repair-lookup__reference-title">
              {{ record.reference }}
            </component>
          </div>
          <BaseBadge :variant="statusMeta.variant" :icon="statusMeta.icon" class="repair-lookup__badge">
            {{ statusLabel }}
          </BaseBadge>
        </header>

        <p class="repair-lookup__summary">{{ statusSummary }}</p>

        <dl class="repair-lookup__facts">
          <div class="repair-lookup__fact">
            <dt>Ürün grubu</dt>
            <dd>{{ getServiceProductGroupLabel(record.productGroup) }}</dd>
          </div>
          <div class="repair-lookup__fact">
            <dt>Talep türü</dt>
            <dd>{{ getServiceRequestTypeLabel(record.requestType) }}</dd>
          </div>
          <div class="repair-lookup__fact">
            <dt>Talep tarihi</dt>
            <dd>
              <time :datetime="record.createdAt">{{ formatServiceDateTime(record.createdAt) }}</time>
            </dd>
          </div>
          <div class="repair-lookup__fact">
            <dt>{{ record.status === 'received' ? 'Tercih ettiğiniz randevu' : 'Randevu' }}</dt>
            <dd>
              {{ appointmentText }}
              <span v-if="record.status === 'received' && record.appointment" class="repair-lookup__muted">
                (teyit bekliyor)
              </span>
            </dd>
          </div>
        </dl>

        <section class="repair-lookup__block" :aria-labelledby="`${baseId}-timeline-title`">
          <component :is="subTitleTag" :id="`${baseId}-timeline-title`" class="repair-lookup__block-title">
            Durum geçmişi
          </component>
          <StatusTimeline :steps="steps" label="Servis kaydının durum adımları" class="repair-lookup__timeline" />
        </section>

        <section
          v-if="record.technicianNote"
          class="repair-lookup__block repair-lookup__note"
          :aria-labelledby="`${baseId}-note-title`"
        >
          <component :is="subTitleTag" :id="`${baseId}-note-title`" class="repair-lookup__block-title">
            <BaseIcon name="message" :size="20" class="repair-lookup__note-icon" />
            Teknisyen notu
          </component>
          <p class="repair-lookup__note-text">{{ record.technicianNote }}</p>
        </section>

        <div class="repair-lookup__actions">
          <BaseButton variant="outline" icon-left="search" @click="newQuery">Yeni sorgu</BaseButton>
          <BaseButton
            variant="link"
            to="/services#servis-talebi"
            icon-right="arrow-right"
            class="repair-lookup__new-request"
          >
            Yeni servis talebi oluşturun
          </BaseButton>
        </div>
      </article>
    </div>
  </div>
</template>

<style scoped>
.repair-lookup {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: var(--space-8);
  align-items: start;
  min-width: 0;
}

/* ---- Sorgu paneli ---- */
/* Profilo kartı: beyaz zemin, %70 opak mavi-gri ince çerçeve, 4px köşe, iç boşluk 24/16 → ≥720 32/24 */
.repair-lookup__panel {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
  min-width: 0;
  padding: var(--space-6) var(--space-4);
  border: 1px solid var(--color-border-soft);
  border-radius: var(--radius-sm);
  background: var(--color-surface);
}

.repair-lookup .repair-lookup__title {
  margin: 0;
  color: var(--color-text);
  font-size: var(--fs-lg);
  font-weight: var(--fw-semibold);
  line-height: 1.75rem;
}

.repair-lookup .repair-lookup__intro {
  margin: 0;
  color: var(--color-text-secondary);
  font-size: var(--fs-sm);
  line-height: var(--lh-normal);
}

.repair-lookup__form {
  display: flex;
  flex-direction: column;
  gap: var(--space-5);
}

/* Kayıt numarası ve son 4 hane: eşit aralıklı rakamlar */
.repair-lookup__reference :deep(.base-input__field),
.repair-lookup__last4 :deep(.base-input__field) {
  font-variant-numeric: tabular-nums;
  letter-spacing: 0.04em;
}

.repair-lookup__last4 :deep(.base-input__field) {
  max-width: 9rem;
}

/* ---- Demo kayıtları ---- */
.repair-lookup__demo {
  border-top: 1px solid var(--color-border-soft);
  padding-top: var(--space-2);
}

.repair-lookup__demo-summary {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  min-height: 2.75rem;
  color: var(--color-brand);
  font-size: var(--fs-sm);
  font-weight: var(--fw-semibold);
  list-style: none;
  cursor: pointer;
}

.repair-lookup__demo-summary::-webkit-details-marker {
  display: none;
}

.repair-lookup__demo-summary:focus-visible {
  border-radius: var(--radius-sm);
  outline: none;
  box-shadow: var(--focus-ring);
}

.repair-lookup__demo-chevron {
  margin-left: auto;
  transition: transform var(--transition-fast);
}

.repair-lookup__demo[open] .repair-lookup__demo-chevron {
  transform: rotate(180deg);
}

.repair-lookup .repair-lookup__demo-note {
  margin: var(--space-1) 0 var(--space-3);
  color: var(--color-text-secondary);
  font-size: var(--fs-xs);
}

.repair-lookup .repair-lookup__demo-list {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
  margin: 0;
  padding: 0;
  list-style: none;
}

.repair-lookup .repair-lookup__demo-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-3);
  margin: 0;
  padding: var(--space-2) var(--space-3);
  border-radius: var(--radius-sm);
  background: var(--color-surface);
}

.repair-lookup__demo-text {
  display: flex;
  flex: 1 1 auto;
  flex-direction: column;
  min-width: 0;
  line-height: var(--lh-tight);
}

/* Dar ekranda düğme sıkışıp "Sorgu-la" diye kelime ortasından kırılmasın; metin sütunu daralır.
   Görünüm S düğmesi (12/16 etiket) ama S'nin 32px yüksekliği dokunma hedefi için az → 44px (klonun ekidir, Profilo'da yok) */
.repair-lookup .repair-lookup__demo-button {
  --btn-height: 2.75rem;

  flex-shrink: 0;
  white-space: nowrap;
}

.repair-lookup__demo-ref {
  font-size: var(--fs-sm);
  font-weight: var(--fw-semibold);
  font-variant-numeric: tabular-nums;
}

.repair-lookup__demo-meta {
  margin-top: 0.125rem;
  color: var(--color-text-secondary);
  font-size: var(--fs-xs);
}

/* ---- Sonuç alanı ---- */
.repair-lookup__result {
  min-width: 0;
}

.repair-lookup__placeholder {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--space-3);
  padding: var(--space-8) var(--space-4);
  border: 1px solid var(--color-border-soft);
  border-radius: var(--radius-sm);
  background: var(--color-surface-alt);
  text-align: center;
}

.repair-lookup__placeholder-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 4rem;
  height: 4rem;
  border-radius: 50%;
  background: var(--color-primary-soft);
  color: var(--color-primary-strong);
}

.repair-lookup .repair-lookup__placeholder-text {
  max-width: 26rem;
  margin: 0;
  color: var(--color-text-secondary);
}

.repair-lookup .repair-lookup__placeholder-example {
  margin: 0;
  font-size: var(--fs-sm);
}

.repair-lookup__placeholder-example strong {
  font-variant-numeric: tabular-nums;
  letter-spacing: 0.03em;
}

.repair-lookup__card {
  display: flex;
  flex-direction: column;
  gap: var(--space-5);
  min-width: 0;
  padding: var(--space-6) var(--space-4);
  border: 1px solid var(--color-border-soft);
  border-radius: var(--radius-sm);
  background: var(--color-surface);
}

.repair-lookup__card--loading {
  gap: var(--space-4);
}

.repair-lookup__card:focus,
.repair-lookup__notice:focus {
  outline: none;
}

.repair-lookup__card:focus-visible,
.repair-lookup__notice:focus-visible {
  box-shadow: var(--focus-ring);
}

.repair-lookup__notice {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
  border-radius: var(--radius-sm);
}

.repair-lookup .repair-lookup__tips {
  margin: var(--space-2) 0 0;
  padding-left: var(--space-5);
}

.repair-lookup__card-head {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-start;
  justify-content: space-between;
  gap: var(--space-3);
}

.repair-lookup__card-heading {
  min-width: 0;
}

.repair-lookup .repair-lookup__eyebrow {
  margin: 0;
  color: var(--color-text-secondary);
  font-size: var(--fs-sm);
  font-weight: var(--fw-semibold);
}

.repair-lookup .repair-lookup__reference-title {
  margin: var(--space-1) 0 0;
  color: var(--color-brand);
  font-size: var(--fs-2xl);
  font-weight: var(--fw-bold);
  font-variant-numeric: tabular-nums;
  letter-spacing: 0.03em;
  line-height: var(--lh-tight);
  overflow-wrap: anywhere;
}

.repair-lookup .repair-lookup__summary {
  margin: 0;
  font-size: var(--fs-md);
  line-height: var(--lh-normal);
}

.repair-lookup__facts {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: var(--space-4) var(--space-5);
  margin: 0;
  padding: var(--space-4) 0;
  border-block: 1px solid var(--color-border);
}

.repair-lookup__fact {
  display: flex;
  flex-direction: column;
  gap: 0.125rem;
  min-width: 0;
}

.repair-lookup__fact dt {
  color: var(--color-text-secondary);
  font-size: var(--fs-sm);
}

.repair-lookup__fact dd {
  margin: 0;
  font-weight: var(--fw-semibold);
  line-height: var(--lh-normal);
}

.repair-lookup__muted {
  color: var(--color-text-secondary);
  font-size: var(--fs-sm);
  font-weight: var(--fw-regular);
}

.repair-lookup__block {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
  min-width: 0;
}

.repair-lookup .repair-lookup__block-title {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  margin: 0;
  font-size: var(--fs-lg);
  font-weight: var(--fw-semibold);
  line-height: var(--lh-tight);
}

.repair-lookup__note {
  padding: var(--space-4);
  border-left: 4px solid var(--color-primary);
  border-radius: var(--radius-sm);
  background: var(--color-primary-soft);
}

.repair-lookup__note-icon {
  color: var(--color-primary-strong);
}

.repair-lookup .repair-lookup__note-text {
  margin: 0;
  line-height: var(--lh-normal);
}

.repair-lookup__actions {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: var(--space-3);
}

/* Bağlantı görünümlü düğme (link varyantı yüksekliği 0): metin aynı kalır, dokunma hedefi 44px olur */
.repair-lookup .repair-lookup__new-request {
  --btn-height: 2.75rem;
}

@media (min-width: 720px) {
  .repair-lookup__panel {
    padding: var(--space-8) var(--space-6);
  }

  .repair-lookup__card {
    padding: var(--space-8) var(--space-6);
  }

  .repair-lookup .repair-lookup__title {
    font-size: var(--fs-xl);
    line-height: 2rem;
  }

  .repair-lookup__facts {
    grid-template-columns: repeat(4, minmax(0, 1fr));
  }

  .repair-lookup__actions {
    flex-direction: row;
    flex-wrap: wrap;
    align-items: center;
  }
}

@media (min-width: 1200px) {
  .repair-lookup {
    grid-template-columns: minmax(0, 5fr) minmax(0, 7fr);
    gap: var(--space-10);
  }

  .repair-lookup__panel {
    position: sticky;
    top: calc(var(--header-height-compact) + var(--space-6));
  }

  .repair-lookup__facts {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
</style>
