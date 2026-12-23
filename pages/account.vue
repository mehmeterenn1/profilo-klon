<script setup lang="ts">
/**
 * /account — Hesabım üst sayfası (CSR, layout 'account', middleware 'auth').
 * Alt sayfalar (<NuxtPage>): Profilim, Siparişlerim (+ detay), Adreslerim, Favorilerim, Değerlendirmelerim.
 * Layout ve middleware alt rotalara da uygulanır (Nuxt eşleşen rota kayıtlarının meta'sını birleştirir).
 * Sol menü (AccountSidebar) layout'tadır; burada yalnız içerik sütununun üstündeki sayfa yolu çizilir.
 */
import type { BreadcrumbItem } from '~/types'

definePageMeta({
  layout: 'account',
  middleware: 'auth',
})

const route = useRoute()

const SECTION_LABELS: Record<string, string> = {
  orders: 'Siparişlerim',
  addresses: 'Adreslerim',
  favorites: 'Favorilerim',
  reviews: 'Değerlendirmelerim',
}

const breadcrumb = computed<BreadcrumbItem[]>(() => {
  const [, section, detail] = route.path.replace(/\/+$/, '').split('/').filter(Boolean)
  const sectionLabel = section ? SECTION_LABELS[section] : undefined
  const items: BreadcrumbItem[] = [{ label: 'Ana sayfa', to: '/' }]
  if (!sectionLabel) {
    items.push({ label: 'Hesabım' })
    return items
  }
  items.push({ label: 'Hesabım', to: '/account' })
  if (section === 'orders' && detail) {
    items.push({ label: sectionLabel, to: '/account/orders' }, { label: 'Sipariş detayı' })
  } else {
    items.push({ label: sectionLabel })
  }
  return items
})

useSeo({
  title: 'Hesabım',
  description: 'Profilo hesabınız: profil bilgileri, siparişler, adresler, favoriler ve değerlendirmeler.',
  noindex: true,
})
</script>

<template>
  <div class="account-page">
    <Breadcrumb :items="breadcrumb" class="account-page__breadcrumb" />
    <NuxtPage />
  </div>
</template>

<style scoped>
.account-page {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
  min-width: 0;
}

@media (min-width: 1200px) {
  .account-page {
    gap: var(--space-5);
  }
}
</style>
