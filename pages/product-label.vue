<script setup lang="ts">
/**
 * /product-label — Ürün Etiketi Sorgulama (info layout; routeRules prerender → SSG, dev'de SSR). Sayfa veri çekmeden çizilir.
 *
 * ModelLookup: H1 + kısa metin + model numarası alanı, sağda görsel. Sonuç: AB enerji etiketi (BaseEnergyLabel; sınıfı
 * olmayan üründe bilgi notu) + ürünün etiketle ilgili teknik değerleri (`pickLabelSpecs`: enerji, su,
 * kapasite, ses, güç) + kılavuz sayfasına bağlantı. `?model=CGK264Z0TR` sonucu doğrudan açar.
 * "AB Ürün Bilgi Formu" ürün sayfasındaki gibi bilgilendirme bildirimi (toast) açar; klonda gerçek dosya yoktur.
 */
import type { GuideLink, Product, ProductSpec } from '~/types'
import { LABEL_MODEL_EXAMPLES, pickLabelSpecs } from '~/utils/model-code'

definePageMeta({ layout: 'info', fluidRoot: true })

const helpLinks: readonly GuideLink[] = [
  { label: 'Yeni enerji etiketi nasıl okunur?', to: '/spotlight/enerji-etiketi' },
  { label: 'Kullanım kılavuzunuzu mu arıyorsunuz?', to: '/manuals' },
]

const toast = useToast()

function onEnergyInfo(): void {
  toast.info('Demo: AB Ürün Bilgi Formu bu eğitim amaçlı klonda indirilemez.')
}

/** Fırınların AB etiketi, 2021'de yenilenen A–G ölçeğini kullanmaz */
const OVEN_CATEGORIES: readonly string[] = ['firin', 'ankastre-firin']

function energyScaleNote(product: Product): string {
  return OVEN_CATEGORIES.includes(product.categorySlug)
    ? 'Fırınların etiketi çamaşır ve bulaşık makinelerinden farklı bir ölçek kullanır; sınıfı yalnız başka fırınlarla karşılaştırın.'
    : 'Ölçekte A en verimli, G en az verimli sınıftır.'
}

function labelSpecs(product: Product): ProductSpec[] {
  return pickLabelSpecs(product.specGroups)
}

useSeo({
  title: 'Ürün Etiketi Sorgulama',
  description:
    'Model numarasıyla ürününüzün enerji sınıfını ve etiketindeki enerji, su, kapasite ve ses değerlerini görün.',
  path: '/product-label',
})
</script>

<template>
  <article class="info-page label-page">
    <ModelLookup
      title="Ürün etiketi sorgulama"
      description="Model numarasını yazın; ürünün enerji sınıfını ve etiketindeki enerji, su, kapasite ve ses değerlerini gösterelim."
      :examples="LABEL_MODEL_EXAMPLES"
      :help-links="helpLinks"
      image="/images/customer-service/urun-etiketi-sorgulama.webp"
    >
      <template #result="{ product }">
        <div class="label-result">
          <section aria-labelledby="label-energy-title">
            <h3 id="label-energy-title" class="label-result__title">Enerji etiketi</h3>
            <div v-if="product.energyClass" class="label-result__energy">
              <BaseEnergyLabel :energy-class="product.energyClass" size="lg" show-info-link @info-click="onEnergyInfo" />
              <p class="label-result__text">
                Ürünün enerji sınıfı {{ product.energyClass }}. {{ energyScaleNote(product) }}
              </p>
            </div>
            <AlertBox v-else variant="info" :live="false" class="label-result__note">
              Bu ürün için enerji etiketi bilgisi bulunmuyor.
            </AlertBox>
          </section>

          <section aria-labelledby="label-specs-title">
            <h3 id="label-specs-title" class="label-result__title">Öne çıkan teknik değerler</h3>
            <SpecGrid
              v-if="labelSpecs(product).length > 0"
              :specs="labelSpecs(product)"
              :columns="3"
              class="label-result__specs"
            />
            <p v-else class="label-result__text">
              Bu ürün için enerji, su, kapasite ya da ses değeri yayımlanmamış. Diğer özellikleri ürün sayfasında
              görebilirsiniz.
            </p>
          </section>

          <p class="label-result__text">
            Kullanım bilgileri için
            <NuxtLink :to="{ path: '/manuals', query: { model: product.id } }">bu ürünün kılavuz ve belgelerine bakın</NuxtLink>.
          </p>
        </div>
      </template>
    </ModelLookup>
  </article>
</template>

<style scoped>
.label-result {
  display: flex;
  flex-direction: column;
  gap: var(--space-8);
}

.label-page .label-result__title {
  margin: 0;
  font-size: var(--fs-lg);
  line-height: 1.75rem;
}

.label-result__energy {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: var(--space-3);
  margin-top: var(--space-4);
}

.label-result__note,
.label-result__specs {
  margin-top: var(--space-4);
}

.label-page .label-result__text {
  margin: 0;
  font-size: var(--fs-md);
  line-height: 1.5rem;
}

.label-page .label-result__title + .label-result__text {
  margin-top: var(--space-4);
}
</style>
