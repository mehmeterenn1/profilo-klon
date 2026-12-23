<script setup lang="ts">
/**
 * NotFoundView — 404 içeriği (pages/[...slug].vue ve error.vue kullanır; docs/ARCHITECTURE.md §15).
 *
 * Büyük "404", tek H1 ("Aradığınız sayfayı bulamadık"), kısa açıklama, arama kutusu (→ /search?q=),
 * popüler kategoriler (catalog.homeCategories ilk 6, CategoryTile) ve "Ana sayfaya dön".
 * `homeMode="clear-error"` → düğme bağlantı yerine clearError({ redirect: '/' }) çağırır (error.vue içinde).
 */
const props = withDefaults(
  defineProps<{
    homeMode?: 'link' | 'clear-error'
  }>(),
  { homeMode: 'link' },
)

const catalog = useCatalogStore()
const query = ref('')

const popularCategories = computed(() => catalog.homeCategories.slice(0, 6))

async function search(q: string): Promise<void> {
  const term = q.trim()
  if (!term) return
  await navigateTo({ path: '/search', query: { q: term } })
}

async function goHome(): Promise<void> {
  await clearError({ redirect: '/' })
}
</script>

<template>
  <section class="not-found" aria-labelledby="not-found-title">
    <div class="container not-found__inner">
      <p class="not-found__code" aria-hidden="true">404</p>
      <h1 id="not-found-title" class="not-found__title">
        <span class="visually-hidden">Hata 404: </span>Aradığınız sayfayı bulamadık
      </h1>
      <p class="not-found__text">
        Bağlantı eskimiş olabilir ya da sayfa taşınmış veya kaldırılmış olabilir. Aradığınız ürünü aşağıdan arayabilir
        ya da popüler kategorilere göz atabilirsiniz.
      </p>

      <div class="not-found__search">
        <SearchBar v-model="query" size="lg" placeholder="Ürün veya model kodu arayın" @submit="search" />
      </div>

      <div class="not-found__actions">
        <BaseButton v-if="props.homeMode === 'clear-error'" icon-left="home" @click="goHome">Ana sayfaya dön</BaseButton>
        <BaseButton v-else to="/" icon-left="home">Ana sayfaya dön</BaseButton>
        <BaseButton to="/campaigns" variant="outline">Kampanyaları incele</BaseButton>
      </div>
    </div>

    <div v-if="popularCategories.length > 0" class="not-found__categories bg-alt">
      <div class="container">
        <h2 class="not-found__subtitle">Popüler kategoriler</h2>
        <ul class="not-found__grid">
          <li v-for="category in popularCategories" :key="category.slug">
            <CategoryTile :name="category.name" :image="category.image" :to="`/category/${category.slug}`" />
          </li>
        </ul>
      </div>
    </div>
  </section>
</template>

<style scoped>
.not-found__inner {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding-block: var(--space-12) var(--space-12);
  text-align: center;
}

.not-found__code {
  color: var(--color-brand);
  font-size: 5rem;
  font-weight: var(--fw-bold);
  line-height: 1;
  letter-spacing: 0.04em;
}

.not-found__title {
  margin-top: var(--space-4);
  font-size: var(--fs-2xl);
  font-weight: var(--fw-semibold);
}

.not-found__text {
  max-width: 36rem;
  margin-top: var(--space-4);
  color: var(--color-text-secondary);
}

.not-found__search {
  width: 100%;
  max-width: 34rem;
  margin-top: var(--space-8);
  text-align: left;
}

.not-found__actions {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: var(--space-3);
  margin-top: var(--space-6);
}

.not-found__categories {
  padding-block: var(--space-10) var(--space-12);
}

.not-found__subtitle {
  margin-bottom: var(--space-6);
  font-size: var(--fs-xl);
  font-weight: var(--fw-semibold);
}

.not-found__grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: var(--space-6) var(--space-4);
}

@media (min-width: 720px) {
  .not-found__inner {
    padding-block: var(--space-16);
  }

  .not-found__code {
    font-size: 7.5rem;
  }

  .not-found__title {
    font-size: var(--fs-4xl);
  }

  .not-found__grid {
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: var(--space-8) var(--space-6);
  }

  .not-found__subtitle {
    font-size: var(--fs-2xl);
  }
}

@media (min-width: 1200px) {
  .not-found__categories {
    padding-block: var(--space-12) var(--space-16);
  }
}
</style>
