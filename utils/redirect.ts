/**
 * Giriş / kayıt sonrası yönlendirme hedefinin doğrulanması (açık yönlendirme — open redirect — koruması).
 * Saf fonksiyon (Nuxt auto-import'una güvenmez) → Vitest: tests/unit/redirect.test.ts
 *
 * middleware/guest.ts de bu fonksiyonu kullanır (tek kaynak). Kurallar: yalnızca "/" ile başlayan site içi yol kabul edilir;
 * "//" veya "/\" ile başlayan adresler, boşluk/kontrol karakteri ya da ters bölü içerenler (tarayıcıların
 * silip "//evil.example" adresine dönüştürebildiği) ve misafir sayfalarına (/login, /register,
 * /forgot-password) geri dönüş reddedilir. Rota eşleşmesi büyük/küçük harf duyarsız olduğundan
 * misafir sayfası denetimi de harf duyarsızdır.
 *
 *   resolveSafeRedirect(route.query.redirect) ?? '/account'
 */

const GUEST_ONLY_PATHS: readonly string[] = ['/login', '/register', '/forgot-password']

/** Sorgu değerinden (string | string[] | null …) güvenli site içi yolu döndürür; geçersizse null */
export function resolveSafeRedirect(value: unknown): string | null {
  const raw: unknown = Array.isArray(value) ? value[0] : value
  if (typeof raw !== 'string' || !/^\/(?![/\\])/.test(raw) || /[\u0000-\u001F\u007F\s\\]/.test(raw)) return null
  const path = (raw.split(/[?#]/)[0] ?? '').toLowerCase()
  const isGuestPage = GUEST_ONLY_PATHS.some((guestPath) => path === guestPath || path.startsWith(`${guestPath}/`))
  return isGuestPage ? null : raw
}
