<script setup lang="ts">
/**
 * BaseIcon — utils/icons.ts verisinden satır içi SVG ikon çizer.
 * `title` yoksa dekoratiftir (aria-hidden); varsa role="img" + <title> ile erişilebilir ad taşır.
 * Not: atomlar BaseIcon'u kullanamaz (kendi <svg>'lerini çizer); moleküller/organizmalar kullanır.
 */
import { computed, useId } from 'vue'
import { ICON_STROKE_WIDTH, iconPaths, iconSvgAttrs, isFilledIcon, type IconName } from '~/utils/icons'

const props = withDefaults(
  defineProps<{
    name: IconName
    /** Piksel (sayı veya "20") ya da CSS uzunluğu ("1.25rem", "1em") */
    size?: number | string
    strokeWidth?: number
    /** Verilirse ikon anlamlıdır ve ekran okuyucuya okunur */
    title?: string
  }>(),
  { size: 24, strokeWidth: ICON_STROKE_WIDTH, title: undefined },
)

const titleId = useId()

const svgAttrs = computed(() => iconSvgAttrs(props.name, props.strokeWidth))
const paths = computed(() => iconPaths(props.name))
const filled = computed(() => isFilledIcon(props.name))
const cssSize = computed(() =>
  typeof props.size === 'number' || /^\d+(\.\d+)?$/.test(props.size) ? `${props.size}px` : props.size,
)
</script>

<template>
  <svg
    class="base-icon"
    :class="{ 'base-icon--filled': filled }"
    v-bind="svgAttrs"
    :style="{ width: cssSize, height: cssSize }"
    :role="title ? 'img' : undefined"
    :aria-hidden="title ? undefined : 'true'"
    :aria-labelledby="title ? titleId : undefined"
    focusable="false"
  >
    <title v-if="title" :id="titleId">{{ title }}</title>
    <path v-for="(d, index) in paths" :key="index" :d="d" />
  </svg>
</template>

<style scoped>
.base-icon {
  display: inline-block;
  flex-shrink: 0;
  vertical-align: middle;
}
</style>
