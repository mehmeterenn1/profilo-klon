/**
 * Yalnızca misafirlere açık sayfalar (giriş, kayıt, şifremi unuttum).
 * Giriş yapmış kullanıcı `redirect` sorgusundaki site içi adrese veya /account'a yönlendirilir.
 *
 * Açık yönlendirme (open redirect) koruması `utils/redirect.ts` → `resolveSafeRedirect` ile yapılır (Vitest'li, tek kaynak):
 * yalnız "/" ile başlayan site içi yol; "//", "/\", boşluk/kontrol karakteri, ters bölü ve misafir sayfalarına
 * (/login, /register, /forgot-password — harf duyarsız) dönüş reddedilir.
 */
import { resolveSafeRedirect } from '~/utils/redirect'

export default defineNuxtRouteMiddleware(async (to) => {
  if (import.meta.server) return
  const auth = useAuthStore()
  await auth.waitForInit()
  if (auth.isLoggedIn) {
    return navigateTo(resolveSafeRedirect(to.query.redirect) ?? '/account', { replace: true })
  }
})
