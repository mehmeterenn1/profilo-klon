<script setup lang="ts">
/**
 * RecentlyViewed — "Son baktığınız ürünler" şeridi (ürün detayı alt kısmı; başka sayfalarda da kullanılabilir).
 *
 * - Yalnız istemcide çalışır: liste `catalog.recentlyViewed` (localStorage) — SSR'da ve hidrasyonda hiçbir şey çizilmez.
 * - `excludeId` (ör. o an bakılan ürün) çıkarılır, ilk 8 ürün '/products?ids=...' ile tek istekte çekilir;
 *   sıralama katalogdaki "en son bakılan önce" sırasıyla korunur (API sırası değil).
 * - Liste boşsa bölüm çizilmez; "Geçmişi temizle" catalog.clearRecentlyViewed() çağırır.
 */
import type { PaginatedResponse, ProductListMeta, ProductSummary } from '~/types'
import { getApiErrorMessage } from '~/utils/errors'

const props = withDefaults(
  defineProps<{
    excludeId?: string
  }>(),
  { excludeId: undefined },
)

const MAX_ITEMS = 8

const catalog = useCatalogStore()
const api = useApi()
const toast = useToast()

const mounted = ref(false)
const products = ref<ProductSummary[]>([])
const loading = ref(false)
const errorMessage = ref<string | null>(null)
let requestSeq = 0

const ids = computed(() => catalog.recentlyViewed.filter((id) => id !== props.excludeId).slice(0, MAX_ITEMS))
const idsKey = computed(() => ids.value.join(','))

const visible = computed(
  () => mounted.value && ids.value.length > 0 && (loading.value || products.value.length > 0 || Boolean(errorMessage.value)),
)

async function load(): Promise<void> {
  const list = [...ids.value]
  const seq = ++requestSeq
  if (list.length === 0) {
    products.value = []
    loading.value = false
    errorMessage.value = null
    return
  }
  // Zaten yüklü ürünlerden oluşan bir alt kümeyse (ör. temizleme sonrası) yeniden istek atılmaz
  const known = new Map(products.value.map((product) => [product.id, product]))
  if (list.every((id) => known.has(id))) {
    products.value = list.flatMap((id) => {
      const product = known.get(id)
      return product ? [product] : []
    })
    return
  }
  loading.value = true
  errorMessage.value = null
  try {
    const response = await api<PaginatedResponse<ProductSummary, ProductListMeta>>('/products', {
      query: { ids: list.join(','), limit: 48 },
    })
    if (seq !== requestSeq) return
    const byId = new Map(response.data.map((product) => [product.id, product]))
    products.value = list.flatMap((id) => {
      const product = byId.get(id)
      return product ? [product] : []
    })
  } catch (cause) {
    if (seq !== requestSeq) return
    errorMessage.value = getApiErrorMessage(cause, 'Son baktığınız ürünler yüklenemedi.')
  } finally {
    if (seq === requestSeq) loading.value = false
  }
}

watch(idsKey, () => {
  if (mounted.value) void load()
})

function clearHistory(): void {
  catalog.clearRecentlyViewed()
  toast.info('Son baktığınız ürünler listesi temizlendi.')
}

onMounted(() => {
  mounted.value = true
  void load()
})
</script>

<template>
  <div v-if="visible" class="recently-viewed">
    <ErrorState
      v-if="errorMessage && !loading"
      title="Son baktığınız ürünler gösterilemiyor"
      :message="errorMessage"
      @retry="load"
    />
    <template v-else>
      <ProductCarousel title="Son baktığınız ürünler" :products="products" :loading="loading" />
      <div class="recently-viewed__footer">
        <BaseButton variant="link" size="sm" icon-left="trash" class="recently-viewed__clear" @click="clearHistory">
          Geçmişi temizle
        </BaseButton>
      </div>
    </template>
  </div>
</template>

<style scoped>
.recently-viewed {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
  padding-block: var(--space-10);
}

.recently-viewed__footer {
  display: flex;
  justify-content: flex-end;
}

/* Bağlantı görünümlü küçük düğme (≈18px): görünümü bozmadan dokunma alanı 44px'e büyür (Faz 3 KAL-16) */
.recently-viewed__footer .recently-viewed__clear::after {
  position: absolute;
  inset: -0.8125rem -0.25rem;
  content: '';
}

@media (min-width: 720px) {
  .recently-viewed {
    padding-block: var(--space-12);
  }
}
</style>
