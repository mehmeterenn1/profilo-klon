<script setup lang="ts">
/**
 * ReviewForm — ürün değerlendirmesi yazma / düzenleme formu (ReviewSection içinde).
 *
 * - Alanlar `ReviewInput` ile birebir: rating (1-5, BaseRating etkileşimli), title, comment (en çok 2000 karakter, sayaçlı),
 *   recommend ("Bu ürünü tavsiye ederim").
 * - Doğrulama: useFormValidation + rules (ratingRange, required, minLength, maxLength); gönderimde ilk hatalı alana odaklanır.
 * - `initial` verilirse düzenleme modudur (form o değerlerle dolar; `initial` değişirse yeniden doldurulur).
 * - Gönderimde kırpılmış `ReviewInput` yayınlanır (`submit`); kaydetme işini üst bileşen yapar (`submitting` ile düğme kilitlenir).
 */
import type { ReviewInput } from '~/types'
import { rules } from '~/utils/validators'

const props = withDefaults(
  defineProps<{
    initial?: ReviewInput
    submitting?: boolean
  }>(),
  { initial: undefined, submitting: false },
)

const emit = defineEmits<{
  submit: [input: ReviewInput]
  cancel: []
}>()

const TITLE_MAX = 100
const COMMENT_MAX = 2000

const EMPTY: ReviewInput = { rating: 0, title: '', comment: '', recommend: true }

const uid = useId()
const formRef = ref<HTMLFormElement | null>(null)

const { values, errors, validate, touch, reset } = useFormValidation<ReviewInput>(
  { ...(props.initial ?? EMPTY) },
  {
    rating: [rules.ratingRange('Lütfen 1 ile 5 arasında bir puan seçin.')],
    title: [
      rules.required('Başlık zorunludur.'),
      rules.minLength(3, 'Başlık en az 3 karakter olmalıdır.'),
      rules.maxLength(TITLE_MAX, `Başlık en fazla ${TITLE_MAX} karakter olabilir.`),
    ],
    comment: [
      rules.required('Yorum zorunludur.'),
      rules.minLength(10, 'Yorumunuz en az 10 karakter olmalıdır.'),
      rules.maxLength(COMMENT_MAX, `Yorum en fazla ${COMMENT_MAX} karakter olabilir.`),
    ],
  },
)

const isEdit = computed(() => Boolean(props.initial))

const ratingLabels: Record<number, string> = {
  1: 'Çok kötü',
  2: 'Kötü',
  3: 'Orta',
  4: 'İyi',
  5: 'Çok iyi',
}
const ratingText = computed(() => ratingLabels[values.rating] ?? 'Puan seçilmedi')

watch(
  () => props.initial,
  (next) => reset({ ...(next ?? EMPTY) }),
)

function onRatingSelect(value: number): void {
  values.rating = value
  touch('rating')
}

function focusFirstError(): void {
  void nextTick(() => {
    const form = formRef.value
    if (!form) return
    const order: (keyof ReviewInput)[] = ['rating', 'title', 'comment']
    const field = order.find((key) => errors.value[key])
    if (!field) return
    const target =
      field === 'rating'
        ? form.querySelector<HTMLElement>('[role="radio"][tabindex="0"]')
        : form.querySelector<HTMLElement>(`#${CSS.escape(`${uid}-${field}`)}`)
    target?.focus()
  })
}

function onSubmit(): void {
  if (props.submitting) return
  if (!validate()) {
    focusFirstError()
    return
  }
  emit('submit', {
    rating: values.rating,
    title: values.title.trim(),
    comment: values.comment.trim(),
    recommend: values.recommend,
  })
}
</script>

<template>
  <form ref="formRef" class="review-form" novalidate :aria-busy="submitting ? 'true' : 'false'" @submit.prevent="onSubmit">
    <fieldset class="review-form__rating" :aria-describedby="errors.rating ? `${uid}-rating-error` : undefined">
      <legend class="review-form__legend">
        Puanınız <span class="review-form__required" aria-hidden="true">*</span>
      </legend>
      <div class="review-form__rating-row">
        <BaseRating
          :value="values.rating"
          interactive
          size="lg"
          label="Puanınız (1-5 yıldız)"
          @select="onRatingSelect"
        />
        <span class="review-form__rating-text" aria-hidden="true">{{ ratingText }}</span>
      </div>
      <p v-if="errors.rating" :id="`${uid}-rating-error`" class="review-form__error" role="alert">
        <BaseIcon name="alert-circle" :size="16" />
        <span>{{ errors.rating }}</span>
      </p>
    </fieldset>

    <FormField
      :id="`${uid}-title`"
      v-slot="{ id, describedby, invalid }"
      label="Başlık"
      required
      :error="errors.title"
    >
      <BaseInput
        :id="id"
        v-model="values.title"
        :maxlength="TITLE_MAX"
        placeholder="Örn. Sessiz ve tasarruflu"
        autocomplete="off"
        :describedby="describedby"
        :invalid="invalid"
        @blur="touch('title')"
      />
    </FormField>

    <FormField
      :id="`${uid}-comment`"
      v-slot="{ id, describedby, invalid }"
      label="Yorumunuz"
      required
      hint="Ürünü kullanım deneyiminizi paylaşın (en az 10 karakter)."
      :error="errors.comment"
    >
      <BaseTextarea
        :id="id"
        v-model="values.comment"
        :rows="5"
        :maxlength="COMMENT_MAX"
        show-count
        placeholder="Ürünü nasıl buldunuz?"
        :describedby="describedby"
        :invalid="invalid"
        @blur="touch('comment')"
      />
    </FormField>

    <BaseCheckbox v-model="values.recommend" :id="`${uid}-recommend`" label="Bu ürünü tavsiye ederim" />

    <div class="review-form__actions">
      <BaseButton type="submit" :loading="submitting" :disabled="submitting">
        {{ isEdit ? 'Değişiklikleri kaydet' : 'Değerlendirmeyi gönder' }}
      </BaseButton>
      <BaseButton variant="ghost" :disabled="submitting" @click="emit('cancel')">Vazgeç</BaseButton>
    </div>
  </form>
</template>

<style scoped>
.review-form {
  display: flex;
  flex-direction: column;
  gap: var(--space-5);
}

.review-form__rating {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
  min-width: 0;
  margin: 0;
  padding: 0;
  border: 0;
}

.review-form__legend {
  margin-bottom: var(--space-2);
  padding: 0;
  color: var(--color-text);
  font-size: var(--fs-sm);
  font-weight: var(--fw-semibold);
}

.review-form__required {
  color: var(--color-danger);
}

.review-form__rating-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-3);
}

.review-form__rating-text {
  color: var(--color-text-secondary);
  font-size: var(--fs-sm);
}

.review-form__error {
  display: flex;
  align-items: center;
  gap: var(--space-1);
  color: var(--color-danger);
  font-size: var(--fs-sm);
}

.review-form__actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-3);
}
</style>
