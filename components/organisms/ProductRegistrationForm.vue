<script setup lang="ts">
/**
 * ProductRegistrationForm — "Yeni ürün ekle" formu (/account/products): model numarası + satın alma tarihi.
 *
 * - Numara gönderimde katalogdan doğrulanır (useModelLookup). Bulunamayan ya da zaten kayıtlı numara alan hatasıdır ve
 *   numara değişene kadar kalır; bulunamayanda en yakın modeller önerilir (seçilen numara alana yazılır).
 * - Bağlantı, sunucu ve kayıt sınırı hataları düğmenin üstünde AlertBox'ta gösterilir; girilen bilgiler korunur.
 * - Kayıt useRegisteredProducts ile yapılır (paylaşılan liste kendiliğinden güncellenir); sonra `registered` yayılır
 *   (odağı sayfa taşır) ve form boşalır.
 */
import { ref, useId, useTemplateRef } from 'vue'
import type { RegisteredProductInput, ValidationRule } from '~/types'
import { focusFirstInvalid } from '~/utils/dom'
import { MODEL_CODE_INPUT_MAX_LENGTH, modelCodeRule, normalizeModelCode } from '~/utils/model-code'
import { MIN_PURCHASE_DATE, getPurchaseDateError } from '~/utils/registered-product'
import { toServiceIsoDate } from '~/utils/service-request'

const emit = defineEmits<{ registered: [product: RegisteredProductInput] }>()

const { products, add } = useRegisteredProducts()
const { status, code, product, similar, errorMessage, lookup, reset: resetLookup } = useModelLookup()

const baseId = useId()
const modelId = `${baseId}-model`
/** Form yalnız CSR hesap sayfasında çizilir: hidrasyon yok */
const today = toServiceIsoDate(new Date())

const availableModelRule: ValidationRule<string> = (value) => {
  const model = normalizeModelCode(value)
  if (products.value.some((item) => item.productId === model)) return 'Bu ürün hesabınızda zaten kayıtlı.'
  if (status.value === 'not-found' && code.value === model) {
    return `${model} numaralı bir ürün bulamadık. Etiketteki model numarasını kontrol edin.`
  }
  return true
}

const { values, errors, touch, validate, validateField, reset: resetForm } = useFormValidation(
  { model: '', purchaseDate: '' },
  {
    model: [modelCodeRule, availableModelRule],
    purchaseDate: [(value) => getPurchaseDateError(value, today) ?? true],
  },
)

const form = useTemplateRef<HTMLFormElement>('form')
const submitting = ref(false)
const formError = ref('')

function onModelBlur(): void {
  values.model = normalizeModelCode(values.model)
  touch('model')
}

function chooseModel(model: string): void {
  values.model = model
  resetLookup()
  document.getElementById(modelId)?.focus()
}

async function onSubmit(): Promise<void> {
  if (submitting.value) return
  formError.value = ''
  values.model = normalizeModelCode(values.model)
  if (!validate()) {
    void focusFirstInvalid(form.value)
    return
  }
  submitting.value = true
  try {
    if (!(await lookup(values.model))) return
    if (status.value === 'error') throw new Error(errorMessage.value)
    const found = product.value
    const input = found && { productId: found.id, name: found.name, image: found.image, purchaseDate: values.purchaseDate }
    if (input && (await add(input))) {
      // Önce yayılır: sayfa odağı listeye taşırken ayrılan alan doğrulanır, form ondan sonra hatasız boşalır
      emit('registered', input)
      resetForm()
      resetLookup()
      return
    }
    // Numara katalogda yok ya da ürün bu sırada başka bir sekmede kaydedildi: ikisini de alanın kuralı bildirir
    validateField('model')
    void focusFirstInvalid(form.value)
  } catch (cause) {
    formError.value = cause instanceof Error ? cause.message : 'Ürününüz kaydedilemedi. Lütfen tekrar deneyin.'
  } finally {
    submitting.value = false
  }
}
</script>

<template>
  <form
    ref="form"
    class="product-registration"
    novalidate
    :aria-busy="submitting ? 'true' : undefined"
    @submit.prevent="onSubmit"
  >
    <div class="product-registration__fields">
      <FormField
        v-slot="{ id, describedby, invalid }"
        :id="modelId"
        label="Model numarası"
        hint="Ürünün üzerindeki tip etiketinde yazar (ör. CGK264Z0TR)."
        :error="errors.model"
        required
      >
        <BaseInput
          :id="id"
          v-model="values.model"
          name="model"
          class="product-registration__model"
          autocomplete="off"
          autocapitalize="characters"
          spellcheck="false"
          :maxlength="MODEL_CODE_INPUT_MAX_LENGTH"
          :readonly="submitting"
          :describedby="describedby"
          :invalid="invalid"
          required
          @blur="onModelBlur"
        />
      </FormField>

      <FormField
        v-slot="{ id, describedby, invalid }"
        :id="`${baseId}-purchase-date`"
        label="Satın alma tarihi"
        hint="Faturanızda yazar. Garanti bitişi bu tarihe göre yaklaşık hesaplanır."
        :error="errors.purchaseDate"
        required
      >
        <BaseInput
          :id="id"
          v-model="values.purchaseDate"
          type="date"
          name="purchaseDate"
          autocomplete="off"
          :min="MIN_PURCHASE_DATE"
          :max="today"
          :readonly="submitting"
          :describedby="describedby"
          :invalid="invalid"
          required
          @blur="touch('purchaseDate')"
        />
      </FormField>
    </div>

    <div v-if="similar.length > 0" class="product-registration__similar">
      <h3 :id="`${baseId}-similar`" class="product-registration__similar-title">Benzer model numaraları</h3>
      <ul class="product-registration__similar-list" :aria-labelledby="`${baseId}-similar`">
        <li v-for="model in similar" :key="model.id" class="product-registration__similar-item">
          <button type="button" class="product-registration__option" @click="chooseModel(model.id)">
            <span class="product-registration__option-code">{{ model.id }}</span>
            <span class="product-registration__option-name">{{ model.name }}</span>
          </button>
        </li>
      </ul>
    </div>

    <AlertBox v-if="formError" variant="error" dismissible @dismiss="formError = ''">{{ formError }}</AlertBox>

    <BaseButton type="submit" :loading="submitting" class="product-registration__submit">Ürünü kaydet</BaseButton>
  </form>
</template>

<style scoped>
.product-registration {
  display: flex;
  flex-direction: column;
  gap: var(--space-6);
  min-width: 0;
}

.product-registration__fields {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: var(--space-5);
}

.product-registration__model :deep(.base-input__field) {
  font-variant-numeric: tabular-nums;
  letter-spacing: 0.04em;
}

/* ---- Benzer modeller ---- */
.product-registration__similar {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
}

.product-registration__similar-title {
  font-size: var(--fs-md);
  line-height: 1.5rem;
}

.product-registration__similar-list {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: var(--space-3);
}

.product-registration__similar-item {
  display: flex;
  min-width: 0;
}

.product-registration__option {
  display: flex;
  flex: 1 1 auto;
  flex-direction: column;
  min-width: 0;
  padding: var(--space-3) var(--space-4);
  border: 1px solid var(--color-border-soft);
  border-radius: var(--radius-sm);
  text-align: left;
  transition:
    background-color var(--transition-fast),
    border-color var(--transition-fast);
}

.product-registration__option-code {
  font-weight: var(--fw-semibold);
  font-variant-numeric: tabular-nums;
}

.product-registration__option-name {
  color: var(--color-text-secondary);
  font-size: var(--fs-sm);
  line-height: 1.25rem;
}

@media (hover: hover) {
  .product-registration__option:hover {
    border-color: var(--color-accent-light);
    background: var(--color-surface-muted);
  }
}

@media (min-width: 720px) {
  .product-registration__fields {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: var(--space-6);
  }

  .product-registration__similar-list {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }

  .product-registration__submit {
    align-self: flex-start;
  }
}
</style>
