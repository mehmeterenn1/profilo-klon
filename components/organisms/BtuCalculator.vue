<script setup lang="ts">
/**
 * BtuCalculator — klima kapasitesi sihirbazı (/btu-calculator): dört soru, ilerleme çubuğu ve sonuç.
 *
 * - Sorular ve hesap `utils/btu.ts`'ten gelir; bileşen yalnız geçerli adımı ve yanıtları tutar (prop, emit, store ve
 *   API isteği yok). "Geri" önceki soruyu seçili yanıtıyla açar, "Baştan başla" yanıtları siler. Adım ve yanıtlar
 *   `useState`'tedir: sonuçtaki klima listesine gidip geri dönünce sonuç yerinde durur (sayfa yenilenince sıfırlanır).
 * - Her soru gerçek bir `<fieldset>` + `<legend>` içinde BaseRadio kartlarıdır: Tab gruba girer, ok tuşları seçer, Enter
 *   ya da "Devam" ilerletir. Seçim kendiliğinden ilerletmez: ok tuşlarıyla gezerken soru değişmesin. "Devam" pasif
 *   olmaz; yanıtsız basılınca uyarı duyurulur, odak seçeneklere gider.
 * - Adım değişince odak yeni sorunun ya da sonucun başlığına taşınır; ilk çizimde odak ve kaydırma yoktur. İlk soru
 *   sunucuda çizilir (SSG).
 * - Sonuç: önerilen kapasite, hesaplanan ihtiyaç, o kapasiteye süzülmüş klima listesine bağlantı ve yanıtların özeti.
 *   İhtiyaç en büyük klimayı da aşarsa (`exceeds`) uyarı kutusu yetkili satıcı keşfine yönlendirir.
 */
import { computed, nextTick, ref, useId, useTemplateRef } from 'vue'
import type { BtuAnswers, BtuStep } from '~/types'
import {
  BTU_ROOM_AREA,
  BTU_STEPS,
  btuCategoryPath,
  calculateBtu,
  formatBtu,
  isCompleteBtuAnswers,
} from '~/utils/btu'
import { focusFirstInvalid, revealAndFocus } from '~/utils/dom'

const ANSWER_TERMS: Record<keyof BtuAnswers, string> = {
  roomSize: 'Oda büyüklüğü',
  sunExposure: 'Güneş',
  insulation: 'Yalıtım',
  people: 'Kişi sayısı',
}

const baseId = useId()
const hintId = `${baseId}-hint`
const errorId = `${baseId}-error`

const formEl = useTemplateRef<HTMLFormElement>('form')
/** Görünen adımın başlığı: soru ya da sonuç */
const headingEl = useTemplateRef<HTMLElement>('heading')

/** Sıfırdan başlar; son sorudan sonraki değer sonuç adımıdır */
const stepIndex = useState('btu-calculator:step', () => 0)
const answers = useState<Partial<BtuAnswers>>('btu-calculator:answers', () => ({}))
const unanswered = ref(false)

const step = computed<BtuStep | undefined>(() => BTU_STEPS[stepIndex.value])

/** Geçerli sorunun yanıtı; BaseRadio metin modeli ister, yanıt yoksa boştur */
const selected = computed<string>({
  get: () => (step.value ? (answers.value[step.value.key] ?? '') : ''),
  set: (value) => {
    const option = step.value?.options.find((item) => item.value === value)
    if (!step.value || !option) return
    answers.value = { ...answers.value, [step.value.key]: option.value }
    unanswered.value = false
  },
})

/** Kart metni: "Orta: günün bir bölümünde…" etiketinin kısa adı kalın, açıklaması alt satırda yazılır */
const options = computed(() =>
  (step.value?.options ?? []).map(({ value, label }) => {
    const [name = label, detail] = label.split(': ')
    return { value, label, name, detail }
  }),
)

const result = computed(() =>
  !step.value && isCompleteBtuAnswers(answers.value)
    ? { ...calculateBtu(answers.value), roomArea: BTU_ROOM_AREA[answers.value.roomSize] }
    : null,
)

const summary = computed(() =>
  BTU_STEPS.map((item: BtuStep) => ({
    key: item.key,
    term: ANSWER_TERMS[item.key],
    label: item.options.find((option) => option.value === answers.value[item.key])?.label ?? '',
  })),
)

async function goToStep(index: number): Promise<void> {
  unanswered.value = false
  stepIndex.value = index
  await nextTick()
  revealAndFocus(headingEl.value)
}

function onSubmit(): void {
  if (selected.value) {
    void goToStep(stepIndex.value + 1)
    return
  }
  unanswered.value = true
  void focusFirstInvalid(formEl.value)
}

/** Çift tıklamanın ikinci tıklaması yeni sorunun düğmesine denk gelirse o soru yanıtsız gönderilmez */
function ignoreRepeatedClick(event: MouseEvent): void {
  if (event.detail > 1) event.preventDefault()
}

function restart(): void {
  answers.value = {}
  void goToStep(0)
}
</script>

<template>
  <section class="btu-calculator" aria-label="Kapasite hesaplama">
    <div class="btu-calculator__progress">
      <BaseProgressBar
        :value="stepIndex"
        :max="BTU_STEPS.length"
        label="Yanıtlanan sorular"
        variant="orange"
        size="md"
        class="btu-calculator__bar"
      />
      <!-- Ekran okuyucu soru sırasını başlıktan öğrenir -->
      <p class="btu-calculator__count" aria-hidden="true">
        {{ step ? `Adım ${stepIndex + 1} / ${BTU_STEPS.length}` : 'Sonuç' }}
      </p>
    </div>

    <form v-if="step" ref="form" class="btu-calculator__form" novalidate @submit.prevent="onSubmit">
      <!-- key: her soru yeni bir grup olarak çizilir, önceki sorunun radyoları yeniden kullanılmaz -->
      <fieldset :key="step.key" class="btu-calculator__group" :aria-describedby="hintId">
        <legend class="btu-calculator__legend">
          <h2 ref="heading" class="btu-calculator__title" tabindex="-1">
            <span class="visually-hidden">{{ stepIndex + 1 }}. soru, toplam {{ BTU_STEPS.length }}: </span>
            {{ step.question }}
          </h2>
        </legend>
        <p :id="hintId" class="btu-calculator__hint">{{ step.hint }}</p>

        <div class="btu-calculator__options" :class="`btu-calculator__options--${options.length}`">
          <BaseRadio
            v-for="option in options"
            :key="option.value"
            v-model="selected"
            :value="option.value"
            :name="step.key"
            required
            class="btu-calculator__option"
            :class="{ 'btu-calculator__option--active': selected === option.value }"
            :aria-label="option.label"
            :aria-invalid="unanswered ? 'true' : undefined"
            :aria-describedby="unanswered ? errorId : undefined"
          >
            <span class="btu-calculator__option-name">{{ option.name }}</span>
            <span v-if="option.detail" class="btu-calculator__option-detail">{{ option.detail }}</span>
          </BaseRadio>
        </div>

        <p v-if="unanswered" :id="errorId" class="btu-calculator__error" role="alert">
          <BaseIcon name="alert-circle" :size="16" />
          <span>Devam etmek için seçeneklerden birini işaretleyin.</span>
        </p>
      </fieldset>

      <div class="btu-calculator__actions">
        <BaseButton
          v-if="stepIndex > 0"
          variant="outline"
          class="btu-calculator__button btu-calculator__button--back"
          @click="goToStep(stepIndex - 1)"
        >
          Geri
        </BaseButton>
        <BaseButton
          type="submit"
          class="btu-calculator__button btu-calculator__button--next"
          @click="ignoreRepeatedClick"
        >
          Devam
        </BaseButton>
      </div>
    </form>

    <div v-else-if="result" class="btu-calculator__result">
      <div class="btu-calculator__outcome">
        <h2 ref="heading" class="btu-calculator__title" tabindex="-1">
          <span class="btu-calculator__capacity-label">
            {{ result.exceeds ? 'Katalogdaki en yüksek kapasite' : 'Önerilen kapasite' }}
          </span>
          <span class="btu-calculator__capacity">{{ formatBtu(result.capacity) }}</span>
        </h2>
        <p class="btu-calculator__need">
          Oda {{ result.roomArea }}&nbsp;m² sayıldığında hesaplanan ihtiyaç yaklaşık
          <strong>{{ formatBtu(result.need) }}</strong>.
          <template v-if="!result.exceeds">
            Bunu karşılayan en küçük kapasite {{ formatBtu(result.capacity) }}.
          </template>
        </p>

        <AlertBox v-if="result.exceeds" variant="warning" title="Tek klima yetmeyebilir" :live="false">
          İhtiyaç, katalogdaki en büyük klimanın kapasitesini aşıyor. Karar vermeden önce
          <NuxtLink to="/stores">yetkili satıcınızdan</NuxtLink> keşif isteyin; birden fazla klima gerekebilir.
        </AlertBox>
        <p v-else class="btu-calculator__note">
          Bu yaklaşık bir sonuçtur.
          <template v-if="answers.roomSize === 'over-30'">
            Odanız {{ result.roomArea }}&nbsp;m²’den büyükse daha yüksek bir kapasite gerekebilir.
          </template>
          Kesin seçim için <NuxtLink to="/stores">yetkili satıcınızdan</NuxtLink> keşif isteyin.
        </p>

        <div class="btu-calculator__actions">
          <BaseButton
            :to="btuCategoryPath(result.capacity)"
            icon-right="arrow-right"
            class="btu-calculator__button btu-calculator__button--main"
          >
            {{ formatBtu(result.capacity) }} kapasiteli klimaları görün
          </BaseButton>
          <BaseButton
            variant="outline"
            class="btu-calculator__button btu-calculator__button--back"
            @click="goToStep(BTU_STEPS.length - 1)"
          >
            Geri
          </BaseButton>
          <BaseButton
            variant="outline"
            class="btu-calculator__button btu-calculator__button--back"
            @click="restart"
          >
            Baştan başla
          </BaseButton>
        </div>
      </div>

      <div class="btu-calculator__summary">
        <h3 class="btu-calculator__summary-title">Yanıtlarınız</h3>
        <dl class="btu-calculator__answers">
          <div v-for="answer in summary" :key="answer.key" class="btu-calculator__answer">
            <dt>{{ answer.term }}</dt>
            <dd>{{ answer.label }}</dd>
          </div>
        </dl>
      </div>
    </div>
  </section>
</template>

<style scoped>
/* Bileşen info layout'unun `.prose` kabında çizilir; `.btu-calculator .x` biçimi oradaki başlık ve paragraf
   boşluklarını ezer. */
.btu-calculator {
  --btu-padding: var(--space-6);

  display: flex;
  flex-direction: column;
  gap: var(--space-6);
  min-width: 0;
  padding: var(--btu-padding) var(--space-4);
  border-radius: var(--radius-sm);
  background: var(--color-surface-alt);
}

/* ---- İlerleme ---- */
.btu-calculator__progress {
  display: flex;
  align-items: center;
  gap: var(--space-4);
}

.btu-calculator .btu-calculator__bar {
  background: var(--color-accent-soft);
}

.btu-calculator .btu-calculator__count {
  flex-shrink: 0;
  margin: 0;
  color: var(--color-text-secondary);
  font-size: var(--fs-sm);
  font-weight: var(--fw-semibold);
  font-variant-numeric: tabular-nums;
  line-height: 1.25rem;
}

/* ---- Soru ---- */
.btu-calculator__form,
.btu-calculator__outcome {
  display: flex;
  flex-direction: column;
  gap: var(--space-6);
  min-width: 0;
}

.btu-calculator__group {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
  min-width: 0;
  margin: 0;
  padding: 0;
  border: 0;
}

/* float → legend fieldset'in normal (esnek) çocuğu olur; erişilebilir grup adı korunur */
.btu-calculator__legend {
  float: left;
  width: 100%;
  padding: 0;
}

.btu-calculator .btu-calculator__title {
  width: fit-content;
  max-width: 100%;
  margin: 0;
  /* Başlığa kaydırıldığında üstündeki ilerleme çubuğu da görünür kalır */
  scroll-margin-top: calc(var(--btu-padding) + var(--space-12));
  color: var(--color-text);
  font-size: var(--fs-xl);
  font-weight: var(--fw-semibold);
  line-height: 2rem;
  text-wrap: balance;
}

.btu-calculator .btu-calculator__hint {
  max-width: 42rem;
  margin: 0;
  color: var(--color-text-secondary);
  font-size: var(--fs-sm);
  line-height: 1.25rem;
  text-wrap: pretty;
}

.btu-calculator__options {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: var(--space-3);
  margin-top: var(--space-4);
}

.btu-calculator .btu-calculator__option {
  display: flex;
  min-height: 3.25rem;
  padding: var(--space-4);
  border: 1px solid var(--color-border-strong);
  border-radius: var(--radius-sm);
  background: var(--color-surface);
  transition:
    border-color var(--transition-fast),
    box-shadow var(--transition-fast),
    background-color var(--transition-fast);
}

.btu-calculator .btu-calculator__option--active {
  border-color: var(--color-primary);
  background: var(--color-primary-soft);
  box-shadow: inset 0 0 0 1px var(--color-primary);
}

@media (hover: hover) {
  .btu-calculator .btu-calculator__option:hover {
    border-color: var(--color-primary-strong);
  }
}

.btu-calculator__option-name {
  display: block;
  font-size: var(--fs-md);
  font-weight: var(--fw-semibold);
  line-height: 1.25rem;
}

.btu-calculator__option-detail {
  display: block;
  margin-top: var(--space-1);
  color: var(--color-text-secondary);
  font-size: var(--fs-sm);
  line-height: 1.25rem;
}

/* Etikette iki noktadan sonra küçük harfle başlayan açıklama, kendi satırında büyük harfle görünür */
.btu-calculator__option-detail::first-letter {
  text-transform: uppercase;
}

.btu-calculator .btu-calculator__error {
  display: flex;
  align-items: flex-start;
  gap: var(--space-1);
  margin: var(--space-1) 0 0;
  color: var(--color-danger);
  font-size: var(--fs-sm);
  line-height: 1.35;
}

/* ---- Düğmeler: mobilde yan yana eşit genişlikte, ≥720 kendi genişliğinde ---- */
.btu-calculator__actions {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-3);
}

.btu-calculator .btu-calculator__button {
  flex: 1 1 0;
}

.btu-calculator .btu-calculator__button--main {
  flex-basis: 100%;
}

.btu-calculator .btu-calculator__button--back {
  --btn-bg: var(--color-surface);
}

/* ---- Sonuç ---- */
.btu-calculator__result {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: var(--space-8);
}

.btu-calculator__capacity-label {
  display: block;
  font-size: var(--fs-md);
  line-height: 1.5rem;
}

.btu-calculator__capacity {
  display: block;
  font-size: var(--fs-5xl);
  line-height: 3.5rem;
}

.btu-calculator .btu-calculator__need {
  max-width: 42rem;
  margin: calc(-1 * var(--space-2)) 0 0;
  font-size: var(--fs-md);
  line-height: 1.5rem;
  text-wrap: pretty;
}

.btu-calculator .btu-calculator__note {
  max-width: 42rem;
  margin: calc(-1 * var(--space-3)) 0 0;
  color: var(--color-text-secondary);
  font-size: var(--fs-sm);
  line-height: 1.25rem;
}

.btu-calculator__summary {
  padding: var(--space-5) var(--space-4);
  border-radius: var(--radius-sm);
  background: var(--color-surface);
}

.btu-calculator .btu-calculator__summary-title {
  margin: 0 0 var(--space-4);
  color: var(--color-text);
  font-size: var(--fs-lg);
  font-weight: var(--fw-semibold);
  line-height: 1.75rem;
}

.btu-calculator__answers {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: var(--space-3) var(--space-4);
  margin: 0;
  font-size: var(--fs-sm);
  line-height: 1.25rem;
}

.btu-calculator__answer dt {
  color: var(--color-text-secondary);
}

.btu-calculator__answer dd {
  margin: 0;
  font-weight: var(--fw-semibold);
}

@media (min-width: 720px) {
  .btu-calculator {
    --btu-padding: var(--space-8);

    padding: var(--btu-padding);
  }

  .btu-calculator__options--3 {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }

  .btu-calculator__options--4 {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .btu-calculator .btu-calculator__button {
    flex: 0 0 auto;
    min-width: 9rem;
  }

  /* "Devam" her soruda sağ uçta: "Geri" belirince yeri değişmez */
  .btu-calculator .btu-calculator__button--next {
    margin-left: auto;
  }

  .btu-calculator__answers {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (min-width: 1200px) {
  .btu-calculator {
    --btu-padding: var(--space-12);

    gap: var(--space-8);
  }

  .btu-calculator .btu-calculator__title {
    font-size: var(--fs-3xl);
    line-height: 2.5rem;
  }

  .btu-calculator .btu-calculator__hint {
    font-size: var(--fs-md);
    line-height: 1.5rem;
  }

  .btu-calculator__options {
    gap: var(--space-4);
  }

  .btu-calculator__options--4 {
    grid-template-columns: repeat(4, minmax(0, 1fr));
  }

  .btu-calculator__form,
  .btu-calculator__outcome {
    gap: var(--space-8);
  }

  .btu-calculator__result {
    grid-template-columns: minmax(0, 1fr) 24rem;
    gap: var(--space-16);
    align-items: start;
  }

  .btu-calculator__capacity {
    font-size: 4rem;
    line-height: 4.5rem;
  }

  .btu-calculator__summary {
    padding: var(--space-6);
  }

  .btu-calculator__answers {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>
