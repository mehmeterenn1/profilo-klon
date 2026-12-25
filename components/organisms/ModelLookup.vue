<script setup lang="ts">
/**
 * ModelLookup — model numarasıyla ürün sorgusu: sayfa başlığı, arama alanı, sağda görsel ve sonuç bölgesi
 * (/manuals, /product-label; sayfaya özgü ayrıntılar `#result="{ product }"` yuvasında).
 *
 * - Sorgu yalnız istemcide, "Ara"ya basılınca ya da adresteki `?model=` ile yapılır (useModelLookup → GET
 *   /api/products/:id). Yazarken harfler büyütülür; boşluk, tire ve "/01" eki sorgudan önce atılır (utils/model-code).
 * - `?model=KOD`: aranan numara adrese `replace` ile yazılır, bağlantı paylaşılabilir. Sayfalar SSG olduğu için adres
 *   yalnız bağlandıktan sonra okunur (hidrasyon farkı yok); aynı sayfada adres değişirse sonuç da değişir ya da sıfırlanır.
 *   Form hidrasyondan önce gönderilirse tarayıcı sayfayı aynı `?model=` ile açar, sonuç yine gelir.
 * - Durumlar: boş / çok kısa giriş (alan hatası, odak alana döner) · yükleniyor (iskelet) · bulundu (küçük görsel, ad,
 *   ürün sayfası düğmesi + yuva) · bulunamadı (kontrol ipuçları + en yakın modeller) · hata (ErrorState + tekrar dene).
 *   Sonuç gelince odak sonuca taşınır; kalıcı role="status" bölgesi sonucu duyurur. Yanıt beklenirken yeni bir numara
 *   yazılabilir: odak alanda kalır, yeni sorgu öncekini iptal eder.
 * - `examples`: tıklanınca alanı dolduran gerçek ürün kodları. `helpLinks`: formun altındaki yardım bağlantıları.
 *   `image` dekoratiftir (alt="").
 */
import { computed, nextTick, onMounted, ref, useId, useTemplateRef, watch } from 'vue'
import type { GuideLink, Product } from '~/types'
import { revealAndFocus } from '~/utils/dom'
import { MODEL_CODE_INPUT_MAX_LENGTH, modelCodeRule, normalizeModelCode } from '~/utils/model-code'

withDefaults(
  defineProps<{
    /** Sayfanın tek H1'i */
    title: string
    description: string
    fieldLabel?: string
    hint?: string
    examples?: readonly string[]
    helpLinks?: readonly GuideLink[]
    /** 400×237 görsel */
    image: string
  }>(),
  {
    fieldLabel: 'Model numarası',
    hint: 'Numara, ürünün üzerindeki tip etiketinde yazar. Küçük harf, boşluk ve tire fark etmez.',
    examples: () => [],
    helpLinks: () => [],
  },
)

defineSlots<{
  /** Bulunan ürünün sayfaya özgü ayrıntıları (başlıklar h3) */
  result?: (props: { product: Product }) => unknown
}>()

const route = useRoute()
const baseId = useId()
const fieldId = `${baseId}-model`

const { status, code, product, similar, errorMessage, lookup, reset: resetLookup } = useModelLookup()
const { values, errors, validate, reset: resetForm, setErrors } = useFormValidation<{ model: string }>(
  { model: '' },
  { model: [modelCodeRule] },
)

const liveMessage = ref('')
/** Görünen sonuç kartı (durumların hepsi aynı ref'i kullanır) */
const panel = useTemplateRef<HTMLElement>('panel')
const loading = computed(() => status.value === 'loading')
/** Düğme yalnız alandaki numara aranırken meşguldür; başka bir numara yazıldıysa hemen aranabilir */
const submitLoading = computed(() => loading.value && normalizeModelCode(values.model) === code.value)

/**
 * Bağlandıktan iki kare sonra çözülür. Site içinden `?model=` ile gelindiğinde yönlendirici, sayfa bağlandıktan sonraki
 * karede başa kaydırır (app/router.options.ts); sonuç bundan önce kaydırılırsa sayfa yeniden başa döner ve kart ekranın
 * dışında kalır (önbellekten gelen yanıt, yavaş cihaz).
 */
const arrival = new Promise<void>((resolve) => {
  onMounted(() => requestAnimationFrame(() => requestAnimationFrame(() => resolve())))
})

/** Adresteki `?model=` (normalleştirilmiş; yoksa '') */
function queryModel(): string {
  const raw = Array.isArray(route.query.model) ? route.query.model[0] : route.query.model
  return normalizeModelCode((raw ?? '').slice(0, MODEL_CODE_INPUT_MAX_LENGTH))
}

function writeQuery(model: string): void {
  if (queryModel() === model) return
  void navigateTo({ query: { ...route.query, model: model || undefined }, hash: route.hash }, { replace: true })
}

function focusField(select = false): void {
  const field = document.getElementById(fieldId)
  field?.focus()
  if (select && field instanceof HTMLInputElement) field.select()
}

async function search(input: string): Promise<void> {
  const model = normalizeModelCode(input)
  values.model = model
  liveMessage.value = `${model} aranıyor…`
  const settled = lookup(model)
  writeQuery(model)
  if (!(await settled)) return
  if (product.value) liveMessage.value = `Ürün bulundu: ${product.value.name}`
  else if (status.value === 'not-found') liveMessage.value = `${model} numaralı bir ürün bulunamadı.`
  else liveMessage.value = '' // ErrorState kendi role="alert" bölgesiyle duyurur
  await Promise.all([nextTick(), arrival])
  // Bu arada başka bir numara yazılmaya başlandıysa odak alanda kalır
  if (normalizeModelCode(values.model) === model) revealAndFocus(panel.value)
}

function onSubmit(): void {
  if (validate()) void search(values.model)
  else focusField()
}

/** Yazarken büyük harf; uzunluk değişmediği için imleç olduğu yerde kalır (BaseInput modeli bu değeri okur) */
function onModelInput(event: Event): void {
  const target = event.target
  if (!(target instanceof HTMLInputElement)) return
  const upper = target.value.toUpperCase()
  if (upper === target.value) return
  const start = target.selectionStart
  const end = target.selectionEnd
  target.value = upper
  if (start !== null && end !== null) target.setSelectionRange(start, end)
  values.model = upper
}

/** Örnek numara yalnız alanı doldurur. Klavyeyle seçilince odak alana geçer: Enter aramayı başlatır */
function fillExample(example: string, event: MouseEvent): void {
  values.model = example
  setErrors({})
  liveMessage.value = `${example} arama alanına yazıldı.`
  if (event.detail === 0) focusField()
}

function clear(): void {
  resetLookup()
  resetForm()
  liveMessage.value = ''
}

function startOver(): void {
  clear()
  writeQuery('')
  focusField()
}

/** Adresteki numarayı açar; adres zaten gösterilen durumdaysa (kendi yazdığımız sorgu dahil) bir şey yapmaz */
function openFromQuery(): void {
  const model = queryModel()
  if (model === code.value && !errors.value.model) return
  clear()
  if (model === '') return
  values.model = model
  if (validate()) void search(model)
}

onMounted(openFromQuery)
watch(() => route.query.model, openFromQuery)
</script>

<template>
  <div class="model-lookup">
    <section class="model-lookup__intro" :aria-labelledby="`${baseId}-title`">
      <div class="model-lookup__main">
        <h1 :id="`${baseId}-title`" class="info-page__title">{{ title }}</h1>
        <p class="model-lookup__description">{{ description }}</p>

        <form class="model-lookup__form" novalidate @submit.prevent="onSubmit">
          <FormField
            v-slot="{ id, describedby, invalid }"
            :id="fieldId"
            :label="fieldLabel"
            :hint="hint"
            :error="errors.model"
          >
            <div class="model-lookup__row">
              <BaseInput
                :id="id"
                v-model="values.model"
                name="model"
                class="model-lookup__input"
                autocomplete="off"
                autocapitalize="characters"
                spellcheck="false"
                enterkeyhint="search"
                :maxlength="MODEL_CODE_INPUT_MAX_LENGTH"
                required
                :invalid="invalid"
                :describedby="describedby"
                @input="onModelInput"
              />
              <BaseButton type="submit" icon-left="search" :loading="submitLoading" class="model-lookup__submit">
                Ara
              </BaseButton>
            </div>
          </FormField>
        </form>

        <div v-if="examples.length > 0" class="model-lookup__examples">
          <p :id="`${baseId}-examples`" class="model-lookup__examples-label">Örnek model numaraları:</p>
          <ul class="model-lookup__examples-list" :aria-labelledby="`${baseId}-examples`">
            <li v-for="example in examples" :key="example" class="model-lookup__examples-item">
              <BaseTag :label="example" class="model-lookup__example" @click="fillExample(example, $event)" />
            </li>
          </ul>
        </div>

        <ul v-if="helpLinks.length > 0" class="model-lookup__help" aria-label="Yardım bağlantıları">
          <li v-for="link in helpLinks" :key="link.to" class="model-lookup__help-item">
            <NuxtLink :to="link.to" class="model-lookup__help-link">
              <BaseIcon name="arrow-right" size="1.25rem" class="model-lookup__help-icon" />
              <span>{{ link.label }}</span>
            </NuxtLink>
          </li>
        </ul>
      </div>

      <BaseImage
        :src="image"
        alt=""
        :width="400"
        :height="237"
        ratio="16/9"
        loading="eager"
        class="model-lookup__figure"
      />
    </section>

    <p class="visually-hidden" role="status">{{ liveMessage }}</p>

    <!-- Yükleniyor -->
    <div v-if="loading" class="model-lookup__card" aria-busy="true">
      <div class="model-lookup__product">
        <BaseSkeleton variant="rect" width="100%" height="auto" class="model-lookup__thumb" />
        <div class="model-lookup__product-body">
          <BaseSkeleton width="9rem" />
          <BaseSkeleton width="min(100%, 24rem)" height="1.75rem" />
          <BaseSkeleton variant="rect" width="11rem" height="3rem" />
        </div>
      </div>
      <BaseSkeleton variant="rect" width="100%" height="8rem" />
    </div>

    <!-- Bulundu -->
    <section
      v-else-if="product"
      ref="panel"
      class="model-lookup__card"
      tabindex="-1"
      :aria-labelledby="`${baseId}-result-title`"
    >
      <div class="model-lookup__product">
        <BaseImage :src="product.image" alt="" ratio="1/1" fit="contain" loading="eager" class="model-lookup__thumb" />
        <div class="model-lookup__product-body">
          <p class="model-lookup__code">Model numarası: {{ product.id }}</p>
          <h2 :id="`${baseId}-result-title`" class="model-lookup__card-title">{{ product.name }}</h2>
          <div class="model-lookup__actions">
            <BaseButton variant="outline" :to="`/product/${encodeURIComponent(product.id)}`">Ürün sayfasına git</BaseButton>
            <BaseButton variant="link" icon-left="search" class="model-lookup__action-link" @click="startOver">
              Yeni arama
            </BaseButton>
          </div>
        </div>
      </div>
      <div v-if="$slots.result" class="model-lookup__details">
        <slot name="result" :product="product" />
      </div>
    </section>

    <!-- Bulunamadı -->
    <section
      v-else-if="status === 'not-found'"
      ref="panel"
      class="model-lookup__card"
      tabindex="-1"
      :aria-labelledby="`${baseId}-missing-title`"
    >
      <h2 :id="`${baseId}-missing-title`" class="model-lookup__card-title">{{ code }} numaralı bir ürün bulamadık</h2>
      <AlertBox variant="warning" title="Numarayı etiketten yeniden kontrol edin" :live="false">
        <ul class="model-lookup__tips">
          <li>0 rakamı ile O harfi, 1 rakamı ile I harfi kolayca karışır.</li>
          <li>Seri numarasını değil, model numarasını yazın.</li>
          <li>Numaranın bütün karakterlerini yazdığınızdan emin olun.</li>
        </ul>
      </AlertBox>
      <div v-if="similar.length > 0" class="model-lookup__similar">
        <h3 class="model-lookup__subtitle">Benzer model numaraları</h3>
        <ul class="model-lookup__similar-list">
          <li v-for="model in similar" :key="model.id" class="model-lookup__similar-item">
            <button type="button" class="model-lookup__similar-button" @click="search(model.id)">
              <span class="model-lookup__similar-text">
                <span class="model-lookup__similar-code">{{ model.id }}</span>
                <span class="model-lookup__similar-name">{{ model.name }}</span>
              </span>
              <BaseIcon name="arrow-right" size="1.25rem" class="model-lookup__similar-icon" />
            </button>
          </li>
        </ul>
      </div>
      <div class="model-lookup__actions">
        <BaseButton variant="outline" icon-left="edit" @click="focusField(true)">Numarayı düzeltin</BaseButton>
        <BaseButton
          variant="link"
          to="/contact?subject=product#iletisim-formu"
          icon-right="arrow-right"
          class="model-lookup__action-link"
        >
          Bize sorun
        </BaseButton>
      </div>
    </section>

    <!-- Bağlantı / sunucu hatası -->
    <div v-else-if="status === 'error'" ref="panel" class="model-lookup__card" tabindex="-1">
      <ErrorState title="Sorgu yapılamadı" :message="errorMessage" @retry="search(code)" />
    </div>
  </div>
</template>

<style scoped>
/* Bölümler arası boşluk info layout'un bölüm boşluğudur (48 / 64 / 80px). `.model-lookup .x` biçimi, layout'un `.prose`
   liste / başlık / bağlantı stillerini ezer. */
.model-lookup {
  display: flex;
  flex-direction: column;
  gap: var(--info-section-space, var(--space-12));
  min-width: 0;
}

/* ---- Başlık, form ve görsel ---- */
.model-lookup__intro {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: var(--space-8);
  align-items: start;
}

.model-lookup__main {
  display: flex;
  flex-direction: column;
  gap: var(--space-6);
  min-width: 0;
}

.model-lookup .model-lookup__description {
  max-width: 42rem;
  margin: calc(-1 * var(--space-2)) 0 0;
  font-size: var(--fs-md);
  line-height: 1.5rem;
}

.model-lookup__form {
  max-width: 36rem;
}

.model-lookup__row {
  display: flex;
  gap: var(--space-3);
}

.model-lookup .model-lookup__submit {
  flex-shrink: 0;
}

.model-lookup__input :deep(.base-input__field) {
  font-variant-numeric: tabular-nums;
  letter-spacing: 0.04em;
}

.model-lookup__figure {
  overflow: hidden;
  border-radius: var(--radius-sm);
}

/* ---- Örnek numaralar ---- */
.model-lookup__examples {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-2) var(--space-3);
}

.model-lookup .model-lookup__examples-label {
  margin: 0;
  color: var(--color-text-secondary);
  font-size: var(--fs-sm);
  line-height: 1.25rem;
}

.model-lookup .model-lookup__examples-list {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-2);
  margin: 0;
  padding: 0;
  list-style: none;
}

.model-lookup .model-lookup__examples-item {
  margin: 0;
}

/* Dokunma hedefi 44px: BaseTag düğmesi, etiketin 2px kenarlığı kadar kısadır */
.model-lookup .model-lookup__example {
  --tag-height: calc(2.75rem + 2px);

  font-variant-numeric: tabular-nums;
  letter-spacing: 0.02em;
}

/* ---- Yardım bağlantıları ---- */
.model-lookup .model-lookup__help {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  margin: 0;
  padding: 0;
  list-style: none;
}

.model-lookup .model-lookup__help-item {
  margin: 0;
}

.model-lookup .model-lookup__help-link {
  display: inline-flex;
  align-items: center;
  gap: var(--space-2);
  min-height: 2.75rem;
  color: var(--color-text);
  font-size: var(--fs-md);
  line-height: 1.5rem;
  text-decoration: none;
}

.model-lookup__help-icon {
  flex-shrink: 0;
  color: var(--color-primary);
}

.model-lookup .model-lookup__help-link:focus-visible {
  border-radius: var(--radius-sm);
  outline: none;
  box-shadow: var(--focus-ring);
}

/* ---- Sonuç kartı ---- */
.model-lookup__card {
  display: flex;
  flex-direction: column;
  gap: var(--space-6);
  min-width: 0;
  padding: var(--space-6) var(--space-4);
  border: 1px solid var(--color-border-soft);
  border-radius: var(--radius-sm);
  background: var(--color-surface);
}

.model-lookup__card:focus {
  outline: none;
}

.model-lookup__card:focus-visible {
  box-shadow: var(--focus-ring);
}

.model-lookup .model-lookup__card-title {
  margin: 0;
  font-size: var(--fs-lg);
  line-height: 1.75rem;
  overflow-wrap: anywhere;
}

.model-lookup__product {
  display: grid;
  grid-template-columns: 6rem minmax(0, 1fr);
  gap: var(--space-4);
  align-items: start;
}

.model-lookup__thumb {
  aspect-ratio: 1;
}

.model-lookup__product-body {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: var(--space-2);
  min-width: 0;
}

.model-lookup .model-lookup__code {
  margin: 0;
  color: var(--color-text-secondary);
  font-size: var(--fs-sm);
  font-variant-numeric: tabular-nums;
  line-height: 1.25rem;
}

.model-lookup__actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-2) var(--space-6);
}

.model-lookup__product-body .model-lookup__actions {
  margin-top: var(--space-2);
}

/* Bağlantı görünümlü düğme (link varyantının yüksekliği 0): dokunma hedefi 44px */
.model-lookup .model-lookup__action-link {
  --btn-height: 2.75rem;
}

.model-lookup__details {
  padding-top: var(--space-6);
  border-top: 1px solid var(--color-border-soft);
}

/* ---- Bulunamadı ---- */
.model-lookup .model-lookup__tips {
  margin: 0;
  padding-left: var(--space-5);
}

.model-lookup__similar {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
}

.model-lookup .model-lookup__subtitle {
  margin: 0;
  font-size: var(--fs-md);
  line-height: 1.5rem;
}

.model-lookup .model-lookup__similar-list {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: var(--space-3);
  margin: 0;
  padding: 0;
  list-style: none;
}

.model-lookup .model-lookup__similar-item {
  display: flex;
  min-width: 0;
  margin: 0;
}

.model-lookup__similar-button {
  display: flex;
  flex: 1 1 auto;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-3);
  min-width: 0;
  padding: var(--space-3) var(--space-4);
  border: 1px solid var(--color-border-soft);
  border-radius: var(--radius-sm);
  text-align: left;
  transition:
    background-color var(--transition-fast),
    border-color var(--transition-fast);
}

.model-lookup__similar-button:focus-visible {
  outline: none;
  box-shadow: var(--focus-ring);
}

.model-lookup__similar-text {
  display: flex;
  flex-direction: column;
  min-width: 0;
}

.model-lookup__similar-code {
  font-size: var(--fs-md);
  font-weight: var(--fw-semibold);
  font-variant-numeric: tabular-nums;
  line-height: 1.5rem;
}

.model-lookup__similar-name {
  color: var(--color-text-secondary);
  font-size: var(--fs-sm);
  line-height: 1.25rem;
}

.model-lookup__similar-icon {
  flex-shrink: 0;
  color: var(--color-primary);
}

@media (hover: hover) {
  .model-lookup .model-lookup__help-link:hover {
    color: var(--color-primary-dark);
  }

  .model-lookup__similar-button:hover {
    border-color: var(--color-accent-light);
    background: var(--color-surface-muted);
  }
}

@media (min-width: 720px) {
  .model-lookup__intro {
    grid-template-columns: minmax(0, 3fr) minmax(0, 2fr);
  }

  .model-lookup .model-lookup__submit {
    min-width: 7rem;
  }

  .model-lookup__card {
    gap: var(--space-8);
    padding: var(--space-8) var(--space-6);
  }

  .model-lookup .model-lookup__card-title {
    font-size: var(--fs-xl);
    line-height: 2rem;
  }

  .model-lookup__product {
    grid-template-columns: 9rem minmax(0, 1fr);
    gap: var(--space-6);
    align-items: center;
  }

  .model-lookup__details {
    padding-top: var(--space-8);
  }
}

@media (min-width: 1200px) {
  .model-lookup__intro {
    grid-template-columns: minmax(0, 1fr) minmax(0, 30rem);
    gap: var(--space-16);
  }

  .model-lookup .model-lookup__description {
    margin-top: 0;
    font-size: var(--fs-lg);
    line-height: 1.75rem;
  }

  .model-lookup .model-lookup__example {
    --tag-height: 2.25rem;
  }

  .model-lookup .model-lookup__similar-list {
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: var(--space-4);
  }
}
</style>
