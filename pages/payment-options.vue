<script setup lang="ts">
/**
 * /payment-options — Ödeme seçenekleri (info layout; routeRules prerender → SSG, dev'de SSR).
 * Profilo "Online Satış Ödeme Seçenekleri" sayfası gibi: H1 + iki zengin metin bölümü ("Ödeme", "3D Secure").
 * Kırıntı, giriş paragrafı, kart logoları, yöntem kartları, örnek taksit tablosu ve uyarı kutusu Profilo'da olmadığı
 * için kaldırıldı; güncel taksitler ürün sayfasındaki taksit penceresinde ve ödeme adımında (PaymentForm) gösterilir.
 */
definePageMeta({ layout: 'info', fluidRoot: true })

useSeo({
  title: 'Ödeme Seçenekleri',
  description:
    'Visa ve Mastercard logolu kredi ve banka kartlarıyla ödeme, 12 aya varan taksit seçenekleri ve 3D Secure ile güvenli ödeme bilgileri.',
  path: '/payment-options',
})
</script>

<template>
  <article class="info-page">
    <header class="info-page__header">
      <h1 class="info-page__title">Online Satış Ödeme Seçenekleri</h1>
    </header>

    <section class="info-page__section" aria-labelledby="payment-methods-title">
      <h2 id="payment-methods-title">Ödeme</h2>
      <p>
        Siparişinizi Visa veya Mastercard logolu kredi kartınızla ya da banka kartınızla ödeyebilirsiniz. Ödeme yöntemi
        ve taksit sayısı, siparişin son adımında seçilir; kart bilgileriniz siparişle birlikte saklanmaz.
      </p>
      <p><strong>Taksitli ödeme yapabilir miyim?</strong></p>
      <p>
        Kredi kartınızla 2, 3, 6, 9 ve 12 taksit seçeneklerinden birini seçebilirsiniz. 3 taksite kadar vade farkı
        uygulanmaz; 6, 9 ve 12 taksitte aylık %1,5 vade farkı eklenir ve toplam tutar ödeme adımında açıkça gösterilir.
        Banka kartlarıyla yalnızca tek çekim ödeme yapılır.
      </p>
      <p><strong>Havale/EFT veya kapıda ödeme yapabilir miyim?</strong></p>
      <p>Bu demoda havale/EFT ve kapıda ödeme seçenekleri bulunmaz; ödemeler kartla alınır.</p>
      <p><strong>Faturamı nereden görebilirim?</strong></p>
      <p>
        Siparişinize ait fatura, ürün tesliminden sonra e-posta adresinize gönderilir; sipariş ayrıntılarına Hesabım &gt;
        Siparişlerim sayfasından da ulaşabilirsiniz.
      </p>
      <p><strong>Ödemem reddedildi, ne yapmalıyım?</strong></p>
      <p>
        Kart limitinizi ve girdiğiniz bilgileri kontrol edip yeniden deneyin. Sorun devam ederse bankanızla görüşebilir
        ya da <NuxtLink to="/contact?subject=payment#iletisim-formu">bize yazabilirsiniz</NuxtLink>.
      </p>
    </section>

    <section class="info-page__section" aria-labelledby="payment-security-title">
      <h2 id="payment-security-title">3D Secure</h2>
      <p>
        3D Secure, kartlı ödemelerde kart sahibinin kimliğini bankası aracılığıyla doğrulayan bir güvenlik adımıdır.
        Gerçek bir mağazada ödemeniz, bankanızın telefonunuza gönderdiği tek kullanımlık şifreyle onaylanır.
      </p>
      <p>
        Ödeme sayfasındaki tüm bilgiler, tarayıcınız ile sunucu arasında şifrelenmiş bağlantı üzerinden iletilir. Kart
        numarası, son kullanma tarihi ve güvenlik kodu kaydedilmez; siparişte yalnızca son 4 hane ve kart markası tutulur.
      </p>
      <p>
        Bu sitede gerçek tahsilat yapılmaz ve bankaya bağlanılmaz; 3D Secure dahil tüm ödeme adımları simüle edilir.
        Ödeme formuna gerçek kart bilgilerinizi girmeyin, formda gösterilen test kartını kullanın.
      </p>
    </section>
  </article>
</template>

<style scoped>
/* Başlık, bölüm ve metin stilleri info layout'tan gelir (zengin metin) */
.info-page {
  min-width: 0;
}
</style>
