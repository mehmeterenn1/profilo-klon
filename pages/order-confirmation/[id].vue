<script setup lang="ts">
/**
 * /order-confirmation/:id — sipariş onayı (CSR, layout 'checkout', middleware 'auth').
 * Ödemeden hemen sonra sipariş `checkout.lastOrder`'dan (bellek) gösterilir — Firestore'a yeniden gidilmez.
 * Sayfa yenilenince / doğrudan açılınca `useOrders().getById(id)` ile okunur (başka kullanıcının siparişi → null);
 * bu sırada iskelet en az ekran yüksekliğindedir (içerik gelince alt bilgi görünür alanda kaymasın — CLS).
 * Başarı başlığı (sipariş no, tahmini teslimat) + OrderDetail + "Alışverişe devam et" / "Siparişlerim".
 * Bulunamazsa EmptyState, okuma hatasında ErrorState (+ tekrar dene).
 */
import type { Order } from '~/types'

definePageMeta({
  layout: 'checkout',
  middleware: ['auth'],
  fluidRoot: true,
})

useSeo({
  title: 'Sipariş Onayı',
  description: 'Siparişinizin özeti ve teslimat bilgileri.',
  noindex: true,
})

const route = useRoute()
const auth = useAuthStore()
const checkout = useCheckoutStore()
const { getById, error } = useOrders()

const orderId = computed(() => {
  const param = route.params.id
  return (Array.isArray(param) ? param[0] : param) ?? ''
})

/** Ödeme adımında az önce oluşturulan sipariş (checkout.lastOrder) — aynı kimlik ve aynı kullanıcıysa */
function recentOrder(id: string): Order | null {
  const recent = checkout.lastOrder
  return recent && recent.id === id && recent.userId === auth.user?.uid ? recent : null
}

const order = shallowRef<Order | null>(recentOrder(orderId.value))
const loading = ref(order.value === null)

/** Yeni sipariş bellekteki kopyadan hemen gösterilir; yalnız sayfa yenilenince / doğrudan açılınca Firestore'dan okunur */
async function fetchOrder(): Promise<void> {
  const id = orderId.value
  const recent = id ? recentOrder(id) : null
  if (recent) {
    order.value = recent
    loading.value = false
    return
  }
  loading.value = true
  const result = id ? await getById(id) : null
  if (id !== orderId.value) return
  order.value = result
  loading.value = false
}

watch(orderId, () => void fetchOrder(), { immediate: true })

const firstName = computed(() => auth.user?.firstName?.trim() ?? '')
const headline = computed(() => (firstName.value ? `Teşekkürler ${firstName.value}, siparişiniz alındı!` : 'Siparişiniz alındı!'))
</script>

<template>
  <div class="order-confirmation">
    <div class="container-wide order-confirmation__inner">
      <!-- Yükleniyor -->
      <div v-if="loading" class="order-confirmation__card order-confirmation__skeleton" aria-busy="true">
        <BaseSkeleton variant="circle" width="4rem" />
        <BaseSkeleton width="18rem" height="2rem" />
        <BaseSkeleton width="12rem" />
        <BaseSkeleton variant="rect" height="14rem" />
        <span class="visually-hidden" role="status">Sipariş bilgileri yükleniyor</span>
      </div>

      <!-- Okuma hatası -->
      <div v-else-if="!order && error" class="order-confirmation__card">
        <ErrorState title="Sipariş bilgileri yüklenemedi" :message="error ?? undefined" @retry="fetchOrder" />
        <h1 class="visually-hidden">Sipariş onayı</h1>
      </div>

      <!-- Bulunamadı -->
      <div v-else-if="!order" class="order-confirmation__card">
        <h1 class="visually-hidden">Sipariş onayı</h1>
        <EmptyState
          icon="package"
          title="Sipariş bulunamadı"
          description="Bu sipariş bulunamadı ya da hesabınıza ait değil. Tüm siparişlerinizi Siparişlerim sayfasında görebilirsiniz."
          action-label="Siparişlerim"
          action-to="/account/orders"
        >
          <BaseButton to="/" variant="outline">Ana sayfaya dön</BaseButton>
        </EmptyState>
      </div>

      <template v-else>
        <section class="order-confirmation__card order-confirmation__hero" aria-labelledby="order-confirmation-title">
          <span class="order-confirmation__icon" aria-hidden="true">
            <BaseIcon name="check-circle" :size="44" :stroke-width="1.75" />
          </span>
          <h1 id="order-confirmation-title" class="order-confirmation__title">{{ headline }}</h1>
          <p class="order-confirmation__number">
            Sipariş numaranız: <strong>{{ order.orderNumber }}</strong>
          </p>
          <p class="order-confirmation__text">
            Tahmini teslimat süresi <strong>{{ order.shippingMethod.estimatedDays }}</strong>
            ({{ order.shippingMethod.label }}). Siparişinizin durumunu Siparişlerim sayfasından takip edebilirsiniz.
          </p>
          <p class="order-confirmation__demo">
            <BaseIcon name="info" :size="16" />
            Bu bir demo siparişidir: ödeme tahsil edilmedi, ürün gönderilmeyecek.
          </p>
          <div class="order-confirmation__actions">
            <BaseButton to="/" icon-right="arrow-right">Alışverişe devam et</BaseButton>
            <BaseButton to="/account/orders" variant="outline" icon-left="package">Siparişlerim</BaseButton>
          </div>
        </section>

        <div class="order-confirmation__card order-confirmation__detail">
          <OrderDetail :order="order" />
        </div>
      </template>
    </div>
  </div>
</template>

<style scoped>
/* Ödeme adımları ve Profilo sepet sayfasıyla aynı ritim: iç boşluk 3 / 4 / 5rem, kartlar arası 1 / 1.25 / 1.5rem */
.order-confirmation {
  padding-block: var(--space-12);
  background: var(--color-surface-alt);
}

.order-confirmation__inner {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
}

.order-confirmation__card {
  padding: var(--space-4);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-sm);
  background: var(--color-surface);
}

.order-confirmation__skeleton {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--space-4);
  /* Gerçek içerik (başlık kartı + sipariş ayrıntısı) her ekranda bundan uzundur → alt bilgi ekran dışında kalır, kaymaz */
  min-height: 100vh;
  min-height: 100dvh;
  padding-block: var(--space-10);
}

.order-confirmation__hero {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--space-3);
  padding-block: var(--space-8);
  text-align: center;
}

.order-confirmation__icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 4.5rem;
  height: 4.5rem;
  margin-bottom: var(--space-1);
  border-radius: 50%;
  background: color-mix(in srgb, var(--color-success) 22%, var(--color-surface));
  color: var(--color-success-text);
}

/* Sayfa başlığı ölçeği ödeme sayfasıyla aynı: 24/32 → 28/36 → 32/40 */
.order-confirmation__title {
  font-size: var(--fs-xl);
  font-weight: var(--fw-semibold);
  line-height: 2rem;
}

.order-confirmation__number {
  font-size: var(--fs-lg);
}

.order-confirmation__number strong {
  color: var(--color-brand);
  font-variant-numeric: tabular-nums;
}

.order-confirmation__text {
  max-width: 36rem;
  color: var(--color-text-secondary);
  line-height: var(--lh-normal);
}

.order-confirmation__demo {
  display: inline-flex;
  align-items: center;
  gap: var(--space-2);
  padding: var(--space-2) var(--space-3);
  border-radius: var(--radius-sm);
  background: var(--color-primary-soft);
  color: var(--color-text);
  font-size: var(--fs-sm);
}

.order-confirmation__actions {
  display: flex;
  flex-direction: column;
  align-self: stretch;
  gap: var(--space-3);
  margin-top: var(--space-3);
}

@media (min-width: 720px) {
  .order-confirmation {
    padding-block: var(--space-16);
  }

  .order-confirmation__inner {
    gap: var(--space-5);
  }

  .order-confirmation__card {
    padding: var(--space-6);
  }

  .order-confirmation__hero {
    padding-block: var(--space-10);
  }

  .order-confirmation__title {
    font-size: var(--fs-2xl);
    line-height: 2.25rem;
  }

  .order-confirmation__actions {
    flex-direction: row;
    align-self: center;
  }
}

@media (min-width: 1200px) {
  .order-confirmation {
    padding-block: var(--space-20);
  }

  .order-confirmation__inner {
    gap: var(--space-6);
  }

  .order-confirmation__card {
    padding: var(--space-8);
  }

  .order-confirmation__title {
    font-size: var(--fs-3xl);
    line-height: 2.5rem;
  }
}
</style>
