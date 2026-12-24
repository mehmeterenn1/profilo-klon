<script setup lang="ts">
/**
 * Yakalayıcı rota (/*) — eşleşmeyen tüm yollar için 404 sayfası (docs/ARCHITECTURE.md §15).
 * SSR'da HTTP durum kodu 404 yazılır (arama motorları için); içerik NotFoundView organizmasıdır.
 */
definePageMeta({ layout: 'default' })

if (import.meta.server) {
  const event = useRequestEvent()
  if (event) setResponseStatus(event, 404)
}

useSeo({
  title: 'Sayfa bulunamadı',
  description: 'Aradığınız sayfa bulunamadı. Ana sayfaya dönebilir, müşteri hizmetlerine, ürünlere veya kampanyalara göz atabilirsiniz.',
  noindex: true,
})
</script>

<template>
  <NotFoundView />
</template>
