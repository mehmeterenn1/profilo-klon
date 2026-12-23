<script setup lang="ts">
/**
 * BaseImage — <img> sarmalayıcısı.
 * - `ratio` ("1/1", "4/3", "16/9") verilirse sabit en-boy oranlı kutu (CLS önlenir), görsel `fit` ile yerleşir.
 * - Varsayılan `loading="lazy"` + `decoding="async"`; `loading="eager"` (ör. LCP görseli) verilince çözümleme tarayıcıya
 *   bırakılır (`auto`) — böylece görsel ilk boyamayla aynı karede çizilir. width/height tarayıcıya boyut ipucu verir.
 * - Yükleme hatasında gri yer tutucu + görsel ikonu gösterilir (SSR'da hidrasyondan önce oluşan hatalar
 *   onMounted'da `complete/naturalWidth` ile yakalanır).
 * - `class`/`style` kapsayıcıya, diğer öznitelikler (srcset, fetchpriority, draggable ...) <img>'ye aktarılır.
 */
import { computed, onMounted, ref, useAttrs, useTemplateRef, watch } from 'vue'
import { iconPaths, iconSvgAttrs } from '~/utils/icons'

defineOptions({ inheritAttrs: false })

const props = withDefaults(
  defineProps<{
    src: string
    alt: string
    width?: number | string
    height?: number | string
    ratio?: string
    fit?: 'cover' | 'contain'
    loading?: 'lazy' | 'eager'
    sizes?: string
  }>(),
  { width: undefined, height: undefined, ratio: undefined, fit: 'cover', loading: 'lazy', sizes: undefined },
)

const emit = defineEmits<{
  load: [event: Event]
  error: [event: Event]
}>()

const attrs = useAttrs()
const img = useTemplateRef<HTMLImageElement>('img')
const failed = ref(false)

const hasBox = computed(() => Boolean(props.ratio))

const placeholderStyle = computed<Record<string, string | undefined>>(() => {
  if (props.ratio) return {}
  const width = Number(props.width)
  const height = Number(props.height)
  const hasSize = Number.isFinite(width) && Number.isFinite(height) && width > 0 && height > 0
  return {
    aspectRatio: hasSize ? `${width} / ${height}` : '4 / 3',
    width: hasSize ? `${width}px` : '100%',
  }
})

function rootAttrs(): Record<string, unknown> {
  return { class: attrs.class, style: attrs.style }
}

function imgAttrs(): Record<string, unknown> {
  const { class: _class, style: _style, ...rest } = attrs
  return rest
}

function onLoad(event: Event): void {
  failed.value = false
  emit('load', event)
}

function onError(event: Event): void {
  failed.value = true
  emit('error', event)
}

watch(
  () => props.src,
  () => {
    failed.value = false
  },
)

onMounted(() => {
  const element = img.value
  if (!element || !element.complete || element.naturalWidth > 0) return
  // Sunucuda çizilen görsel hidrasyondan önce hata vermiş olabilir: decode() ile doğrula
  element.decode().catch(() => {
    if (img.value === element && element.naturalWidth === 0) failed.value = true
  })
})
</script>

<template>
  <span
    v-bind="rootAttrs()"
    class="base-image"
    :class="[`base-image--${fit}`, { 'base-image--box': hasBox, 'base-image--failed': failed }]"
    :style="ratio ? { aspectRatio: ratio } : undefined"
  >
    <img
      v-if="!failed"
      v-bind="imgAttrs()"
      ref="img"
      class="base-image__img"
      :src="src"
      :alt="alt"
      :width="width"
      :height="height"
      :loading="loading"
      :sizes="sizes"
      :decoding="loading === 'eager' ? 'auto' : 'async'"
      @load="onLoad"
      @error="onError"
    />
    <span
      v-else
      class="base-image__placeholder"
      :style="placeholderStyle"
      :role="alt ? 'img' : undefined"
      :aria-label="alt || undefined"
      :aria-hidden="alt ? undefined : 'true'"
    >
      <svg class="base-image__placeholder-icon" v-bind="iconSvgAttrs('image', 1.5)" aria-hidden="true" focusable="false">
        <path v-for="(d, index) in iconPaths('image')" :key="index" :d="d" />
      </svg>
    </span>
  </span>
</template>

<style scoped>
.base-image {
  position: relative;
  display: block;
  max-width: 100%;
  overflow: hidden;
}

.base-image__img {
  display: block;
  max-width: 100%;
  height: auto;
}

/* Oranlı kutu: görsel kutuyu doldurur */
.base-image--box {
  width: 100%;
}

.base-image--box .base-image__img,
.base-image--box .base-image__placeholder {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
}

.base-image--cover .base-image__img {
  object-fit: cover;
}

.base-image--contain .base-image__img {
  object-fit: contain;
}

/* ---- Hata yer tutucusu ---- */
.base-image__placeholder {
  display: flex;
  align-items: center;
  justify-content: center;
  max-width: 100%;
  background: var(--color-surface-alt);
  color: var(--color-text-muted);
}

.base-image__placeholder-icon {
  width: 25%;
  min-width: 1.5rem;
  max-width: 3.5rem;
  height: auto;
  aspect-ratio: 1;
}
</style>
