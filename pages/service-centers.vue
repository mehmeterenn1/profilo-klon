<script setup lang="ts">
/**
 * /service-centers — Yetkili Servisler (SSR, info layout + `infoHero`): teknisyen görselli kahraman (h1) → giriş metni
 * + servis talebi ve çağrı merkezi düğmeleri → servis bulucu (StoreLocator `kind="service-center"`) → bilgi kartları.
 *
 * - Veri ve URL süzgeçleri /stores ile ortaktır: useStoreSearch, `service: 'Teknik Servis'` (bu hizmeti veren noktalar).
 * - StoreLocator /stores'taki dar panel yerine sayfa genişliğindedir: ≥720 arama alanları yan yana, liste 2 / 3 sütun
 *   kart; mobilde alanlar /stores'taki gibi kenardan kenaradır.
 * - Servis adı, adres ve telefonlar kurgusaldır (stores.json) ve listenin altında belirtilir; çağrı merkezi numarası
 *   CUSTOMER_SERVICE_PHONE sabitidir.
 */
import { ref } from 'vue'
import { CUSTOMER_SERVICE_PHONE } from '~/utils/constants'

definePageMeta({ layout: 'info', infoHero: true, fluidRoot: true })

/** Profilo "Yetkili Servis" banner'ı (teknisyen, 2800×1085; /services ile aynı) */
const HERO_IMAGE = '/images/banners/hero-servis-hizmetleri.webp'

/** Telefon numarası satır sonunda bölünmesin (bölünmez boşluk) */
const PHONE_TEXT = CUSTOMER_SERVICE_PHONE.replace(/ /g, '\u00A0')
const PHONE_HREF = `tel:${CUSTOMER_SERVICE_PHONE.replace(/\s/g, '')}`

const finder = ref<HTMLElement | null>(null)

const {
  stores,
  cities,
  total,
  page,
  totalPages,
  filters,
  loading,
  errorMessage,
  pageOutOfRange,
  refresh,
  setFilters,
  goToPage,
} = await useStoreSearch({ service: 'Teknik Servis', errorText: 'Yetkili servis listesi yüklenemedi.' })

async function onPageUpdate(next: number): Promise<void> {
  await goToPage(next)
  finder.value?.scrollIntoView({ block: 'start' })
}

useSeo({
  title: 'Yetkili Servisler',
  description:
    'Size en yakın Profilo yetkili servisini il ve ilçeye göre bulun, servis talebi oluşturun. Eğitim amaçlı klon: listelenen servisler kurgusaldır.',
  path: '/service-centers',
  image: HERO_IMAGE,
})
</script>

<template>
  <article class="service-centers">
    <InfoHero
      title="Yetkili Servisler"
      box-position="end"
      :image="HERO_IMAGE"
      image-alt="Mutfakta not alan servis teknisyeni"
      image-position="15% 50%"
      :image-width="2800"
      :image-height="1085"
    />

    <section class="service-centers__intro" aria-labelledby="service-centers-intro-title">
      <div class="info-page__section">
        <h2 id="service-centers-intro-title">Size en yakın servisi bulun</h2>
        <p>
          Kurulum, bakım ve onarım için yetkili servislerimize başvurabilirsiniz. İlinizi seçin ya da servis adı, ilçe
          veya hizmet yazarak arayın.
        </p>
        <p>
          Yakınınızda servis görünmüyorsa servis talebi oluşturun ya da haftanın 7 günü, günün 24 saati açık olan çağrı
          merkezimizi arayın.
        </p>
      </div>
      <div class="service-centers__actions">
        <BaseButton to="/services#servis-talebi" size="sm-md">Servis talebi oluşturun</BaseButton>
        <BaseButton :href="PHONE_HREF" variant="outline" size="sm-md" icon-left="phone">
          <span class="visually-hidden">Çağrı merkezi: </span>{{ PHONE_TEXT }}
        </BaseButton>
      </div>
    </section>

    <div ref="finder" class="service-centers__finder">
      <ErrorState
        v-if="errorMessage"
        title="Yetkili servisler yüklenemedi"
        :message="errorMessage"
        :loading="loading"
        @retry="refresh()"
      />

      <EmptyState
        v-else-if="pageOutOfRange"
        icon="store"
        title="Bu sayfada servis bulunmuyor"
        description="Aradığınız sayfa artık mevcut değil. Listenin başından devam edebilirsiniz."
      >
        <BaseButton variant="outline" icon-left="arrow-left" @click="onPageUpdate(1)">İlk sayfaya dön</BaseButton>
      </EmptyState>

      <StoreLocator
        v-else
        kind="service-center"
        class="service-centers__locator"
        :stores="stores"
        :cities="cities"
        :loading="loading"
        :filters="filters"
        :total="total"
        @update:filters="setFilters"
      >
        <template v-if="totalPages > 1" #footer>
          <Pagination :page="page" :total-pages="totalPages" @update:page="onPageUpdate" />
        </template>
      </StoreLocator>

      <p v-if="stores.length > 0" class="service-centers__note">
        Listelenen servisler, adresler ve telefon numaraları eğitim amaçlı oluşturulmuş kurgusal verilerdir.
      </p>
    </div>
  </article>
</template>

<style scoped>
.service-centers {
  min-width: 0;
}

.service-centers__intro {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: var(--space-6);
  max-width: 60rem;
  padding-top: var(--info-section-space, var(--space-12));
}

.service-centers__actions {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-3);
}

.service-centers__finder {
  margin-top: var(--space-8);
}

.service-centers__note {
  color: var(--color-text-secondary);
  font-size: var(--fs-sm);
  line-height: 1.25rem;
}

/* info layout'unun zengin metin (`.prose`) boşlukları ve madde imleri servis kartlarına işlemesin */
.service-centers__finder :deep(:is(h2, h3, li)) {
  margin: 0;
}

.service-centers__finder :deep(ul) {
  margin: 0;
  padding: 0;
  list-style: none;
}

/* Mobilde arama alanları /stores'taki gibi kenardan kenaradır */
.service-centers .service-centers__locator {
  margin-inline: calc(-1 * var(--container-wide-pad));
}

@media (min-width: 720px) {
  .service-centers__finder {
    margin-top: var(--space-12);
  }

  /* Kenar boşluğunu sayfa verir; alanlar yan yana, liste kendi içinde kaymaz ve kart ızgarasıdır */
  .service-centers .service-centers__locator {
    --store-locator-pad: 0rem;

    margin-inline: 0;
  }

  .service-centers .service-centers__locator :deep(.store-locator__filters) {
    flex-direction: row;
  }

  .service-centers .service-centers__locator :deep(.store-locator__field) {
    flex: 1 1 0;
    min-width: 0;
  }

  .service-centers .service-centers__locator :deep(.store-locator__results) {
    flex: none;
    margin-top: var(--space-6);
    overflow: visible;
  }

  .service-centers .service-centers__locator :deep(.store-locator__list) {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: var(--space-4);
  }

  .service-centers .service-centers__locator :deep(.store-locator__item) {
    padding: var(--space-6);
    border: 1px solid var(--color-border-soft);
    border-radius: var(--radius-sm);
  }
}

@media (min-width: 1200px) {
  .service-centers .service-centers__locator :deep(.store-locator__list) {
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: var(--space-6);
  }
}
</style>
