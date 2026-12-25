<script setup lang="ts">
/**
 * /account/products — Ürünlerim (CSR). Üye, satın aldığı cihazı model numarasıyla hesabına kaydeder.
 * - "Yeni ürün ekle" → ProductRegistrationForm; kayıt paylaşımlı listeye (useRegisteredProducts) kendiliğinden eklenir.
 * - Kaldır → ui.confirm → remove + toast.
 * - Kayıttan ve kaldırmadan sonra odak liste başlığına taşınır (silinen kartın düğmesi DOM'dan kalkar).
 * - Durumlar: yükleniyor (iskelet), hata (ErrorState + yeniden dene), boş (EmptyState), liste.
 */
import type { RegisteredProduct, RegisteredProductInput } from '~/types'

const ui = useUiStore()
const toast = useToast()
const { products, loading, error, load, remove } = useRegisteredProducts()

/** Garanti durumlarının hesaplandığı gün (CSR sayfa: hidrasyon yok) */
const today = toServiceIsoDate(new Date())
const loaded = ref(false)
/** `error` kaldırma hatasını da tutar; liste yükleme hatası ayrı saklanır */
const loadError = ref<string | null>(null)
const listTitleRef = ref<HTMLHeadingElement | null>(null)
/** Kaldırılmakta olan ürün (kartı bu sırada soluk) */
const busyId = ref<string | null>(null)

async function fetchProducts(): Promise<void> {
  await load()
  loadError.value = error.value
  loaded.value = true
}

onMounted(fetchProducts)

async function retry(): Promise<void> {
  await fetchProducts()
  if (!loadError.value) revealAndFocus(listTitleRef.value)
}

function onRegistered(product: RegisteredProductInput): void {
  loadError.value = null
  toast.success(`${product.productId} numaralı ürün hesabınıza kaydedildi.`)
  revealAndFocus(listTitleRef.value)
}

async function onRemove(product: RegisteredProduct): Promise<void> {
  if (busyId.value) return
  const confirmed = await ui.confirm({
    title: 'Ürünü kaldır',
    message: `"${product.name}" (${product.productId}) kayıtlı ürünlerinizden kaldırılacak. İstediğinizde yeniden ekleyebilirsiniz.`,
    confirmLabel: 'Kaldır',
  })
  if (!confirmed) return
  busyId.value = product.productId
  try {
    await remove(product.productId)
    toast.success(`${product.productId} numaralı ürün kaldırıldı.`)
    revealAndFocus(listTitleRef.value)
  } catch (cause) {
    toast.error(cause instanceof Error ? cause.message : 'Ürününüz kaldırılamadı. Lütfen tekrar deneyin.')
  } finally {
    busyId.value = null
  }
}

useSeo({
  title: 'Ürünlerim',
  description: 'Profilo cihazlarınızı hesabınıza kaydedin; kılavuz, garanti ve servis bilgilerine kolayca ulaşın.',
  noindex: true,
})
</script>

<template>
  <div class="account-products">
    <header class="account-products__header">
      <h1 class="account-products__title">Ürünlerim</h1>
      <p class="account-products__lead">
        Cihazlarınızı hesabınıza kaydedin; kılavuzlarına, garanti sürelerine ve servis talebine buradan ulaşın.
      </p>
    </header>

    <section class="account-products__card" aria-labelledby="product-form-title">
      <h2 id="product-form-title" class="account-products__subtitle">Yeni ürün ekle</h2>
      <ProductRegistrationForm @registered="onRegistered" />
    </section>

    <section class="account-products__registered" aria-labelledby="product-list-title">
      <h2 id="product-list-title" ref="listTitleRef" class="account-products__subtitle" tabindex="-1">Kayıtlı ürünleriniz</h2>

      <ul v-if="products.length > 0" class="account-products__list">
        <li
          v-for="product in products"
          :key="product.productId"
          class="account-products__item"
          :class="{ 'account-products__item--busy': busyId === product.productId }"
          :aria-busy="busyId === product.productId ? 'true' : undefined"
        >
          <RegisteredProductCard :product="product" :today="today" @remove="onRemove" />
        </li>
      </ul>

      <div v-else-if="!loaded" class="account-products__panel product-skeleton" aria-busy="true">
        <span class="visually-hidden" role="status">Ürünleriniz yükleniyor</span>
        <div class="product-skeleton__header" aria-hidden="true">
          <BaseSkeleton variant="rect" width="4.5rem" height="4.5rem" />
          <div class="product-skeleton__text">
            <BaseSkeleton width="70%" height="1.125rem" />
            <BaseSkeleton width="40%" height="0.875rem" />
          </div>
        </div>
        <BaseSkeleton :lines="3" height="0.875rem" aria-hidden="true" />
      </div>

      <div v-else class="account-products__panel">
        <ErrorState
          v-if="loadError"
          title="Ürünleriniz yüklenemedi"
          :message="loadError"
          :loading="loading"
          @retry="retry"
        />
        <EmptyState
          v-else
          icon="shield"
          title="Henüz kayıtlı ürününüz yok"
          description="Model numarası ve satın alma tarihiyle ilk ürününüzü yukarıdaki formdan ekleyin."
        />
      </div>
    </section>
  </div>
</template>

<style scoped>
.account-products {
  display: flex;
  flex-direction: column;
  gap: var(--space-5);
  min-width: 0;
}

.account-products__header {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
}

.account-products__title {
  font-size: var(--fs-2xl);
  font-weight: var(--fw-semibold);
  line-height: var(--lh-tight);
}

.account-products__lead {
  color: var(--color-text-secondary);
  font-size: var(--fs-md);
}

.account-products__card {
  display: flex;
  flex-direction: column;
  gap: var(--space-5);
  min-width: 0;
  padding: var(--space-5);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  background: var(--color-surface);
}

.account-products__subtitle {
  outline: none;
  font-size: var(--fs-lg);
  font-weight: var(--fw-semibold);
}

.account-products__registered {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
  min-width: 0;
}

.account-products__list {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
}

.account-products__item {
  min-width: 0;
  transition: opacity var(--transition-fast);
}

.account-products__item--busy {
  opacity: 0.55;
  pointer-events: none;
}

.account-products__panel {
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  background: var(--color-surface);
}

.product-skeleton {
  display: flex;
  flex-direction: column;
  gap: var(--space-5);
  min-height: 16rem;
  padding: var(--space-5);
}

.product-skeleton__header {
  display: flex;
  align-items: center;
  gap: var(--space-4);
}

.product-skeleton__text {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: var(--space-2);
}

@media (min-width: 720px) {
  .account-products {
    gap: var(--space-6);
  }

  .account-products__title {
    font-size: var(--fs-3xl);
    line-height: 2.5rem;
  }

  .account-products__card {
    padding: var(--space-6) var(--space-8);
  }

  .product-skeleton {
    padding-inline: var(--space-8);
  }
}
</style>
