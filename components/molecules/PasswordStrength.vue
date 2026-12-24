<script setup lang="ts">
/**
 * PasswordStrength — şifre gücü göstergesi (kayıt / şifre değiştirme formları).
 *
 * - Ölçütler: en az 8 karakter, harf, rakam, özel karakter. Güç düzeyi karşılanan ölçüt sayısıdır
 *   (8 karakterden kısa şifre her zaman "Zayıf"): 1 Zayıf · 2 Orta · 3 İyi · 4 Güçlü.
 * - 4 parçalı çubuk yalnız görseldir (`aria-hidden`); düzey metni `aria-live="polite"` ile duyurulur,
 *   ölçüt listesindeki her madde ekran okuyucuya "karşılandı / karşılanmadı" olarak okunur.
 * - Şifre hiçbir yere gönderilmez/saklanmaz; yalnız bellekte değerlendirilir.
 */
import { computed } from 'vue'

type StrengthLevel = 0 | 1 | 2 | 3 | 4

const props = defineProps<{
  password: string
}>()

const LEVEL_LABELS: Record<Exclude<StrengthLevel, 0>, string> = {
  1: 'Zayıf',
  2: 'Orta',
  3: 'İyi',
  4: 'Güçlü',
}

/** Çubuğun 4 parçası; SEGMENTS[i] === i + 1 olduğundan düzey değeri de buradan okunur (tip dönüşümü gerekmez) */
const SEGMENTS = [1, 2, 3, 4] as const

const criteria = computed(() => {
  const value = props.password
  return [
    { key: 'length', label: 'En az 8 karakter', met: [...value].length >= 8 },
    { key: 'letter', label: 'En az bir harf', met: /\p{L}/u.test(value) },
    { key: 'digit', label: 'En az bir rakam', met: /\d/.test(value) },
    { key: 'symbol', label: 'Özel karakter (ör. ! ? * #) önerilir', met: /[^\p{L}\d\s]/u.test(value) },
  ]
})

const level = computed<StrengthLevel>(() => {
  if (props.password === '') return 0
  const [lengthRule] = criteria.value
  if (!lengthRule?.met) return 1
  const metCount = criteria.value.filter((item) => item.met).length
  // Karşılanan ölçüt sayısı 1–4'e sıkıştırılır ve tuple'dan okunur → StrengthLevel türü korunur
  return SEGMENTS[Math.min(4, Math.max(1, metCount)) - 1] ?? 1
})

const label = computed(() => (level.value === 0 ? '' : LEVEL_LABELS[level.value]))
</script>

<template>
  <div class="password-strength" :class="`password-strength--level-${level}`">
    <div class="password-strength__bar" aria-hidden="true">
      <span
        v-for="segment in SEGMENTS"
        :key="segment"
        class="password-strength__segment"
        :class="{ 'password-strength__segment--filled': segment <= level }"
      />
    </div>

    <p class="password-strength__status" aria-live="polite">
      <template v-if="level > 0">
        Şifre gücü: <strong class="password-strength__label">{{ label }}</strong>
      </template>
    </p>

    <ul class="password-strength__criteria" aria-label="Şifre ölçütleri">
      <li
        v-for="item in criteria"
        :key="item.key"
        class="password-strength__criterion"
        :class="{ 'password-strength__criterion--met': item.met }"
      >
        <BaseIcon :name="item.met ? 'check' : 'minus'" :size="14" :stroke-width="2.5" class="password-strength__mark" />
        <span>{{ item.label }}</span>
        <span class="visually-hidden">{{ item.met ? ' (karşılandı)' : ' (karşılanmadı)' }}</span>
      </li>
    </ul>
  </div>
</template>

<style scoped>
.password-strength {
  --strength-color: var(--color-border);
  --strength-text: var(--color-text-secondary);

  display: flex;
  flex-direction: column;
  gap: var(--space-2);
}

.password-strength--level-1 {
  --strength-color: var(--color-danger);
  --strength-text: var(--color-danger);
}

.password-strength--level-2 {
  --strength-color: var(--color-warning);
  --strength-text: var(--color-primary-dark);
}

.password-strength--level-3 {
  --strength-color: var(--color-success);
  --strength-text: var(--color-success-text);
}

.password-strength--level-4 {
  --strength-color: var(--color-success-text);
  --strength-text: var(--color-success-text);
}

.password-strength__bar {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: var(--space-1);
}

.password-strength__segment {
  height: 0.25rem;
  border-radius: var(--radius-pill);
  background: var(--color-border);
  transition: background-color var(--transition);
}

.password-strength__segment--filled {
  background: var(--strength-color);
}

.password-strength__status {
  min-height: 1.25rem;
  color: var(--color-text-secondary);
  font-size: var(--fs-xs);
  line-height: 1.25rem;
}

.password-strength__label {
  color: var(--strength-text);
  font-weight: var(--fw-bold);
}

.password-strength__criteria {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: var(--space-1) var(--space-4);
}

.password-strength__criterion {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  color: var(--color-text-secondary);
  font-size: var(--fs-xs);
  line-height: var(--lh-tight);
}

.password-strength__mark {
  flex-shrink: 0;
  color: var(--color-text-muted);
}

.password-strength__criterion--met {
  color: var(--color-text);
}

.password-strength__criterion--met .password-strength__mark {
  color: var(--color-success-text);
}

@media (min-width: 720px) {
  .password-strength__criteria {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (min-width: 1200px) {
  .password-strength__status,
  .password-strength__criterion {
    font-size: var(--fs-sm);
  }
}
</style>
