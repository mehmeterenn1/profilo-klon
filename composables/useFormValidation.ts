import type { FormErrors, ValidationRule, ValidationSchema } from '~/types'

/** Reaktif değerleri kurallara verilecek düz kayda çevirir (rules.sameAs diğer alanları okur) */
function toRecord(source: object): Record<string, unknown> {
  return Object.fromEntries(Object.entries(source))
}

/** Form değerlerinin sığ kopyası (diziler de kopyalanır) — başlangıç nesnesi değiştirilmez */
function copyValues<T extends object>(source: T): T {
  const copy = { ...source }
  for (const key of Object.keys(copy)) {
    const value: unknown = Reflect.get(copy, key)
    if (Array.isArray(value)) Reflect.set(copy, key, [...value])
  }
  return copy
}

/**
 * Alan bazlı form doğrulama (utils/validators.ts → rules.*).
 *
 * - `values`: reaktif form değerleri (v-model ile bağlanır; düz/sığ nesne beklenir)
 * - `touch(field)`: alan blur olduğunda çağrılır → alan doğrulanır; dokunulmuş alanlar değiştikçe canlı doğrulanır
 * - `validate()`: gönderimde tüm alanları doğrular ve dokunulmuş işaretler; geçerliyse true
 * - `setErrors(e)`: sunucudan gelen alan hatalarını (ör. API 422 details) gösterir
 *
 *   const { values, errors, touch, validate } = useFormValidation(
 *     { email: '', password: '' },
 *     { email: [rules.required(), rules.email()], password: [rules.required()] },
 *   )
 */
export function useFormValidation<T extends object>(initial: T, schema: ValidationSchema<T>) {
  let baseline = copyValues(initial)
  // shallowReactive: üst düzey alanlar reaktiftir ve tip T ile uyumlu kalır (form alanları düz değerlerdir).
  const values = shallowReactive(copyValues(initial))
  const errors = shallowRef<FormErrors<T>>({})
  const touched = shallowRef<Partial<Record<keyof T, boolean>>>({})

  /** Alanın ilk başarısız kuralının mesajı; geçerliyse null */
  function firstError(field: keyof T): string | null {
    const fieldRules: ValidationRule<T[keyof T]>[] | undefined = schema[field]
    if (!fieldRules || fieldRules.length === 0) return null
    const allValues = toRecord(values)
    for (const rule of fieldRules) {
      const result = rule(values[field], allValues)
      if (result !== true) return result
    }
    return null
  }

  function setFieldError(field: keyof T, message: string | null): void {
    const next: FormErrors<T> = { ...errors.value }
    if (message) next[field] = message
    else delete next[field]
    errors.value = next
  }

  function validateField(field: keyof T): boolean {
    const message = firstError(field)
    setFieldError(field, message)
    return message === null
  }

  function validate(): boolean {
    const nextErrors: FormErrors<T> = {}
    const nextTouched: Partial<Record<keyof T, boolean>> = { ...touched.value }
    for (const field in schema) {
      nextTouched[field] = true
      const message = firstError(field)
      if (message) nextErrors[field] = message
    }
    touched.value = nextTouched
    errors.value = nextErrors
    return Object.keys(nextErrors).length === 0
  }

  function touch(field: keyof T): void {
    touched.value = { ...touched.value, [field]: true }
    validateField(field)
  }

  function reset(next?: T): void {
    if (next) baseline = copyValues(next)
    Object.assign(values, copyValues(baseline))
    errors.value = {}
    touched.value = {}
  }

  function setErrors(next: FormErrors<T>): void {
    errors.value = { ...next }
    const nextTouched: Partial<Record<keyof T, boolean>> = { ...touched.value }
    for (const field in next) nextTouched[field] = true
    touched.value = nextTouched
  }

  /** Tüm kurallar sağlanıyor mu (hata mesajlarını değiştirmeden hesaplanır) */
  const isValid = computed(() => {
    for (const field in schema) {
      if (firstError(field) !== null) return false
    }
    return true
  })

  // Dokunulmuş alanlar değiştikçe canlı doğrulama (sameAs gibi alanlar arası kurallar için hepsi yeniden denetlenir).
  watch(
    () => ({ ...values }),
    () => {
      for (const field in schema) {
        if (touched.value[field]) setFieldError(field, firstError(field))
      }
    },
  )

  return { values, errors, touched, validate, validateField, touch, reset, setErrors, isValid }
}
