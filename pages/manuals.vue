<script setup lang="ts">
/**
 * /manuals — Kullanım Kılavuzları (info layout; routeRules prerender → SSG, dev'de SSR). Sayfa veri çekmeden çizilir.
 *
 * - ModelLookup: H1 + kısa metin + model numarası alanı + "Ara" + iki yardım bağlantısı, sağda görsel. Sonuç: ürün adı,
 *   küçük görsel, ürün sayfası düğmesi ve ürünün belgeleri (DocumentCard). Klonda gerçek dosya yoktur: kart, ürün
 *   sayfasındaki gibi bilgilendirme bildirimi (toast) açar. `?model=CGK264Z0TR` sonucu doğrudan açar.
 * - "Yararlı bağlantılar": tam genişlik açık mavi bant (mobil 1, tablet 2, masaüstü 5 sütun). Bant sayfanın son bölümü
 *   olduğu için `infoHeroEnd`: bant ile bilgi kartları arasında tek bölüm boşluğu kalır.
 */
import type { GuideLink, ProductDocument } from '~/types'
import { MANUAL_MODEL_EXAMPLES } from '~/utils/model-code'

definePageMeta({ layout: 'info', fluidRoot: true, infoHeroEnd: true })

const helpLinks: readonly GuideLink[] = [
  { label: 'Model numarasını nerede bulurum?', to: '/spotlight/yedek-parcalar' },
  { label: 'Desteğe mi ihtiyacınız var? Bize ulaşın', to: '/contact' },
]

const usefulLinks: readonly GuideLink[] = [
  { label: 'Ürün etiketi sorgulama', to: '/product-label' },
  { label: 'Teknik destek', to: '/spotlight/teknik-destek' },
  { label: 'Sıkça sorulan sorular', to: '/faq' },
  { label: 'Servis hizmetlerimiz', to: '/services' },
  { label: 'Garanti koşulları', to: '/warranty' },
]

const toast = useToast()

function onDocumentOpen(document: ProductDocument): void {
  toast.info(`Demo: “${document.title}” belgesi bu eğitim amaçlı klonda indirilemez.`)
}

useSeo({
  title: 'Kullanım Kılavuzları',
  description:
    'Ürününüzün model numarasını yazın; kullanım kılavuzu, montaj talimatı ve ürün bilgi formu gibi belgelerini tek listede görün.',
  path: '/manuals',
})
</script>

<template>
  <article class="info-page manuals-page">
    <ModelLookup
      title="Kullanım kılavuzunuzu bulun"
      description="Ürününüzün model numarasını yazın; kullanım kılavuzunu ve ürüne ait diğer belgeleri listeleyelim."
      :examples="MANUAL_MODEL_EXAMPLES"
      :help-links="helpLinks"
      image="/images/customer-service/kullanim-kilavuzlari.webp"
    >
      <template #result="{ product }">
        <h3 class="manuals-page__subtitle">Kılavuz ve belgeler</h3>
        <ul v-if="product.documents.length > 0" class="manuals-page__documents">
          <li v-for="document in product.documents" :key="document.title" class="manuals-page__document">
            <DocumentCard :document="document" @open="onDocumentOpen" />
          </li>
        </ul>
        <p v-else class="manuals-page__text">Bu ürün için yayımlanmış bir belge bulunmuyor.</p>
        <p v-if="product.energyClass" class="manuals-page__text manuals-page__more">
          Enerji sınıfı ve tüketim değerleri için
          <NuxtLink :to="{ path: '/product-label', query: { model: product.id } }">ürün etiketi bilgilerine bakın</NuxtLink>.
        </p>
      </template>
    </ModelLookup>

    <section class="manuals-links" aria-labelledby="manuals-links-title">
      <h2 id="manuals-links-title" class="manuals-links__title">Yararlı bağlantılar</h2>
      <ul class="manuals-links__list">
        <li v-for="link in usefulLinks" :key="link.to" class="manuals-links__item">
          <NuxtLink :to="link.to" class="manuals-links__link">
            <span>{{ link.label }}</span>
            <BaseIcon name="arrow-right" size="1.25rem" class="manuals-links__icon" />
          </NuxtLink>
        </li>
      </ul>
    </section>
  </article>
</template>

<style scoped>
/* ---- Sonuç: belgeler ---- */
.manuals-page .manuals-page__subtitle {
  margin: 0;
  font-size: var(--fs-lg);
  line-height: 1.75rem;
}

.manuals-page .manuals-page__documents {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: var(--space-3);
  margin: var(--space-4) 0 0;
  padding: 0;
  list-style: none;
}

.manuals-page .manuals-page__document {
  margin: 0;
}

.manuals-page .manuals-page__text {
  margin: var(--space-4) 0 0;
  font-size: var(--fs-md);
  line-height: 1.5rem;
}

.manuals-page .manuals-page__more {
  margin-top: var(--space-6);
}

/* ---- Yararlı bağlantılar: tam genişlik açık mavi bant (layout <main> yatay taşmayı kırpar) ---- */
.manuals-links {
  position: relative;
  isolation: isolate;
  margin-top: var(--info-section-space, var(--space-12));
  padding-block: var(--space-10);
}

.manuals-links::before {
  content: '';
  position: absolute;
  z-index: -1;
  top: 0;
  bottom: 0;
  left: calc(50% - 50vw);
  width: 100vw;
  background: var(--color-surface-alt);
}

.manuals-page .manuals-links__title {
  margin: 0;
  font-size: var(--fs-xl);
  line-height: 2rem;
}

.manuals-page .manuals-links__list {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: var(--space-3);
  margin: var(--space-6) 0 0;
  padding: 0;
  list-style: none;
}

.manuals-page .manuals-links__item {
  display: flex;
  min-width: 0;
  margin: 0;
}

.manuals-page .manuals-links__link {
  display: flex;
  flex: 1 1 auto;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-3);
  min-width: 0;
  min-height: 3.5rem;
  padding: var(--space-3) var(--space-4);
  border: 1px solid var(--color-border-soft);
  border-radius: var(--radius-sm);
  background: var(--color-surface);
  color: var(--color-text);
  font-size: var(--fs-sm);
  font-weight: var(--fw-semibold);
  line-height: 1.25rem;
  text-decoration: none;
  transition: border-color var(--transition-fast);
}

.manuals-page .manuals-links__link:focus-visible {
  outline: none;
  box-shadow: var(--focus-ring);
}

.manuals-links__icon {
  flex-shrink: 0;
  color: var(--color-primary);
}

@media (hover: hover) {
  .manuals-page .manuals-links__link:hover {
    border-color: var(--color-accent-light);
  }
}

@media (min-width: 720px) {
  .manuals-page .manuals-page__documents {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .manuals-links {
    padding-block: var(--space-12);
  }

  .manuals-page .manuals-links__title {
    font-size: var(--fs-2xl);
    line-height: 2.25rem;
  }

  .manuals-page .manuals-links__list {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: var(--space-4);
  }
}

@media (min-width: 1200px) {
  .manuals-page .manuals-page__documents {
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: var(--space-4);
  }

  .manuals-links {
    padding-block: var(--space-16);
  }

  .manuals-page .manuals-links__title {
    font-size: var(--fs-3xl);
    line-height: 2.5rem;
  }

  .manuals-page .manuals-links__list {
    grid-template-columns: repeat(5, minmax(0, 1fr));
    margin-top: var(--space-8);
  }
}
</style>
