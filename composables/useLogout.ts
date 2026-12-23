/**
 * Tek çıkış akışı — UserMenu ve AccountSidebar aynı davranır (docs/ARCHITECTURE.md §11, Faz 3 ISLEV-06).
 *
 * Onaysızdır (tek tık): önce ana sayfaya gidilir — korumalı sayfanın içeriği oturum kapanırken boş durumlara
 * düşmesin ve plugins/firebase.client.ts'teki "oturum bitti → /login?redirect=…" yönlendirmesi tetiklenmesin —,
 * sonra `auth.logout()`, ardından tek başarı toast'ı. Hata → hata toast'ı (kullanıcı oturumda kalır), `false` döner.
 * `loggingOut` çağıran bileşenin düğmesini kilitler; çift tıklama tek çıkış yapar.
 */
export function useLogout() {
  const auth = useAuthStore()
  const toast = useToast()
  const loggingOut = ref(false)

  async function logout(): Promise<boolean> {
    if (loggingOut.value) return false
    loggingOut.value = true
    try {
      await navigateTo('/')
      await auth.logout()
      toast.success('Oturumunuz kapatıldı. Yine bekleriz!')
      return true
    } catch (cause) {
      toast.error(cause instanceof Error && cause.message.trim() ? cause.message : 'Çıkış yapılamadı. Lütfen tekrar deneyin.')
      return false
    } finally {
      loggingOut.value = false
    }
  }

  return { loggingOut, logout }
}
