/**
 * Giriş gerektiren sayfalar (hesabım, ödeme, sipariş onayı).
 * İstemcide ilk oturum durumu belirlenene kadar beklenir; giriş yoksa /login?redirect=<hedef> adresine gidilir.
 */
export default defineNuxtRouteMiddleware(async (to) => {
  if (import.meta.server) return
  const auth = useAuthStore()
  await auth.waitForInit()
  if (!auth.isLoggedIn) {
    return navigateTo({ path: '/login', query: { redirect: to.fullPath } })
  }
})
