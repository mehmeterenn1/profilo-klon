<script setup lang="ts">
/**
 * /repair — Onarım Takibi (info layout; routeRules prerender → SSG, dev'de SSR).
 *
 * Statik çerçeve + istemcide çalışan sorgu (RepairStatusLookup → POST /api/service-requests/lookup; SİMÜLASYON):
 * kayıt numarası (SR-YYYY-NNNNNN) ve talepte kullanılan cep telefonunun son 4 hanesiyle servis kaydının durumu,
 * randevusu, durum geçmişi ve teknisyen notu gösterilir. Sorgu yanıtı ad / telefon / e-posta / adres içermez.
 * Kayıt numarası olmayanlar /services#servis-talebi formuna yönlendirilir.
 */
import type { IconName } from '~/utils/icons'
import { CUSTOMER_SERVICE_PHONE } from '~/utils/constants'

definePageMeta({ layout: 'info' })

interface HelpItem {
  icon: IconName
  title: string
  text: string
}

const breadcrumb = [
  { label: 'Ana Sayfa', to: '/' },
  { label: 'Servis Hizmetlerimiz', to: '/services' },
  { label: 'Onarım Takibi' },
]

const phoneHref = `tel:${CUSTOMER_SERVICE_PHONE.replace(/\s/g, '')}`

const statusGuide: readonly HelpItem[] = [
  { icon: 'file-text', title: 'Talep alındı', text: 'Kaydınız oluşturuldu; randevu teyidi için aranacaksınız.' },
  { icon: 'calendar', title: 'Randevu planlandı', text: 'Ziyaret günü ve saat aralığı kesinleşti.' },
  { icon: 'user', title: 'Teknisyen atandı', text: 'Ziyaretinizi yapacak yetkili teknisyen belirlendi.' },
  { icon: 'wrench', title: 'Onarımda', text: 'Teknisyen işe başladı; onarım, kurulum veya bakım sürüyor.' },
  { icon: 'check', title: 'Tamamlandı', text: 'İşlem bitti; ürününüz test edilerek teslim edildi.' },
]

useSeo({
  title: 'Onarım Takibi',
  description:
    'Servis kayıt numaranız ve telefon numaranızın son 4 hanesiyle onarım, kurulum veya bakım talebinizin güncel durumunu ve randevu bilgisini görün.',
  path: '/repair',
})
</script>

<template>
  <article class="info-page repair-page">
    <Breadcrumb :items="breadcrumb" class="info-page__breadcrumb" />

    <header class="info-page__header">
      <h1 class="info-page__title">Onarım Takibi</h1>
      <p class="info-page__lead">
        Servis talebinizin hangi aşamada olduğunu, randevu bilginizi ve teknisyen notlarını tek ekranda görün. Sorgu için
        kayıt numaranız ve talepte kullandığınız cep telefonunun son 4 hanesi yeterli.
      </p>
    </header>

    <RepairStatusLookup />

    <section class="info-page__section" aria-labelledby="repair-guide-title">
      <h2 id="repair-guide-title">Durumlar ne anlama geliyor?</h2>
      <ul class="repair-guide">
        <li v-for="item in statusGuide" :key="item.title" class="repair-guide__item">
          <BaseIcon :name="item.icon" :size="24" :stroke-width="1.75" class="repair-guide__icon" />
          <div>
            <p class="repair-guide__title">{{ item.title }}</p>
            <p class="repair-guide__text">{{ item.text }}</p>
          </div>
        </li>
      </ul>
      <p class="info-page__muted">
        İptal edilen talepler zaman çizelgesinde gri olarak gösterilir; dilediğiniz zaman yeni bir talep
        oluşturabilirsiniz.
      </p>
    </section>

    <section class="info-page__section" aria-labelledby="repair-help-title">
      <h2 id="repair-help-title">Kayıt numaranız yok mu?</h2>
      <p>
        Henüz bir servis talebi oluşturmadıysanız <NuxtLink to="/services#servis-talebi">servis talebi formunu</NuxtLink>
        birkaç dakikada doldurabilirsiniz. Kayıt numaranızı kaybettiyseniz
        <a :href="phoneHref" class="repair-page__phone">{{ CUSTOMER_SERVICE_PHONE }}</a> numaralı çağrı merkezimiz,
        talepte kullandığınız telefon numarasıyla kaydınızı bulabilir.
      </p>
      <div class="info-page__actions">
        <BaseButton to="/services#servis-talebi" icon-left="calendar">Servis talebi oluşturun</BaseButton>
        <BaseButton to="/warranty" variant="outline" icon-left="shield">Garanti Koşulları</BaseButton>
      </div>
    </section>

    <AlertBox :live="false" variant="info" title="Demo bilgilendirmesi" class="info-page__note">
      Onarım takibi simülasyondur: kayıtlar demo API'sinin belleğinde tutulur, gerçek bir servis sistemine bağlanılmaz.
      Sorgu yanıtında adınız, telefon numaranız ve adresiniz yer almaz.
    </AlertBox>
  </article>
</template>

<style scoped>
/* ---- Ortak bilgi sayfası parçaları (info layout .prose alanı içinde) ---- */
.info-page {
  min-width: 0;
}

.info-page__breadcrumb :deep(.breadcrumb__list) {
  margin: 0;
  padding-left: 0;
}

.info-page__breadcrumb :deep(.breadcrumb__item) {
  margin-top: 0;
}

.info-page__breadcrumb :deep(a) {
  text-decoration: none;
}

.info-page__header {
  margin: var(--space-3) 0 var(--space-8);
}

.info-page__title {
  font-size: var(--fs-3xl);
  font-weight: var(--fw-semibold);
  line-height: 1.15;
}

.info-page__lead {
  max-width: 46rem;
  margin-top: var(--space-4);
  color: var(--color-text-secondary);
  font-size: var(--fs-md);
  line-height: var(--lh-normal);
}

.info-page__section {
  margin-top: var(--space-12);
}

.info-page__section > h2:first-child {
  margin-top: 0;
}

.info-page__actions {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-3);
  margin-top: var(--space-6);
}

.info-page__muted {
  margin-top: var(--space-5);
  color: var(--color-text-secondary);
  font-size: var(--fs-sm);
}

.info-page__note {
  margin-top: var(--space-12);
}

.repair-page__phone {
  font-weight: var(--fw-semibold);
  white-space: nowrap;
}

/* ---- Durum rehberi ---- */
.repair-page .repair-guide {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: var(--space-3);
  margin: var(--space-4) 0 0;
  padding: 0;
  list-style: none;
}

.repair-page .repair-guide__item {
  display: flex;
  align-items: flex-start;
  gap: var(--space-3);
  margin: 0;
  padding: var(--space-4) var(--space-5);
  border-radius: var(--radius-sm);
  background: var(--color-surface-alt);
}

.repair-guide__icon {
  flex-shrink: 0;
  color: var(--color-primary);
}

.repair-page .repair-guide__title {
  margin: 0;
  font-weight: var(--fw-semibold);
  line-height: var(--lh-tight);
}

.repair-page .repair-guide__text {
  margin: var(--space-1) 0 0;
  color: var(--color-text-secondary);
  font-size: var(--fs-sm);
  line-height: var(--lh-normal);
}

@media (min-width: 720px) {
  .info-page__title {
    font-size: var(--fs-4xl);
  }

  .info-page__lead {
    font-size: var(--fs-lg);
  }

  .info-page__section {
    margin-top: var(--space-16);
  }

  .repair-page .repair-guide {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (min-width: 1200px) {
  /* Profilo bilgi sayfası başlığı: 1440'ta 64px */
  .info-page__title {
    max-width: 52rem;
    font-size: clamp(var(--fs-5xl), 4.5vw, 4rem);
    line-height: 1.1;
  }

  .repair-page .repair-guide {
    grid-template-columns: repeat(5, minmax(0, 1fr));
  }

  .repair-page .repair-guide__item {
    flex-direction: column;
  }
}
</style>
