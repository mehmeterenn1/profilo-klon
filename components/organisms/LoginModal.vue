<script setup lang="ts">
/**
 * LoginModal — giriş modalı (ui.activeModal === 'login'); app.vue'de global olarak bir kez bulunur.
 *
 * Açma: ui.openModal('login', { reason?: 'Değerlendirme yazmak için giriş yapın.', redirectTo?: '/account/orders' })
 * - `reason` → formun üstünde bilgi kutusu.
 * - Başarılı girişte modal kapanır; `redirectTo` (güvenli site içi yol) verilmişse oraya gidilir, aksi halde
 *   kullanıcı bulunduğu sayfada kalır (ör. ürün sayfasında yorum formu açılabilir).
 * - "Üye olun" → /register?redirect=<mevcut sayfa>; "Şifremi unuttum" → /forgot-password
 *   (sayfa değişince ui-reset middleware'i modalı kapatır).
 */
const ui = useUiStore()
const route = useRoute()

const isOpen = computed(() => ui.activeModal === 'login')
const payload = computed(() => ui.getModalPayload('login'))
const reason = computed(() => payload.value?.reason?.trim() ?? '')
const redirectTo = computed(() => resolveSafeRedirect(payload.value?.redirectTo) ?? undefined)

/** Üyelik sonrası dönülecek sayfa: verilen hedef, yoksa modalın açıldığı sayfa (misafir sayfaları hariç) */
const registerLink = computed(() => {
  const back = redirectTo.value ?? resolveSafeRedirect(route.fullPath)
  return back ? { path: '/register', query: { redirect: back } } : { path: '/register' }
})

function close(): void {
  ui.closeModal()
}
</script>

<template>
  <ModalShell :open="isOpen" title="Giriş yap" size="md" @close="close">
    <div class="login-modal">
      <p class="login-modal__intro">Siparişlerinizi, adreslerinizi ve favorilerinizi yönetmek için hesabınıza giriş yapın.</p>

      <AlertBox v-if="reason" variant="info">{{ reason }}</AlertBox>

      <LoginForm compact :redirect-to="redirectTo" @success="close" />

      <p class="login-modal__register">
        Hesabınız yok mu?
        <NuxtLink :to="registerLink" class="login-modal__register-link" @click="close">Üye olun</NuxtLink>
      </p>
    </div>
  </ModalShell>
</template>

<style scoped>
.login-modal {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
}

.login-modal__intro {
  color: var(--color-text-secondary);
  font-size: var(--fs-sm);
  line-height: var(--lh-normal);
}

.login-modal__register {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: center;
  gap: var(--space-1) var(--space-2);
  padding-top: var(--space-4);
  border-top: 1px solid var(--color-border);
  font-size: var(--fs-sm);
}

.login-modal__register-link {
  display: inline-flex;
  align-items: center;
  min-height: 2.75rem;
  color: var(--color-brand);
  font-weight: var(--fw-semibold);
  text-decoration: underline;
  text-underline-offset: 0.2em;
}

.login-modal__register-link:hover {
  color: var(--color-brand-dark);
}

@media (min-width: 720px) {
  .login-modal__intro {
    font-size: var(--fs-md);
  }
}
</style>
