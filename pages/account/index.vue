<script setup lang="ts">
/**
 * /account — "Profilim" (CSR; layout/middleware üst sayfadan: account + auth).
 * Özet kartları: son sipariş durumu (useOrders), kayıtlı adres sayısı (useAddresses), favori sayısı (favorites store);
 * kişisel bilgiler formu (ProfileForm) ve şifre yenileme bağlantısı (auth.sendPasswordReset).
 */
const auth = useAuthStore()
const favorites = useFavoritesStore()
const toast = useToast()

const { orders, loading: ordersLoading, error: ordersError, load: loadOrders } = useOrders()
const { addresses, defaultAddress, error: addressesError, load: loadAddresses } = useAddresses()

const summaryReady = ref(false)
const sendingReset = ref(false)

const firstName = computed(() => auth.user?.firstName.trim() || auth.displayName)
const lastOrder = computed(() => orders.value[0] ?? null)
const lastOrderDate = computed(() => (lastOrder.value ? formatDate(lastOrder.value.createdAt) : ''))
/** Son sipariş kartının bağlantısı: sipariş detayı, sipariş yoksa ürünler, yüklenirken/hatada sipariş listesi */
const orderLink = computed(() => {
  if (lastOrder.value) {
    return { to: `/account/orders/${encodeURIComponent(lastOrder.value.id)}`, label: 'Siparişi görüntüle' }
  }
  if (summaryReady.value && !ordersError.value) return { to: '/products', label: 'Alışverişe başla' }
  return { to: '/account/orders', label: 'Siparişlerim' }
})

onMounted(async () => {
  await Promise.all([loadOrders(), loadAddresses()])
  summaryReady.value = true
})

async function sendPasswordLink(): Promise<void> {
  const email = auth.user?.email
  if (!email || sendingReset.value) return
  sendingReset.value = true
  try {
    await auth.sendPasswordReset(email)
    toast.success(`Şifre yenileme bağlantısı ${email} adresine gönderildi.`)
  } catch (cause) {
    toast.error(cause instanceof Error && cause.message.trim() ? cause.message : 'Bağlantı gönderilemedi. Lütfen tekrar deneyin.')
  } finally {
    sendingReset.value = false
  }
}

useSeo({
  title: 'Profilim',
  description: 'Profilo hesabınızdaki kişisel bilgilerinizi ve iletişim izinlerinizi yönetin.',
  noindex: true,
})
</script>

<template>
  <div class="account-home">
    <header class="account-home__header">
      <h1 class="account-home__title">Profilim</h1>
      <p class="account-home__lead">
        Hoş geldiniz<template v-if="firstName">, {{ firstName }}</template>. Hesap bilgilerinizi ve alışveriş özetinizi
        buradan yönetebilirsiniz.
      </p>
    </header>

    <section class="account-home__summary" aria-labelledby="account-summary-title">
      <h2 id="account-summary-title" class="visually-hidden">Hesap özeti</h2>
      <ul class="summary-grid">
        <li class="summary-card">
          <span class="summary-card__icon" aria-hidden="true"><BaseIcon name="package" :size="22" /></span>
          <div class="summary-card__body">
            <h3 class="summary-card__title">Son siparişim</h3>
            <template v-if="!summaryReady || ordersLoading">
              <BaseSkeleton width="70%" height="1rem" />
              <BaseSkeleton width="45%" height="0.875rem" />
            </template>
            <p v-else-if="ordersError" class="summary-card__text summary-card__text--muted">Sipariş bilgisi alınamadı.</p>
            <template v-else-if="lastOrder">
              <OrderStatusBadge :status="lastOrder.status" />
              <p class="summary-card__text">
                <span class="summary-card__strong">{{ lastOrder.orderNumber }}</span>
                <span v-if="lastOrderDate" class="summary-card__muted"> · {{ lastOrderDate }}</span>
              </p>
            </template>
            <p v-else class="summary-card__text summary-card__text--muted">Henüz siparişiniz yok.</p>
          </div>
          <NuxtLink :to="orderLink.to" class="summary-card__link">
            {{ orderLink.label }}
            <BaseIcon name="chevron-right" :size="16" />
          </NuxtLink>
        </li>

        <li class="summary-card">
          <span class="summary-card__icon" aria-hidden="true"><BaseIcon name="map-pin" :size="22" /></span>
          <div class="summary-card__body">
            <h3 class="summary-card__title">Kayıtlı adresler</h3>
            <BaseSkeleton v-if="!summaryReady" width="55%" height="1rem" />
            <p v-else-if="addressesError" class="summary-card__text summary-card__text--muted">Adres bilgisi alınamadı.</p>
            <template v-else>
              <p class="summary-card__count">{{ addresses.length }} <span>adres</span></p>
              <p v-if="defaultAddress" class="summary-card__text summary-card__muted">
                Varsayılan: {{ defaultAddress.title || 'Adres' }} · {{ defaultAddress.district }} / {{ defaultAddress.city }}
              </p>
            </template>
          </div>
          <NuxtLink to="/account/addresses" class="summary-card__link">
            Adreslerimi yönet
            <BaseIcon name="chevron-right" :size="16" />
          </NuxtLink>
        </li>

        <li class="summary-card">
          <span class="summary-card__icon" aria-hidden="true"><BaseIcon name="heart" :size="22" /></span>
          <div class="summary-card__body">
            <h3 class="summary-card__title">Favorilerim</h3>
            <BaseSkeleton v-if="!favorites.hydrated" width="40%" height="1rem" />
            <p v-else class="summary-card__count">{{ favorites.count }} <span>ürün</span></p>
          </div>
          <NuxtLink to="/account/favorites" class="summary-card__link">
            Favorilerime git
            <BaseIcon name="chevron-right" :size="16" />
          </NuxtLink>
        </li>
      </ul>
    </section>

    <section class="account-card" aria-labelledby="profile-form-title">
      <header class="account-card__header">
        <h2 id="profile-form-title" class="account-card__title">Kişisel bilgiler</h2>
        <p class="account-card__text">Ad, soyad ve telefon bilgileriniz sipariş ve teslimat süreçlerinde kullanılır.</p>
      </header>
      <ProfileForm />
    </section>

    <section class="account-card account-card--row" aria-labelledby="security-title">
      <div class="account-card__header">
        <h2 id="security-title" class="account-card__title">Şifre ve güvenlik</h2>
        <p class="account-card__text">
          Şifrenizi yenilemek için e-posta adresinize güvenli bir bağlantı gönderebiliriz.
        </p>
      </div>
      <BaseButton variant="outline" icon-left="lock" :loading="sendingReset" @click="sendPasswordLink">
        Şifre yenileme bağlantısı gönder
      </BaseButton>
    </section>
  </div>
</template>

<style scoped>
.account-home {
  display: flex;
  flex-direction: column;
  gap: var(--space-5);
  min-width: 0;
}

.account-home__header {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
}

.account-home__title {
  font-size: var(--fs-2xl);
  font-weight: var(--fw-semibold);
  line-height: var(--lh-tight);
}

.account-home__lead {
  color: var(--color-text-secondary);
  font-size: var(--fs-md);
}

/* ── Özet kartları ─────────────────────────────────────────── */
.summary-grid {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: var(--space-4);
}

.summary-card {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr);
  grid-template-areas:
    'icon body'
    'link link';
  gap: var(--space-3) var(--space-4);
  min-width: 0;
  padding: var(--space-5);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  background: var(--color-surface);
}

.summary-card__icon {
  display: inline-flex;
  grid-area: icon;
  align-items: center;
  justify-content: center;
  width: 2.75rem;
  height: 2.75rem;
  border-radius: 50%;
  background: var(--color-surface-alt);
  color: var(--color-brand);
}

.summary-card__body {
  display: flex;
  grid-area: body;
  flex-direction: column;
  align-items: flex-start;
  gap: var(--space-2);
  min-width: 0;
}

.summary-card__title {
  color: var(--color-text);
  font-size: var(--fs-md);
  font-weight: var(--fw-semibold);
}

.summary-card__text {
  max-width: 100%;
  color: var(--color-text);
  font-size: var(--fs-sm);
  overflow-wrap: anywhere;
}

.summary-card__text--muted,
.summary-card__muted {
  color: var(--color-text-secondary);
}

.summary-card__strong {
  font-weight: var(--fw-semibold);
}

.summary-card__count {
  color: var(--color-brand);
  font-size: var(--fs-2xl);
  font-weight: var(--fw-semibold);
  line-height: 1;
}

.summary-card__count span {
  color: var(--color-text-secondary);
  font-size: var(--fs-md);
  font-weight: var(--fw-regular);
}

.summary-card__link {
  display: inline-flex;
  grid-area: link;
  align-items: center;
  align-self: end;
  gap: var(--space-1);
  justify-self: start;
  min-height: 2.75rem;
  color: var(--color-brand);
  font-size: var(--fs-sm);
  font-weight: var(--fw-semibold);
}

.summary-card__link:hover {
  color: var(--color-brand-dark);
  text-decoration: underline;
  text-underline-offset: 0.2em;
}

/* ── Beyaz içerik kartı ───────────────────────────────────── */
.account-card {
  display: flex;
  flex-direction: column;
  gap: var(--space-5);
  min-width: 0;
  padding: var(--space-5);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  background: var(--color-surface);
}

.account-card__header {
  display: flex;
  flex-direction: column;
  gap: var(--space-1);
}

.account-card__title {
  font-size: var(--fs-lg);
  font-weight: var(--fw-semibold);
}

.account-card__text {
  color: var(--color-text-secondary);
  font-size: var(--fs-sm);
}

@media (min-width: 720px) {
  .account-home {
    gap: var(--space-6);
  }

  .account-home__title {
    font-size: var(--fs-3xl);
    line-height: 2.5rem;
  }

  .summary-grid {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }

  .summary-card {
    grid-template-columns: minmax(0, 1fr);
    grid-template-areas:
      'icon'
      'body'
      'link';
  }

  .account-card {
    padding: var(--space-6) var(--space-8);
  }

  .account-card--row {
    flex-direction: row;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
  }

  .account-card--row .account-card__header {
    flex: 1 1 20rem;
  }

  .account-card__text {
    font-size: var(--fs-md);
  }
}
</style>
